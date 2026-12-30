import {test} from "node:test";
import assert from "node:assert/strict";
import {requestedScope} from "../src/tools/site-intent.js";
import {generateVerificationTargetsFromTask} from "../src/browser/browser-verification.js";
import {studioArt} from "../src/tools/studio-art.js";
const marker="\n\nVerification suggestion within the requested scope only: ";
const hint="Lead with product photography, a clear purchase path and useful filters. Verify cart totals, quantity changes and empty state when requested.";
test("optional cart advice does not turn a studio into an online store",()=>{
 const prompt="Build a website for a ceramics studio called Clay Harbor";
 const scope=requestedScope(prompt+marker+hint);
 assert.equal(scope,prompt);
 assert.equal(requestedScope(prompt+marker+hint+" Additional requirements"),prompt+marker+hint+" Additional requirements");
 assert.ok(!generateVerificationTargetsFromTask(scope).some(t=>t.text==="cart"));
 const store="Create an online shop with cart and search";
 assert.ok(generateVerificationTargetsFromTask(requestedScope(store+marker+hint)).some(t=>t.text==="cart"));
 assert.equal(requestedScope(prompt+marker+"Add a cart"),prompt+marker+"Add a cart");
});
test("subject imagery chooses the appropriate scene",()=>{
 const draw=(topic:string)=>studioArt(topic,"#151515","#fffafa","#ee8844",2);
 assert.match(draw("ceramics")!,/glaze/);
 assert.match(draw("jazz festival")!,/rotate/);
 assert.equal(draw("travel"),undefined);
});