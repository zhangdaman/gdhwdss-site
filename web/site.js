{
const root=document.documentElement,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const MAIL='zhangdan0613@gmail.com',WX='zhangdan6904';
const MSG={zh:{sent:'已复制。你可以发到 '+MAIL+'，或加微信 '+WX+'。',empty:'先写几句，或者从上面选个话题。',fail:'没能自动复制，请手动选中文字复制。',ok:'已复制',title:'张丹 · AI 产品经理 · 独立开发者'},en:{sent:'Your note is copied. Send it to '+MAIL+' or WeChat '+WX+'.',empty:'Write a few lines first, or choose a topic above.',fail:"Couldn't copy automatically. Please select the text and copy it.",ok:'Copied',title:'Dan Zhang · AI Product Manager & Independent Developer'}};
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const L=()=>root.lang==='en'?'en':'zh';
function setLang(l){root.lang=l==='en'?'en':'zh-CN';document.title=MSG[l].title;for(const el of $$('[data-zh]'))el.setAttribute(el.dataset.attr,el.dataset[l]);$('#stat').textContent='';try{localStorage.setItem('lang',l)}catch(e){}}
let saved=null;try{saved=localStorage.getItem('lang')}catch(e){}
setLang(saved==='en'?'en':'zh');
$('#lang').addEventListener('click',()=>setLang(L()==='en'?'zh':'en'));

const film=$('#film'),play=$('#play');
const desktopCues=[
  [
    0.0,
    1.031,
    "Dan Zhang  /  Independent Developer"
  ],
  [
    1.031,
    3.68,
    "I build products around the little things\nthat make everyday life fun."
  ],
  [
    3.773,
    5.559,
    "Petrelic turns a photo into a bead pattern."
  ],
  [
    5.564,
    7.369,
    "Match the shades and count the beads of each color."
  ],
  [
    7.514,
    8.93,
    "Luyan finds the highlights in a longer video."
  ],
  [
    8.934,
    11.138,
    "Cut a highlight into a vertical clip."
  ],
  [
    11.25,
    13.523,
    "My current project, Toevibe  /  3D sock customization"
  ],
  [
    13.528,
    14.995,
    "One photo becomes an all-over print."
  ],
  [
    15.0,
    16.875,
    "360° print  /  Design preview"
  ],
  [
    16.884,
    20.588,
    "One photo, four colorways."
  ],
  [
    20.625,
    22.453,
    "How does a flat print wrap around the sock?"
  ],
  [
    22.5,
    24.248,
    "Before  /  A motif crosses the heel seam."
  ],
  [
    24.253,
    26.109,
    "After  /  The print leaves room for the heel."
  ],
  [
    26.25,
    29.981,
    "Dan Zhang  /  Independent Developer\nLet’s talk about the product you have in mind."
  ]
];
const mobileCues=[
  [0,3,"I build products around the little things that make everyday life fun."],
  [3,6.25,"Petrelic turns a photo into a bead pattern."],
  [6.25,9.5,"Zoom in to see the color code of each bead."],
  [9.5,12.75,"Check how many beads you need in each color."],
  [12.75,16,"Preview the result and export your pattern."],
  [16,19.25,"Luyan finds short clips in a long interview."],
  [19.25,22.5,"Compare the suggested highlights."],
  [22.5,26.2,"Crop for mobile and add word-by-word captions."],
  [26.2,29,"Export a short video and the text for your post."],
  [29,32.25,"Toevibe turns your photo into an all-over print."],
  [32.25,35.5,"Rotate the sock and try four colorways."],
  [35.5,38.75,"Adjust the pattern so the heel won’t cut through the photo."],
  [38.75,42,"Compare a prototype with the design before production."],
  [42,45,"Dan Zhang · Independent Developer\nLet’s talk about your next product."]
];
const smallScreen=matchMedia('(max-width: 620px)');
const english=window.VTTCue && film.addTextTrack ? film.addTextTrack('subtitles','English','en') : null;
function syncLanguage(){
  if(english)english.mode=L()==='en'?'showing':'disabled';
}
$('#lang').addEventListener('click',syncLanguage);
function chooseFilm(){
  // Do not restart playback when the phone rotates or the window is resized.
  if(play.hidden)return;
  const mobile=smallScreen.matches;
  const file=mobile?'web/portrait.mp4':'web/showreel.mp4';
  const duration=mobile?45:30;
  film.parentElement.classList.toggle('vertical',mobile);
  film.poster=mobile?'web/mobile-cover.jpg':'web/cover.jpg';
  if(film.getAttribute('src')!==file)film.src=file;
  play.dataset.zh='播放短片《产品开发作品集》，'+duration+' 秒';
  play.dataset.en='Play the '+duration+'-second showreel';
  play.setAttribute('aria-label',play.dataset[L()]);
  const label=play.querySelector('time');
  label.textContent='00:'+duration;
  label.dateTime='PT'+duration+'S';
  if(english){
    english.mode='hidden';
    for (const cue of Array.from(english.cues||[]))english.removeCue(cue);
    for (const [a,b,s] of (mobile?mobileCues:desktopCues))english.addCue(new VTTCue(a,b,s));
    syncLanguage();
  }
}
function showPoster(){
  film.controls=false;
  play.hidden=false;
  chooseFilm();
}
showPoster();
smallScreen.addEventListener('change',chooseFilm);
play.addEventListener('click',async()=>{
  $('#film-cta').hidden=true;
  play.hidden=true;
  film.controls=true;
  try { await film.play(); film.focus({preventScroll:true}); }
  catch { showPoster(); play.focus({preventScroll:true}); }
});
film.addEventListener('ended',()=>{
  const restore=document.activeElement===film;
  showPoster();
  film.load();
  $('#film-cta').hidden=false;
  play.parentElement.classList.add('done');
  play.querySelector('.z').textContent='再看一遍';
  play.querySelector('.e').textContent='Replay';
  if(restore) play.focus({preventScroll:true});
});
const nav=$('#nav'),menu=$('#menu');
menu.addEventListener('click',()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o)});
function closeMenu(){nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}
$$('#links a, #nav .logo').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('click',e=>{if(!nav.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.classList.contains('open')){closeMenu();menu.focus()}});
(() => {
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const lang=()=>document.documentElement.lang==='en'?'en':'zh';
  const reveal=$('#reveal');
  function update(){
    const value=Number(reveal.value);
    reveal.parentElement.style.setProperty('--x',value+'%');
    reveal.setAttribute('aria-valuetext',lang()==='en'?value+'% before, '+(100-value)+'% after':'调整前 '+value+'%，调整后 '+(100-value)+'%');
    $('.onleft').style.opacity=value<18?0:1;
    $('.onright').style.opacity=value>82?0:1;
  }
  reveal.addEventListener('input',update);
  $('#lang').addEventListener('click',update);
  update();
  const film=$('#film'), demo=$('#example'), watch=$('#watch');
  watch.addEventListener('click',async()=>{
    film.pause(); watch.hidden=true;
    try {videoReset();await demo.play()}
    catch {demo.controls=true}
  });
  function videoReset(){demo.currentTime=0}
  demo.addEventListener('ended',()=>{watch.hidden=false;demo.load()});
  film.addEventListener('play',()=>{if(!demo.paused){demo.pause();watch.hidden=false}});
  const views=$$('.prints img'), steps=$$('.steps button');
  // Warm the other two views only once the pattern is close to the viewport.
  if('IntersectionObserver' in window){
    const warm=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting))return;
      views.forEach(v=>v.loading='eager');
      warm.disconnect();
    },{rootMargin:'360px'});
    warm.observe($('.prints'));
  }
  steps.forEach((b,i)=>b.addEventListener('click',()=>{
    views.forEach((v,j)=>{v.hidden=i!==j;steps[j].setAttribute('aria-pressed',String(i===j))});
  }));
  const drafts={
    zh:['我想用……生成一张……\n改图时，希望保留……\n现在总是……',
        '我想让助手帮我……\n比如我问……\n希望它能……',
        '我想给……做个……\n他们现在最麻烦的是……',
        '我有个想法，想先做个能试用的版本。\n最想试的是……',
        '我的网站是……\n用起来最不方便的地方是……'],
    en:['I want to turn … into an image of …\nI’d like to keep …\nRight now …',
        'I’d like an AI assistant to …\nFor example, if I ask …\nIt should …',
        'I want to build … for …\nThe hardest part for them today is …',
        'I’d like to try a prototype of …\nThe first thing I want to test is …',
        'My website is …\nThe part that’s hard to use is …']
  };
  const msg=document.querySelector("#msg"), stat=$('#stat');
  const copy=async t=>{
    try{await navigator.clipboard.writeText(t);return true}
    catch{
      const old=document.activeElement, field=document.createElement('textarea');
      field.value=t;
      field.style.cssText='position:fixed;top:0;left:0;opacity:0';
      document.body.append(field);field.select();
      let ok=false;
      try{ok=document.execCommand('copy')}catch{}
      field.remove();if(old)old.focus({preventScroll:true});
      return ok;
    }
  };
  const presets=Object.values(drafts).flat();
  $$('.chip').forEach((b,i)=>b.addEventListener('click',()=>{
    const template=drafts[lang()][i], previous=msg.value.trim();
    if(!previous || presets.includes(previous))msg.value=template;
    else if(!previous.includes(template))msg.value=previous+'\n\n'+template;
    stat.textContent='';msg.focus();
    const from=msg.value.lastIndexOf(template), at=msg.value.indexOf('…',from);
    if(at>=0) msg.setSelectionRange(at,at+1);
  }));
  msg.addEventListener('input',()=>stat.textContent='');
  $('#send').addEventListener('click',async()=>{
    const t=msg.value.trim(), words=MSG[lang()];
    if(!t){stat.textContent=words.empty;msg.focus();return}
    const ok=await copy(t);
    stat.textContent=ok?words.sent:words.fail;
    if(!ok){msg.focus();msg.select()}
  });
  $$('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
    const box=b.parentElement.querySelector('.ok'), words=MSG[lang()];
    box.textContent=(await copy(b.dataset.copy))?words.ok:words.fail;
    clearTimeout(box.hide); box.hide=setTimeout(()=>box.textContent='',3500);
  }));
})();

}
