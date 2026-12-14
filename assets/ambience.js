// A slow pentatonic meditation for a sustained drone and soft struck bowls.
// The ratios tune the notes to a common D. All times below are in seconds.
(() => {
  'use strict';
  const root = 146.83;
  const scale = [1, 9/8, 5/4, 3/2, 5/3, 2, 9/4, 5/2, 3, 10/3];
  const phrases = [
    [5, 6, 7, 5], [8, 7, 6], [3, 4, 5], [7, 6, 5, 3],
    [6, 7, 8, 9], [8, 5, 6], [9, 8, 7, 6], [5, 3, 5],
  ];

  function instrument(context) {
    const mix = context.createGain(), output = context.createGain();
    output.gain.value = 0;
    mix.connect(output);
    output.connect(context.destination);
    // Two faint reflections, without feedback or a sampled reverb.
    for (const [time,pan,level] of [[.34,-.58,.13],[.56,.58,.08]]) {
      const delay = context.createDelay(), wet = context.createGain();
      delay.delayTime.value = time;
      wet.gain.value = level;
      mix.connect(delay).connect(wet);
      if (context.createStereoPanner) {
        const spatial = context.createStereoPanner();
        spatial.pan.value = pan;
        wet.connect(spatial).connect(output);
      } else wet.connect(output);
    }

    function tone(hz, at, gain, rise, duration, sustain = false) {
      const source = context.createOscillator(), volume = context.createGain();
      source.frequency.value = hz;
      const envelope = volume.gain;
      envelope.setValueAtTime(0, at);
      envelope.linearRampToValueAtTime(gain, at + rise);
      if (!sustain) envelope.exponentialRampToValueAtTime(gain * .035, at + duration * .84);
      envelope.linearRampToValueAtTime(0, at + duration);
      source.connect(volume).connect(mix);
      source.start(at);
      source.stop(at + duration);
    }

    let lastPhrase = -1;
    function play(at) {
      // Overlap successive swells. A slight detuning produces slow beating.
      const first = lastPhrase < 0;
      const span = 11 + 3 * Math.random();
      const rise = first ? 2.5 : span * .63;
      tone(root, at, .038, rise, span + 8, true);
      tone(root + .19, at, .011, rise, span + 8, true);
      tone(root * 1.5, at, .021, rise + 1, span + 7, true);
      tone(root * 2 + .12, at, .009, rise + 2, span + 6, true);
      const jump = 1 + Math.floor(Math.random() * (phrases.length - 1));
      lastPhrase = first ? 0 : (lastPhrase + jump) % phrases.length;
      let when = at + (first ? .2 : 1);
      phrases[lastPhrase].forEach((note, i) => {
        const hz = root * scale[note], strength = (.034 + Math.random() * .011) * (i ? .8 : 1);
        tone(hz, when, strength, .16, 7.5);
        tone(hz + .64, when, strength * .23, .25, 6);
        tone(hz * 2.01, when, strength * .14, .07, 2.8);
        tone(hz * 2.72, when, strength * .045, .06, 2);
        when += (i === 1 ? 3.3 : 1.65) + Math.random() * .65;
      });
      return at + span;
    }
    return {play, level:output.gain};
  }

  window.createAmbience = function () {
    let context, score, next = 0, timer, release;
    let enabled = false, speaking = false, destroyed = false;
    function volume() {
      if (!score) return;
      const up = enabled && !document.hidden;
      score.level.setTargetAtTime(up ? (speaking ? .24 : 1) : 0, context.currentTime,
        !up ? .035 : speaking ? .075 : .45);
    }
    function schedule() {
      if (!enabled || document.hidden) return;
      const now = context.currentTime;
      if (next <= now + 1.1) next = score.play(Math.max(now + .03, next));
      // Schedule the next phrase a second early using the audio clock.
      timer = setTimeout(schedule, Math.max(100, (next - now - 1) * 1000));
    }
    function close() {
      clearTimeout(timer);
      clearTimeout(release);
      document.removeEventListener('visibilitychange', visibility);
      context?.close?.()?.catch(() => {});
      context = score = null;
      next = 0;
      enabled = false;
    }
    function visibility() {
      clearTimeout(timer);
      if (!enabled) return close();
      volume();
      if (document.hidden) context.suspend().catch(() => {});
      else start();
    }
    async function start() {
      if (destroyed || document.hidden) return false;
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      clearTimeout(release);
      if (!context) {
        try {
          context = new Audio();
          score = instrument(context);
          document.addEventListener('visibilitychange', visibility);
        } catch {
          close();
          return false;
        }
      }
      const current = context;
      enabled = true;
      try {
        await current.resume();
        if (!enabled || context !== current) return false;
        clearTimeout(timer);
        volume();
        schedule();
        return true;
      } catch {
        if (context === current) close();
        return false;
      }
    }
    function stop() {
      if (!enabled) return;
      enabled = false;
      clearTimeout(timer);
      volume();
      if (document.hidden) close();
      else release = setTimeout(close, 250);
    }
    return {
      start, stop,
      duck(on) { speaking = Boolean(on); volume(); },
      destroy() { destroyed = true; stop(); },
    };
  };
})();
