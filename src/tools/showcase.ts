import {composeSections,compositionCSS,emblem} from "./composition.js";
import {studioArt} from "./studio-art.js";
import {designSystem} from "./design-system.js";
import type {Direction} from "./art-direction.js";
import {contactForm,formScript} from "./shop.js";
import {enquiryServer} from "./enquiries.js";

function luminance(color:string){
 const [r,g,b]=color.slice(1).match(/../g)!.map(c=>parseInt(c,16)/255)
   .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
export function readable(bg:string,fg:string){
 const a=luminance(bg), b=luminance(fg);
 return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5?fg:a>.179?"#000000":"#ffffff";
}
const esc=(s:string)=>s.replaceAll("&","&amp;").replaceAll('"',"&quot;");

export function showcase(d:Direction,multi:boolean,photo:boolean,brief=d.subject){
 const ink=readable(d.paper,d.ink);
 const font={serif:'Georgia,serif',sans:'Arial,sans-serif',mono:'"Courier New",monospace'}[d.type];
 const styles=`
*{box-sizing:border-box}body{margin:auto;background:${d.paper};color:${ink};font:17px/1.55 Arial,sans-serif;overflow-wrap:anywhere;--pop:${d.accent};--rule:color-mix(in srgb,currentColor 24%,transparent)}
header,main,footer{width:min(90%,1380px);margin:auto}
header,nav,footer,.brand{display:flex;align-items:center;gap:1.6rem;flex-wrap:wrap}
header,footer{justify-content:space-between;padding:20px 0;border-bottom:1px solid var(--rule)}
.brand{font-weight:750;letter-spacing:-.05em;font-size:1.35rem;gap:10px;max-width:100%}
.brand:before{content:'';width:23px;height:23px;background:repeating-linear-gradient(65deg,currentColor 0 3px,transparent 3px 5px);border-radius:50%;flex:none}
nav{font-size:15px}a{color:inherit;text-decoration:none;padding:8px 0}a:hover{text-decoration:underline;text-underline-offset:5px}
.hero{display:grid;grid-template-columns:1.08fr 1fr;align-items:center;gap:5%;padding:clamp(34px,5vw,86px) 0}
.hero>*{min-width:0}small{font:600 .78rem/1.5 Arial;letter-spacing:.13em;text-transform:uppercase}
h1,h2{font-family:${font};font-weight:${d.type==="serif"?400:700};letter-spacing:-.055em;line-height:1.01;text-wrap:balance;margin:.3em 0}
h1{font-size:clamp(2.7rem,${d.title.length>41?4.75:6.3}vw,6.8rem)}
h2,.sub h1{font-size:clamp(2rem,4.3vw,4.8rem)}
p{max-width:54ch;margin:1.1em 0 1.6em;text-wrap:pretty}
.action,button{display:inline-flex;justify-content:space-between;gap:22px;align-items:center;border:0;background:${ink};color:${d.paper};padding:15px 24px;border-radius:${d.layout==="poster"?4:45}px;font:600 16px Arial;cursor:pointer;max-width:100%}
.action:after{content:'↗';font-size:1.2em}.action:hover,button:hover{background:var(--pop);color:${readable(d.accent,ink)}}
figure{margin:0;overflow:hidden;background:var(--pop);border-radius:6px;position:relative;aspect-ratio:1}
figure svg,figure img{width:100%;height:100%;display:block;object-fit:cover}
figure img{position:absolute;inset:0}.arch figure svg{transform:translateY(4%)}
.arch figure{border-radius:50% 50% 4px 4px}
body.spread figure{order:-1;border-radius:50%}
.poster .hero{grid-template-columns:1.5fr 1fr;background:${ink};color:${d.paper};padding:5%;margin:3vw 0}
.poster .action{background:var(--pop);color:${readable(d.accent,ink)}}
section{padding:clamp(30px,5vw,84px) 0;border-bottom:1px solid var(--rule)}
details{border-top:1px solid var(--rule);padding:20px 0}
summary{display:grid;grid-template-columns:3em 1fr 1.25fr 28px;gap:3%;cursor:pointer;align-items:center}
summary b{font:600 clamp(1.25rem,2.3vw,2.3rem)/1.2 ${font};letter-spacing:-.04em}
summary:after{content:'+';font-size:26px}details[open] summary:after{content:'−'}
details p{border-left:5px solid var(--pop);padding-left:20px}
.arch details,.poster details{margin:0}
@media(min-width:900px){
.arch #list,body.spread #list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2vw}
.arch #list :is(h1,h2),body.spread #list :is(h1,h2){grid-column:1/-1}
body:is(.arch,.spread) summary{display:flex;flex-direction:column;align-items:start;gap:16px}
body:is(.arch,.spread) summary small{background:var(--pop);color:${readable(d.accent,ink)};padding:8px 12px;border-radius:22px}
.poster summary b{font-weight:800;text-transform:uppercase}
}
.story,section.spread:has(>form){display:grid;grid-template-columns:1fr 1fr;column-gap:7%;align-items:start}
form{grid-column:2;grid-row:1/3}
input,textarea{display:block;width:100%;background:transparent;color:inherit;font:inherit;padding:12px;border:1px solid currentColor;border-radius:6px;margin:6px 0 18px}
textarea{min-height:112px}button{margin:0 8px 10px 0}
@media(max-width:740px){
header,nav{gap:8px 18px}nav{width:100%;justify-content:space-between;font-size:14px}
.hero,.poster .hero,.story,section.spread:has(>form){display:flex;flex-direction:column;align-items:stretch;gap:28px}
body.spread figure{order:0}figure{width:100%;max-width:480px;margin:auto}
summary{grid-template-columns:1fr 32px;gap:8px}summary small{display:none}summary span{grid-row:2;grid-column:1/-1}
h1{font-size:clamp(2.25rem,10vw,4.6rem)}body{font-size:16px}}
@media(prefers-reduced-motion:no-preference){.action,button{transition:transform .18s}.action:hover,button:hover{transform:translateY(-2px)}}
`;
 const brand=esc(d.brand);
 const route=(key:string)=>multi?key+".html":key==="menu"?"#list":"#"+key;
 const art=figure(d,ink,photo,brief);
 const header=`<header><a class="brand" href="${multi?"index.html":"#top"}">${brand}</a><nav><a href="${route("menu")}">${esc(d.collection)}</a><a href="${route("about")}">About</a><a href="${route("contact")}">Contact ↗</a></nav></header>`;
 const hero=`<div class="hero"><div><small>${esc(d.subject)}</small><h1>${esc(d.title)}</h1><p>${esc(d.intro)}</p><a class="action" href="${route("menu")}">${esc(d.action.toLowerCase().includes(d.collection.toLowerCase()) && !/book|sign|join|buy|schedule|register|enrol|start|order|reserve|contact/i.test(d.action)?d.action:"Explore "+d.collection)}</a></div>${art}</div>`;
 const event=/\b(festival|conference|concert|exhibition|summit|convention|expo|symposium)\b/i.test(brief);
 const sample=event?'<p class="programme-note">Programme preview · Sample events only. Dates, venues and admission are unconfirmed.</p>':"";
 const presentation=d.composition?.presentation??"index";
 const list=`<section id="list" class="${presentation}"><h2>${esc(d.collection)}</h2>${sample}${d.entries.map((item,i)=>`<details><summary><small>0${i+1}</small><b>${esc(item.name)}</b><span>${esc(item.summary)}</span></summary><p>${esc(item.detail)}</p><a href="${route("contact")}">Ask about ${esc(item.name)} ↗</a></details>`).join("")}</section>`;
 const story=`<section id="about" class="story"><h2>${esc(d.storyTitle)}</h2><p>${esc(d.story)}</p></section>`;
 const contact=contactForm(brand).replace("<section ",'<section id="contact" ');
 function page(content:string,sub=false){
  return `<!doctype html><html lang="${/[\u0b80-\u0bff]/.test(d.title)?"ta":"en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${brand} · ${esc(d.subject)}</title><link rel="stylesheet" href="styles.css"><script defer src="script.js"></script></head><body id="top" class="${d.layout} ${sub?"sub":""}">${header}<main>${content}</main><footer>${brand}<a href="${multi?"index.html":"#top"}">Back to top ↑</a></footer></body></html>`;
 }
 const files:Record<string,string>={"styles.css":styles+designSystem({...d,ink})+(d.composition?compositionCSS(d.composition,d.accent,readable(d.accent,ink),true):""),"script.js":formScript,"index.html":page(hero+composeSections(d.composition,list,story)+(multi?"":contact.replaceAll("h1>","h2>")))};
 if(multi)Object.assign(files,{"menu.html":page(list.replaceAll("h2>","h1>"),true),"about.html":page(story.replaceAll("h2>","h1>")+list,true),"contact.html":page(contact,true),"enquiries.mjs":enquiryServer()});
 return files;
}

// A bounded vector vocabulary keeps provider output out of XML, CSS and executable code.
function figure(d:Direction,ink:string,photo:boolean,brief:string){
 const seed=Array.from(d.brand+d.title).reduce((n,c)=>(n*31+c.codePointAt(0)!)>>>0,0);
 const parts=16+seed%10, tilt=seed%70-35;
 const paths=emblem(d.composition?.drawing);
 const custom=paths&&d.composition?.drawing && d.composition.drawing.length>=3?
  '<g transform="translate(-164 -164) scale(3.28)" color="'+ink+'" style="--stamp:'+d.paper+'">'+paths.replace(/^<svg[^>]*>|<\/svg>$/g,"")+'</g>':undefined;
 const extra=studioArt(brief+" "+d.subject,ink,d.paper,d.accent,seed)??scene(d,ink,seed)??custom;
 const symbol={
  horizon:"",structure:"",sound:"",
  fold:'<path d="M-130 -110 124 -160 20 90 -126 133Z"/>',
  ribbon:'<path d="M-54 -84H54A84 84 0 0 1 54 84H-54A84 84 0 0 1-54 -84Z"/>',
  bloom:'<path d="M0 -173C64 -160 64 20 0 33C-64 20 -64 -160 0 -173Z"/>',
  orbit:'<path d="M174 0A174 66 0 1 0-174 0A174 66 0 1 0 174 0Z" fill="none" stroke-width="8"/>'
 }[d.motif];
 const strokes=extra?"":Array.from({length:parts},(_,i)=>{
  const t=i/(parts-1), radial=d.motif==="bloom"||d.motif==="orbit";
  const rotation=tilt+t*(radial?360:110);
  const offset=radial?0:Math.round((t-.5)*125);
  const fill=i===parts-1?ink:i%2===0?d.paper:d.accent;
  return `<g fill="${fill}" stroke="${ink}" transform="translate(0 ${offset}) rotate(${rotation.toFixed(1)})">${symbol}</g>`;
 }).join("");
 const abstract=`<g transform="scale(.86)">${strokes}</g><circle r="42" fill="${d.paper}"/><text text-anchor="middle" y="16" font-family="Georgia" font-size="50" fill="${ink}">${esc(Array.from(d.brand)[0])}</text>`;
 return `<figure><svg viewBox="-210 -210 420 420" aria-hidden="true">${extra??abstract}</svg>${photo?'<img width="720" height="720" alt="'+esc(d.subject)+'" src="cover.webp">':""}</figure>`;
}

// Vector scenes are composed from validated colors and numbers only.
function scene(d:Direction,ink:string,seed:number){
 const repeat=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join("");
 const cx=seed%140-70;
 if(d.motif==="horizon"){
  const ridge=repeat(7,i=>{
   const y=i*40-65,x=Math.round(110*Math.sin(seed+i));
   return `<path fill="${[ink,d.paper,d.accent][i%3]}" d="M-220 ${y} Q${x} ${y-122} 8 ${y} T220 ${y-9} V230H-220Z"/>`;
  });
  return `<circle cx="${cx}" cy="-96" r="69" fill="${d.paper}"/>${ridge}`;
 }
 if(d.motif==="sound"){
  return repeat(36,i=>{
   const h=18+Math.round(135*Math.abs(Math.sin(i*.17+seed)*Math.cos(i*.29)));
   return `<path stroke="${i%7===0?d.paper:ink}" stroke-width="7" stroke-linecap="round" d="M${i*10-175} -${h}v${2*h}"/>`;
  });
 }
 if(d.motif==="structure"){
  return `<circle cx="${cx}" cy="-80" r="98" fill="${d.paper}"/>`+repeat(8,i=>{
   const x=i*52-210,y=20+Math.round(120*Math.cos(seed+i*.55));
   return `<path d="M${x} ${y}l34 -23 18 12v310h-52Z" fill="${ink}"/><path d="M${x} ${y}l34 -23v300h-34Z" fill="${d.paper}" stroke="${ink}"/>`+
    repeat(6,j=>`<path d="M${x+5} ${y+12+j*24}l24 -16v6l-24 16Z" fill="${ink}"/>`);
  });
 }
}
