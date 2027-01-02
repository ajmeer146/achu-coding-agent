import type {Direction} from "./art-direction.js";

// Variation follows the approved brief. No generated CSS from the model is interpolated.
export function designSystem(d:Direction){
 const longest=Math.max(...d.title.split(/\s+/).map(word=>Array.from(word).length));
 const technical=d.type==="mono"||d.motif==="structure";
 const editorial=d.type==="serif";
 const round=d.motif==="bloom"||d.motif==="orbit";
 const body=technical?"system-ui,sans-serif":editorial?"'Trebuchet MS',sans-serif":"Arial,sans-serif";
 const shape=technical?"2px":round?"40px":"12px";
 const presentation=d.composition?.presentation;
 const mark=d.motif==="horizon"?"50% 50% 0 0":technical?"0":"50%";
 return `
body{font-family:${body};--shape:${shape}}
${presentation==="gallery"?`
body #list.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));align-items:start;gap:18px}
#list.gallery :is(h1,h2){grid-column:1/-1}
#list.gallery details{border:0;padding:clamp(18px,2vw,34px);background:color-mix(in srgb,var(--pop) 12%,transparent);border-radius:var(--shape)}
#list.gallery details:nth-of-type(2n){color:${d.paper};background:${d.ink}}
#list.gallery summary{display:flex;flex-direction:column;align-items:flex-start;gap:1rem}
#list.gallery summary small{display:block}
#list.gallery summary:after{align-self:end}
`:presentation==="ledger"?`
body #list.ledger{display:block}
#list.ledger details{border-top:2px solid}
#list.ledger summary b{font-size:clamp(1.5rem,3vw,3.3rem);text-transform:none}
@media(min-width:900px){#list.ledger summary{display:grid;grid-template-columns:auto minmax(0,1fr) minmax(0,1fr) 32px;align-items:center}}
`:""}
.brand:before{border-radius:${mark};background:repeating-linear-gradient(${technical?90:round?35:120}deg,currentColor 0 3px,transparent 3px 5px)}
nav a{display:inline-flex;align-items:center;min-height:44px}
:focus-visible{outline:3px solid currentColor;outline-offset:4px}
.action,button{border-radius:var(--shape);max-width:100%;overflow-wrap:anywhere}
.programme-note{grid-column:1/-1;margin:0 0 1.4rem;font-size:1rem}.story h2::first-letter{ text-transform:uppercase }
summary{min-height:44px}
details[open]{padding-inline:clamp(10px,2vw,28px);background:color-mix(in srgb,var(--pop) 10%,transparent)}
details[open] summary:after{content:'−'}
.hero p{font-size:clamp(1rem,1.42vw,1.34rem)}
${technical?".hero small,summary small{font-family:monospace}.hero h1{letter-spacing:-.04em}":""}
@media(min-width:960px){
.hero h1{line-height:1.06}
.poster .hero{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:3%}
.poster figure{border-radius:0;transform:rotate(-3deg);margin:3%}
.arch .hero{grid-template-columns:1fr 1.12fr}
.arch .story{padding-left:9%;border-left:4px solid var(--pop)}
body.spread .hero{grid-template-columns:1.22fr 1fr}
.split .hero figure{aspect-ratio:1.08;border-radius:var(--shape)}
}
.hero>div{min-width:0;container-type:inline-size}
.hero h1{text-wrap:balance;font-size:clamp(1.85rem,min(${d.title.length>48?4.15:d.title.length>28?5.05:6.1}vw,${Math.floor(149/Math.max(1,longest))}cqi),6.6rem)}
@media(max-width:740px){.hero h1{font-size:clamp(1.85rem,min(11vw,${Math.floor(149/Math.max(1,longest))}cqi),4.6rem)}}
${d.title===d.brand && longest<12?".hero h1{font-size:clamp(2.2rem,"+Math.min(32,Math.floor(142/longest))+"cqi,10rem);letter-spacing:-.065em;margin-block:.12em}":""}
@media(max-width:480px){.hero h1{overflow-wrap:anywhere}nav{gap:4px 12px}.action{padding-inline:18px}}
`;
}
