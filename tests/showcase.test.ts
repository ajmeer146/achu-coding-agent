import {inspectDesign} from "../src/tools/design-review.js";
import {test} from "node:test";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {newShowcase,directSite,direction,hasUnprovidedYear,alignDirection} from "../src/tools/art-direction.js";
import {showcase,readable} from "../src/tools/showcase.js";
import {verifyPaint} from "../src/tools/paint-check.js";
import {inlinePreview} from "../src/tools/shop.js";
import {PRIMARY_MODEL} from "../src/router.js";

const industries="dance academy|dental clinic|photography studio|travel agency|hotel|luxury watches|shoe brand|animal shelter|wedding invitation|school|bakery|hospital|car detailing|law firm|education charity|music festival|library|museum|yoga studio|architecture studio|toy maker|solar company|pottery class|tailor|flower shop|ocean research lab|cleaning service|gym|cycling club|design conference".split("|");
for(const industry of industries)test("routing "+industry,()=>{
 assert.ok(newShowcase("Build a colorful website for a "+industry));
});
test("specific tasks go through full workflow",()=>{
 for(const task of ["Fix this website","Build website with booking","Create a React website","Design a website with login","make a website with checkout","Explain website design","Update a website","Create website using Vue"])assert.equal(newShowcase(task),false,task);
});
const fixture=direction.parse({brand:"Ink & Co",title:"Print with purpose",subject:"Print studio",intro:"Pick a print process for your edition.",type:"sans",layout:"arch",ink:"#111111",accent:"#ee4411",paper:"#eeefea",motif:"bloom",collection:"Processes",action:"Explore processes",storyTitle:"On paper",story:"Our studio pairs ink with recycled paper.",entries:["Letterpress","Offset","Screen"].map(name=>({name,summary:"Try "+name,detail:"Choose the paper weight."}))});
test("model validation and bounded fallback",async()=>{
 let attempts=0;
 const client={chat:{completions:{create:async()=>({choices:[{message:{content:JSON.stringify(++attempts===1?{...fixture,paper:"url(evil)"}:fixture)}}]})}}} as any;
 assert.deepEqual(await directSite(client,PRIMARY_MODEL,"Print website"),fixture);
 assert.equal(attempts,2);
 const event=alignDirection("Music festival website",{...fixture,collection:"Classes"});
 assert.deepEqual([event.collection,event.action,event.motif],["Programme","Explore Programme","sound"]);
 assert.equal(alignDirection("cycling club website",fixture).motif,"horizon");
 const dated={...fixture,title:"Design festival 2025"};
 assert.equal(hasUnprovidedYear(dated,"Build a festival website"),true);
 assert.equal(hasUnprovidedYear(dated,"Design festival 2025"),false);
 for(const motif of ["structure","sound","horizon"] as const){
  const files=showcase({...fixture,motif},true,false);
  assert.ok(Buffer.byteLength(inlinePreview(files))<18000);
  assert.doesNotMatch(files["index.html"],/NaN|undefined/);
 }
 assert.equal(direction.safeParse({...fixture,title:"<script>"}).success,false);
 assert.equal(readable("#ffffff","#ffffff"),"#000000");
 client.chat.completions.create=async()=>({choices:[{finish_reason:"content_filter"}]});
 await assert.rejects(()=>directSite(client,PRIMARY_MODEL,"Print website"),/declined/);
});
test("phone & desktop paint, primary action, details, contact download and blank-page rejection",async()=>{
 const browser=await chromium.launch({args:["--single-process","--no-zygote"]});
 try{
  const page=await browser.newPage();
  page.setDefaultTimeout(3500);
  let files:Record<string,string>={};
  await page.route("**/*",r=>{
    const f=new URL(r.request().url()).pathname.slice(1);
    return Object.hasOwn(files,f)?r.fulfill({body:files[f],contentType:f.endsWith(".js")?"text/javascript":f.endsWith(".css")?"text/css":"text/html"}):r.abort();
  });
  for(const layout of ["spread","poster","split","arch"] as const){
   for(const multi of [true,false]){
    files=showcase({...fixture,layout},multi,false);
    assert.ok(Buffer.byteLength(inlinePreview(files))<18000);
    for(const width of [320,375,768,1265,1366,1920]){
     await page.setViewportSize({width,height:780});
     await page.goto("https://fixture.invalid/index.html");
     if(width===375)await verifyPaint(page);
     assert.ok(await page.evaluate(()=>{
      return document.querySelector("header")!.getBoundingClientRect().bottom<=document.querySelector("main")!.getBoundingClientRect().top+1 && document.querySelector("main")!.getBoundingClientRect().bottom<=document.querySelector("footer")!.getBoundingClientRect().top+1 &&
        document.querySelector("main")!.getBoundingClientRect().width>=Math.min(innerWidth*.85,1350);
     }),layout+" page flow at "+width);
     if(layout==="spread"&&!multi&&width===1265){
      const bug=await page.addStyleTag({content:".spread:has(form){display:grid;grid-template-columns:1fr 1fr}"});
      assert.ok((await inspectDesign(page)).includes("pageFlow"));
      await bug.evaluate(el=>el.remove());
      assert.ok(!(await inspectDesign(page)).includes("pageFlow"));
     }
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
     await page.click(".action");await page.click("summary");await page.click("details[open] a");
     await page.fill("input","Anu");await page.fill("textarea","வணக்கம்");
     const dl=page.waitForEvent("download");await page.click("button[type=submit]");
     assert.equal((await dl).suggestedFilename(),"enquiry.txt");
    }
   }
  }
  await page.goto("about:blank");await assert.rejects(()=>verifyPaint(page),/Blank screenshot/);
 }finally{await browser.close()}
});

test("name-only directions preserve the supplied identity and reject invented names",async()=>{
 let attempts=0;
 const client={chat:{completions:{create:async()=>({choices:[{message:{content:JSON.stringify({...fixture,brandOnly:true,brand:++attempts===1?"Niva Studio":"Niva"})}}]})}}};
 const d=await directSite(client as never,PRIMARY_MODEL,"build niva landing page");
 assert.equal(d?.brand,"Niva");
 assert.equal(d?.title,"Niva");
 assert.doesNotMatch(JSON.stringify(d),/Print studio|Letterpress|Offset/);
 assert.equal(d?.collection,"Conversations");
});
