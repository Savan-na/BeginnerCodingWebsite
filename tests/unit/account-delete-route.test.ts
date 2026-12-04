import {afterEach,beforeEach,expect,it,vi} from "vitest";
const getUser=vi.fn(),deleteUser=vi.fn();
vi.mock("@supabase/supabase-js",()=>({createClient:()=>({auth:{getUser,admin:{deleteUser}}})}));
import {POST} from "../../app/api/account/delete/route";

const owner="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
beforeEach(()=>{vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://fixture.supabase.co");vi.stubEnv("SUPABASE_SECRET_KEY","server-only-fixture");getUser.mockReset();deleteUser.mockReset();});
afterEach(()=>vi.unstubAllEnvs());
const request=(token?:string)=>new Request("https://site.example/api/account/delete",{method:"POST",headers:token?{Authorization:`Bearer ${token}`}:{}});
it("rejects missing configuration and bearer token without an admin operation",async()=>{
  vi.stubEnv("SUPABASE_SECRET_KEY","");expect((await POST(request("user-token"))).status).toBe(503);
  vi.stubEnv("SUPABASE_SECRET_KEY","server-only-fixture");expect((await POST(request())).status).toBe(401);
  expect(getUser).not.toHaveBeenCalled();expect(deleteUser).not.toHaveBeenCalled();
});
it("deletes only the user verified by Supabase Auth, never a caller-provided identity",async()=>{
  getUser.mockResolvedValue({data:{user:{id:owner}},error:null});deleteUser.mockResolvedValue({error:null});
  const result=await POST(new Request("https://site.example/api/account/delete?user_id=somebody-else",{method:"POST",headers:{Authorization:"Bearer user-token"}}));
  expect(result.status).toBe(204);expect(getUser).toHaveBeenCalledWith("user-token");expect(deleteUser).toHaveBeenCalledExactlyOnceWith(owner);
});
it("does not delete when Auth rejects the token or the admin operation fails",async()=>{
  getUser.mockResolvedValueOnce({data:{user:null},error:Error("invalid")}).mockResolvedValueOnce({data:{user:{id:owner}},error:null});
  expect((await POST(request("bad"))).status).toBe(401);expect(deleteUser).not.toHaveBeenCalled();
  deleteUser.mockResolvedValue({error:Error("unavailable")});expect((await POST(request("valid"))).status).toBe(503);
});
