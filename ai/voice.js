// Serve a clip only after an explicit request. The browser voice also covers
// dynamically selected definitions and unavailable recordings.
(() => {
  'use strict';
  let active;
  const synth = window.speechSynthesis;
  const voices = () => (synth?.getVoices?.() || []).filter(v => /^en[-_]/i.test(v.lang));
  function preferredVoice() {
    const rank = v => (/natural|premium|enhanced|neural/i.test(v.name) ? 10 : 0)
      + (/samantha|ava|google us english|serena|karen/i.test(v.name) ? 3 : 0)
      + (v.lang === 'en-US' ? 2 : 0) + Number(v.default);
    return voices().sort((a,b) => rank(b) - rank(a))[0];
  }
  function cancel() {
    const previous = active;
    active = null;
    if (!previous) return;
    if (previous.device) synth.cancel();
    if (previous.player) {
      previous.player.onended = previous.player.onerror = null;
      previous.player.pause();
    }
    window.studyMusic.duck(false);
    previous.onStop?.();
  }
  function play({clip, text, onStop, onEnd, onError, player}) {
    cancel();
    const task = active = {onStop};
    window.studyMusic.duck(true);
    function finish(ok) {
      if (active !== task) return;
      cancel();
      if (ok) onEnd?.();
      else onError?.();
    }
    function fallback() {
      if (active !== task || task.device) return;
      if (!synth || !window.SpeechSynthesisUtterance) return finish(false);
      task.device = true;
      const voice = preferredVoice();
      // Hyphenate the letters for English voices that read a standalone A as "uh".
      // Keep the visible transcript, sentence boundaries and words like "TRAIN" intact.
      const phrases = text.replace(/\bReLU\b/g,'ree loo').replace(/\b(Open|Gen)?AI\b/g, (_, prefix) =>
        prefix ? prefix + ' A-I' : 'A-I').split(/(?<=[.!?])\s+/);
      function next() {
        if (active !== task) return;
        if (!phrases.length) return finish(true);
        const speech = new SpeechSynthesisUtterance(phrases.shift().trim());
        if (voice) speech.voice = voice;
        speech.lang = voice?.lang || 'en-US';
        speech.rate = .96;
        speech.onend = next;
        speech.onerror = () => finish(false);
        synth.speak(speech);
      }
      next();
    }
    if (!clip || !window.Audio) return fallback();
    const audio = task.player = player || new Audio();
    audio.onended = () => finish(true);
    audio.onerror = fallback;
    const url = 'audio/' + clip + '.mp3';
    if (audio.getAttribute('src') !== url || audio.error) audio.src = url;
    audio.play().catch(fallback);
  }
  window.fieldVoice = {play, cancel};
  window.addEventListener('pagehide', cancel);
})();
