export const VERSION = "formpath/1";
export const LIMIT = 24576;
export const addressPattern = /^0x[0-9a-fA-F]{40}$/;
export function sourceValid(url) {
  return /^https:\/\/raw\.githubusercontent\.com\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\/[0-9a-f]{40}\/[A-Za-z0-9_/-]+\.json$/.test(url) && !url.includes("..") && url.length <= 400;
}
export function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k])).join(",") + "}";
  return JSON.stringify(value);
}
export function hex(buffer) { return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,"0")).join(""); }
export async function hashBytes(bytes) { return hex(await crypto.subtle.digest("SHA-256",bytes)); }
export async function inspectBytes(bytes) {
  if (!bytes.length || bytes.length > LIMIT) throw Error("Package must be 1–24,576 UTF-8 bytes.");
  const text = new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  const data = JSON.parse(text);
  if (data.version !== VERSION || !Array.isArray(data.fields) || !Array.isArray(data.nodes) || !data.policy?.text) throw Error("Expected a FormPath v1 evidence package.");
  return {data,text,sha256:await hashBytes(bytes),byteLength:bytes.length};
}
export async function retrieve(url) {
  if(!sourceValid(url)) throw Error("Use a raw GitHub JSON URL pinned to a full 40-character commit.");
  const response = await fetch(url,{redirect:"error",credentials:"omit",referrerPolicy:"no-referrer"});
  if(!response.ok) throw Error("Evidence fetch failed: HTTP "+response.status);
  const reader=response.body.getReader(); const chunks=[]; let length=0;
  while(true) {
    const {value,done}=await reader.read(); if(done)break;
    length+=value.length; if(length>LIMIT){await reader.cancel();throw Error("Package exceeds 24 KiB.");}
    chunks.push(value);
  }
  const bytes=new Uint8Array(length);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length;}
  return inspectBytes(bytes);
}
export function toJSON(value) { return JSON.stringify(value,(_,v)=>typeof v==="bigint"?v.toString():v,2); }
export function asObject(value) { return typeof value==="string"?JSON.parse(value):value; }
export function short(value) { return value?value.slice(0,8)+"…"+value.slice(-6):""; }
