import assert from "node:assert/strict";
import { test } from "node:test";
import { timingSafeEqual } from "node:crypto";
import { dispatch } from "../cloud/dispatch.mjs";

// Workers exposes this on SubtleCrypto. Node exposes the same comparison in node:crypto.
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = timingSafeEqual;
const secret = "a".repeat(64);
const id = "run_rw_" + "d".repeat(40);
function request(op, builds, key=secret, body={id}) {
  return dispatch(new Request("https://scheduler.invalid/"+op,{
    method:"POST", headers:{"x-achu-workflow":key}, body:JSON.stringify(body)
  }), {BUILDS:builds, ACHU_WORKFLOW_SECRET:secret, APP_ORIGIN:"https://app.invalid"});
}
test("no workflow access with absent, malformed or incorrect credentials",async()=>{
  for(const key of ["","b".repeat(64),"q".repeat(64)]) {
    const res=await request("health",{},key);
    assert.equal(res.status,401);
  }
});
test("workflow metadata holds only the opaque job id",async()=>{
  let input;
  const res=await request("start",{createBatch:async payload=>{
    input=payload;return {created:[{id}],errors:[]};
  }},secret,{id,task:"private",files:["private"]});
  assert.equal(res.status,200);
  assert.deepEqual(input,{instances:[{id,params:{id}}]});
  assert.deepEqual(await res.json(),{id});
});
test("invalid ids never start a workflow",async()=>{
  assert.equal((await request("start",{},secret,{id:"../path"})).status,400);
});
test("duplicate delivery is idempotent, provider errors are rejected",async()=>{
  for(const [code,status] of [[10405,200],[10002,503],[10415,503]]) {
    const res=await request("start",{createBatch:async()=>({errors:[{code}],created:[]})});
    assert.equal(res.status,status);
  }
});
test("a settled event targets only the running job",async()=>{
  const events=[];
  const res=await request("settled",{get:async k=>({sendEvent:async event=>events.push([k,event])})});
  assert.equal(res.status,200);
  assert.deepEqual(events,[[id,{type:"settled",payload:{done:true}}]]);
});
test("unreachable workflow does not return service details",async()=>{
  const res=await request("start",{createBatch:async()=>{throw Error("private failure")}});
  assert.equal(res.status,503);
  assert.equal(await res.text(),"");
});
