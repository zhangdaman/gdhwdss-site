// All preview assets come from this site.
// No photo data is sent to the other site or kept in browser storage.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const studio=$('studio'), canvas=$('knit'), ctx=canvas.getContext('2d');
  const file=$('pickfile'), save=$('save'), reset=$('resetArt'), status=$('local-status');
  const compare=$('compare'), product=canvas.parentElement, frame=$('source-frame');
  const original=$('original'), thumb=$('source-thumb'), mini=$('sock-thumb');
  const rotate=$('rotate'), pad=$('spin-hit');
  const colors=[...studio.querySelectorAll('.tone')];
  const bases=['#f3efe8','#e9eff2','#f5ebe8','#e7eeea'];
  const accents=['#592e2a','#1a293a','#733641','#142d2b'];
  const en=()=>document.documentElement.lang==='en';
  const label=(zh,english)=>en()?english:zh;
  const assets=JSON.parse($('studio-art').textContent);
  const image=src=>new Promise((ok,bad)=>{
    const im=new Image();
    im.onload=()=>ok(im);
    im.onerror=bad;
    im.src=src;
  });
  function surface(width,height=width){
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    return c.getContext('2d');
  }
  const cache=new Map();
  function load(key){
    if(!cache.has(key)) cache.set(key,image(assets[key]));
    return cache.get(key);
  }
  let shade=0, photo=null, map=null, task=0, fileRevision=0, error='';
  let latest=null, comparing=false, localURL=null;
  // Keep one decoded file locally for the uncropped comparison. Releasing a
  // previous blob never affects the separate, already sampled sock pixels.
  function setSource(url=null){
    const prior=localURL;
    localURL=url;
    original.src=thumb.src=localURL||assets.original;
    if(prior && prior!==localURL) URL.revokeObjectURL(prior);
  }
  setSource();
  window.getKnitPreview=()=>latest;
  const messages={
    image:['无法打开照片，请试试 JPG 或 PNG。','Can’t read this photo. Try JPG or PNG.'],
    render:['暂时无法显示，请重新选择款式。','Please pick a design again to reload the preview.'],
    save:['无法保存，请换个浏览器试试。','Try a different browser to save the preview.'],
    local:['照片不上传。去定制时请重新选图。','Your photo stays on this device. Select it again on Toevibe.']
  };
  function sync(){
    const name=colors[shade].dataset[en()?'en':'zh'];
    $('shadeName').textContent=name;
    save.title=label('保存效果图','Save preview');
    studio.querySelector('.tints').setAttribute('aria-label',label('选择款式','Choose a design'));
    canvas.setAttribute('aria-label',label('Toevibe 袜子预览，','Toevibe sock preview, ')+name+(
      photo?label('，已使用你的照片',', with your photo'):label('，猫咪照片印花',', cat photo print')));
    status.textContent=label(...messages[error||'local']);
    reset.hidden=!photo;
    product.classList.toggle('has-upload',!!photo);
    original.alt=photo?label('你选择的原照','Your original photo'):label('橘猫原照','Original photo of the orange tabby');
    const action=comparing?label('看袜子','Sock'):label('看原照','Original');
    $('compare-label').textContent=action;
    compare.title=comparing?label('返回袜子预览','Show the sock'):label('查看原照','Show the original photo');
    compare.setAttribute('aria-label',compare.title);
    colors.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===shade));
      b.title=b.dataset[en()?'en':'zh'];
    });
    studio.style.setProperty('--studio-color',bases[shade]);
  }
  new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});

  function showOriginal(open){
    if(open===comparing)return;
    if(open){
      // Pause the turntable, retaining its current pose to return to.
      if(rotate.classList.contains('playing'))rotate.click();
      const c=mini.getContext('2d');
      c.clearRect(0,0,mini.width,mini.height);
      c.imageSmoothingQuality='high';
      c.drawImage(canvas,0,0,mini.width,mini.height);
    }
    comparing=open;
    product.classList.toggle('comparing',open);
    frame.hidden=!open;
    thumb.hidden=open;
    mini.hidden=!open;
    compare.setAttribute('aria-expanded',String(open));
    canvas.setAttribute('aria-hidden',String(open));
    sync();
  }
  compare.addEventListener('click',()=>showOriginal(!comparing));
  frame.addEventListener('click',()=>showOriginal(false));
  rotate.addEventListener('click',()=>showOriginal(false),true);
  // The transparent slider remains usable over the photo, including touch.
  pad.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0)showOriginal(false);
  },true);
  function resumeSock(e){
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','Escape','Enter',' '].includes(e.key))showOriginal(false);
  }
  pad.addEventListener('keydown',resumeSock,true);
  rotate.addEventListener('keydown',resumeSock,true);
  studio.addEventListener('keydown',e=>{
    if(comparing && e.key==='Escape'){showOriginal(false);compare.focus({preventScroll:true});}
  });
  function samplePhoto(im){
    const c=surface(256), edge=Math.min(im.naturalWidth,im.naturalHeight);
    c.imageSmoothingQuality='high';
    c.drawImage(im,(im.naturalWidth-edge)/2,(im.naturalHeight-edge)/2,edge,edge,0,0,256,256);
    // A narrow cream rim stays readable against all four knit colors.
    c.strokeStyle='#fff8e8'; c.lineWidth=7;
    c.beginPath(); c.arc(128,128,123.5,0,Math.PI*2); c.stroke();
    return c.getImageData(0,0,256,256).data;
  }
  async function uvMap(){
    if(!map){
      const c=surface(canvas.width);
      c.drawImage(await load('uv'),0,0);
      map=c.getImageData(0,0,c.canvas.width,c.canvas.height).data;
    }
    return map;
  }
  function composite(uv,pixels){
    const base=ctx.getImageData(0,0,canvas.width,canvas.height), dest=base.data;
    for(let i=0;i<uv.length;i+=4){
      if(uv[i+3]===0 || !dest[i+3]) continue;
      const j=(uv[i+1]*256+uv[i])*4;
      const opacity=uv[i+3]*pixels[j+3]/65025;
      const light=uv[i+2]/180;
      for(let k=0;k<3;k++){
        dest[i+k]=dest[i+k]*(1-opacity)+Math.min(255,pixels[j+k]*light)*opacity;
      }
    }
    ctx.putImageData(base,0,0);
  }
  async function render(){
    const id=++task, art=photo;
    showOriginal(false);
    compare.disabled=save.disabled=true;
    window.dispatchEvent(new Event('knit-loading'));
    error='';sync();
    try{
      const [sock,uv]=await Promise.all([load((art?'base-':'cat-')+shade),art?uvMap():null]);
      if(task!==id)return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(sock,0,0);
      if(art) composite(uv,art);
      compare.disabled=save.disabled=false;
      latest={style:shade,photo:art};
      window.dispatchEvent(new CustomEvent('knit-update',{detail:latest}));
    }catch(e){
      if(task===id){error='render';sync();}
    }
  }
  colors.forEach((btn,i)=>{
    btn.addEventListener('click',()=>{shade=i;render();});
    btn.addEventListener('keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      const direction=e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1;
      const next=colors[(i+direction+colors.length)%colors.length];
      next.focus();next.click();
    });
  });
  $('try').addEventListener('click',()=>file.click());
  file.addEventListener('change',async()=>{
    const selected=file.files[0]; if(!selected)return;
    file.value='';
    const rev=++fileRevision;
    if(selected.type && !/^image\/(jpeg|jpg|png|webp|avif|heic|heif)$/i.test(selected.type)){
      error='image';sync();return;
    }
    const url=URL.createObjectURL(selected);
    try{
      const source=await image(url);
      if(rev!==fileRevision)return;
      photo=samplePhoto(source);
      setSource(url);
      await render();
    }catch(e){
      if(rev===fileRevision){error='image';sync();}
    }finally{if(url!==localURL)URL.revokeObjectURL(url);}
  });
  reset.addEventListener('click',()=>{
    ++fileRevision;
    photo=null;
    setSource();
    file.value='';
    render();
    $('try').focus({preventScroll:true});
  });

  function drawPrint(){
    const c=surface(1200,1500), ink='#19191d', accent=accents[shade];
    function disk(x,y,r,fill){
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();
    }
    function text(str,x,y,s,weight,align='left',color=ink){
      c.font=weight+' '+s+'px "Avenir Next","Helvetica Neue","PingFang SC","Microsoft YaHei",sans-serif';
      c.textAlign=align;c.fillStyle=color;c.fillText(str,x,y);
      return c.measureText(str).width;
    }
    c.fillStyle=bases[shade]; c.fillRect(0,0,1200,1500);
    disk(600,733,484,'rgba(255,255,255,.42)');
    c.strokeStyle=accent+'38';c.lineWidth=1.5;c.beginPath();c.arc(600,733,501,0,Math.PI*2);c.stroke();
    c.save();
    c.translate(600,1264);c.scale(1,.078);
    const shadow=c.createRadialGradient(0,0,1,0,0,356);
    shadow.addColorStop(0,'#19191d38');shadow.addColorStop(1,'#19191d00');
    disk(0,0,356,shadow);c.restore();
    c.save(); c.shadowColor='rgba(15,18,22,.16)';c.shadowBlur=24;c.shadowOffsetY=18;
    const spin=$('spin-view');
    const visible=spin&&!spin.hidden?spin:canvas;
    c.imageSmoothingQuality='high';c.drawImage(visible,52,188,1096,1096);c.restore();
    const width=text('toevibe',65,132,87,850);
    disk(80+width,125,10.5,accent);
    text(label('设计预览','DESIGN PREVIEW'),1135,110,29,700,'right');
    text($('shadeName').textContent,68,1415,54,750);
    text('toevibe.com',1135,1410,36,600,'right');
    return c.canvas;
  }
  save.addEventListener('click',()=>{
    try{
      showOriginal(false);
      const card=drawPrint();
      const name='Toevibe-'+colors[shade].dataset.en.replace(/ /g,'-')+'.png';
      card.toBlob(blob=>{
        if(!blob){error='save';sync();return;}
        const a=document.createElement('a');
        const url=URL.createObjectURL(blob);
        a.href=url;a.download=name;
        document.body.appendChild(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
      },'image/png');
    }catch(e){error='save';sync();}
  });
  render();
})();
