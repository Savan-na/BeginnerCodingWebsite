import { createClient, type AuthError, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { BrowserCloudConfig } from "./config";
import type { IdentityPort } from "./identity";
import { cloudRecordSchema, type CloudIdentity, type LearningCloudStore } from "../../contracts/cloud";
import {cloudTables} from "../../contracts/cloud";
import {cloudWriteSchema,type SyncRemote} from "../../contracts/sync";
import {z} from "zod";
const identity=(user:User):CloudIdentity=>({id:user.id,anonymous:user.is_anonymous===true});
function emailError(error:AuthError,fallback:string){
  if(error.code==="email_address_not_authorized")return Error("This test project can email only Supabase team members. Check the organization's Team list.");
  if(error.code==="over_email_send_rate_limit")return Error("The test project's email limit was reached. Try again after the limit resets.");
  return Error(fallback);
}
export function createBrowserSupabase(config:BrowserCloudConfig){return createClient(config.url,config.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.any([...(init?.signal?[init.signal]:[]),AbortSignal.timeout(12000)])})}});}
const emailReturnUrl=()=>typeof window==="undefined"?undefined:new URL("/data",window.location.origin).toString();
export function authPort(client:SupabaseClient):IdentityPort {
  return {
    current:async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session)return null;const verified=await client.auth.getUser();if(verified.error||!verified.data.user)throw Error("Session unavailable");return identity(verified.data.user);},
    anonymous:async()=>{const {data,error}=await client.auth.signInAnonymously();if(error||!data.user)throw Error("Guest sign-in unavailable");return identity(data.user);},
    linkEmail:async(email)=>{const {error}=await client.auth.updateUser({email},{emailRedirectTo:emailReturnUrl()});if(error)throw emailError(error,"Account linking unavailable");},
    verifyEmail:async(email,token)=>{const {data,error}=await client.auth.verifyOtp({email,token,type:"email_change"});if(error||!data.user)throw Error("Verification unavailable");return identity(data.user);},
    signInEmail:async(email)=>{const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:false,emailRedirectTo:emailReturnUrl()}});if(error)throw emailError(error,"Account recovery unavailable");},
    verifySignIn:async(email,token)=>{const {data,error}=await client.auth.verifyOtp({email,token,type:"email"});if(error||!data.user)throw Error("Verification unavailable");return identity(data.user);},
  };
}
export function supabaseStore(client:SupabaseClient):LearningCloudStore {
  return {async write(userId,rows){
    const {data,error}=await client.auth.getSession();if(error||data.session?.user.id!==userId)throw Error("Identity changed before save");
    for(const {table,record} of rows){const value=cloudRecordSchema.parse(record);
      const mutable=table==="sessions"||table==="attempts"||table==="skill_states";
      const {error:writeError}=await client.from(table).upsert({...value,user_id:userId},{onConflict:"user_id,id",ignoreDuplicates:!mutable});
      if(writeError)throw Error("Cloud save unavailable");
    }
  }};
}
/** M3.2 gateway: RPC checks auth.uid(), deletion generation and actual database conflicts atomically. */
export function supabaseSync(client:SupabaseClient):SyncRemote {
  async function check(owner:string){const {data,error}=await client.auth.getSession();if(error||data.session?.user.id!==owner)throw Error("Identity changed");}
  return {
    generation:async owner=>{await check(owner);const {data,error}=await client.rpc("learning_data_generation");if(error)throw Error("Cloud generation unavailable");return z.string().uuid().parse(data);},
    write:async(owner,generation,row)=>{await check(owner);cloudWriteSchema.parse(row);const {data,error}=await client.rpc("sync_learning_record",{expected_generation:generation,record_table:row.table,record_value:row.record});if(error)throw Error("Cloud save unavailable");return z.enum(["written","identical","remote-newer","version-conflict"]).parse(data);},
    readAll:async owner=>{await check(owner);const result=[];for(const table of cloudTables){let from=0;for(;;){const {data,error}=await client.from(table).select("id,schema_version,policy_version,content_version,session_id,attempt_id,occurred_at,payload").eq("user_id",owner).order("id").range(from,from+499);if(error)throw Error("Cloud export unavailable");for(const record of data??[])result.push(cloudWriteSchema.parse({table,record:{...record,occurred_at:new Date(record.occurred_at).toISOString()}}));if((data?.length??0)<500)break;from+=500;if(from>=20000)throw Error("Cloud export exceeds supported bounds; no incomplete export claimed");} }await check(owner);return result;},
    deleteAll:async(owner,id)=>{await check(owner);const {data,error}=await client.rpc("delete_learning_data",{request_id:id});if(error)throw Error("Cloud deletion pending");return z.string().uuid().parse(data);},
  };
}
