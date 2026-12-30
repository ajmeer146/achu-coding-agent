import {test} from "node:test";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {shopBrief,composeShop} from "../src/tools/shop.js";

test("website editions share draft styling, fit mobile and vary within a category",{timeout:120000},async()=>{
 const browser=await chromium.launch();
 try {
  const page=await browser.newPage();
  for(const subject of ["restaurant","fashion","portfolio","real estate","business","e-commerce","coffee","plant","ice cream"]){
   const brief=shopBrief("Build a premium "+subject+" website")!;
   const designs=new Set<string>();
   for(const edition of [0,1,2]){
    let html="";
    const files=await composeShop({} as any,"fixture",brief,h=>{html=h},false,edition);
    assert.ok(html.includes("style"));
    await page.setContent(files["index.html"].replace(/<link[^>]+>/,()=>"<style>"+files["styles.css"]+"</style>").replace(/<script.*?<\/script>/,""));
    for(const width of [360,1366]){
     await page.setViewportSize({width,height:800});
     const layout=await page.evaluate(()=>{
      const heading=document.querySelector("main h1")!;
      return {width:document.documentElement.scrollWidth,font:getComputedStyle(heading).font,background:getComputedStyle(document.body).backgroundColor,flow:getComputedStyle(document.querySelector("main")!).flexDirection};
     });
     assert.ok(layout.width<=width,subject+" edition "+edition+" overflow "+layout.width);
     if(width===1366)designs.add(JSON.stringify(layout));
    }
   }
   assert.equal(designs.size,3);
  }
 }finally{await browser.close()}
});
