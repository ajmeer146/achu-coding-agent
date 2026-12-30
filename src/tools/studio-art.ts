
// Compose a subject illustration from the validated palette. Keep the SVG self-contained.
export function studioArt(subject:string,ink:string,paper:string,accent:string,seed:number){
 if(/\b(ceramics?|pottery|stoneware|clay|porcelain)\b/i.test(subject)){
  const dots=Array.from({length:90},(_,i)=>{
   const a=i*2.39996, r=8*Math.sqrt(i);
   return '<circle cx="'+Math.round(-25+Math.cos(a)*r)+'" cy="'+Math.round(55+Math.sin(a)*r)+'" r="'+(1+i%3/3)+'"/>';
  }).join("");
  return `<defs><linearGradient id="glaze"><stop stop-color="${paper}"/><stop offset=".3" stop-color="${paper}"/><stop offset="1" stop-color="${accent}"/></linearGradient></defs>
  <rect x="-210" y="-210" width="420" height="420" fill="${accent}"/>
  <circle cx="95" cy="-110" r="55" fill="${paper}" opacity=".65"/>
  <path d="M-210 76 Q-10 38 210 48V210H-210Z" fill="${ink}"/>
  <ellipse cy="147" rx="168" ry="16" fill="black" opacity=".26"/>
  <path d="M-62-137h74v77C12-26 82-31 82 60Q82 117 34 142H-84Q-132 114-132 60C-132-31-62-26-62-60Z" fill="url(#glaze)"/>
  <ellipse cx="-25" cy="-137" rx="37" ry="7" fill="${ink}" stroke="${paper}" stroke-width="4"/>
  <g fill="${ink}" opacity=".4">${dots}</g>
  <path d="M-123 17Q-25 48 72 17M-127 29Q-25 60 77 29" fill="none" stroke="${ink}" stroke-width="5"/>
  <path d="M119 68C172 40 174 122 121 109" fill="none" stroke="${accent}" stroke-width="13"/>
  <path d="M38 54H130L123 147H45Z" fill="${accent}"/><ellipse cx="84" cy="54" rx="46" ry="8" stroke="${paper}" stroke-width="4" fill="${ink}"/>
  <path d="M49 92q12-18 24 0t24 0t24 0" fill="none" stroke="${paper}" stroke-width="5"/>`;
 }
 if(/\b(jazz|vinyl|record label|music festival|records)\b/i.test(subject)){
  const rings=Array.from({length:18},(_,i)=>'<circle r="'+(70+i*5)+'"/>').join("");
  return `<rect x="-210" y="-210" width="420" height="420" fill="${accent}"/>
  <g transform="translate(-24 20) rotate(${seed%40-20})"><circle r="169" fill="${ink}"/>
  <g fill="none" stroke="${paper}" opacity=".28">${rings}</g>
  <path d="M0 0L-139-95A168 168 0 0 1-79-148ZM0 0L139 95A168 168 0 0 1 79 148Z" fill="${paper}" opacity=".18"/>
  <circle r="59" fill="${paper}"/><circle r="44" fill="${accent}"/><circle r="9" fill="${ink}"/></g>
  <path d="M151-155V37L95 115" fill="none" stroke="${paper}" stroke-width="12"/>
  <circle cx="151" cy="-155" r="26" fill="${ink}" stroke="${paper}" stroke-width="6"/>
  <path d="M109 96l-27 37" stroke="${paper}" stroke-width="22"/>`;
 }
}
