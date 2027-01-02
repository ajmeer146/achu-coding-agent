import type {Page} from "playwright";

// Read-only checks also cover custom builds without clicking arbitrary controls.
export async function checkLocalContent(page:Page,home:string){
 const issues=await page.evaluate((origin)=>{
  const links=Array.from(document.querySelectorAll<HTMLAnchorElement>("a[href]")).filter(el=>el.getClientRects().length>0);
  const invalid=links.some(link=>{
    const href=link.getAttribute("href")!.trim();
    if(!href||href==="#")return !link.onclick&&!link.getAttribute("role");
    if(!href.startsWith("#")||href.toLowerCase()==="#top")return false;
    try{return !document.getElementById(decodeURIComponent(href.slice(1)))}
    catch{return true}
  });
  const copy=document.body.innerText;
  const fakeTitle=Array.from(document.querySelectorAll("h1,h2,h3,h4,h5,h6")).some(el=>/^(?:project name|your company name)$/i.test(el.textContent?.trim()??""));
  return [
    location.origin!==origin&&"origin",
    invalid&&"missing anchor",
    (fakeTitle||/\b(?:lorem ipsum|a brief description of the project)\b/i.test(copy))&&"placeholder copy",
    Array.from(document.images).some(el=>el.getClientRects().length>0&&el.complete&&!el.naturalWidth)&&"broken image"
  ].filter(Boolean);
 },new URL(home).origin);
 if(issues.length)throw Error("Content verification failed: "+issues.join(", "));
}

// Exercise only controls emitted by the trusted generators in a disposable context.
// Never submit an enquiry, authorize an account, publish or make an external request.
export async function exerciseSite(page:Page,home:string,kind:"panel"|"catalog"|"showcase",multi:boolean){
 const origin=new URL(home).origin;
 const trial=await page.context().newPage();
 await trial.setViewportSize({width:390,height:820});
 trial.setDefaultTimeout(6500);
 let error=false;
 trial.on("pageerror",()=>{error=true});
 await trial.route("**/*",r=>new URL(r.request().url()).origin===origin&&r.request().method()==="GET"?r.continue():r.abort());
 const requireState=(ok:boolean)=>{if(!ok)throw Error("Interaction verification failed")};
 try{
  await trial.goto(home,{waitUntil:"load",timeout:8000});
  if(kind==="panel"){
   if(await trial.locator("#sample").count()){
    await trial.click("#sample");
    await trial.selectOption("select","Warning");
    await trial.waitForSelector("li");
    await trial.click("#clear");
    requireState(await trial.locator("li").count()===0);
   }else{
    await trial.fill("input[type=email]","preview@example.invalid");
    await trial.fill("input[type=password]","FixtureOnly123");
    await trial.click("button.primary");
    await trial.getByText(/Form validated/).waitFor();
   }
  }else{
   for(const group of await trial.locator(".module.guide").all()){
    await group.locator("label").last().click();
    requireState(await group.locator("input").last().isChecked() && await group.locator("p").last().isVisible());
   }
   for(const faq of await trial.locator(".module.faq details").all()){
    await faq.locator("summary").click();
    requireState(await faq.locator("p").isVisible());
    await faq.locator("summary").click();
    requireState(!await faq.locator("p").isVisible());
   }
   const links=await trial.locator("header a[href]").evaluateAll(nodes=>nodes.map(n=>n.getAttribute("href")!));
   for(const href of new Set(links)){
    const url=new URL(href,home);
    requireState(url.origin===origin);
    if(url.hash)requireState(await trial.locator(url.hash).count()===1);
    else if(multi){
      const res=await trial.goto(url.href,{waitUntil:"load"});
      requireState(!!res?.ok() && await trial.locator("h1,h2").first().isVisible());
      await checkLocalContent(trial,home);
      for(const width of [390,768,1280]){
       if(width!==390)await trial.setViewportSize({width,height:820});
       requireState(await trial.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
      }
      await trial.setViewportSize({width:390,height:820});
    }
   }
   await trial.goto(home,{waitUntil:"load"});
   const primary=trial.locator("main .action,main .cta").first();
   const destination=new URL((await primary.getAttribute("href"))!,trial.url());
   requireState(destination.origin===origin);
   await primary.click();
   await trial.waitForURL(destination.href,{waitUntil:"load"});
   if(kind==="showcase"){
    await trial.locator("#list summary").first().click();
    await trial.locator("#list details[open] a").first().click();
    await trial.waitForSelector("form textarea");
   }else{
    await trial.waitForSelector("#catalog");
    const field=trial.locator("input[type=search]").first();
    await field.fill("xx-unmatched-506");
    await trial.locator("#empty").waitFor({state:"visible"});
    await field.fill("");
    await trial.locator("#empty").waitFor({state:"hidden"});
    const product=trial.locator("#catalog button").last();
    const toggles=await trial.locator("#catalog article").count()>0;
    const prev=await product.getAttribute("aria-pressed");
    await product.click();
    requireState(await product.getAttribute("aria-pressed")!==prev);
    if(!toggles)await trial.click("#add");
    if(await trial.locator("#cart").count()){
      await trial.click("#cart");
      await trial.waitForSelector("dialog[open]");
    }
   }
  }
  requireState(!error);
 }finally{await trial.close()}
}
