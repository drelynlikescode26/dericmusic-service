// Connect the full-length portfolio tracks and sample previews to the shared player.
(() => {
  let row;
  function update() {
    if (!row) return;
    const position = player.currentTime;
    const valid = Number.isFinite(player.duration) && player.duration > 0;
    const seek = row.querySelector('input');
    seek.disabled = !valid;
    seek.value = valid ? Math.round(1000 * position / player.duration) : 0;
    const clock = Math.floor(position / 60) + ':' + String(Math.floor(position % 60)).padStart(2,'0');
    row.querySelector('output').textContent = clock;
    seek.setAttribute('aria-valuetext',clock);
  }
  player.addEventListener('loadstart', () => {
    if (row) row.querySelector('.listen-bar').hidden = true;
    row = active?.closest('.recording');
    if (!row) return;
    row.querySelector('.fallback').hidden = true;
    row.querySelector('.listen-bar').hidden = false;
    update();
  });
  player.addEventListener('timeupdate',update);
  player.addEventListener('durationchange',update);
  player.addEventListener('error',()=>{
    if (!row) return;
    row.querySelector('.listen-bar').hidden = true;
    row.querySelector('.fallback').hidden = false;
  });
  for (const seek of document.querySelectorAll('.listen-bar input')) {
    seek.oninput = () => {
      if (row?.contains(seek) && Number.isFinite(player.duration))
        player.currentTime = player.duration * seek.value / 1000;
    };
  }
})();
