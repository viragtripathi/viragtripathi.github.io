// Music is separate from game cues and narration. Never play on page load.
(() => {
  'use strict';
  const music = window.createAmbience();
  const controls = () => Array.from(document.querySelectorAll('[data-music]'));
  let on = false, revision = 0;
  function sync() {
    for (const button of controls()) {
      button.hidden = !(window.AudioContext || window.webkitAudioContext);
      button.setAttribute('aria-pressed', String(on));
      button.title = on ? 'Stop background music' : 'Play soft background music';
      button.setAttribute('aria-label', button.title);
    }
  }
  async function toggle() {
    const request = ++revision;
    on = !on;
    sync();
    if (!on) return music.stop();
    const started = await music.start();
    if (!started && request === revision) {
      on = false;
      sync();
      for (const button of controls()) {
        button.title = 'Music unavailable. Try again.';
        button.setAttribute('aria-label',button.title);
      }
    }
  }
  window.studyMusic = {sync, duck: music.duck};
  document.addEventListener('click', event => {
    if (event.target.closest('[data-music]')) toggle();
  });
  sync();
})();
