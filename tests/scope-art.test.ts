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
import {clubDirection,alignDirection} from "../src/tools/art-direction.js";
test("brief-aware defaults avoid identical compositions and repeated labels",()=>{
 const plan={...clubDirection("Create a website for a cycling club")!,collection:"Sets of sets",action:"Explore sets of sets"};
 const music=alignDirection("Jazz festival called Blue Hour",plan);
 const clay=alignDirection("Ceramics studio called Clay Harbor",{...plan,collection:"Studios"});
 assert.equal(music.collection,"Programme");
 assert.equal(music.action,"Explore Programme");
 assert.equal(clay.collection,"Collection");
 assert.notEqual(music.layout,clay.layout);
 assert.notEqual(music.paper,clay.paper);
 const custom=alignDirection("Jazz festival with a red serif theme",plan);
 assert.equal(custom.paper,plan.paper);
 assert.equal(custom.layout,plan.layout);
});

import {ungroundedClaim,directSite} from "../src/tools/art-direction.js";
test("product claims need evidence and the next valid direction wins",async()=>{
 const clean=clubDirection("Build a website for a ceramics club")!;
 const invalid={...clean,entries:clean.entries.map(e=>({...e,summary:"Wheel-thrown and dishwasher safe"}))};
 assert.ok(ungroundedClaim(invalid,"Ceramics"));
 assert.ok(!ungroundedClaim(invalid,"Dishwasher-safe pottery"));
 assert.ok(ungroundedClaim(invalid,"Not dishwasher safe"));
 let calls=0;
 const client={chat:{completions:{create:async()=>({choices:[{message:{content:JSON.stringify(++calls===1?invalid:clean)}}]})}}} as any;
 const {PRIMARY_MODEL}=await import("../src/router.js");
 const d=await directSite(client,PRIMARY_MODEL,"Create a website for a ceramics studio");
 assert.equal(calls,2);
 assert.deepEqual(d?.entries,clean.entries);
});

import {showcase} from "../src/tools/showcase.js";
test("unconfirmed programme descriptions are marked on both entry points",()=>{
 const plan=clubDirection("Build a website for a jazz club")!;
 const files=showcase(plan,true,false,"Build a jazz festival website");
 for(const page of ["index.html","menu.html"])assert.match(files[page],/Sample events only/);
 assert.doesNotMatch(showcase(plan,false,false,"Ceramics studio")["index.html"],/Sample events only/);
});
