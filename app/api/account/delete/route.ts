import {createClient} from "@supabase/supabase-js";

export const runtime="nodejs";
export async function POST(request:Request){
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,secret=process.env.SUPABASE_SECRET_KEY;
  if(!url||!secret)return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});
  const authorization=request.headers.get("authorization")??"";
  const token=/^Bearer (\S+)$/.exec(authorization)?.[1];
  if(!token)return new Response(null,{status:401,headers:{"Cache-Control":"no-store"}});
  try{
    const client=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.any([...(init?.signal?[init.signal]:[]),AbortSignal.timeout(12000)])})}});
    const {data,error}=await client.auth.getUser(token);
    if(error||!data.user)return new Response(null,{status:401,headers:{"Cache-Control":"no-store"}});
    const removed=await client.auth.admin.deleteUser(data.user.id);
    if(removed.error)return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});
    return new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
  }catch{return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});}
}
