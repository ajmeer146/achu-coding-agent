import {test} from "node:test";
import assert from "node:assert/strict";
import {callModel, runVisualQualityChecks, websiteModel} from "../src/agent.js";
import {PRIMARY_MODEL,FALLBACK_MODEL} from "../src/router.js";
import {isWebsiteQualityTask} from "../src/quality/website-design-guide.js";

test("website routing distinguishes quick UI work and multi-page builds",()=>{
  assert.ok(isWebsiteQualityTask("website ready pannu"));
  assert.ok(isWebsiteQualityTask("இணையதளம் உருவாக்கு"));
  assert.equal(websiteModel("create portfolio"),FALLBACK_MODEL);
  assert.equal(websiteModel("multi-page store with checkout"),"z-ai/glm-5.3-flash");
});
test("partial tool output is discarded before a single fallback", async()=>{
  const models:string[]=[];
  const client={chat:{completions:{create:async({model}:{model:string})=>{
    models.push(model);
    if(models.length===1) return {choices:[{finish_reason:"length",message:{content:"truncated"}}]};
    return {choices:[{message:{content:"ok"}}]};
  }}}};
  assert.equal((await callModel(client as any,FALLBACK_MODEL,[])).content,"ok");
  assert.deepEqual(models,[FALLBACK_MODEL,PRIMARY_MODEL]);
});
test("no retry for user cancellation or filtering",async()=>{
  for(const type of ["cancel","content_filter"]){
    let calls=0;
    const client={chat:{completions:{create:async()=>{
      calls++;
      if(type==="cancel") throw Object.assign(new Error("Cancelled"),{name:"CancelledError"});
      return {choices:[{finish_reason:type,message:{content:"blocked"}}]};
    }}}};
    await assert.rejects(callModel(client as any, PRIMARY_MODEL, []));
    assert.equal(calls,1);
  }
});
test("desktop alone cannot certify responsive layout",async()=>{
  const session={navigate:async()=>({success:true}),setViewport:async()=>{},
    analyzeLayout:async({width}:{width:number})=>({success:width>=1200,analysis:{defects:[]}})};
  assert.equal(await runVisualQualityChecks(session as any,"http://localhost"),null);
});
