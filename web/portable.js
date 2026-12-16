if (!window.__mauqa3dInit) {
  window.__mauqa3dInit = true;
  const bytes = str => Uint8Array.from(atob(str), c => c.charCodeAt(0));
  const birdCanvas = $('#guide canvas');
  const sparrow = birdCanvas && window.mauqaBird ? mountBird(birdCanvas, bytes(window.mauqaBird)) : null;
  if (sparrow) {
    $('#guide img').hidden = true;
    birdCanvas.hidden = false;
    for (const ev of ['mouseenter', 'focus', 'mouseleave', 'blur']) {
      $('#guide').addEventListener(ev, () => sparrow.setActive(ev === 'focus' || ev === 'mouseenter'));
    }
  }
  const skyShell = $('#orbit');
  if (skyShell && window.mauqaSky) {
    mountSky(skyShell, bytes(window.mauqaSky), all('.star'));
  }
  delete window.mauqaBird;
  delete window.mauqaSky;
}
