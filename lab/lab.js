(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const {sample, search, parseCues, timecode} = window.LuyanMoments;
  const player=q('#player'), holder=q('.player'), words=q('#words'), seek=q('#seek');
  const rows=q('#rows'), status=q('#status'), copy=q('#copy'), info=q('#notice');
  const root=document.documentElement;
  // A file opened directly cannot fetch the homepage's WebGL mesh in Chrome.
  if(location.protocol==='file:'){
    for(const a of document.querySelectorAll('.more a'))a.href='https://gdhwdss.com/'+a.hash;
  }
  const english=()=>root.lang==='en';
  const lang=(zh,en)=>english()?en:zh;
  let cues=sample, results, fileURL='', subtitleName='', videoName='', request=0;
  let lastQuery='', active=-1, stopAt=Infinity, copyTimer;
  const demo=()=>cues===sample;
  const hasVideo=()=>!q('.film-window').hidden;
  const time=(s, precise=false)=>{
    const formatted=timecode(s);
    const label=formatted.startsWith('00:')?formatted.slice(3):formatted;
    return precise?label.replace(/\.?0+$/,''):label.split('.')[0];
  };
  const note=message=>{info.hidden=!message;info.textContent=message};
  const closeMenu=()=>{q('#nav').classList.remove('open');q('#menu').setAttribute('aria-expanded','false')};
  q('#menu').onclick=()=>q('#menu').setAttribute('aria-expanded',q('#nav').classList.toggle('open'));
  document.addEventListener('click',e=>{if(!e.target.closest('#nav')||e.target.closest('#links a'))closeMenu()});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && q('#nav').classList.contains('open')){closeMenu();q('#menu').focus()}
  });
  function syncButtons(){
    const running=!player.paused&&!player.ended;
    holder.classList.toggle('running',running);
    for(const id of ['#toggle','#pause'])q(id).setAttribute('aria-label',running?lang('暂停','Pause'):lang('播放','Play'));
    q('#play-icon').setAttribute('d',running?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 4l14 8-14 8z');
  }
  function paintMarkers(){
    const max=player.duration;
    const marks=q('#matches');
    marks.replaceChildren();
    if(!hasVideo()||!Number.isFinite(max)||max<=0)return;
    for (const hit of results?.matches||[]) {
      if(hit.start>=max)continue;
      const marker=document.createElement('i');
      marker.style.left=(100*hit.start/max)+'%';
      marks.append(marker);
    }
  }
  function syncTime(){
    const seconds=player.currentTime||0;
    q('#now').textContent=time(seconds);
    seek.value=seconds;
    seek.style.setProperty('--played',100*seconds/Number(seek.max)+'%');
    if(seconds>=stopAt){
      player.pause();
      const lastFrame=stopAt;
      stopAt=Infinity;
      if(seconds-lastFrame<.45)player.currentTime=Math.max(results?.matches[active]?.start||0,lastFrame-.08);
    }
  }
  player.addEventListener('loadedmetadata',()=>{
    if(Number.isFinite(player.duration)){
      seek.max=player.duration;
      q('#length').textContent=time(Math.round(player.duration));
      paintMarkers();
    }
    if(fileURL && results?.matches.length && active>=0){
      const t=results.matches[active].start;
      if(t<player.duration)player.currentTime=t;
      else note(lang('这个时间点超出了视频时长，请检查字幕和视频是否匹配。','That time is outside the video. Check that your files match.'));
    }
  });
  player.addEventListener('timeupdate',syncTime);
  for(const event of ['play','pause','ended'])player.addEventListener(event,syncButtons);
  player.addEventListener('error',()=>{
    if(!player.hasAttribute('src'))return;
    note(lang('这段视频暂时播不了，仍可搜索文字和复制时间点。','Playback failed. You can still search and copy timestamps.'));
    if(!demo())displayMedia(false);
  });
  async function play(){
    try{await player.play()}
    catch(err){if(err.name!=='AbortError')note(lang('点播放再试一下，或检查视频格式。','Press play to retry or check your video format.'))}
  }
  function toggle(){
    stopAt=Infinity;
    if(player.paused)play();
    else player.pause();
  }
  q('#toggle').onclick=q('#pause').onclick=toggle;
  seek.oninput=()=>{stopAt=Infinity;player.currentTime=Number(seek.value);syncTime()};
  q('#zoom').onclick=async()=>{
    try{
      if(player.webkitEnterFullscreen)player.webkitEnterFullscreen();
      else if(document.fullscreenElement)await document.exitFullscreen();
      else await holder.requestFullscreen();
    }catch{note(lang('这个浏览器不支持全屏。','Fullscreen is unavailable.'))}
  };
  function select(index,autoPlay){
    const row=results.matches[index];
    if(!row)return;
    active=index;
    [...rows.children].forEach((btn,i)=>btn.setAttribute('aria-current',String(i===index)));
    q('#selected-text').textContent=time(row.start,true)+'　'+row.text.slice(0,420);
    if(!hasVideo()||!autoPlay)return;
    note('');
    if(Number.isFinite(player.duration)&&row.start>=player.duration){
      player.pause();
      note(lang('这个时间点超出了视频时长，请检查字幕和视频是否匹配。','That time is outside the video. Check your subtitle file.'));
      return;
    }
    const frame=holder.getBoundingClientRect();
    if(!document.fullscreenElement && (frame.bottom>innerHeight || frame.top<q('#nav').offsetHeight)){
      holder.scrollIntoView({block:'center',behavior:'instant'});
    }
    player.currentTime=row.start;
    stopAt=row.end;
    play();
  }
  function resetCopy(){
    clearTimeout(copyTimer);
    q('#copy span').textContent=lang('复制结果','Copy results');
    q('#copy-box').hidden=true;
    q('#copy-box').value='';
  }
  function render(index=0,autoPlay=false){
    rows.replaceChildren();
    resetCopy();
    copy.hidden=!results?.matches.length;
    paintMarkers();
    active=-1;
    const count=results?.total||0;
    if(!count){
      status.textContent=lastQuery
        ?lang('没有找到，换个词试试。','No matches. Try another word.')
        :lang('输入记得的关键词，按回车搜索。','Type a keyword and press Enter.');
      q('#selected-text').textContent=lang('字幕已就绪','Subtitles ready');
      return;
    }
    const visible=results.matches.length;
    status.textContent=lang('找到 '+count+' 处'+(visible<count?'，显示前 '+visible+' 处':'')+(hasVideo()?' · 点一下播放':''),
      count+(count===1?' match':' matches')+(visible<count?' · First '+visible:'')+(hasVideo()?' · Click to play':''));
    for(const [i,hit] of results.matches.entries()){
      const item=document.createElement('button');
      item.type='button';
      item.className='hit';
      const when=document.createElement('time');
      when.textContent=time(hit.start,true);
      when.dateTime='PT'+hit.start+'S';
      const title=document.createElement('span');
      title.textContent=hit.text.length>240?hit.text.slice(0,237)+'…':hit.text;
      item.append(when,title);
      if(hasVideo())item.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 4 13 8-13 8z"/></svg>');
      item.onclick=()=>select(i,true);
      rows.append(item);
    }
    select(Math.max(0,index),autoPlay);
  }
  function find(autoPlay=true,query=words.value.trim(),index=0){
    note('');
    if(autoPlay)player.pause();
    lastQuery=query;
    results=null;
    if(query){
      try{results=search(cues,query,5,english())}
      catch{note(lang('请试试简短一点的关键词。','Try a short word or phrase.'))}
    }
    render(index,autoPlay);
  }
  q('#find').onsubmit=e=>{e.preventDefault();find()};
  q('.examples').addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(!button)return;
    words.value=button.dataset[lang('zh','en')];
    find();
  });
  copy.onclick=async()=>{
    const body=results.matches.map(hit=>hit.time+' – '+timecode(hit.end)+'  '+hit.text).join('\n');
    try{
      await navigator.clipboard.writeText(body);
      q('#copy span').textContent=lang('已复制','Copied');
      clearTimeout(copyTimer);copyTimer=setTimeout(resetCopy,2200);
    }catch{
      const box=q('#copy-box');box.hidden=false;box.value=body;box.select();
      q('#copy span').textContent=lang('请手动复制','Copy selection');
    }
  };

  const captions=q('#captions'), footage=q('#footage');
  q('#load').onclick=()=>captions.click();
  document.querySelectorAll('.pair').forEach(b=>b.onclick=()=>footage.click());
  function displayMedia(show){
    holder.classList.toggle('custom',!demo());
    q('.film-window').hidden=q('.transport').hidden=!show;
    q('.no-media').hidden=show;
    q('.examples').hidden=!demo();
    q('.source .pair').hidden=demo()||!show;
    q('#use-demo').hidden=demo();
    q('#filenames').hidden=demo();
    q('#filenames').textContent=[subtitleName,videoName].filter(Boolean).join(' · ');
  }
  function resetMedia(){
    stopAt=Infinity;
    player.pause();
    player.removeAttribute('src');
    player.load();
    if(fileURL)URL.revokeObjectURL(fileURL);
    fileURL=videoName='';
  }
  captions.onchange=async()=>{
    const file=captions.files[0];
    captions.value='';
    if(!file)return;
    const task=++request;
    if(file.size>2097152){note(lang('字幕文件请控制在 2 MB 以内。','Choose subtitles under 2 MB.'));return}
    let parsed;
    try{parsed=parseCues(await file.text())}
    catch{
      if(task===request)note(lang('没读到时间轴，请选 UTF-8 编码的 SRT 或 VTT 字幕。','Choose a UTF-8 SRT or VTT file with timestamps.'));
      return;
    }
    if(task!==request)return;
    resetMedia();
    cues=parsed;
    subtitleName=file.name;
    displayMedia(false);
    words.value='';
    find(false);
    words.focus();
  };
  footage.onchange=()=>{
    const file=footage.files[0];footage.value='';
    if(!file||demo())return;
    resetMedia();note('');
    fileURL=URL.createObjectURL(file);
    videoName=file.name;
    displayMedia(true);
    player.src=fileURL;
    render(active);
  };
  q('#use-demo').onclick=()=>{
    ++request;
    resetMedia();cues=sample;subtitleName='';
    displayMedia(true);
    player.src='../web/portrait.mp4#t=4.2';
    words.value=lang('猫','cat');find(false);
  };
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)player.pause();
  }).observe(holder);
  function language(en){
    root.lang=en?'en':'zh-CN';
    document.title=lang('张丹的实验室 · Dan’s Lab','Dan’s Lab · Dan Zhang');
    q('#menu').setAttribute('aria-label',lang('导航菜单','Navigation menu'));
    q('#lang').setAttribute('aria-label',lang('Switch to English','切换到中文'));
    words.placeholder=lang('还记得哪几个词？','What do you remember?');
    let query=lastQuery||words.value.trim();
    if(demo()){
      const pair=[...document.querySelectorAll('.examples button')].find(btn=>[btn.dataset.en,btn.dataset.zh].includes(query));
      const localized=pair ? pair.dataset[lang('zh','en')] : (['cat','猫'].includes(query)?lang('猫','cat'):query);
      if(words.value===query)words.value=localized;
      query=localized;
    }
    syncButtons();
    find(false,query,active);
  }
  let saved;
  try{saved=localStorage.getItem('lang')}catch{}
  language(saved==='en');
  q('#lang').onclick=()=>{
    language(!english());
    try{localStorage.setItem('lang',lang('zh','en'))}catch{}
  };
  const mcp=q('#mcp');
  function deepLink(){if(location.hash==='#mcp')mcp.open=true}
  q('#open-mcp').onclick=()=>{mcp.open=true};
  window.addEventListener('hashchange',deepLink);
  deepLink();
})();
