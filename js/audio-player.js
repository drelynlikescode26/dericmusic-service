/* Native audio stays available if enhancement cannot initialize. No autoplay. */
document.addEventListener('DOMContentLoaded', () => {
  const players = [...document.querySelectorAll('audio')];
  const formatTime = value => Number.isFinite(value) && value >= 0
    ? Math.floor(value / 60) + ':' + String(Math.floor(value % 60)).padStart(2, '0') : '--:--';
  const trackList = document.querySelector('.sample-pack-preview-grid');
  const tracks = [];
  players.forEach((audio, index) => {
    const title = audio.getAttribute('aria-label')?.replace(/^Listen to /, '') || 'track';
    const player = document.createElement('div');
    player.className = 'music-player';
    player.innerHTML = `<button class="music-play" type="button" aria-pressed="false"><img class="play-icon" src="assets/icons/play-fill.svg" alt="" width="22" height="22"><img class="pause-icon" src="assets/icons/pause-fill.svg" alt="" width="22" height="22" hidden></button><div class="music-timeline"><label class="visually-hidden" for="seek-${index}"></label><input class="music-seek" id="seek-${index}" type="range" min="0" max="100" step="0.1" value="0" disabled><div class="music-times" aria-hidden="true"><span class="elapsed">0:00</span><span class="duration">--:--</span></div></div><p class="music-status" role="status" aria-live="polite"></p>`;
    const button = player.querySelector('button');
    const seek = player.querySelector('input');
    const status = player.querySelector('.music-status');
    const elapsed = player.querySelector('.elapsed');
    const duration = player.querySelector('.duration');
    const peaks = audio.dataset.waveform?.split(',').map(Number) || [];
    const bars = peaks.map(peak => {
      const bar = document.createElement('span');
      bar.style.setProperty('--wave-height', `${peak}%`);
      return bar;
    });
    if (bars.length) {
      const wave = document.createElement('div');
      wave.className = 'music-wave';
      wave.setAttribute('aria-hidden', 'true');
      wave.append(...bars);
      const scrubber = document.createElement('div');
      scrubber.className = 'music-wave-scrubber';
      seek.before(scrubber);
      scrubber.append(wave, seek);
      player.classList.add('music-player-wave');
      seek.step = '0.01';
    }
    button.setAttribute('aria-label', 'Play ' + title);
    player.querySelector('label').textContent = 'Playback position for ' + title;
    let pending = false;
    let shownBars = -1;
    function update() {
      const validDuration = Number.isFinite(audio.duration) && audio.duration > 0;
      const totalTime = validDuration ? audio.duration : Number(audio.dataset.previewSeconds);
      const displayedDuration = bars.length ? Math.round(totalTime) : totalTime;
      const currentTime = audio.currentTime || 0;
      const displayedPosition = bars.length && validDuration && totalTime - currentTime < .025
        ? displayedDuration : currentTime;
      seek.disabled = !validDuration;
      seek.max = validDuration ? (bars.length ? totalTime.toFixed(2) : totalTime) : 100;
      seek.value = currentTime;
      seek.setAttribute('aria-valuetext', formatTime(displayedPosition) + ' of ' + formatTime(displayedDuration));
      elapsed.textContent = formatTime(displayedPosition);
      duration.textContent = formatTime(displayedDuration);
      const playing = !audio.paused && !audio.ended;
      player.classList.toggle('is-playing', playing);
      if (bars.length) {
        const playedBars = validDuration ? Math.round(bars.length * audio.currentTime / audio.duration) : 0;
        if (playedBars !== shownBars) {
          bars.forEach((bar, index) => bar.classList.toggle('is-played', index < playedBars));
          if (shownBars >= 0) bars[shownBars]?.classList.remove('is-current');
          bars[playedBars]?.classList.toggle('is-current', playedBars > 0);
          shownBars = playedBars;
        }
      }
      button.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + title);
      button.setAttribute('aria-pressed', String(playing));
      player.querySelector('.play-icon').hidden = playing;
      player.querySelector('.pause-icon').hidden = !playing;
    }
    function showError() {
      status.replaceChildren(document.createTextNode('Couldn’t play this track. '));
      const link = document.createElement('a');
      link.href = audio.currentSrc || audio.src || audio.querySelector('source')?.src;
      link.textContent = 'Open audio';
      status.append(link);
      pending = false;
      button.disabled = false;
      update();
    }
    button.addEventListener('click', async () => {
      if (pending) return;
      if (!audio.paused) { audio.pause(); return; }
      players.forEach(other => { if (other !== audio) other.pause(); });
      pending = true;
      button.disabled = true;
      status.textContent = 'Loading audio…';
      try {
        if (audio.error) audio.load();
        await audio.play();
        status.textContent = '';
      } catch (error) {
        if (error.name === 'AbortError') status.textContent = '';
        else showError();
      }
      finally { pending = false; button.disabled = false; update(); }
    });
    seek.addEventListener('input', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Math.min(audio.duration, Math.max(0, Number(seek.value)));
        update();
      }
    });
    for (const event of ['loadedmetadata', 'durationchange', 'timeupdate', 'play', 'pause', 'ended']) audio.addEventListener(event, update);
    audio.addEventListener('playing', () => { status.textContent = ''; update(); });
    audio.addEventListener('waiting', () => { if (!audio.paused) status.textContent = 'Buffering…'; });
    audio.addEventListener('error', showError);
    audio.insertAdjacentElement('afterend', player);
    audio.controls = false;
    audio.hidden = true;
    update();
    if (trackList?.contains(audio)) tracks.push({ audio, button, player, title, row: audio.parentElement });
  });

  if (!tracks.length) return;

  const dock = document.createElement('section');
  dock.className = 'pack-dock';
  dock.setAttribute('aria-label', 'Sample pack preview player');
  dock.hidden = true;
  dock.innerHTML = `
    <div class="pack-dock-inner wrap">
      <div class="pack-dock-track">
        <img src="assets/sample-packs/late-night-situations/cover.jpg" alt="" width="48" height="48">
        <div><p class="pack-dock-name" aria-live="polite"></p><p class="pack-dock-meta"></p></div>
      </div>
      <div class="pack-dock-controls"></div>
      <button type="button" class="pack-dock-close" aria-label="Close preview player">×</button>
    </div>`;
  document.body.append(dock);
  const dockName = dock.querySelector('.pack-dock-name');
  const dockMeta = dock.querySelector('.pack-dock-meta');
  const dockControls = dock.querySelector('.pack-dock-controls');
  let activeTrack;

  function selectTrack(track) {
    if (activeTrack === track) return;
    if (activeTrack) {
      activeTrack.audio.pause();
      activeTrack.row.classList.remove('is-selected');
      activeTrack.player.hidden = true;
      activeTrack.audio.after(activeTrack.player);
    }
    activeTrack = track;
    track.row.classList.add('is-selected');
    dockName.textContent = track.title;
    dockMeta.textContent = track.metadata;
    dockControls.append(track.player);
    track.player.hidden = false;
    dock.hidden = false;
    document.body.classList.add('has-pack-player');
  }

  tracks.forEach(track => {
    const trigger = document.createElement('button');
    trigger.className = 'pack-track-trigger';
    trigger.type = 'button';
    trigger.innerHTML = `<span class="pack-track-icon" aria-hidden="true"><img class="play-icon" src="assets/icons/play-fill.svg" alt="" width="18" height="18"><img class="pause-icon" src="assets/icons/pause-fill.svg" alt="" width="18" height="18" hidden></span>`;
    const details = track.row.querySelector('div');
    const label = document.createElement('span');
    label.className = 'pack-track-label';
    const name = document.createElement('span');
    name.className = 'pack-track-name';
    name.textContent = track.title;
    const metadata = document.createElement('span');
    metadata.className = 'pack-track-meta';
    metadata.textContent = details.querySelector('p').textContent;
    track.metadata = metadata.textContent;
    label.append(name, metadata);
    const length = document.createElement('span');
    length.className = 'pack-track-length';
    length.textContent = '0:' + track.audio.dataset.previewSeconds;
    length.setAttribute('aria-hidden', 'true');
    trigger.append(label, length);
    details.replaceWith(trigger);
    track.trigger = trigger;
    track.player.hidden = true;
    function updateTrigger() {
      const playing = !track.audio.paused && !track.audio.ended;
      trigger.setAttribute('aria-label', (playing ? 'Pause ' : 'Play ') + track.title);
      trigger.setAttribute('aria-pressed', String(playing));
      trigger.querySelector('.pause-icon').hidden = !playing;
      trigger.querySelector('.play-icon').hidden = playing;
    }
    for (const event of ['play', 'pause', 'ended']) track.audio.addEventListener(event, updateTrigger);
    updateTrigger();
    trigger.addEventListener('click', () => {
      selectTrack(track);
      track.button.click();
    });
  });

  dock.querySelector('.pack-dock-close').addEventListener('click', () => {
    if (!activeTrack) return;
    const track = activeTrack;
    track.audio.pause();
    track.row.classList.remove('is-selected');
    track.player.hidden = true;
    track.audio.after(track.player);
    activeTrack = undefined;
    dock.hidden = true;
    document.body.classList.remove('has-pack-player');
    track.trigger.focus({ preventScroll: true });
  });
});
