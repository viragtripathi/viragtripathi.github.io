// Exercise the score's real scheduler on a simulated audio clock.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const contexts = [], timers = new Map();
const document = new EventTarget();
function visible(value) {
  document.hidden = !value;
  document.dispatchEvent(new Event('visibilitychange'));
}
function runTimer() {
  assert.equal(timers.size, 1);
  const [[fn, ms]] = timers;
  timers.delete(fn);
  contexts.at(-1).currentTime += ms / 1000;
  fn();
}
const node = () => ({connect(target) { return target; }});
class Audio {
  constructor() {
    contexts.push(this);
    this.currentTime = 0;
    this.notes = [];
    this.destination = {};
  }
  createGain() {
    const context = this;
    return {
      connect(target) {
        if (target === context.destination) context.master = this.gain;
        return target;
      },
      gain: {
        setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
        setTargetAtTime(value, now, fade) {
          assert.equal(context.currentTime, now);
          assert.ok(fade > 0);
          this.target = value;
        }
      }
    };
  }
  createDelay() { return {...node(), delayTime:{}}; }
  createOscillator() {
    const tone = {...node(), frequency:{}, start(t) { this.from = t; }, stop(t) { this.to = t; }};
    this.notes.push(tone);
    return tone;
  }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  async close() { this.state = 'closed'; }
}
const env = {
  window:{}, document,
  setTimeout(fn, ms) { timers.set(fn, ms); return fn; },
  clearTimeout(fn) { timers.delete(fn); }
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/ambience.js'), 'utf8'), env);

async function check() {
  const sound = env.window.createAmbience();
  assert.equal(await sound.start(), false);
  env.window.AudioContext = Audio;
  sound.duck(true);
  assert.equal(contexts.length, 0);
  assert.ok(await sound.start());
  const [ctx] = contexts;
  assert.ok(ctx.master.target > 0 && ctx.master.target < .5);
  sound.duck(false);
  assert.equal(ctx.master.target, 1);
  const first = ctx.notes.length;
  assert.ok(first > 0);
  assert.ok(await sound.start());
  assert.equal(ctx.notes.length, first);
  runTimer();
  assert.ok(ctx.notes.length > first);
  assert.ok(ctx.notes.every(n => n.to > n.from && Number.isFinite(n.frequency.value)));

  visible(false);
  assert.equal(ctx.state, 'suspended');
  assert.equal(ctx.master.target, 0);
  assert.equal(timers.size, 0);
  visible(true);
  await new Promise(setImmediate);
  assert.equal(ctx.state, 'running');
  assert.equal(timers.size, 1);
  sound.stop();
  assert.equal(ctx.master.target, 0);
  assert.ok(await sound.start());
  assert.equal(contexts.length, 1);
  sound.stop();
  runTimer();
  assert.equal(ctx.state, 'closed');
  visible(false);
  visible(true);
  assert.equal(timers.size, 0);

  const pending = sound.start();
  sound.destroy();
  assert.equal(await pending, false);
  runTimer();
  assert.equal(contexts.at(-1).state, 'closed');
  assert.equal(await sound.start(), false);
  assert.equal(timers.size, 0);
  env.window.AudioContext = class extends Audio { async resume() { throw Error('blocked'); } };
  assert.equal(await env.window.createAmbience().start(), false);
  assert.equal(contexts.at(-1).state, 'closed');
  console.log('PASS: optional ambience, phrase scheduling, speech ducking, tab visibility and cleanup');
}
check().catch(error => { console.error(error); process.exitCode = 1; });
