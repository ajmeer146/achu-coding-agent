import {test} from "node:test";
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {shopBrief,composeShop} from "../src/tools/shop.js";

test("natural wording captures category and preserves the name",()=>{
 for(const [prompt,brand,kind] of [
  ["Design my portfolio my name is ajmeer","Ajmeer","portfolio"],
  ["Make a portfolio for Anu","Anu","portfolio"],
  ["build landing page for rafa mandhi","Rafa Mandhi","mandhi"],
  ["make a website for Salem Biryani","Salem Biryani","biryani"],
  ["Build a website for Nila Coffee","Nila","cup"],
  ["Arun portfolio website pannu","Arun","portfolio"],
 ]){
  const brief=shopBrief(prompt);
  assert.equal(brief?.kind,kind,prompt);
  assert.equal(brief?.brand,brand,prompt);
 }
 for(const task of ["Update my portfolio","Build a restaurant website with booking","Create my portfolio using React","make a portfolio for <img>"])assert.equal(shopBrief(task),null);
});
test("cloud screenshot prompts have topic-specific content and working controls",async()=>{
 const browser=await chromium.launch();
 try{
 for(const task of ["build landing page for rafa mandhi","Design my portfolio my name is ajmeer"]){
  const brief=shopBrief(task)!;
  assert.equal(brief.multi,brief.kind==="portfolio");
  for(const edition of [0,1,2]){
   const files=await composeShop({} as any,"fixture",brief,undefined,false,edition);
   assert.doesNotMatch(Object.values(files).join(" "),/hero-workspace|workspace.jpg|office.jpg|example.com|project name|transform your workspace|pricing|join thousands/i);
   assert.match(files["index.html"],brief.multi?/Selected projects/:/Chicken mandi/);
   const page=await browser.newPage();
   page.setDefaultTimeout(4000);
   await page.route("**/*",r=>{
    const name=new URL(r.request().url()).pathname.slice(1);
    return Object.hasOwn(files,name)?r.fulfill({body:files[name],contentType:name.endsWith("css")?"text/css":name.endsWith("js")?"text/javascript":"text/html"}):r.abort();
   });
   for(const width of [360,1366]){
    await page.setViewportSize({width,height:840});
    await page.goto("https://sample.invalid/index.html");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.ok(await page.locator("figure svg").isVisible());
    await page.locator(".action").click();
    await page.locator("#list").waitFor();
    await page.locator("article button").first().click();
    assert.match(await page.locator("#selection").innerText(),width===360?/Chicken mandi|Signal/:/Empty/);
    await page.getByRole("link",{name:"Contact",exact:true}).first().click();
    await page.locator("form").waitFor();
   }
   await page.close();
  }
 }
 }finally{await browser.close()}
});
import {evaluateWebsiteQuality} from "../src/quality/website-design-guide.js";
test("rejects irrelevant productivity copy and fictitious contact information",()=>{
 const restaurant=evaluateWebsiteQuality({task:"build landing page for rafa mandhi",visibleText:"Rafa Mandhi. Transform Your Workspace. Features Pricing Get Started Free."});
 assert.ok(restaurant.blockers.some(x=>x.includes("food brief")));
 const portfolio=evaluateWebsiteQuality({task:"Design my portfolio my name is ajmeer",visibleText:"Ajmeer. Project Name. ajmeer@example.com"});
 assert.ok(portfolio.blockers.some(x=>x.includes("portfolio placeholders")));
});
