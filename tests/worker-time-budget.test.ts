import {test} from "node:test";
import assert from "node:assert/strict";
import {callModel} from "../src/agent.js";
import {PRIMARY_MODEL,FALLBACK_MODEL} from "../src/router.js";

for (const model of [PRIMARY_MODEL,FALLBACK_MODEL]) {
  test("preserve file write budget and bound timeout failover from "+model, async()=>{
    const requests:{model:string,timeout:number}[]=[];
    const client={chat:{completions:{create:async(input:{model:string},opts:{timeout:number})=>{
      requests.push({model:input.model,timeout:opts.timeout});
      throw Object.assign(new Error("request timeout"),{code:"TIMEOUT"});
    }}}};
    await assert.rejects(callModel(client as any,model,[],true));
    assert.equal(requests.length,2);
    assert.notEqual(requests[0].model, requests[1].model);
    assert.ok(requests[0].timeout>0);
    assert.equal(requests[0].timeout,requests[1].timeout);
  });
}
