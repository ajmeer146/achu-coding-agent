import type {Page} from "playwright";

type Defect="pageFlow"|"overflow"|"smallText"|"clippedTitle"|"lowContrast"|"smallTarget";
const fixes:Partial<Record<Defect,string>>={
 pageFlow:"body#top:is(.arch,.poster,.split,.spread){display:block}",
 overflow:"main,section,header,footer,nav,form,figure,article{min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}nav,header,footer{flex-wrap:wrap}img,video,input,textarea{max-width:100%;box-sizing:border-box}",
 smallText:"main p,main input,main textarea{font-size:max(16px,1rem)}",
 smallTarget:"button,nav a,.action{min-height:44px;min-width:44px;box-sizing:border-box}nav a{display:inline-flex;align-items:center}",
 clippedTitle:"main h1{height:auto;max-height:none;white-space:normal;overflow-wrap:anywhere;line-height:1.12;font-size:clamp(2rem,5vw,5rem)}"
};

export async function inspectDesign(page:Page){
 const size=page.viewportSize();
 const issues=new Set<Defect>();
 try{
  for(const width of [320,768,1280]){
   await page.setViewportSize({width,height:800});
   const found=await page.evaluate(()=>{
    const bad=new Set<Defect>();
    // The generated showcase shell stacks full-width siblings even on wide screens.
    const shell=document.querySelector("body#top:is(.arch,.poster,.split,.spread)");
    const main=shell?.querySelector(":scope > main")?.getBoundingClientRect();
    const header=shell?.querySelector(":scope > header")?.getBoundingClientRect();
    const footer=shell?.querySelector(":scope > footer")?.getBoundingClientRect();
    if(main && header && footer && (main.width<Math.min(innerWidth*.75,1200) ||
       header.bottom>main.top+1 || main.bottom>footer.top+1))bad.add("pageFlow");
    if(document.documentElement.scrollWidth>innerWidth+2)bad.add("overflow");
    for(const el of Array.from(document.querySelectorAll<HTMLElement>("main h1,main p,main input,main textarea,button,nav a,.action")).slice(0,90)){
     const r=el.getBoundingClientRect(), style=getComputedStyle(el);
     if(!r.width||!r.height||style.visibility==="hidden"||style.opacity==="0")continue;
     if(el.matches("main p,input,textarea")&&parseFloat(style.fontSize)<14)bad.add("smallText");
     if(el.matches("button,nav a,.action")&&(r.height<30||r.width<24))bad.add("smallTarget");
     if(el.matches("h1")&&(style.overflowX!=="visible"&&el.scrollWidth>el.clientWidth+3||style.overflowY!=="visible"&&el.scrollHeight>el.clientHeight+4)&&style.display!=="inline")bad.add("clippedTitle");
     if(!el.matches("h1,p")||!el.textContent?.trim())continue;
     const fg=style.color;
     let node:HTMLElement|null=el;
     while(node){
      const cs=getComputedStyle(node);
      if(cs.backgroundImage!=="none"||cs.opacity!=="1")break;
      const bg=cs.backgroundColor;
      if(bg==="rgba(0, 0, 0, 0)"){node=node.parentElement;continue}
      if(bg.startsWith("rgb(")&&fg.startsWith("rgb(")){
       const levels=[fg,bg].map(color=>(color.match(/\d+/g)??[]).reduce((sum,v,i)=>{
        const x=Number(v)/255;
        return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
       },0));
       if((Math.max(...levels)+.05)/(Math.min(...levels)+.05)<3)bad.add("lowContrast");
      }
      break;
     }
    }
    return Array.from(bad);
   });
   for(const issue of found)issues.add(issue);
  }
 }finally{if(size)await page.setViewportSize(size)}
 return [...issues];
}

// Trial only constant CSS in the isolated browser. No page data is used as code.
export async function reviewDesign(page:Page,persist?:(patch:string)=>Promise<void>){
 const before=await inspectDesign(page);
 if(!before.length)return;
 const patch=before.map(issue=>fixes[issue]).filter(Boolean).join("\n");
 if(persist&&patch){
  const trial=await page.addStyleTag({content:patch});
  try{
   const after=await inspectDesign(page);
   if(!after.length){
    await persist("\n/* Responsive layout corrections */\n"+patch+"\n");
    return;
   }
  }finally{await trial.evaluate(node=>node.parentNode?.removeChild(node))}
 }
 throw new Error("Layout: "+before.join(", "));
}
