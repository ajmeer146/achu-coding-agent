import test from "node:test";
import assert from "node:assert/strict";
import {siteBriefText} from "../src/tools/site-intent.js";
import {shopBrief,composeShop} from "../src/tools/shop.js";
import {directSite} from "../src/tools/art-direction.js";
import {PRIMARY_MODEL} from "../src/router.js";
const request="build a protfolio fro ajmeer";
test("recover short website briefs without rewriting names or paths",()=>{
 for(const [task,normalized] of [[request,"build a portfolio for ajmeer"],["build websiter","build website"],["make my portfoilo for Nila","make my portfolio for Nila"],["create a website for Fro Labs","create a website for Fro Labs"],["edit protfolio/index.html","edit protfolio/index.html"],["edit portfolio fro John","edit portfolio fro John"]])assert.equal(siteBriefText(task),normalized);
 assert.equal(shopBrief("build a protfolio fro ajmeer with login"),null);
});
test("portfolio can render all pages after a single unavailable design call",async()=>{
 const brief=shopBrief(request)!;
 assert.equal(brief.brand,"Ajmeer");assert.equal(brief.kind,"portfolio");
 let calls=0;
 const client={chat:{completions:{create:async(_:unknown,o:any)=>{calls++;assert.equal(o.timeout,9500);throw Object.assign(new Error("timeout"),{name:"APIConnectionTimeoutError"})}}}} as any;
 const plan=await directSite(client,PRIMARY_MODEL,brief.text,true);
 assert.equal(plan,undefined);
 const files=await composeShop(client,PRIMARY_MODEL,brief,undefined,false,1,plan);
 assert.equal(calls,1);
 assert.match(files["index.html"],/<h1>Ajmeer<\/h1>/);
 assert.equal(Object.keys(files).filter(f=>f.endsWith(".html")).length,5);
 client.chat.completions.create=async()=>{throw Object.assign(new Error("cancel"),{name:"APIUserAbortError"})};
 await assert.rejects(()=>directSite(client,PRIMARY_MODEL,brief.text,true),/cancel/);
});
