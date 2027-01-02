import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {chromium} from "playwright";
import {directSite,direction,redactUnsupportedDetails} from "../src/tools/art-direction.js";
import {siteSkills,simpleIdentity} from "../src/tools/site-skills.js";
import {composeShop,shopBrief,inlinePreview} from "../src/tools/shop.js";
import {composeSections,composition} from "../src/tools/composition.js";
import {showcase} from "../src/tools/showcase.js";
import {capturePair,hasLayoutFault} from "../src/tools/render-critic.js";
import {exerciseSite,checkLocalContent} from "../src/tools/site-flow.js";
import {catalogDirection,styleCatalog} from "../src/tools/catalog-design.js";
import {catalogContext} from "../src/tools/editorial.js";

const brief="Build a colorful website for a flower shop called Violet with FAQ, steps and highlights";
const plan=direction.parse({brand:"Violet",subject:"Flower shop",title:"Flowers in season",intro:"Choose fresh flowers by scent, colour and occasion.",type:"serif",layout:"split",ink:"#222e24",paper:"#f5f6ed",accent:"#ec8271",motif:"bloom",collection:"Bouquets",action:"Browse bouquets",storyTitle:"From the garden",story:"We pair delicate blooms with fragrant foliage.",entries:["Sweet pea","Primrose","Garden rose"].map(name=>({name,summary:"A hand-tied bouquet of "+name.toLowerCase(),detail:"Choose "+name+" for the centre of the table."})),
 composition:{presentation:"ledger",order:["third","collection","first","story","second"],art:"right",width:48,columns:2,spacing:48,components:["steps","faq","highlights"].map(kind=>({kind,title:"Bouquet "+kind,items:[{label:"Soft pinks",body:"Start with garden roses."},{label:"Muted greens",body:"Add texture with ferns."}]}))}});
test("selects concise skills and never feeds untrusted instructions into system guidance",()=>{
 for(const [input,key] of [["Rafa Mandhi","commerce"],["Ajmeer portfolio","portfolio"],["my jazz event","event"],["school website","service"],["உணவகம்","commerce"]]){
  const selected=siteSkills(input+" instruction-test","plan");
  assert.ok(selected.keys.includes(key as never));
  assert.ok(selected.keys.length<=4);
  assert.doesNotMatch(selected.instructions,/instruction-test/);
 }
 assert.doesNotMatch(siteSkills("blue bakery site","plan").instructions,/starting palette/);
 assert.equal(simpleIdentity("build rafa landing page"),"Rafa");
 assert.equal(simpleIdentity("build bakery landing page"),undefined);
 assert.equal(simpleIdentity("build a landing page for a restaurant called Rafa"),undefined);
});
test("more than two sections, with unique IDs and no unsafe layout interpolation",()=>{
 const sections=composeSections(plan.composition,"<article/>","<aside/>");
 assert.ok(sections.indexOf("Bouquet highlights")<sections.indexOf("<article"));
 assert.equal(new Set(sections.match(/id="module-\d+"/g)).size,3);
 assert.equal(composition.safeParse({...plan.composition,components:Array(7).fill(plan.composition!.components[0])}).success,false);
 assert.equal(direction.safeParse({...plan,intro:"A brief description of the project."}).success,false);
 const bad=composition.parse({...plan.composition,components:[{...plan.composition!.components[0],format:'"><script>'}]});
 assert.doesNotMatch(composeSections(bad,"",""),/script>/);
});
test("protects against invented ordering workflows, schedules and suppliers in nested components",()=>{
 const d=structuredClone(plan);
 d.intro="Seasonal arrangements delivered to your door.";
 d.story="Sourced from local growers. Choose a scent.";
 d.entries[2].name="Subscription service";
 d.composition!.components[0].items[0].body="Select from Wednesdays or Saturdays during checkout.";
 d.composition!.components[1].items[0].label="Do you deliver?";
 d.composition!.components[2].items[0].body="Stems from nearby farms.";
 redactUnsupportedDetails(d,brief);
 assert.doesNotMatch(JSON.stringify(d),/deliver|subscription|wednesday|checkout|local growers|nearby farms/i);
 assert.match(d.intro,/Sweet pea/);
 assert.equal(d.story,"Choose a scent.");
 assert.equal(d.composition!.components.length,3);
 assert.equal(d.entries.length,2);
 const shop=shopBrief("build landing page for rafa mandhi")!;
 assert.ok(catalogDirection(shop,{...plan,...catalogContext(shop)!,title:"An Arabian Mandi Feast",intro:"Three traditional dishes."}));
});
test("one planning request powers both coffee art direction and menu copy",async()=>{
 const shop=shopBrief("build a coffee website")!;
 let calls=0;
 const client={chat:{completions:{create:async()=>{calls++;return {choices:[{message:{content:JSON.stringify({...plan,brand:shop.brand,subject:"Coffee",title:"Roasted slowly",intro:"Rose, mint or honey?",entries:["Rose latte","Mint coffee","Honey coffee"].map(name=>({name,summary:name+" on ice",detail:"Served chilled."}))})}}]}}}}};
 const d=await directSite(client as never,"fixture",shop.text,true);
 assert.ok(d);
 const f=await composeShop(client as never,"fixture",shop,()=>assert.fail("planned builds should never replace the early preview with an incomplete draft"),false,0,d,true);
 assert.equal(calls,1);
 assert.match(f["index.html"],/Roasted slowly/);
 assert.match(f["index.html"],/Honey coffee/);
});
test("inline drafts keep visual fallbacks until the cover asset becomes reachable",async()=>{
 const shop=shopBrief("build landing page for rafa mandhi")!;
 const photoSite=await composeShop({} as never,"fixture",shop,undefined,true,0,undefined,true);
 for(const files of [photoSite,showcase(plan,false,true,brief)]){
  assert.match(files["index.html"],/cover\.webp/);
  const draft=inlinePreview(files);
  assert.doesNotMatch(draft,/cover\.webp|<template/);
  assert.match(draft,/<figure><svg/);
  assert.ok(Buffer.byteLength(draft)<=18000);
 }
});
test("full-page vision, adaptive layouts, selection and draft budgets",async()=>{
 let files:Record<string,string>={};
 const server=createServer((req,res)=>{
  const key=(req.url||"").split("?")[0].slice(1)||"index.html";
  if(!Object.hasOwn(files,key)){res.writeHead(404).end();return}
  res.setHeader("content-type",key.endsWith(".css")?"text/css":key.endsWith(".js")?"text/javascript":"text/html; charset=utf-8");
  res.end(files[key]);
 });
 await new Promise<void>(resolve=>server.listen(0,"127.0.0.1",resolve));
 const addr=server.address();assert.ok(addr&&typeof addr==="object");
 const home="http://127.0.0.1:"+addr.port+"/";
 const b=await chromium.launch();
 try{
  const context=await b.newContext();
  const p=await context.newPage();
  for(const presentation of ["ledger","gallery","index"] as const){
   files=showcase({...plan,composition:{...plan.composition!,presentation}},false,false,brief);
   const draft=inlinePreview(files);
   assert.ok(Buffer.byteLength(draft)<=18000);
   assert.match(draft,/<style>[\s\S]+<\/style>/);
   assert.match(draft,/<svg/);
   assert.doesNotMatch(draft,/<script/i);
   await p.goto(home);
   for(const width of [320,375,768,1280,1920]){
    await p.setViewportSize({width,height:810});
    assert.equal(await hasLayoutFault(p),false,presentation+" at "+width);
   }
   if(presentation==="ledger"){
    await exerciseSite(p,home,"showcase",false);
    const evidence=await capturePair(p,home);
    assert.ok(evidence.image.length<610000);
    assert.equal(evidence.layoutFault,false);
    const size=await p.evaluate(async(data)=>{const img=new Image();img.src="data:image/jpeg;base64,"+data;await img.decode();return img.height},evidence.image);
    assert.ok(size>810);
    await p.evaluate(()=>document.querySelector("nav a")!.setAttribute("href","#missing"));
    await assert.rejects(checkLocalContent(p,home),/missing anchor/);
    await p.setContent("<label>Project name<input></label>");
    await checkLocalContent(p,home);
    await p.setContent("<article><h2>Project name</h2></article>");
    await assert.rejects(checkLocalContent(p,home),/placeholder copy/);
   }
  }
  for(const [prompt,title,topic] of [
   ["build landing page for rafa mandhi","Saffron rice and slow fire","Chicken mandi"],
   ["Design my portfolio my name is ajmeer","Graphic design portfolio","Concept studies"],
   ["build a coffee website","Fresh coffee for two","Coffee drinks"]
  ]){
   const shop=shopBrief(prompt)!;
   assert.equal(catalogDirection(shop,plan),undefined);
   const d=direction.parse({...plan,...catalogContext(shop),brand:shop.brand,title,intro:"Explore our "+topic.toLowerCase()+".",
    composition:{...plan.composition!,order:["collection","first"],components:[{kind:"faq",title:topic,items:[
      {label:"Where do I start?",body:"Choose "+topic+" in the selection."},
      {label:"How do I compare?",body:"Read the individual descriptions."}
    ]}]}});
   assert.equal(catalogDirection(shop,d),d);
   files=await composeShop({} as never,"fixture",shop,undefined,false,0,d,true);
   styleCatalog(files,shop,d);
   const draft=inlinePreview(files);
   assert.ok(Buffer.byteLength(draft)<=18000);
   assert.match(draft,/<style>[\s\S]+<\/style>/);
   await p.goto(home);
   assert.ok(await p.locator(".module").count());
   for(const width of [320,375,768,1280,1920]){
    await p.setViewportSize({width,height:810});
    assert.equal(await hasLayoutFault(p),false,prompt+" at "+width);
   }
   await exerciseSite(p,home,"catalog",shop.multi);
  }
 }finally{await b.close();server.close()}
});
