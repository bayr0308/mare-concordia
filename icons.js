'use strict';
const drawIcon={
  play:'<path d="M7 4.5 20 12 7 19.5Z" fill="currentColor" stroke="none"/>',
  arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  back:'<path d="M21 12H4m6-6-6 6 6 6"/>',
  right:'<path d="m9 6 6 6-6 6"/>',
  left:'<path d="m15 6-6 6 6 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  close:'<path d="m5 5 14 14m0-14L5 19"/>',
  check:'<path d="m3.5 12.5 5.2 5.2L20 6.4"/>',
  home:'<path d="m2 11 10-8 10 8M5 10v10h5v-6h4v6h5V10"/>',
  friends:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M15 5a3.4 3.4 0 0 1 0 6.4M17 14a6 6 0 0 1 4.5 6"/>',
  save:'<path d="M5 3h12l3 3v15H4V3zM8 3v6h8V3M8 21v-8h8v8"/>',
  load:'<path d="M3 17.5V6a1 1 0 0 1 1-1h5l2 2h8v3M3 18l3-7h16l-3.5 8H3z"/>',
  historic:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2M1.5 7l.3 4 3.4-1.6"/>',
  book:'<path d="M12 6C9 4.3 6 4 2.5 4v14c3 0 6 0 9.5 2 3.5-2 6.5-2 9.5-2V4C18 4 15 4.3 12 6v14M6 8l3 .7m-3 3.2 3 .7m6-3.9 3-.7m-3 4.6 3-.7"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.6 2.5A3 3 0 0 0 12 14m0 3v.2"/>',
  settings:'<circle cx="12" cy="12" r="3.2"/><path d="m9.5 4 .8-2h3.4l.8 2 2.1.9 2-.8 2.4 2.5-.9 2 .8 2.1 2.1.7v3.2l-2.1.7-.8 2 .9 2-2.4 2.5-2-.9-2.1.9-.8 2h-3.4l-.8-2-2.1-.9-2 .9L3 19.3l.9-2-.8-2-2.1-.7v-3.2l2.1-.7.8-2.1-.9-2L5.4 4l2 .8z" transform="translate(1.2 .3) scale(.9)"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zM15.5 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  layers:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  flag:'<path d="M5 22V3m0 1c6-4 9 4 16 0l-2 5 2 5c-8 4-10-4-16 0"/>',
  army:'<path d="M4 12a8 8 0 0 1 16 0v1H4Zm2 1v6l4 2v-5l-4-3m12 0v6l-4 2v-5l4-3M12 4v5M9 3l1-1h4l1 1M3 13h18"/>',
  march:'<path d="M5 19 19 5m-8 0h8v8M4 7l3-3m-4 9 6-6m2 14 6-6m0 6 3-3"/>',
  sword:'<path d="M4 20 8 16m-3-4 7 7M8 15 18 4l3-1-1 4L10 17m3-4 7 7m-1-8-7 7M9 11 4 6 3 3l4 1 5 5"/>',
  crown:'<path d="M3 6l5 6 4-8 4 8 5-6-2.5 11h-13ZM6 20h12"/><circle cx="12" cy="4" r="1"/>',
  laurel:'<path d="M9 4C-1 11 5 20 14 21m1-17c10 7 4 16-5 17M6 8l2-4m-4 8-2-2m3 6-3-1m16-7-2-4m4 8 2-2m-3 6 3-1"/><path d="m12 6 1.65 3.6 3.8.4-2.85 2.7.7 3.7-3.3-1.9-3.3 1.9.7-3.7L6.5 10l3.85-.4z" fill="currentColor" stroke="none"/>',
  city:'<path d="M3 20h18M5 17V8H3V5h3v2h3V5h3v3h-2v9m2 0V9h3V6h3v3h2v8M6 12h2m7 1h2M4 17h16"/>',
  wall:'<path d="M3 20V4h4v4h3V4h4v4h3V4h4v16h-6v-4a3 3 0 0 0-6 0v4zM3 11h18"/>',
  temple:'<path d="M2 9h20L12 3zM5 11v7m4-7v7m6-7v7m4-7v7M4 18h16M2 21h20"/>',
  scroll:'<path d="M7 17V5a2 2 0 0 0-4 0v2h4M5 3h13a2 2 0 0 1 2 2v13a3 3 0 1 1-6 0v-1H3v1a3 3 0 0 0 3 3h11M10 8h7m-7 4h6"/>',
  science:'<path d="M4 21q3-8 12-15M7 16Q5 3 21 3q0 11-8 12l-3-1 1 2zM4 21h15"/>',
  grain:'<path d="M11.5 21 15 7m0 0q-2-3 1.5-5.3Q18 6 15 7Zm-2 5Q8 10 9 5q4 1 4 7Zm1 0q1-5 7-5-1 5-7 5Zm-2 5q-5-1-6-6 5 0 6 6Zm1 0q1-4 7-4-1 4-7 4Z"/>',
  coin:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6.6" stroke-width=".9"/><path d="m12 8 2.7 4-2.7 4-2.7-4z" fill="currentColor" stroke="none"/>',
  trade:'<path d="M3 8h17l-5-5M21 16H4l5 5"/>',
  sun:'<circle cx="12" cy="12" r="4.3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  ship:'<path d="M2 15h20l-4 5H7zM12 3v12M9 5l-5 7h5zm6-1q6 4 5 8h-5zM3 22q3-1.4 6 0t6 0 6 0"/>',
  diplomacy:'<path d="m2 6 4-2 4 11-4 2zm20 0-4-2-4 11 4 2zM7 7l4-1 6 2M9 12l4 4 3 2-2 2-5-3-2-1M16 8l-3 4-4-1"/>',
  clock:'<circle cx="12" cy="12" r="8.8"/><path d="M12 6v6l4 2"/>',
  undo:'<path d="m8 5-5 5 5 5M3 10h10q8 0 8 9"/>',
  edit:'<path d="m4 16 12-12 4 4L8 20l-5 1zm10-9 4 4"/>',
  pin:'<path d="M12 22S5 14.5 5 9a7 7 0 1 1 14 0c0 5.5-7 13-7 13z"/><circle cx="12" cy="9" r="2.5"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v13h1"/>',
  down:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  up:'<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
  risk:'<path d="M12 3 1.7 21h20.6zM12 10v4m0 3.5v.1"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 12v5m0-10v.6"/>'
};
function ic(name,size=20){
 return '<svg class="icon i-'+name+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(drawIcon[name]||'')+'</svg>';
}
const marks=[
  '<path d="M27 21 13 13 4 12l4 8 10 5L8 22l6 8 11 2-10 3 5 4 8-3-5 13 9-5 9 5-5-13 8 3 5-4-10-3 11-2 6-8-10 3 10-5 4-8-9 1-14 8-2-5h5l-5-5-8 1 3 4z"/><path d="M11 45h42v3H11zM18 51h28v2H18z"/>',
  '<circle cx="32" cy="15" r="7"/><path d="m32 26 15 26H17zM13 25h38v4H13zM10 18l5 2 4 7h-5zm44 0-5 2-4 7h5z"/>',
  Array.from({length:16},(_,i)=>'<path transform="rotate('+i*22.5+' 32 32)" d="m32 '+(i%2?10:4)+' 3 '+(i%2?15:21)+'-3 5-3-5Z"/>').join('')+'<circle cx="32" cy="32" r="7"/>',
  '<g fill="none" stroke="currentColor" stroke-width="4"><path d="M32 29C12 14 26 7 32 7s20 7 0 22v25M16 30h32M25 51h14"/></g><path d="M10 21 27 33l-8 2zm44 0L37 33l8 2z"/>',
  '<g fill="none" stroke="currentColor" stroke-width="4"><circle cx="32" cy="15" r="6"/><path d="M32 21v31M18 26h28M12 35q2 15 20 17 18-2 20-17"/></g><path d="M8 30v13l11-8zm48 0v13l-11-8z"/>',
  '<path d="M32 5q-11 7-6 13-13-5-10 7-13 2-4 12l11 6-9 6 10 1 6-4v10h4V46l6 4 10-1-9-6 11-6q9-10-4-12 3-12-10-7 5-6-6-13zm-1 14h2l1 14 9-6-9 12-2 4-2-4-9-12 9 6z" fill-rule="evenodd"/>',
  '<path d="M6 10q8 13 20 9l6 4 6-4q12 4 20-9-1 15-15 17l-2 14-9 12-9-12-2-14Q7 25 6 10zm15 17 5 7 3-4zm22 0-5 7-3-4zM28 42v4h8v-4z" fill-rule="evenodd"/>',
  '<path d="M38 7A25 25 0 1 0 57 42 23 23 0 0 1 38 7Z"/><path d="m43 12 3 10 10-3-6 8 8 6-11-1 1 11-6-8-8 6 3-10-10-4 11-2z"/>',
  '<path d="M12 49h40v4H12zM18 28h5v18h-5zm12 0h5v18h-5zm12 0h5v18h-5zM9 24l23-14 23 14z"/>'
];
function crest(i,size=48){
  const c=book.realms[i]?.color||'#725a49';
  return '<span class="crest" style="--ink:'+c+';--size:'+size+'px"><svg aria-hidden="true" viewBox="0 0 64 64" fill="currentColor">'+marks[i]+'</svg></span>';
}
function branch(){
 return Array.from({length:11},(_,i)=>{
 const t=(i+1)/12,a=.16+t*1.93,x=53-45*Math.sin(a),y=8+45*Math.cos(a);
 return '<g transform="translate('+x+' '+y+') rotate('+(a*180/Math.PI-90)+')"><path d="M0 0q-6-1-6-10Q1-6 0 0"/><path d="M0 0Q1-7 7-8 5-1 0 0"/></g>'
 }).join('');
}
function emblem(){
 const leaves=branch();
 return '<svg class="emblem" aria-hidden="true" viewBox="0 0 106 75" fill="currentColor"><g transform="translate(0 16)"><g>'+leaves+'</g><g transform="translate(106) scale(-1 1)">'+leaves+'</g></g><path d="M26 48h54l-9 8H37l-7-4-5 1zM51 12h2v36h-2zm-4 6v26H32q12-9 15-26zm10 0q14 6 17 26H57zM53 12l14 3-14 2z"/><path d="M30 59q4-3 12 0t12 0 12 0 12 0M16 35Q13 61 62 70m28-35Q93 61 44 70" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
}

