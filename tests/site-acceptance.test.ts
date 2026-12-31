import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {chromium} from "playwright";
import {catalogContext} from "../src/tools/editorial.js";
import {directSite,direction,redactUnsupportedDetails} from "../src/tools/art-direction.js";
import {showcase} from "../src/tools/showcase.js";
import {compositionCSS,emblem} from "../src/tools/composition.js";
import {critique,evaluateVerdict} from "../src/tools/render-critic.js";
import {acceptRenderedSite,restyle} from "../src/tools/site-acceptance.js";
import {exerciseSite} from "../src/tools/site-flow.js";
import {composeShop,shopBrief} from "../src/tools/shop.js";
import {studioArt} from "../src/tools/studio-art.js";
import {renderPanel} from "../src/tools/interface-pages.js";

const plan=direction.parse({brand:"Harbor",subject:"Paddling",title:"Meet on the water",intro:"Compare two routes on the coast.",type:"sans",layout:"split",ink:"#132039",paper:"#eefffb",accent:"#e96144",motif:"horizon",collection:"Routes",action:"Explore routes",storyTitle:"On the coast",story:"Compare your preferred distance with the group.",entries:["Cove","Beach","Island"].map(name=>({name,summary:"Visit the "+name,detail:"Check the tide before departure."})),
 composition:{order:["first","story","collection","second"],width:52,art:"left",columns:2,spacing:54,drawing:["M10 20L90 20L50 70Z","M30 30L70 30L50 50Z"],components:["guide","faq"].map(kind=>({kind,title:"Route "+kind,items:[{label:"Near",body:"Paddle along the beach"},{label:"Far",body:"Visit the island"}]}))}});
test("an explicit trade wins over brand-only classification and unrelated copy cannot pass",async()=>{
 const {PRIMARY_MODEL}=await import("../src/router.js");
 let attempts=0;
 const client={chat:{completions:{create:async()=>({choices:[{message:{content:JSON.stringify({
   ...plan,brandOnly:true,brand:"Harbor",title:++attempts===1?"Work better":"On the river",subject:"Brand introduction",
   intro:attempts===1?"Browse desks":"Join a paddling group"
 })}}]})}}};
 const d=await directSite(client as never,PRIMARY_MODEL,"Build a landing page for a paddling club called Harbor with FAQ");
 assert.equal(attempts,2);
 assert.equal(d?.brand,"Harbor");
 assert.equal(d?.subject,"paddling club");
 assert.equal(d?.collection,"Routes");
 assert.equal(d?.composition?.components[1].kind,"faq");
});

test("dynamic ordering, custom geometry and safe illustration paths",()=>{
 const files=showcase(plan,false,false);
 const home=files["index.html"];
 assert.ok(home.includes("emblem"));
 assert.ok(home.indexOf("Route guide")<home.indexOf("On the coast"));
 assert.ok(home.indexOf("On the coast")<home.indexOf('id="list"'));
 assert.ok(home.indexOf('id="list"')<home.indexOf("Route faq"));
 assert.match(files["styles.css"],/minmax\(0,52fr\)/);
 assert.equal(emblem(["M1 2L4 6Z","M1 1L2 3Z<script>"]),"");
 assert.equal(emblem(["M1 2L4 6Z","M1 1L2 301Z"]),"");
});
test("review rejects mismatched evidence, missing scores and repeated defects",async()=>{
 assert.throws(()=>evaluateVerdict({visible:"other site",issue:"pass",score:5},"Harbor"));
 assert.throws(()=>evaluateVerdict({visible:"Harbor",issue:"pass"},"Harbor"));
 let n=0;
 await assert.rejects(()=>critique("test",async()=>({image:"pixels",text:"Harbor"}),async()=>({visible:"Harbor",score:3,issue:"pass"}),async()=>{n++}),/did not pass/);
 assert.equal(n,1);
 await assert.rejects(()=>critique("test",async()=>({image:"pixels",text:"Harbor"}),async()=>{throw Error("offline")},async()=>{n++}),/offline/);
 assert.equal(n,1);
});
test("generated sites run real actions and a rejected render must be captured again",async()=>{
 let files=showcase(plan,true,false);
 const server=createServer((req,res)=>{
  const f=req.url==="/"?"index.html":req.url!.slice(1);
  if(!Object.hasOwn(files,f)){res.writeHead(404);res.end();return}
  res.setHeader("content-type",f.endsWith("css")?"text/css":f.endsWith("js")?"text/javascript":"text/html");
  res.setHeader("cache-control","no-store");res.end(files[f]);
 });
 await new Promise<void>(resolve=>server.listen(0,"127.0.0.1",resolve));
 const addr=server.address() as {port:number};
 const home="http://127.0.0.1:"+addr.port+"/";
 const browser=await chromium.launch({args:["--single-process","--no-zygote"]});
 try{
  const page=await (await browser.newContext()).newPage();
  let calls=0,first="";
  assert.ok(await acceptRenderedSite(page,home,{kind:"showcase",brief:"Paddling",multi:true,progress:()=>{},
   judge:async image=>{
    assert.match(image,/^\/9j\//);assert.notEqual(image,first);first=image;
    return ++calls===1?{issue:"layout",score:2,visible:"Harbor"}:{issue:"pass",score:4,visible:"Harbor"};
   },repair:async reason=>{files["styles.css"]+=restyle(reason)}
  }));
  assert.equal(calls,2);
  const cleanCSS=files["styles.css"];
  files["styles.css"]+="\n@media(min-width:1000px){body#top main .hero h1{font-size:144px;line-height:.52}}";
  let corrections=0,judgments=0;
  assert.ok(await acceptRenderedSite(page,home,{kind:"showcase",brief:"Paddling",multi:true,progress:()=>{},
   judge:async()=>{judgments++;return {issue:"pass",score:5,visible:"Harbor"}},
   repair:async reason=>{
    assert.equal(reason,"layout");corrections++;
    files["styles.css"]=cleanCSS+restyle(reason);
   }
  }));
  assert.equal(corrections,1);
  assert.equal(judgments,2);
  for(const kind of ["login","logs"] as const){
   files=renderPanel(kind,false);await exerciseSite(page,home,"panel",false);
  }
  for(const prompt of ["build a coffee website","build a restaurant landing page","build a portfolio website"]){
   const shop=shopBrief(prompt)!;
   files=await composeShop({chat:{completions:{create:async()=>{throw Error("offline")}}}} as never,"offline",shop);
   await exerciseSite(page,home,"catalog",shop.multi);
  }
  const restaurant=shopBrief("build landing page for rafa mandhi")!;
  files=await composeShop({} as never,"fixture",restaurant,undefined,false,0);
  files["styles.css"]+=compositionCSS(plan.composition!,plan.accent,plan.ink,false);
  await page.setViewportSize({width:1280,height:800});
  await page.goto(home);
  const widths=await page.locator("main>div,main>figure").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));
  assert.equal(widths.length,2);
  assert.ok(widths.every(w=>w>450));
  files=showcase(plan,false,false);
  files["index.html"]=files["index.html"].replace('href="#list"','href="#gone"');
  await assert.rejects(()=>exerciseSite(page,home,"showcase",false));
 }finally{await browser.close();server.close()}
});

test("unprovided claims are stripped from section text while supplied timings survive",()=>{
 const d=structuredClone(plan);
 d.intro="In the north district. Meet at our north side studio. Pick a route.";
 d.composition!.components[0].items[0].body="Arrive in 20 minutes. We provide gear.";
 redactUnsupportedDetails(d,"Allow 20 minutes.");
 assert.equal(d.intro,"Pick a route.");
 d.intro="A paddling club in the north offering group trips.";
 d.story="We notify you of changes. Explore our routes.";
 redactUnsupportedDetails(d,"A club called Harbor North. Allow 20 minutes.");
 assert.equal(d.intro,"A paddling club offering group trips.");
 assert.equal(d.story,"Explore our routes.");
 assert.ok(studioArt("mountain hiking club","#123","#fff","#abc",4)?.includes("<circle"));
 assert.equal(d.composition!.components[0].items[0].body,"Arrive in 20 minutes.");
});

test("food builds emit a complete illustrated draft inside the cloud metadata budget",async()=>{
 const brief=shopBrief("build landing page for rafa mandhi")!;
 for(const edition of [0,1,2]){
   let draft="";
   await composeShop({} as never,"offline",brief,html=>{draft=html},false,edition);
   assert.match(draft,/<style>[\s\S]+<\/style>/);
   assert.match(draft,/<svg[\s\S]+<\/svg>/);
   assert.match(draft,/<\/html>/);
   assert.doesNotMatch(draft,/<script/i);
   assert.ok(Buffer.byteLength(draft)<=18000);
 }
});

test("catalog planner designs around existing selectable entries without duplicating them",async()=>{
 const brief=shopBrief("build landing page for rafa mandhi")!;
 const context=catalogContext(brief)!;
 let request="";
 const client={chat:{completions:{create:async (input:any)=>{
  request=input.messages[1].content;
  const data={...plan,brand:"other",title:"Rice and slow-cooked lamb",entries:undefined};
  return {choices:[{message:{content:JSON.stringify(data)}}]};
 }}}};
 const d=await directSite(client as never,"fixture",brief.text,true,context);
 assert.match(request,/Chicken mandi/);
 assert.equal(d?.brand,brief.brand);
 assert.equal(d?.entries.length,3);
 assert.equal(d?.composition?.components.length,2);
 assert.equal(d?.title,"Rice and slow-cooked lamb");
});

test("missing components only use the remaining backup call and invalid optional geometry can't erase them",async()=>{
 const requests:any[]=[];
 const client={chat:{completions:{create:async (input:any)=>{
  requests.push(input);
  const data=requests.length===1?{...plan,composition:undefined}:
   {composition:{...plan.composition,order:["invalid"],width:-1,columns:10,spacing:null}};
  return {choices:[{message:{content:JSON.stringify(data)}}]};
 }}}};
 const {PRIMARY_MODEL}=await import("../src/router.js");
 const d=await directSite(client as never,PRIMARY_MODEL,"Build a multi-page paddling website with FAQs and an interactive guide");
 assert.equal(requests.length,2);
 assert.match(requests[1].messages[0].content,/just the JSON object/);
 assert.equal(d?.title,plan.title);
 assert.deepEqual(d?.composition?.components.map(c=>c.kind),["guide","faq"]);
 assert.equal(d?.composition?.width,48);
 assert.equal(d?.composition?.columns,2);
});

test("a partial multi-page brief can use its validated entries for FAQs after backup exhaustion",async()=>{
 const {PRIMARY_MODEL}=await import("../src/router.js");
 const client={chat:{completions:{create:async()=>({choices:[{message:{content:JSON.stringify({
   ...plan,composition:undefined,collection:{title:"Routes"}
 })}}]})}}};
 const d=await directSite(client as never,PRIMARY_MODEL,"Create a multi-page paddling site with FAQ and steps");
 assert.equal(d?.collection,"Routes");
 assert.deepEqual(d?.composition?.components.map(c=>c.kind),["faq","steps"]);
 const html=showcase(d!,true,false)["index.html"];
 assert.match(html,/What should I know about Cove/);
 assert.match(html,/Check the tide before departure/);
 assert.match(html,/Start with Cove or Beach/);
 assert.equal(await directSite(client as never,PRIMARY_MODEL,"Create a site with manufacturing process steps"),undefined);
});
