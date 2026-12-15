(()=>{
  const links=[...document.querySelectorAll('#links a')];
  const chapters=links.map(link=>document.querySelector(link.hash));
  let pending=false;
  function section(){
    pending=false;
    const f=chapters.findLastIndex(el=>el.getBoundingClientRect().top<=Math.min(innerHeight*.3,210));
    links.forEach((a,i)=>{if(i===f)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  }
  function update(){if(!pending){pending=true;requestAnimationFrame(section)}}
  document.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  section();
  function followNote(){
    const note=document.getElementById(location.hash.slice(1));
    if(note?.matches('details.entry')&&!note.open)note.open=true;
  }
  window.addEventListener('hashchange',followNote);followNote();
  document.querySelectorAll('.note-jump').forEach(a=>a.addEventListener('click',()=>{
    document.querySelector(a.hash).open=true;
  }));
  const video=document.querySelector('#example');
  if('IntersectionObserver' in window)new IntersectionObserver(rows=>{
    if(!rows[0].isIntersecting&&!video.paused)video.pause()
  }).observe(video);
})();
