import {test} from "node:test";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {draftReady,panelIntent,renderPanel} from "../src/tools/interface-pages.js";
import {recoverSiteFile} from "../src/tools/recover-site-file.js";

test("standalone intent preserves custom requirements",()=>{
 assert.equal(panelIntent("build a premimum log page"),"logs");
 assert.equal(panelIntent("build a premium login page"),"login");
 for(const s of ["update my log page","build a login page with Google OAuth","Build a pet store"])assert.equal(panelIntent(s),undefined);
});
test("require linked assets before preview",()=>{
 const f=renderPanel("logs",false);
 assert.ok(!draftReady(f["index.html"],"",""));
 assert.ok(!draftReady(f["index.html"],f["styles.css"],""));
 assert.ok(draftReady(f["index.html"],f["styles.css"],f["script.js"]));
});
test("bounded file recovery excludes provider denials and incomplete responses",async()=>{
 let count=0;
 const client={chat:{completions:{create:async()=>({choices:[{finish_reason:++count===1?"stop":"length",message:{content:"body{margin:0}"}}]})}}} as any;
 const recover=(err:string)=>recoverSiteFile(client,"model","styles.css","site",renderPanel("logs",false)["index.html"],new Error(err));
 await assert.rejects(recover("quota"));
 assert.equal(await recover("timed out"),"body{margin:0}");
 await assert.rejects(recover("timeout"));
 assert.equal(count,2);
});
for(const mode of ["logs","login"] as const)test(mode+" mobile and desktop interactions",async()=>{
 const b=await chromium.launch();
 try{
 const files:Record<string,string>=renderPanel(mode,false);
 const p=await b.newPage();p.setDefaultTimeout(4000);
 await p.route("**/*",r=>{const f=new URL(r.request().url()).pathname.slice(1);return Object.hasOwn(files,f)?r.fulfill({body:files[f],contentType:f.endsWith(".css")?"text/css":f.endsWith(".js")?"text/javascript":"text/html"}):r.abort()});
 for(const width of [320,375,1280]){
 await p.setViewportSize({width,height:810});await p.goto("https://fixture.invalid/index.html");
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(mode==="logs"){
 await p.click("#sample");await p.selectOption("select","Warning");
 assert.equal(await p.locator("li").count(),1);
 await p.fill("input","missing");assert.equal(await p.locator("li").count(),0);
 await p.fill("input","sample");
 const [file]=await Promise.all([p.waitForEvent("download"),p.click("#export")]);
 assert.equal(file.suggestedFilename(),"session.json");
 await p.click("#clear");assert.equal(await p.locator("li").count(),0);
 }else{
 await p.fill("input[type=email]","demo@example.org");await p.fill("input[type=password]","DemoFixture123");
 await p.click("button.primary");assert.match(await p.innerText("output"),/validated/);
 }
 }
 }finally{await b.close()}
});
import {clubDirection, directSite} from "../src/tools/art-direction.js";
test("offline club briefs preserve the subject and explicit requirements",async()=>{
 const client={chat:{completions:{create:async()=>{throw Error("timeout")}}}} as any;
 const plan=await directSite(client,"test","Build a vibrant website for a kayaking club called Tidal");
 assert.equal(plan?.brand,"Tidal");
 assert.equal(plan?.motif,"horizon");
 assert.equal(clubDirection("Create a website for a photography club")?.layout,"poster");
 assert.equal(clubDirection("Create a website for a photography club with member accounts"),undefined);
});
