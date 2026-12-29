import {test} from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {chromium} from "playwright";
import {composeShop,shopBrief} from "../src/tools/shop.js";

test("downloadable shop saves private enquiries and serves local photos", {timeout:30000},async t=>{
 const root=await mkdtemp(join(tmpdir(),"shop-check-"));

 const files=await composeShop({chat:{completions:{create:async()=>{throw Error("offline")}}}} as any,"fixture",shopBrief("Build a coffee shop website")!,undefined,true);
 for(const [key,value] of Object.entries(files))await writeFile(join(root,key),value);
 const browser=await chromium.launch();
 t.after(()=>browser.close());
 const page=await browser.newPage();
 const image=await page.evaluate(()=>document.createElement("canvas").toDataURL("image/webp").split(",")[1]);
 await writeFile(join(root,"cover.webp"),Buffer.from(image,"base64"));
 const child=spawn(process.execPath,[join(root,"enquiries.mjs")],{cwd:tmpdir(),env:{...process.env,HOME:root,USERPROFILE:root}});
 t.after(async()=>{if(child.exitCode===null){const done=once(child,"close");child.kill();await done}await rm(root,{recursive:true,force:true,maxRetries:3})});
 const [line]=await once(child.stdout,"data");
 const [,base,inbox]=String(line).trim().match(/^Open (http:\/\/127\.0\.0\.1:\d+) .* inbox (.+)$/)!;
 assert.ok(inbox.startsWith(root));
 await page.goto(base);
 assert.equal(await page.locator(".photo img").evaluate(el=>(el as HTMLImageElement).naturalWidth),300);
 for(const path of ["/enquiries.mjs","/messages.jsonl"])assert.equal((await fetch(base+path)).status,404);
 for(const [origin,status] of [["https://example.org",403],[base,422]] as const){
   assert.equal((await fetch(base+"/api/enquiries",{method:"POST",headers:{origin,"content-type":"application/json"},body:"{}"})).status,status);
 }
 await page.getByText("Contact",{exact:true}).click();
 await page.fill('[name=person]',"Test");
 await page.fill('[name=message]',"Vanakkam");
 await page.getByText("Send enquiry").click();
 await page.getByText("Enquiry saved.").waitFor({timeout:3000});
 assert.equal(JSON.parse(await readFile(join(inbox,"messages.jsonl"),"utf8")).message,"Vanakkam");
});
