import type { Page } from "playwright";
import {capturePair,cloudJudge,critique,type Defect,type Judge} from "./render-critic.js";
import {checkLocalContent,exerciseSite} from "./site-flow.js";
import {reviewDesign} from "./design-review.js";
import {verifyPaint} from "./paint-check.js";
import {siteSkills} from "./site-skills.js";


type Input={
 brief:string;
 kind:"panel"|"catalog"|"showcase"|"custom";
 multi:boolean;
 progress:(step:string)=>void;
 repair:(issue:Defect)=>Promise<void>;
 judge?:Judge;
};

export async function acceptRenderedSite(page:Page,base:string,input:Input){
 let repaired=false;
 const rubric=siteSkills(input.brief,"review");
 console.info("[Design] Selected skills",rubric.keys.join(","));
 await critique(input.brief,async()=>{
   input.progress("Checking rendered desktop and mobile layouts");
   await page.goto(base,{waitUntil:"load",timeout:8000});
   if(repaired){
     await reviewDesign(page);
     await verifyPaint(page);
     if(await page.locator("img").evaluateAll(imgs=>imgs.some(img=>img instanceof HTMLImageElement && (!img.complete||img.naturalWidth===0))))
       throw Error("Redesign contains a broken image");
   }
   await checkLocalContent(page,base);
   if(input.kind!=="custom"){
     await exerciseSite(page,base,input.kind,input.multi);
     console.info("[Design] Primary interactions passed",input.kind);
   }
   input.progress("Reviewing screenshots against the brief");
   return capturePair(page,base);
 },input.judge??cloudJudge,async reason=>{
   input.progress("Redesigning and rechecking the preview");
   await input.repair(reason);
   repaired=true;
 });
 return repaired;
}

// A bounded stylesheet fallback for generated sites with bespoke controls.
// Do not let a model rewrite scripts, destinations or form semantics during a visual repair.
export function restyle(reason:Defect){
 const contrast=reason==="contrast";
 return `
/* Render review: ${reason} */
body{overflow-wrap:anywhere}
header,nav,footer{flex-wrap:wrap}
main>*,section>*{min-width:0}
body main h1,body#top main .hero h1{font-size:clamp(1.85rem,4.4vw,4.8rem);line-height:1.04;letter-spacing:-.045em;text-wrap:balance}
body main h2,body section h2{font-size:clamp(1.55rem,3.2vw,3.3rem);line-height:1.1}
main p{max-width:56ch;font-size:clamp(1rem,1.3vw,1.3rem);line-height:1.55}
body main :is(.action,.cta){display:inline-flex;align-items:center;min-height:48px;padding:12px 22px;border-radius:8px}
${contrast?"body main :is(h1,h2,p){background:#faf9f4;color:#181a21;padding:.2em}body main :is(.cta,.action){background:#181a21;color:white}":""}
@media(min-width:800px){
body main:has(>figure),body#top main .hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5%;align-items:center;padding-block:clamp(38px,5vw,84px)}
body main figure{width:100%;order:-1;margin:0;transform:none;border-radius:28% 28% 4px 4px}
}
@media(max-width:799px){body main:has(>figure),body#top main .hero{display:flex;flex-direction:column;gap:26px;align-items:stretch}}
`;
}
