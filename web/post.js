(() => {
  'use strict';
  const q = s => document.querySelector(s);
  const en = () => document.documentElement.lang === 'en';
  const label = (el,zh,eng) => {
    el.querySelector('.z').textContent = zh;
    el.querySelector('.e').textContent = eng;
  };
  const mail=q('.mail'), photo=q('.scene .sea'), canvas=q('#beadface'), flip=q('#flip'),
        use=q('#use-photo'), save=q('#get-card'), file=q('#local-photo'), note=q('.photo-note');
  const drawSurface=(width,height)=>{
    const c=document.createElement('canvas');
    c.width=width;c.height=height;
    return c;
  };
  // One sprite per colour. The inner lip catches the light on the opposite side.
  function bead(r,g,b){
    const tile=drawSurface(16,16),ctx=tile.getContext('2d');
    const color=(k,lift=0)=>'rgb('+[r,g,b].map(c=>Math.round(c*k+lift)).join(',')+')';
    const plastic=ctx.createLinearGradient(3,1,12,15);
    plastic.addColorStop(0,color(1.03,22));
    plastic.addColorStop(.16,color(1.09,8));
    plastic.addColorStop(.53,color(1.04,2));
    plastic.addColorStop(.83,color(.96));
    plastic.addColorStop(1,color(.65));
    ctx.fillStyle=color(.68);ctx.fillRect(0,0,16,16);
    ctx.fillStyle=plastic;
    ctx.beginPath();ctx.arc(8,8,7.98,0,Math.PI*2);ctx.fill();
    const hole=ctx.createLinearGradient(8,5,8,11);
    hole.addColorStop(0,color(.48));hole.addColorStop(.7,color(.69));hole.addColorStop(1,color(.96,17));
    ctx.fillStyle=hole;ctx.beginPath();ctx.arc(8,8,2.73,0,Math.PI*2);ctx.fill();
    ctx.lineWidth=1.4;ctx.lineCap='round';ctx.strokeStyle='#ffffff62';
    ctx.beginPath();ctx.arc(8,8,6.1,3.62,4.44);ctx.stroke();
    return tile;
  }
  function print(source){
    const w=master.width/16,h=master.height/16;
    const mini=drawSurface(w,h).getContext('2d');
    const dan=source===photo;
    const scale=Math.max(w/source.naturalWidth,h/source.naturalHeight)*(dan?1.33:1);
    const dw=source.naturalWidth*scale,dh=source.naturalHeight*scale;
    mini.fillStyle='#fff9ed';mini.fillRect(0,0,w,h);
    mini.imageSmoothingQuality='high';
    mini.drawImage(source,(w-dw)*(dan ? .84 : .5),(h-dh)*(dan ? .24 : .5),dw,dh);
    const pixels=mini.getImageData(0,0,w,h).data;
    const tiles=new Map(),face=master.getContext('2d');
    for(let i=0;i<w*h;i++){
      const p=4*i, mid=(pixels[p]*2+pixels[p+1]*3+pixels[p+2])/6;
      const light=k=>(pixels[k]*2+pixels[k+1]*3+pixels[k+2])/6;
      const x=i%w,y=Math.floor(i/w),mean=(
        light(x?p-4:p)+light(x<w-1?p+4:p)+light(y?p-4*w:p)+light(y<h-1?p+4*w:p))/4;
      const detail=Math.max(-30,Math.min(30,(mid-mean)*1.15));
      const tint=c=>Math.max(7,Math.min(255,Math.round((128+(mid-128)*1.10+(c-mid)*1.13+detail+6)/13)*13));
      const r=tint(pixels[p]),g=tint(pixels[p+1]),b=tint(pixels[p+2]),key=(r<<16)+(g<<8)+b;
      if(!tiles.has(key))tiles.set(key,bead(r,g,b));
      face.drawImage(tiles.get(key),(i%w)*16,Math.floor(i/w)*16);
    }
  }
  let active=false,custom=false,notice=null,job=0;
  // Keep the large artwork for export, and filter the preview for the current display.
  const master=drawSurface(canvas.width,canvas.height);
  function preview(){
    if(!active)return;
    const scale=Math.min(1,(canvas.clientWidth*(window.devicePixelRatio||1)*1.15)/master.width);
    canvas.width=Math.max(1,Math.round(master.width*scale));
    canvas.height=Math.max(1,Math.round(master.height*scale));
    const surface=canvas.getContext('2d');
    surface.imageSmoothingQuality='high';
    surface.drawImage(master,0,0,canvas.width,canvas.height);
  }
  if(window.ResizeObserver)new ResizeObserver(preview).observe(q('.scene'));
  function refresh(){
    mail.classList.toggle('mosaic',active);
    mail.classList.toggle('personal',custom);
    flip.setAttribute('aria-pressed',String(active));
    if(custom)label(flip,'换回张丹','Back to Dan');
    else if(active)label(flip,'看原照','Original');
    else label(flip,'把我变成拼豆','Make me out of beads');
    label(use,'换照片','New photo');
    use.hidden=save.hidden=!active;
    q('.scene').title=flip.querySelector(en()?'.e':'.z').textContent;
    canvas.setAttribute('aria-hidden',String(!active));
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',custom?(en()?'Beads from your photo':'你的拼豆照片'):(en()?'Dan, in beads':'张丹的拼豆像'));
    const tip=notice || (active?['照片只在你的设备上处理','Photos stay on this device.']:null);
    note.hidden=!tip;note.textContent=tip?tip[Number(en())]:'';
  }
  async function change(source){
    const ticket=++job;
    try{
      await source.decode();
      if(ticket!==job)return;
      if(!source.naturalWidth)throw Error('Empty');
      print(source);
      active=true;custom=source!==photo;notice=null;preview();
    }catch(err){
      if(ticket!==job)return;
      notice=['没能读到照片，换张 JPG 或 PNG 试试','Try a JPG or PNG photo.'];
    }
    refresh();
  }
  flip.addEventListener('click',()=>{
    if(!active){change(photo);return;}
    ++job;
    master.getContext('2d').clearRect(0,0,master.width,master.height);
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
    active=custom=false;notice=null;refresh();
  });
  q('.scene').addEventListener('click',()=>flip.click());
  use.addEventListener('click',()=>file.click());
  file.addEventListener('change',async()=>{
    const picture=file.files[0];if(!picture)return;
    const url=URL.createObjectURL(picture), source=new Image();
    file.value='';
    try{source.src=url;await change(source);}finally{URL.revokeObjectURL(url);}
  });
  function vector(el){
    const copy=el.cloneNode(true);
    copy.setAttribute('width',copy.viewBox.baseVal.width);
    copy.setAttribute('height',copy.viewBox.baseVal.height);
    copy.setAttribute('color','#182141');
    copy.querySelectorAll('.stamp-type').forEach(n=>n.setAttribute('style','font:800 18px Arial,sans-serif;letter-spacing:3px'));
    copy.querySelectorAll('.stamp-num').forEach(n=>n.setAttribute('style','font:italic 28px Georgia,serif;letter-spacing:-1.6px'));
    if(el.classList.contains('sign'))copy.setAttribute('stroke','#1733b3');
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy));
  }
  const stampBtn=q('#letter-stamp'),sheet=q('.stamp-sheet'),topics=[['海边','Sea'],['跳舞','Dance'],['电影','Cinema'],['旅行','Travel']];
  const stamps=[q('#sunprint'),...sheet.querySelectorAll('svg.life-stamp')].map(vector);
  let chosen=0;
  function stamp(n){
    chosen=n;
    stampBtn.querySelector('img').src=stamps[n];
    const topStamp=q('#choose-stamp');
    const emblem=topStamp.querySelector('img');
    topStamp.classList.toggle('swapped',n>0);
    emblem.hidden=n===0;
    if(n)emblem.src=stamps[n];
    topStamp.title=en()?'Swap stamp':'换一枚邮票';
    topStamp.setAttribute('aria-label',topStamp.title);
    stampBtn.setAttribute('aria-label',en()?'Change stamp, currently '+topics[n][1]:'换邮票，当前是'+topics[n][0]);
    sheet.querySelectorAll('button').forEach((btn,i)=>{
      btn.setAttribute('aria-label',en()?'Write to Dan with the '+topics[i+1][1]+' stamp':'选一枚'+topics[i+1][0]+'邮票给张丹写信');
      btn.setAttribute('aria-pressed',String(i+1===n));
    });
  }
  sheet.removeAttribute('aria-hidden');
  sheet.querySelectorAll('.life-stamp').forEach((svg,i)=>{
    const btn=document.createElement('button');btn.type='button';
    svg.setAttribute('aria-hidden','true');svg.replaceWith(btn);btn.append(svg);
    btn.addEventListener('click',()=>{
      stamp(i+1);
      q('#desk').scrollIntoView({block:'center'});
      stampBtn.focus({preventScroll:true});
    });
  });
  for(const btn of [q('#choose-stamp'),stampBtn])btn.addEventListener('click',()=>stamp((chosen+1)%stamps.length));
  function update(){refresh();stamp(chosen);}
  new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  update();

  async function paste(c,src,x,y,w,h,rotation){
    const img=new Image();img.src=src;
    await img.decode();
    c.save();c.translate(x+w/2,y+h/2);c.rotate(rotation);c.drawImage(img,-w/2,-h/2,w,h);c.restore();
  }
  save.addEventListener('click',async()=>{
    save.disabled=true;
    try{
      const personal=custom, paper=drawSurface(1200,1060),c=paper.getContext('2d');
      c.fillStyle='#fff9ed';c.fillRect(0,0,1200,1060);
      c.imageSmoothingQuality='high';
      c.drawImage(master,48,48,1104,864);
      await paste(c,stamps[chosen],975,24,175,216,.13);
      await paste(c,vector(q('.frank')),888,166,275,134,-.14);
      if(personal){
        c.fillStyle='#213fdc';c.font='bold 49px Georgia, serif';c.fillText('Wish you were here!',53,1002);
      }else await paste(c,vector(q('.sign')),49,934,442,101,-.025);
      c.textAlign='right';c.fillStyle='#213fdc';c.font='bold 34px Arial,sans-serif';c.fillText('gdhwdss.com',1150,999);
      const blob=await new Promise(resolve=>paper.toBlob(resolve,'image/png'));
      const link=document.createElement('a');link.download='postcard.png';link.href=URL.createObjectURL(blob);
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch(err){notice=['保存失败，请再试一次','Couldn’t save. Try again.'];refresh();}
    finally{save.disabled=false;}
  });
})();
