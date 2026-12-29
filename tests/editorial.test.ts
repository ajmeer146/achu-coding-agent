import {test} from "node:test";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {shopBrief,composeShop} from "../src/tools/shop.js";
test("editorial websites work on phone and laptop with hosted delivery", {timeout:120000},async()=>{
 const browser=await chromium.launch();
 try{
 for(const subject of ["restaurant","fashion","portfolio","real estate","business","e-commerce"]){
  const brief=shopBrief("Build a premium "+subject+" website")!;
  assert.ok(brief);
  const files=await composeShop({} as any,"fixture",brief);
  const page=await browser.newPage();
  page.setDefaultTimeout(4500);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  let deliveries=0;
  await page.route("**/*",r=>{
    const u=new URL(r.request().url());
    if(u.hostname==="www.workswithachu.me"&&u.pathname==="/api/site-enquiries"){
      if(r.request().method()==="POST"){assert.deepEqual(r.request().postDataJSON(),{person:"Customer",message:"Hello"});deliveries++}
      return r.fulfill({status:201,headers:{"Access-Control-Allow-Origin":"https://sample.workswithachu.me","Access-Control-Allow-Headers":"Content-Type"}});
    }
    const name=u.pathname.slice(1);
    if(!Object.hasOwn(files,name))return r.abort();
    return r.fulfill({body:files[name],contentType:name.endsWith("css")?"text/css":name.endsWith("js")?"text/javascript":"text/html"});
  });
  await page.goto("https://sample.workswithachu.me/index.html");
  for(const width of [360,1366]){
   await page.setViewportSize({width,height:820});
   for(const name of ["index","about","gallery","contact","menu"]){
    await page.locator('nav a[href="'+name+'.html"]').click();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,subject+" "+name);
    if(name==="contact"){
     await page.fill("input","Customer");await page.fill("textarea","Hello");
     await page.getByText("Send enquiry").click();
     await page.getByText("Enquiry saved.").waitFor();
    }
    if(name==="menu"){
     await page.fill("input","xyzzy");await page.locator("#empty").waitFor();
     await page.fill("input","");await page.locator("article button").first().click();
     assert.equal(await page.locator("article button").first().getAttribute("aria-pressed"),width===360?"true":"false");
     if(subject==="e-commerce"){
       await page.locator("nav a").first().click();
       await page.locator("#cart").click();
       assert.match(await page.locator("dialog p").innerText(),width===360?/Arc lamp/:/Empty/);
       await page.locator("#dismiss").click();
     }
    }
    if(name==="index"&&process.env.SITE_CAPTURE)await page.screenshot({path:process.env.SITE_CAPTURE+"/"+brief.kind+width+".png",fullPage:true});
   }
  }
  assert.equal(deliveries,2);assert.deepEqual(errors,[]);await page.close();
  console.log(subject,"passed");
 }
 }finally{await browser.close()}
});
test("custom requirements use the full agent",()=>{
 for(const task of ["Update my portfolio website","Restaurant website with bookings","build fashion website using react"])assert.equal(shopBrief(task),null);
});
