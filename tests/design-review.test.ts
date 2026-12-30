import {test} from "node:test";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {reviewDesign,inspectDesign} from "../src/tools/design-review.js";
import {renderPanel} from "../src/tools/interface-pages.js";
import {clubDirection} from "../src/tools/art-direction.js";
import {showcase} from "../src/tools/showcase.js";
import {inlinePreview,shopBrief,composeShop} from "../src/tools/shop.js";
test("trial corrections must pass every breakpoint before persisting",async()=>{
 const b=await chromium.launch();
 try{
 const p=await b.newPage();
 await p.setContent("<style>main{width:810px}p{font-size:9px}</style><main><p>Tiny</p><button>Go</button></main>");
 let patch="";
 await reviewDesign(p,async css=>{patch=css});
 assert.match(patch,/min-height/);
 await p.addStyleTag({content:patch});
 assert.deepEqual(await inspectDesign(p),[]);
 await p.setContent("<main style='background:white;color:#ddd'><p>Hidden copy</p><button>Go</button></main>");
 await assert.rejects(reviewDesign(p,async()=>assert.fail("unsafe repair")),/lowContrast/);
 assert.equal(p.viewportSize()?.width,1280);
 }finally{await b.close()}
});
test("generated responsive designs remain usable",async()=>{
 const b=await chromium.launch();
 try{
 const p=await b.newPage();
 const d=clubDirection("Build a website for a swimming club")!;
 const cases=[renderPanel("login",false),renderPanel("logs",true),...(["arch","poster","split","spread"] as const).map(layout=>showcase({...d,layout},true,false))];
 for(const task of ["build landing page for rafa mandhi","Design my portfolio my name is ajmeer"])
 for(const edition of [0,1,2])cases.push(await composeShop({} as any,"fixture",shopBrief(task)!,undefined,false,edition) as any);
 for(const files of cases){
 await p.setContent(inlinePreview(files));
 let patch="";
 await reviewDesign(p,async css=>{patch=css});
 if(patch)await p.addStyleTag({content:patch});
 assert.deepEqual(await inspectDesign(p),[]);
 }
 }finally{await b.close()}
});
test("preserve explicit brand when a model invents a different name",async()=>{
 const d=clubDirection("Create a website for a swim club")!;
 const client={chat:{completions:{create:async()=>({choices:[{message:{content:JSON.stringify(d)}}]})}}} as any;
 const {directSite}=await import("../src/tools/art-direction.js");
 assert.equal((await directSite(client,"fixture","Build a swimming club website called Blue Tide"))?.brand,"Blue Tide");
});

test("unrelated direction cannot replace restaurant content",async()=>{
 const wrong=clubDirection("Build a website for a swimming club")!;
 const brief=shopBrief("build landing page for rafa mandhi")!;
 const files=await composeShop({} as any,"fixture",brief,undefined,false,0,wrong);
 assert.match(files["index.html"],/Fragrant rice/);
 assert.doesNotMatch(files["index.html"],/swimming/i);
 const wellness=await composeShop({} as any,"fixture",brief,undefined,false,0,{...wrong,title:"Mandhi: The Art of Natural Wellness"});
 assert.match(wellness["index.html"],/Fragrant rice/);
 const valid={...wrong,title:"Basmati and lamb",intro:"Share a platter of slow-cooked rice."};
 const next=await composeShop({} as any,"fixture",brief,undefined,false,0,valid);
 assert.match(next["index.html"],/Basmati and lamb/);
});
