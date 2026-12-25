(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const video = $('video'), cinema = $('#cinema'), share = $('#passing');
  const jump = $('#jump'), loader = $('#loader'), failed = $('#failed');
  const chapters = Array.from(document.querySelectorAll('.chapter'));
  const seconds = chapters.map(c => Number(c.dataset.start));
  const film = new URL('film/painter.mp4?v=c2d5f061a', document.baseURI).href;
  const copy = $('#copyBtn'), feedback = $('.feedback'), urlBox = $('#urlBox');
  let current = -1, pending = null, spinnerID = 0;
  function renderActive(t) {
    let index = 0;
    seconds.forEach((s, n) => { if (t + .05 >= s) index = n; });
    if (current === index) return;
    current = index;
    Array.from(jump.children).forEach((b, n) => {
      if (n === index) b.setAttribute('aria-current','true');
      else b.removeAttribute('aria-current');
    });
  }
  function showPlayer(index) {
    if (!cinema.open) {
      cinema.showModal();
      history.pushState({layer:'film'},'',location.href);
    }
    const time = seconds[index];
    failed.hidden = true;
    pending = time;
    renderActive(time);
    if (!video.src || video.error) video.src = film;
    if (video.readyState >= 1) setTime();
    const promise = video.play();
    if (promise) promise.catch(err => {
      if (err.name !== 'AbortError' && cinema.open) {
        endLoad();
        if (video.error) failed.hidden = false;
      }
    });
  }
  function setTime() {
    if (pending === null || !cinema.open) return;
    video.currentTime = pending;
    pending = null;
  }
  function endLoad() {
    clearTimeout(spinnerID);
    loader.hidden = true;
  }
  function loading() {
    endLoad();
    spinnerID = setTimeout(() => {
      if (cinema.open && !video.paused && !video.error && (video.readyState < 3 || video.seeking)) loader.hidden = false;
    },550);
  }
  chapters.forEach((c,i) => {
    const b = document.createElement('button');
    const num = document.createElement('span');
    num.textContent = c.querySelector('time').textContent;
    b.append(num,c.querySelector('b').textContent);
    jump.append(b);
    [b,c].forEach(el => el.addEventListener('click',() => showPlayer(i)));
  });
  $('#watch').addEventListener('click', () => showPlayer(0));
  video.addEventListener('loadedmetadata',setTime);
  video.addEventListener('timeupdate',() => renderActive(pending ?? video.currentTime));
  ['playing','canplay','pause','seeked','emptied'].forEach(type=>video.addEventListener(type,endLoad));
  ['loadstart','seeking','waiting'].forEach(type=>video.addEventListener(type,loading));
  video.addEventListener('error', () => {
    endLoad();
    if (cinema.open && video.hasAttribute('src')) failed.hidden = false;
  });
  cinema.addEventListener('close', () => {
    endLoad(); pending = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
  });
  $('#shareBtn').addEventListener('click', () => {
    urlBox.hidden = true; feedback.textContent = '';
    share.showModal();
    history.pushState({layer:'share'},'',location.href);
  });
  copy.addEventListener('click',async () => {
    try {
      await navigator.clipboard.writeText(urlBox.value);
      feedback.textContent = '链接已复制';
    } catch {
      urlBox.hidden = false;
      urlBox.focus(); urlBox.select();
      urlBox.setSelectionRange(0,urlBox.value.length);
      feedback.textContent = '已选中链接，可直接复制';
    }
  });
  [cinema,share].forEach(dialog => {
    function exit() {
      if (!dialog.open) return;
      dialog.close();
      if (history.state?.layer) history.back();
    }
    dialog.querySelector('.dismiss').addEventListener('click',exit);
    dialog.addEventListener('cancel',event=>{event.preventDefault();exit()});
    dialog.addEventListener('click',e=>{
      if(e.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom || e.clientX < rect.left || e.clientX > rect.right) exit();
    });
  });
  window.addEventListener('popstate',() => {
    if (cinema.open) cinema.close();
    if (share.open) share.close();
    if (history.state?.layer) history.replaceState(null,'',location.href);
  });
  document.addEventListener('keydown',e=>{
    if (!cinema.open || e.altKey || e.metaKey || e.ctrlKey || e.target === video) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      if (video.readyState >= 1) video.currentTime = Math.max(0,Math.min(video.duration,video.currentTime + (e.key === 'ArrowRight' ? 5 : -5)));
    }
  });
})();
