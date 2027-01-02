import {z} from "zod";

const copy=(max:number)=>z.string().trim().min(2).max(max).regex(/^[^<>{}\x00-\x1f]+$/);
const component=z.object({
 kind:z.enum(["steps","faq","compare","guide","spotlight","timeline","services","process","highlights","materials","principles","index"]),
 format:z.enum(["rail","tiles","feature","rows"]).optional().catch(undefined),
 title:copy(56),
 items:z.array(z.preprocess(item=>{
  if(!item||typeof item!=="object")return item;
  const row=item as Record<string,unknown>;
  return {label:row.label??row.question??row.title,body:row.body??row.answer??row.description};
 },z.object({label:copy(84),body:copy(240)}))).min(2).max(4)
}).refine(b=>new Set(b.items.map(i=>i.label.toLowerCase())).size===b.items.length);

// The planner can arrange, size and populate sections. It cannot write handlers or arbitrary styles.
export const composition=z.object({
 order:z.array(z.enum(["collection","story","first","second","third","fourth","fifth","sixth"])).min(1).max(8).catch(["collection","first","story","second"]),
 presentation:z.enum(["index","gallery","ledger"]).optional().catch(undefined),
 art:z.enum(["left","right","above","below"]).catch("right"),
 width:z.number().int().min(38).max(60).catch(48),
 columns:z.number().int().min(1).max(3).catch(2),
 spacing:z.number().int().min(32).max(96).catch(56),
 components:z.array(component).max(6),
 // A custom subject illustration on a 100×100 grid. Absolute paths only, no markup.
 drawing:z.array(z.string().min(6).max(220).regex(/^M[MLCQZ0-9 ,.]+$/)).max(5).optional().catch(undefined)
});
export type Composition=z.infer<typeof composition>;
// A malformed optional geometry field must not discard valid, requested components.
export function requestedComponents(brief:string){
 const result=new Set<string>();
 for(const [matched] of brief.toLowerCase().matchAll(/\b(?:faqs?|steps|spotlight|compare|comparison|interactive guide|timeline|highlights|principles)\b/g)){
   result.add(matched.startsWith("faq")?"faq":matched==="comparison"?"compare":matched==="interactive guide"?"guide":matched);
 }
 return [...result];
}

// Derive requested sections from validated descriptions when both planner calls are exhausted.
// Never invent answers, dates, fees or availability to complete a partial brief.
export function recoverSections(plan:{
 brand:string;collection:string;subject:string;entries:{name:string;detail:string}[];composition?:Composition
},required:string[]){
 if(!required.length || required.length>6 || plan.entries.length<2)return;
 const current=plan.composition?.components??[];
 const components=required.map(kind=>{
  const supplied=current.find(item=>item.kind===kind);
  if(supplied)return supplied;
  if(kind==="faq")return {kind,title:"Frequently asked questions",items:plan.entries.slice(0,3).map(entry=>({
   label:"What should I know about "+entry.name+"?",body:entry.detail
  }))};
  if(kind==="steps")return {kind,title:"How to get started",items:[
   {label:"Explore "+plan.collection,body:"Start with "+plan.entries[0].name+" or "+plan.entries[1].name+". Open each option to read the details."},
   {label:"Choose a starting point",body:"Compare the options and decide what you want to ask about "+plan.subject+"."},
   {label:"Prepare your enquiry",body:"Use the enquiry link under your choice to prepare a note for "+plan.brand+"."}
  ]};
 });
 const parsed=composition.safeParse({...plan.composition,components});
 if(parsed.success)return parsed.data;
}

export const plannerInstruction=[
 "Plan composition from the visitor's first decision. Order collection, story and the components named first through sixth. Pick art position and presentation for this particular project.",
 'Shape: {"order":["first","collection","story","second"],"art":"left|right|above|below","presentation":"index|gallery|ledger","width":48,"columns":2,"spacing":56,"components":[{"kind":"steps|faq|compare|guide|spotlight|timeline|services|process|highlights|materials|principles|index","format":"rail|tiles|feature|rows","title":"specific short heading","items":[{"label":"short caption","body":"actionable sentence"}]}],"drawing":[]}.',
 "Art width 38-60 percent, columns 1-3, spacing 32-96. Supply all requested components up to six, otherwise one useful original section with 2-3 short items. Give each a distinct purpose, title and format. No invented facts or safety claims. Use guide for interactive choices and FAQ for questions.",
 "Draw a recognizable subject-specific symbol using 2-5 filled paths on a 100 square grid. Absolute M L Q C Z commands with integer coordinates 0 to 100. Never copy the sample. Omit drawing when a specific icon is not appropriate."
].join(" ");

const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export function emblem(paths:Composition["drawing"]){
 if(paths?.some(path=>/[^MLCQZ0-9 ,.]/.test(path)))return "";
 const sizes:Record<string,number>={M:2,L:2,Q:4,C:6,Z:0};
 if(!paths || paths.length<2)return "";
 for(const d of paths){
  const parts=d.match(/[MLQCZ][^MLQCZ]*/g);
  if(!parts || !d.endsWith("Z") || parts.length<3 || parts.some(p=>{
    const nums=p.slice(1).trim().split(/[ ,]+/).filter(Boolean);
    return nums.length!==sizes[p[0]]||nums.some(n=>!/^\d{1,3}$/.test(n)||Number(n)>100);
  }))return "";
 }
 return `<svg class="emblem" viewBox="0 0 100 100" aria-hidden="true">${paths.map((d,i)=>`<path d="${d}" fill="${i%2?"var(--stamp)":"currentColor"}" stroke="currentColor" stroke-width="1.5"/>`).join("")}</svg>`;
}

function block(data:Composition["components"][number],i:number){
 const title=escape(data.title),kind=data.kind;
 const items=data.items.map((item,j)=>{
  const label=escape(item.label),body=escape(item.body);
  if(kind==="faq")return `<details><summary>${label}</summary><p>${body}</p></details>`;
  if(kind==="guide")return `<div><input id="pick-${i}-${j}" type="radio" name="pick-${i}" ${j===0?"checked":""}><label for="pick-${i}-${j}">${label}</label><p>${body}</p></div>`;
  return `<div>${kind==="steps"?`<small>0${j+1}</small>`:""}<h3>${label}</h3><p>${body}</p></div>`;
 }).join("");
 const format=data.format??(kind==="timeline"||kind==="process"?"rail":kind==="highlights"?"feature":kind==="services"?"tiles":"rows");
 return `<section class="module ${kind}" id="section-${i}" aria-labelledby="module-${i}" data-format="${format}"><h2 id="module-${i}">${title}</h2><div>${items}</div></section>`;
}

export function composeSections(plan:Composition|undefined,collection:string,story:string){
 if(!plan)return collection+story;
 const sections:Record<string,string>={collection,story};
 const slots=["first","second","third","fourth","fifth","sixth"];
 plan.components.forEach((data,i)=>{
  const html=block(data,i);
  sections[slots[i]]=i===0?html.replace("<h2 ",emblem(plan.drawing)+"<h2 "):html;
 });
 return Array.from(new Set([...plan.order,"collection","story",...slots])).map(k=>sections[k]??"").join("");
}

export function compositionCSS(plan:Composition,accent:string,foreground:string,showcase:boolean){
 const {art,width,spacing,columns}=plan;
 const left=art==="left",stacked=art==="above"||art==="below";
 const hero=showcase?"body#top main .hero":"body:not(.sub) main:has(>figure)";
 const track=(n:number)=>"minmax(0,"+n+"fr)";
 const grid=stacked?"1fr":track(left?width:100-width)+" "+track(left?100-width:width);
 return `/* modules:start */
.module{--stamp:${accent};margin-inline:auto;padding:clamp(28px,6vw,${spacing}px) 0;max-width:100%;overflow-wrap:anywhere;border-block-start:1px solid currentColor}
.module h2{font-size:clamp(1.8rem,4vw,4rem);margin:0 0 .7em;line-height:1.06}
.module h3{margin:0;font-size:clamp(1.2rem,2vw,2rem);line-height:1.18}
.module p{font:inherit;line-height:1.55;max-width:60ch;margin:12px 0}
.module .emblem{width:clamp(64px,9vw,126px);float:right;margin:0 0 14px 20px}
.module>div{clear:both;display:grid;gap:clamp(14px,2vw,34px)}
.module>div>*{min-width:0;padding:16px 0;border-top:1px solid currentColor}
.module.steps small{display:inline-block;background:var(--stamp);color:${foreground};border-radius:50%;padding:12px;margin-bottom:16px}
.module.guide input{width:18px;height:18px;display:inline-block;accent-color:var(--stamp);vertical-align:middle;margin:0 10px 0 0}
.module.guide label,.module.faq summary{font-size:1.14rem;font-weight:bold;cursor:pointer;display:inline-block;min-height:44px;line-height:1.5}
.module.faq>div{gap:0}
.module.faq summary{display:flex;align-items:center;justify-content:space-between;gap:20px;list-style:none}
.module.faq summary::-webkit-details-marker{display:none}
.module.faq summary:after{content:'+';font:400 1.55rem/1 sans-serif}
.module.faq details[open] summary:after{content:'−'}
.module.guide input:not(:checked)~p{display:none}
.module[data-format=tiles]>div>div{padding:clamp(18px,2.4vw,32px);border:0;border-radius:var(--shape,16px);background:color-mix(in srgb,var(--stamp) 11%,transparent)}
.module[data-format=rail]>div{display:block;border-inline-start:2px solid var(--stamp);padding-inline-start:24px}
.module[data-format=rail]>div>div{position:relative;border:none}
.module[data-format=rail]>div>div:before{content:"";position:absolute;inset:1.4em auto auto -31px;width:12px;height:12px;background:var(--stamp);border-radius:50%}
.module[data-format=feature]>div>div:first-child{grid-column:1/-1;background:var(--stamp);color:${foreground};padding:clamp(20px,3vw,48px);border:0}
.module[data-format=feature]>div>div:first-child h3{font-size:clamp(1.65rem,3.5vw,3.6rem);max-width:24ch}
.module :is(h2,h3){text-wrap:balance;overflow-wrap:anywhere}
.module.spotlight>div>*{background:color-mix(in srgb,var(--stamp) 12%,transparent);padding:clamp(18px,3vw,46px)}
@media(min-width:800px){
.module:not(.faq,.guide)>div{grid-template-columns:repeat(${columns},minmax(0,1fr))}
.module.compare>div{grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr))}
.module.spotlight>div>:first-child{grid-column:1/-1}
.module[data-format=rows]:not(.faq,.guide,.steps,.compare,.spotlight)>div{grid-template-columns:1fr}
.module[data-format=rows]:not(.faq,.guide,.steps,.compare,.spotlight)>div>div{display:grid;grid-template-columns:2fr 3fr;gap:4%;align-items:baseline}
}
/* modules:end */
@media(min-width:800px){
${hero}{display:grid;grid-template-columns:${grid};gap:clamp(16px,3vw,52px);align-items:center}
${showcase?"":hero+">:is(div,section,figure){min-width:0;width:100%;max-width:100%;margin-inline:0}"}
${hero}>figure{order:${left||art==="above"?-1:1};min-width:0;${stacked?"width:min(100%,600px);margin:auto;":""}}
${stacked?hero+">div:first-child{max-width:880px;text-align:center;margin:auto}":""}
}
`;
}
