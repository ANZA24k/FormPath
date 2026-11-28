import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {canonical, sourceValid, inspectBytes, hashBytes} from "../src/evidence.js";
test("requires exact commit-pinned HTTPS raw GitHub URL",()=>{
  const url="https://raw.githubusercontent.com/ANZA24k/FormPath/"+"a".repeat(40)+"/fixtures/compliant.json";
  assert.equal(sourceValid(url),true);
  for(const bad of [url+"?query=1",url.replace("a".repeat(40),"main"),url.replace("https:","http:"),url.replace("/fixtures/","/../")])assert.equal(sourceValid(bad),false);
});
test("raw-byte checksum is not normalized JSON checksum",async()=>{
  const raw=await readFile(new URL("../fixtures/compliant.json",import.meta.url));
  const data=await inspectBytes(raw);
  assert.equal(data.byteLength,raw.length);
  assert.equal(data.data.version,"formpath/1");
  const compact=new TextEncoder().encode(JSON.stringify(data.data));
  assert.notEqual(await hashBytes(compact),data.sha256);
});
test("reject oversize, empty and invalid UTF-8",async()=>{
  await assert.rejects(()=>inspectBytes(new Uint8Array(24577)));
  await assert.rejects(()=>inspectBytes(new Uint8Array()));
  await assert.rejects(()=>inspectBytes(new Uint8Array([0xff])));
});
test("canonical key order stable",()=>assert.equal(canonical({z:1,a:[{d:2,b:1}]}),'{"a":[{"b":1,"d":2}],"z":1}'));
test("published fixture copies match",async()=>{
  for(const name of ["compliant","inconsistent","hidden-required"]){
    assert.deepEqual(await readFile(new URL("../fixtures/"+name+".json",import.meta.url)),await readFile(new URL("../public/fixtures/"+name+".json",import.meta.url)));
  }
});
