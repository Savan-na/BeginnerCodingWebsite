import { readFile,readdir } from "node:fs/promises";
import { join } from "node:path";
import { Buffer } from "node:buffer";
const allowed=new Set(["NEXT_PUBLIC_SUPABASE_URL","NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"]);
const serverOnly=new Set(["SUPABASE_SECRET_KEY"]);
let files=0;
async function scan(root,bundle=false){for(const entry of await readdir(root,{withFileTypes:true})){const path=join(root,entry.name);if(entry.isDirectory())await scan(path,bundle);else if(/\.(tsx?|m?js|json)$/.test(path)){
  const source=await readFile(path,"utf8");files++;
  if(/sb_secret_[a-zA-Z0-9_-]{20,}/.test(source))throw Error(`Private Supabase credential detected in ${path}`);
  for(const token of source.matchAll(/eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+/g)){try{const claims=JSON.parse(Buffer.from(token[0].split(".")[1],"base64url").toString());if(claims.role==="service_role")throw Error(`Private JWT in ${path}`);}catch(error){if(error.message.startsWith("Private JWT"))throw error;}}
  if(!bundle)for(const name of source.matchAll(/process\.env\.(NEXT_PUBLIC_[A-Z0-9_]+)/g))if(!allowed.has(name[1]))throw Error(`Unapproved public environment name in ${path}`);
  const trustedRoute=path.replaceAll("\\","/").endsWith("app/api/account/delete/route.ts");
  if(trustedRoute)for(const match of source.matchAll(/process\.env\.([A-Z0-9_]+)/g))if(!allowed.has(match[1])&&!serverOnly.has(match[1]))throw Error(`Unapproved server environment name in ${path}`);
  if(!bundle&&!trustedRoute&&/process\.env\.[A-Z0-9_]*(SERVICE_ROLE|JWT_SECRET|DATABASE_PASSWORD|SECRET_KEY)/.test(source))throw Error(`Private environment reference in ${path}`);
}}}
for(const root of ["app","features","lib","workers","content"])await scan(root);
await scan(".next/static",true);await scan("public/workers",true);
const example=await readFile(".env.example","utf8");if(example.split(/\r?\n/).filter(Boolean).some(line=>![...allowed,...serverOnly].includes(line.split("=")[0])||line.split("=").slice(1).join("=")!==""))throw Error("Environment example must contain names only");
console.log(`Client/source/worker secret audit passed: ${files} files; only two browser-safe public environment names.`);
