import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import type { BrowserCloudConfig } from "./config";
import type { IdentityPort } from "./identity";
import { cloudRecordSchema, type CloudIdentity, type LearningCloudStore } from "../../contracts/cloud";
const identity=(user:User):CloudIdentity=>({id:user.id,anonymous:user.is_anonymous===true});
export function createBrowserSupabase(config:BrowserCloudConfig){return createClient(config.url,config.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.any([...(init?.signal?[init.signal]:[]),AbortSignal.timeout(12000)])})}});}
export function authPort(client:SupabaseClient):IdentityPort {
  return {
    current:async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;if(!data.session)return null;const verified=await client.auth.getUser();if(verified.error||!verified.data.user)throw Error("Session unavailable");return identity(verified.data.user);},
    anonymous:async()=>{const {data,error}=await client.auth.signInAnonymously();if(error||!data.user)throw Error("Guest sign-in unavailable");return identity(data.user);},
    linkEmail:async(email)=>{const {error}=await client.auth.updateUser({email});if(error)throw Error("Account linking unavailable");},
    verifyEmail:async(email,token)=>{const {data,error}=await client.auth.verifyOtp({email,token,type:"email_change"});if(error||!data.user)throw Error("Verification unavailable");return identity(data.user);},
    signInEmail:async(email)=>{const {error}=await client.auth.signInWithOtp({email,options:{shouldCreateUser:false}});if(error)throw Error("Account recovery unavailable");},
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
