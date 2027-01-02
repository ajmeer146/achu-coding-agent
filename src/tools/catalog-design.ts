import type {Direction} from "./art-direction.js";
import {composeSections,compositionCSS} from "./composition.js";
import {relevantDirection} from "./editorial.js";
import {readable} from "./showcase.js";
import type {shopBrief} from "./shop.js";

type Catalog=NonNullable<ReturnType<typeof shopBrief>>;

// Check the actual subject before applying model text, layout or modules together.
export function catalogDirection({kind}:Catalog,d?:Direction){
 if(!d)return;
 const copy=d.title+" "+d.intro+" "+d.entries.map(item=>item.name).join(" ");
 switch(kind){
  case "cup": return /\b(coffee|latte|espresso|cappuccino|brew|roast|mocha|beans?)\b/i.test(copy)?d:undefined;
  case "cone": return /\b(ice cream|gelato|scoops?|sundae|sorbet|cone)\b/i.test(copy)?d:undefined;
  case "leaf": return /\b(plant\w*|greenery|leaves|foliage|succulents?)\b/i.test(copy)?d:undefined;
  default: return relevantDirection(kind,d)?d:undefined;
 }
}

export function styleCatalog(files:Record<string,string>,catalog:Catalog,d:Direction){
 const {paper,accent,layout,type,composition:plan}=d;
 const ink=readable(paper,d.ink);
 const button=readable(accent,paper);
 const food=["mandhi","biryani","restaurant"].includes(catalog.kind);
 const portfolio=catalog.kind==="portfolio";
 const shop=["cup","cone","leaf"].includes(catalog.kind);
 const radius=layout==="arch"?"50% 50% 12px 12px":layout==="poster"?"0":layout==="spread"?"4px 34% 4px 4px":"20px";
 const font=type==="serif"?"Georgia,serif":type==="mono"?"monospace":"system-ui,sans-serif";
 files["styles.css"]+=`
 body.${catalog.kind}{--paper:${paper};--ink:${ink};--accent:${accent}}
 ${shop?`body#top{background:${paper};color:${ink}}
 body#top dialog{background:${paper};color:${ink}}
 body#top #add{background:${accent};color:${button}}
 body#top main section{min-width:0;container-type:inline-size}
 body#top main section h1{font-size:clamp(1.9rem,min(7.2vw,${Math.floor(145/Math.max(3,...d.title.split(/\s+/).map(s=>s.length)))}cqi),6rem)}
 body#top .module>div>div{display:block}
 @media(max-width:740px){body#top main section h1{font-size:clamp(1.9rem,min(12vw,16cqi),4.5rem)}}`:""}
 body main h1{font-family:${font};line-height:1.04}
 body button,body .action,body .cta{color:${button};background:${accent}}
 body button[aria-pressed=true],body button:hover,body .action:hover,body .cta:hover{background:${ink};color:${paper}}
 :focus-visible{outline:3px solid currentColor;outline-offset:4px}
 body main figure>:first-child{border-radius:${radius}}
 body header strong{font-family:${font};max-width:100%}
 body nav a{display:inline-flex;align-items:center;min-height:44px}
 body main>div,body .grid article{min-width:0}
 body main>div{container-type:inline-size}
 body main>div h1{font-size:clamp(1.85rem,min(${portfolio?12:7.2}vw,${Math.floor(148/Math.max(3,...(portfolio?catalog.brand:d.title).split(/\s+/).map(s=>s.length)))}cqi),8rem)}
 @media(max-width:740px){body main>div h1{font-size:clamp(1.9rem,min(12vw,${Math.floor(148/Math.max(3,...(portfolio?catalog.brand:d.title).split(/\s+/).map(s=>s.length)))}cqi),5rem)}}
 @media(min-width:900px){body main{flex-direction:${layout==="spread"?"row-reverse":"row"}}}
 ${food?`
 body #catalog{gap:clamp(16px,3vw,50px)}
 body #catalog article{padding-top:22px;border-top:3px solid var(--accent)}
 body #catalog h2{font-family:${font};line-height:1.13}
 body main figure figcaption{border-radius:40px;padding:9px 15px}
 `:portfolio?`
 body .grid article{border-bottom:1px solid var(--ink);padding-bottom:24px}
 body .grid article button{border-radius:6px}
 body #catalog article svg{border-radius:4px}
 body .grid h2{font-family:${font}}
 @media(min-width:900px){body #catalog article:nth-child(2){padding-top:44px}}
 `:""}`;
 if(!plan)return;
 const placeholder="<!--selection-->";
 const [before,after]=composeSections(plan,placeholder,"").split(placeholder);
 const home=files["index.html"];
 const end=home.includes('<section class="spread" id="contact"')?'<section class="spread" id="contact"':home.includes("<footer>")?"<footer>":"</body>";
 files["index.html"]=home.replace("</main>",()=>"</main>"+before).replace(end,()=>after+end);
 files["styles.css"]+=compositionCSS(plan,accent,button,false)+"body>.module{width:min(100%,1200px)}";
}
