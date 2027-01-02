
// Compose a subject illustration from the validated palette. Keep the SVG self-contained.
export function studioArt(subject:string,ink:string,paper:string,accent:string,seed:number){
 if(/\b(?:cars?|automotive|motors?|dealership|auto detailing|sedan|coupe|showroom)\b/i.test(subject)){
  const wheel=(x:number)=>`<g transform="translate(${x} 55)"><circle r="35" fill="#101214"/><circle r="24" fill="#53606a" stroke="#fff" stroke-width="2"/>${Array.from({length:10},(_,i)=>`<path transform="rotate(${36*i})" d="M-2 -5L-5 -22H2L3 -5Z" fill="#dadde0"/>`).join("")}<circle r="6" fill="#1a1f29"/></g>`;
  return `<defs><linearGradient id="metal" x2="0" y2="1"><stop stop-color="white"/><stop offset=".34" stop-color="${accent}"/><stop offset=".8" stop-color="#323740"/><stop offset=".94" stop-color="${accent}"/></linearGradient></defs>
  <rect x="-210" y="-210" width="420" height="420" fill="${ink}"/>
  <path d="M-210 40L62 -210H210V60H-210Z" fill="${accent}" opacity=".7"/>
  <path d="M-210 70L210 7V210H-210" fill="${paper}" opacity=".2"/>
  <ellipse cy="88" rx="179" ry="10" fill="#000" opacity=".45"/>
  <path d="M-180 49L-175 8L-120 -7Q-83 -47 -19 -48Q28 -49 88 -9L147 4Q176 10 183 34L185 62Q178 70 151 70Q148 13 114 13Q72 13 73 71L-72 71Q-74 16 -111 16Q-151 16 -151 70L-178 64Z" fill="url(#metal)" stroke="${paper}" stroke-width="2"/>
  <path d="M-103 -8Q-77 -38 -27 -40L-21 -10ZM-17 -40Q19 -41 72 -9H-11Z" fill="#132230"/>
  <path d="M-86 5L114 10L50 22L-65 37M-166 4L-127 11L-169 16Z" fill="${paper}" opacity=".53"/>
  <path d="M135 12L169 18L175 27L145 23Z" fill="white"/><path d="M180 38L152 40L160 54H180Z" fill="#16191c"/>
  ${wheel(-112)}${wheel(112)}`;
 }
 if(/\b(?:florist|bouquet|floral|flowers?|botanical|bloom shop)\b/i.test(subject)){
  const blossom=(x:number,y:number,r:number,fill:string)=>`<g transform="translate(${x} ${y}) scale(${r})">${Array.from({length:9},(_,n)=>`<ellipse transform="rotate(${40*n+seed%40})" cy="-44" rx="19" ry="48" stroke="${ink}" stroke-width="1.7" fill="${fill}"/>`).join("")}<circle r="23" fill="${ink}"/><circle r="16" fill="#ffc857"/></g>`;
  return `<rect x="-210" y="-210" width="420" height="420" fill="${accent}"/><path d="M0 214Q30 100 -95 -28M14 214Q-56 55 58 -108M30 214L109 49" stroke="${ink}" stroke-width="7" fill="none"/><path d="M0 196Q-96 205 -163 90Q-45 67 0 196M10 150Q-5 50 65 8Q95 101 10 150M30 202Q111 115 201 154Q144 215 30 202" fill="${ink}"/>${blossom(-95,-30,1.1,paper)}${blossom(58,-109,.9,"#ffbb9c")}${blossom(110,51,.77,paper)}`;
 }
 if(/\b(?:bakery|patisserie|sourdough|artisan bread|baker)\b/i.test(subject)){
  return `<rect x="-210" y="-210" width="420" height="420" fill="${accent}"/><circle r="186" fill="${paper}"/><circle r="165" fill="none" stroke="${ink}"/><g transform="rotate(-31)"><ellipse cy="10" rx="164" ry="96" fill="#843414"/><ellipse rx="163" ry="93" fill="#ca6826"/><ellipse cy="-12" rx="148" ry="75" fill="#f5a540"/>${[-95,-45,5,55,105].map(x=>`<path transform="translate(${x} 0)" d="M-16 -57 Q28 -12 -3 54 Q7 -5 -16 -57Z" fill="#873b17" stroke="#ffe4a0" stroke-width="6"/>`).join("")}</g>`;
 }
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
 if(/\b(hiking|hikes?|trekking|mountaineering|alpine|trail running|backpacking)\b/i.test(subject)){
  const summit=seed%72-45;
  const trees=Array.from({length:17},(_,i)=>{
   const x=i*27-216,y=128+Math.floor(26*Math.sin(i*.46)),h=24+((seed+i*29)%61);
   return '<path transform="translate('+x+' '+y+') scale('+(h/100).toFixed(2)+')" d="M0-100L-17-59H-10L-24-24H-16L-31 4H31L16-24H24L10-59H17Z"/>';
  }).join("");
  return `<rect x="-210" y="-210" width="420" height="420" fill="${accent}"/>
   <circle cx="83" cy="-78" r="68" fill="${paper}"/>
   <path d="M-210 41L-126-45L-84-19L26-90L90-22L182-68L210-23V210H-210Z" fill="${paper}" opacity=".5"/>
   <g transform="translate(${summit} 0)">
    <path d="M-280 104L-97-29L-69-28L0-126L46-59L70-53L260 115V211H-280Z" fill="${ink}"/>
    <path d="M-69-28L0-126L46-59L70-53L132 4L63-29L31-19L12-61L-11-48L-9-83L-41-36Z" fill="${paper}"/>
    <path d="M-213 71L-97-29L-115 4L-64-13L-152 65ZM-42 24L-12-18L-21 19L-7 10L-27 49Z" fill="${accent}"/>
   </g>
   <path d="M-210 32Q-85 86 52 47T210 39V210H-210Z" fill="${accent}"/>
   <g fill="${ink}">${trees}<path d="M-210 95Q-37 164 210 91V211H-210Z"/></g>
   <path d="M38 66C-99 100 98 100 6 133S-80 162-35 210H48C-72 147 108 147 49 107S-27 89 38 66" fill="${paper}"/>`;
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
