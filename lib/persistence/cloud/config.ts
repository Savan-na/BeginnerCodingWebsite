export interface BrowserCloudConfig {url:string;key:string}
export function cloudConfig(url:string|undefined,key:string|undefined):BrowserCloudConfig|null {
  if(!url||!key)return null;
  try{const parsed=new URL(url);if(parsed.protocol!=="https:"&&!((parsed.hostname==="127.0.0.1"||parsed.hostname==="localhost")&&parsed.protocol==="http:"))return null;
    if(!key.startsWith("sb_publishable_")) {const payload=JSON.parse(atob(key.split(".")[1]??""));if(payload.role!=="anon")return null;}
    return {url:parsed.origin,key};
  }catch{return null;}
}
