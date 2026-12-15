// Product demos and the film use separate players. Only one should play at a time.
(() => {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const tabs = all('.preview-switch button');
  const video = $('#example');
  const film = $('#film');
  const theatre = $('#theater');
  const trigger = $('#open-reel');
  const watch = $('#watch');
  const sources = all('.cut-list button');
  const formats = all('.cut-mode button');
  const spin = $('#rotate');
  const stopSpin = () => { if (spin.classList.contains('playing')) spin.click(); };

  function showProject(index) {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(index === i));
      document.getElementById(tab.getAttribute('aria-controls')).hidden = index !== i;
    });
    if (index !== 1) video.pause();
    if (index !== 0) stopSpin();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => showProject(index));
    tab.addEventListener('keydown', e => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = (index + step + tabs.length) % tabs.length;
      showProject(next);
      tabs[next].focus();
    });
  });
  all('[data-choose]').forEach(link => {
    link.addEventListener('click', () => showProject(Number(link.dataset.choose)));
  });

  // Timecodes point into the 45-second source. The 9:16 cuts are real excerpts
  // from the matching vertical edit and include a little lead-in for context.
  let selected = sources.findIndex(button => button.getAttribute('aria-pressed') === 'true');
  let vertical = false;
  let revision = 0;
  async function playMoment() {
    const id = ++revision;
    const { start, clip } = sources[selected].dataset;
    const src = vertical ? clip : 'web/portrait.mp4';
    const offset = vertical ? 0 : Number(start);
    film.pause();
    watch.hidden = true;
    video.controls = true;
    video.pause();
    if (video.getAttribute('src') !== src) {
      video.src = src;
      video.removeAttribute('poster');
    }
    // The seek can be requested before metadata is available. Safari may
    // defer it, so repeat it at loadedmetadata if the source hasn't changed.
    if (video.readyState === 0) {
      video.addEventListener('loadedmetadata', () => {
        if (id === revision && offset && Math.abs(video.currentTime - offset) > 0.4) {
          video.currentTime = offset;
        }
      }, {once:true});
    }
    video.currentTime = offset;
    try {
      await video.play();
    } catch {
      if (id === revision && video.paused) watch.hidden = false;
    }
  }
  function updateMoment() {
    sources.forEach((btn, i) => btn.setAttribute('aria-pressed', String(selected === i)));
    formats.forEach((btn, i) => btn.setAttribute('aria-pressed', String(vertical === (i === 1))));
    video.parentElement.classList.toggle('is-cut', vertical);
    playMoment();
  }
  sources.forEach((button, i) => button.addEventListener('click', () => {
    selected = i;
    vertical = false;
    updateMoment();
  }));
  formats.forEach((button, i) => button.addEventListener('click', () => {
    vertical = i === 1;
    updateMoment();
  }));
  watch.addEventListener('click', playMoment);
  video.addEventListener('ended', () => {watch.hidden = false;video.controls = false;});
  video.addEventListener('play', () => {watch.hidden = true;});
  video.addEventListener('error', () => {
    video.controls = false;
    watch.hidden = false;
    video.removeAttribute('src');
    video.poster = 'web/quote-poster.jpg';
  });

  const small = matchMedia('(max-width:620px)');
  const duration = () => { $('#timing').textContent = small.matches ? '00:45' : '00:30'; };
  duration();
  small.addEventListener('change', duration);
  trigger.addEventListener('click', () => {
    stopSpin();
    video.pause();
    theatre.showModal();
    if (!$('#play').hidden) $('#play').click();
    else film.play().catch(() => {film.controls = true;});
  });
  function closeFilm() {
    film.pause();
    theatre.close();
  }
  $('#dismiss').addEventListener('click', closeFilm);
  $('#film-cta').addEventListener('click', closeFilm);
  theatre.addEventListener('click', e => { if (e.target === theatre) closeFilm(); });
  theatre.addEventListener('close', () => {film.pause();});

  // This is a fixed, labelled example. It never sends a request to an AI service.
  const requests = all('#intent-example button');
  requests.forEach((button, index) => button.addEventListener('click', () => {
    requests.forEach((option, i) => {
      option.setAttribute('aria-pressed', String(index === i));
      document.getElementById(option.getAttribute('aria-controls')).hidden = index !== i;
    });
    $('#intent-example').classList.toggle('draw-peaks', index === 1);
  }));
  function draft() {
    const body = $('#msg').value.trim();
    const subject = document.documentElement.lang === 'en' ? 'Project enquiry' : '产品合作';
    const address = $('.contactline a').getAttribute('href');
    $('#draft').href = address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  $('#msg').addEventListener('input', draft);
  all('.chip,#lang,#draft').forEach(el => el.addEventListener('click', draft));
  draft();
})();
