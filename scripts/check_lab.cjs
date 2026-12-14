// Run from the repository root with Node 18+. Domino 2.1.6 is test-only.
// npm install --prefix .venv/lab-tests --no-save --no-package-lock --ignore-scripts domino@2.1.6
// NODE_PATH="$PWD/.venv/lab-tests/node_modules" node scripts/check_lab.cjs
// Domino handles HTML and clicks. Timers, navigation, storage and audio are simulated.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { createWindow } = require('domino');
const folder = path.resolve(__dirname, '../lab');
const offline = process.argv.includes('--offline');
const html = fs.readFileSync(path.join(folder, offline ? 'Pips-AI-Lab.html' : 'index.html'), 'utf8');
const key = 'vt.pip-lab.v1';
const missionIds = ['labels', 'shortcuts', 'signals', 'words', 'evidence', 'rover'];

// Run the actual entry point and scripts in document order. No HTTP server is needed.
function launch({
  saved = new Map(),
  hash = '',
  reduced = true,
  blocked = false,
  writeFails = false,
  audioApi = false,
} = {}) {
  const dom = createWindow(html);
  const doc = dom.document;
  if (!doc.documentElement.dataset) doc.documentElement.dataset = {};
  // Domino returns array-like (non-iterable) snapshots on its optimized selector path.
  for (const obj of [doc, dom.HTMLElement.prototype]) {
    if (Object.hasOwn(obj, 'querySelectorAll')) continue;
    const query = obj.querySelectorAll;
    Object.defineProperty(obj, 'querySelectorAll', {
      value(sel) {
        return Array.from(query.call(this, sel));
      },
    });
  }
  const one = (sel) => doc.querySelector(sel);
  const all = (sel) => [...doc.querySelectorAll(sel)];
  const tasks = [];
  // The studio's model is real. Stub only the 2D drawing calls for DOM interactions.
  const ctx = new Proxy({
    createImageData: (w, h) => ({data: new Uint8ClampedArray(w*h*4)}),
  }, { get: (target, key) => target[key] || (() => {}) });
  function withCanvas(el) {
    if (el?.tagName === 'CANVAS') Object.defineProperty(el, 'getContext', {configurable:true, value: () => ctx});
    return el;
  }
  const create = doc.createElement.bind(doc);
  Object.defineProperty(doc,'createElement',{value:(...args) => withCanvas(create(...args))});
  const events = {};
  const media = {
    matches: reduced,
    addEventListener(type, cb) {
      events[type] = cb;
    },
  };
  const storage = {
    getItem(k) {
      if (blocked) throw Error('storage unavailable');
      return saved.get(k) || null;
    },
    setItem(k, v) {
      if (blocked || writeFails) throw Error('storage unavailable');
      saved.set(k, v);
    },
    removeItem(k) {
      if (blocked || writeFails) throw Error('storage unavailable');
      saved.delete(k);
    },
  };
  let tones = 0;
  class Audio {
    constructor() {
      this.currentTime = 0;
      this.destination = {};
    }
    resume() {}
    createOscillator() {
      return {
        frequency: {},
        connect(dest) {
          return dest;
        },
        start() {
          tones++;
        },
        stop() {},
      };
    }
    createGain() {
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
  }
  const context = {
    document: doc,
    location: { hash },
    localStorage: storage,
    scrollTo() {},
    AudioContext: audioApi ? Audio : undefined,
    console,
    AbortController,
    Event: dom.Event,
    matchMedia: () => media,
    addEventListener(type, cb) {
      const prior = events[type];
      events[type] = e => { prior?.(e); cb(e); };
    },
    setTimeout(fn, delay) {
      tasks.push({ fn, delay });
      return tasks.length;
    },
  };
  context.window = context;
  vm.createContext(context);
  for (const script of all('script')) {
    if (offline) {
      assert.ok(!script.hasAttribute('src'));
      vm.runInContext(script.textContent, context);
    } else {
      const file = path.resolve(folder, script.getAttribute('src'));
      vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
    }
  }
  doc.dispatchEvent(new dom.Event('DOMContentLoaded'));

  const studio = context.LabStudio;
  context.LabStudio = (root, api) => {
    const find = root.querySelector.bind(root);
    Object.defineProperty(root,'querySelector',{value:(selector) => withCanvas(find(selector))});
    studio(root,api);
  };

  function verifyPage() {
    assert.equal(all('#main h1').length, 1);
    const ids = all('[id]').map((el) => el.id);
    assert.equal(new Set(ids).size, ids.length, 'all IDs on page should be unique');
    assert.ok(!one('#main').textContent.includes('undefined'));
    for (const b of all('button,a')) {
      assert.ok((b.getAttribute('aria-label') || b.textContent || '').trim(), 'unlabeled ' + b.outerHTML);
    }
    if (one('.mission')) assert.ok(one('.brief .concept').textContent.trim(), 'mission should introduce its concept before play');
    if (one('.mission') && missionIds.includes(context.location.hash.slice(1))) {
      assert.ok(one('.board').textContent.trim().length > 0);
      assert.ok(one('.explain a').getAttribute('href').includes('/ai/index.html#lesson/'));
      assert.ok(one('#speech').textContent.length > 0);
    }
  }
  function route(hash) {
    context.location.hash = hash;
    events.hashchange();
    verifyPage();
  }
  function click(sel, n = 0) {
    const el = all(sel)[n];
    assert.ok(el, 'missing ' + sel + '[' + n + '] in ' + context.location.hash);
    assert.ok(!el.hidden && !el.disabled && !el.closest('[hidden]'), 'unavailable ' + sel);
    if (el.nodeName === 'A') {
      const href = el.getAttribute('href');
      assert.ok(href.startsWith('#'));
      route(href);
      return;
    }
    el.click();
  }
  function checkScore(n) {
    assert.equal(one('#stars').getAttribute('aria-label'), n + ' of 6 stars earned');
    assert.ok(one('#stars').textContent.includes(n + ' / 6'));
    if (one('.map')) assert.equal(all('.planet.done').length, n);
    if (one('.won')) assert.equal(all('.won-star').length, n);
  }
  function win(n) {
    verifyPage();
    assert.ok(one('.won'), 'expected win screen on ' + context.location.hash);
    assert.ok(one('#takeaway').textContent.length > 15);
    checkScore(n);
  }
  function choose(name, n) {
    // Domino has no automatic radio group exclusivity. Mirror the browser before change.
    const inputs = all('[name="lr-' + name + '"]');
    let selected;
    for (const i of inputs) {
      i.checked = String(n) === i.value;
      if (i.checked) selected = i;
    }
    assert.ok(selected);
    const event = doc.createEvent('Event');
    event.initEvent('change', true, true);
    selected.dispatchEvent(event);
  }
  function flush(limit = 100) {
    let i = 0;
    while (tasks.length && i++ < limit) tasks.shift().fn();
    if (limit === 100) assert.equal(tasks.length, 0, 'timers should settle');
  }
  function labels() {
    for (const n of [0, 1, 1, 0]) click('[data-label]', n);
  }
  function words() {
    click('.ll-word.ll-stars');
    for (let i = 0; i < 3; i++) click('.ll-comets .ll-add');
    click('.ll-submit');
  }
  function evidence() {
    click('.ll-file', 1);
    click('.ll-fact', 1);
    click('.ll-submit');
  }
  function rover() {
    choose('crystal', 6);
    choose('lava', -5);
    click('.lr-run');
    flush();
  }
  verifyPage();
  return {
    one,
    all,
    route,
    click,
    checkScore,
    win,
    choose,
    flush,
    labels,
    words,
    evidence,
    rover,
    context,
    fire: (type,event) => events[type](event),
    tones: () => tones,
    setReduce(value) {
      media.matches = value;
      events.change();
    },
  };
}

function appearance() {
  const saved=new Map([['vt:theme','light']]);
  const app=launch({saved});
  const {one,all,route,click,context}=app;
  const doc=context.document;
  const theme=()=>doc.documentElement.dataset.theme;
  const control='[data-theme-toggle]';
  assert.equal(theme(),'light');
  assert.equal(one(control).getAttribute('aria-label'),'Switch to dark mode');
  assert.ok(one(control+' svg'));
  assert.equal(all('.planet-fact').length,missionIds.length);
  function fire(node,type,properties={}) {
    const event=new context.Event(type);
    Object.assign(event,properties);
    node.dispatchEvent(event);
  }
  for (const [index,id] of missionIds.entries()) {
    const planet=one('.planet[href="#'+id+'"]');
    const fact=one('#'+planet.getAttribute('aria-describedby'));
    assert.ok(fact.hidden);
    fire(planet,'pointerenter',{pointerType:'touch'});
    assert.ok(fact.hidden);
    fire(planet,'pointerenter',{pointerType:'mouse'});
    assert.ok(!fact.hidden);
    fire(one('.system'),'pointerleave');
    assert.ok(fact.hidden);
    fire(planet,'focus');
    assert.ok(!fact.hidden);
    assert.equal(all('.planet-fact:not([hidden])').length,1);
    fire(doc,'keydown',{key:'Escape'});
    assert.ok(fact.hidden);
    click('.planet',index);
    assert.equal(context.location.hash,'#'+id);
    assert.ok(fact.textContent.includes(one('.brief .concept').textContent));
    const board=one('.board');
    click(control);
    assert.equal(theme(),'dark');
    assert.equal(one('.board'),board,'Switching palettes should preserve the game');
    click(control);
    assert.equal(theme(),'light');
    route('#map');
  }
  route('#studio');
  click('#step');
  click(control);
  assert.equal(one('#rounds').textContent,'1');
  assert.equal(saved.get('vt:theme'),'dark');
  assert.equal(launch({saved}).context.document.documentElement.dataset.theme,'dark');
  const privateApp=launch({blocked:true});
  privateApp.click(control);
  assert.equal(privateApp.context.document.documentElement.dataset.theme,'light');
  console.log('PASS: theme persistence and fallback, six keyboard and hover previews, direct touch navigation, game state');
}

function campaign() {
  const saved = new Map();
  const app = launch({ saved, audioApi: true });
  const { one, all, click, checkScore, win, choose, flush, labels, words, evidence, rover } = app;
  checkScore(0);
  assert.equal(one('#motion').getAttribute('aria-pressed'), 'false');
  assert.equal(app.context.document.documentElement.dataset.motion, 'off');
  click('#motion');
  assert.equal(one('#motion').getAttribute('aria-pressed'), 'true');
  app.setReduce(false);
  app.setReduce(true);
  assert.equal(one('#motion').getAttribute('aria-pressed'), 'false');
  assert.equal(one('#sound').getAttribute('aria-pressed'), 'false');
  click('#sound');
  assert.equal(app.tones(), 2);
  click('#sound');
  assert.deepEqual(
    all('.planet').map((p) => p.getAttribute('href')),
    missionIds.map((id) => '#' + id)
  );
  assert.equal(one('.start').getAttribute('href'), '#labels');

  // Training and the biased first test.
  click('.start');
  assert.ok(one('.visitor'));
  click('[data-label]', 1);
  assert.match(one('#speech').textContent, /One eye/);
  click('[data-label]', 0);
  assert.match(one('.micro').textContent, /1 \/ 4/);
  click('#restart');
  assert.match(one('.micro').textContent, /0 \/ 4/);
  labels();
  win(1);
  assert.match(one('#takeaway').textContent, /color/);
  assert.equal(app.tones(), 2);
  click('#again');
  labels();
  win(1);
  assert.match(one('.overline').textContent, /replayed/);
  assert.deepEqual(JSON.parse(saved.get(key)), ['labels']);
  click('.after .primary');
  assert.ok(one('.retrain').disabled);
  for (const i of [0, 1, 3]) {
    click('[data-example]', i);
    click('.retrain');
    assert.match(one('.experiment-foot p').textContent, /0\/2/);
    checkScore(1);
  }
  click('[data-example]', 2);
  click('.retrain');
  win(2);
  click('.after .primary');

  // Pick each nearest neighbor after trying a more distant beacon.
  for (const i of [2, 1, 3]) {
    click('.beacon', 0);
    assert.match(one('.distance').textContent, /closer/);
    assert.ok(one('.next-signal').hidden);
    click('.beacon', i);
    if (i !== 3) {
      assert.ok(one('.match'));
      click('.next-signal');
    }
  }
  win(3);
  click('.after .primary');

  // Prediction, ties and evidence selection.
  click('.ll-word.ll-moons');
  assert.ok(one('.ll-submit').hidden);
  click('.ll-word.ll-stars');
  click('.ll-submit');
  assert.match(one('.ll-note').textContent, /Add 3/);
  click('.ll-comets .ll-add');
  click('.ll-comets .ll-add');
  assert.equal(one('.ll-result').textContent, 'Tie');
  click('.ll-submit');
  assert.match(one('.ll-note').textContent, /Add 1/);
  click('.ll-reset');
  assert.equal(one('.ll-total').textContent, '5 lines');
  click('#restart');
  words();
  win(4);
  click('.after .primary');
  click('.ll-fact');
  click('.ll-submit');
  assert.match(one('.ll-note').textContent, /second/);
  click('.ll-file', 1);
  assert.ok(one('.ll-submit').disabled);
  click('.ll-fact', 0);
  click('.ll-submit');
  assert.match(one('.ll-note').textContent, /heat/);
  evidence();
  win(5);
  assert.match(one('#takeaway').textContent, /Venus/);
  click('.after .primary');

  // Reward shaping, final star and replay.
  click('.lr-run');
  flush();
  assert.match(one('#speech').textContent, /skipped/);
  choose('crystal', 6);
  click('.lr-run');
  flush();
  assert.match(one('#speech').textContent, /lava/);
  rover();
  win(6);
  assert.match(one('h1').textContent, /All six/);
  assert.deepEqual(JSON.parse(saved.get(key)), missionIds);
  click('.after .primary');
  checkScore(6);
  assert.match(one('.start').textContent, /Play again/);
  click('.start');
  labels();
  win(6);

  // Simulate a new visit and exercise both branches of the reset confirmation.
  const reloaded = launch({ saved });
  reloaded.checkScore(6);
  assert.ok(reloaded.one('#sound').hidden);
  reloaded.click('#reset');
  assert.ok(!reloaded.one('#reset-choice').hidden);
  reloaded.click('#keep');
  reloaded.checkScore(6);
  reloaded.click('#reset');
  reloaded.click('#erase');
  reloaded.checkScore(0);
  assert.ok(!saved.has(key));
  assert.ok(!reloaded.one('#reset'));
  assert.match(reloaded.one('.start').textContent, /Start playing/);
  console.log(
    'PASS: 6 missions from Start to final map, wrong/right answers, next, reset, replay, motion/audio state, persistence'
  );
}

function edgeCases() {
  let app = launch({ hash: '#words', blocked: true });
  assert.match(app.one('#privacy').textContent, /session/);
  app.words();
  app.win(1);
  app.click('.after .primary');
  assert.equal(app.context.location.hash, '#labels');
  app.click('.toolbar a');
  app.checkScore(1);
  app.click('#reset');
  app.click('#erase');
  app.checkScore(0);
  app = launch({ hash: '#evidence', writeFails: true });
  app.evidence();
  app.win(1);
  assert.match(app.one('#privacy').textContent, /session/);
  app = launch({ saved: new Map([[key, '{invalid']]), hash: '#unknown' });
  app.checkScore(0);
  assert.ok(app.one('.map'));
  app = launch({ saved: new Map([[key, JSON.stringify(['bad', 'labels', 'labels', 'signals'])]]) });
  app.checkScore(2);
  assert.equal(app.one('.start').getAttribute('href'), '#shortcuts');
  console.log(
    'PASS: unavailable/failed/corrupted storage, unknown routes and IDs, out-of-order completion and continuation'
  );
}

function crossTab() {
  const saved = new Map();
  const a = launch({saved, hash:'#labels'}), b = launch({saved, hash:'#words'});
  const map = launch({saved});
  a.labels();
  b.words(); // The second tab has not received a storage event yet.
  assert.deepEqual(JSON.parse(saved.get(key)), ['labels','words']);
  b.win(2);
  a.fire('storage',{key});
  a.win(2);
  map.fire('pageshow',{persisted:true});
  map.checkScore(2);
  assert.equal(map.one('.start').getAttribute('href'),'#shortcuts');
  b.route('#studio');
  b.click('#step');
  map.click('#reset');
  map.click('#erase');
  b.fire('storage',{key});
  b.checkScore(0);
  assert.equal(b.one('#rounds').textContent,'1');
  a.route('#evidence');
  a.evidence();
  a.win(1);
  assert.deepEqual(JSON.parse(saved.get(key)), ['evidence']);
  map.fire('storage',{key});
  map.checkScore(1);
  saved.clear();
  map.fire('storage',{key:null});
  map.checkScore(0);

  const failed=launch({hash:'#labels',writeFails:true});
  failed.labels();
  failed.route('#words');
  failed.words();
  failed.fire('pageshow',{persisted:true});
  failed.win(2);
  console.log('PASS: cross-tab stars, reset, restored pages, uninterrupted studio and session-only saves');
}

function cancellation() {
  const app = launch({ hash: '#rover', reduced: false });
  const start = () => {
    app.choose('crystal', 6);
    app.choose('lava', -5);
    app.click('.lr-run');
    app.flush(1);
  };
  start();
  app.click('#restart');
  app.flush();
  app.checkScore(0);
  assert.ok(app.one('.lr-run'));
  start();
  app.click('.toolbar a');
  app.flush();
  app.checkScore(0);
  assert.ok(app.one('.map'));
  app.click('.planet', 5);
  start();
  app.flush();
  app.win(1);
  console.log(
    'PASS: timed rover steps, stale callbacks aborted on restart and navigations, non-reduced-motion success'
  );
}

function lessons() {
  const ai = path.resolve(folder, '../ai');
  const doc = createWindow(fs.readFileSync(path.join(ai, 'index.html'), 'utf8')).document;
  const c = { window: { lessons: [] } };
  for (const el of Array.from(doc.querySelectorAll('script[src]'))) {
    const src = el.getAttribute('src');
    if (src.startsWith('content/')) vm.runInNewContext(fs.readFileSync(path.join(ai, src), 'utf8'), c);
  }
  const ids = new Set(c.window.lessons.map((l) => l.id));
  const app = launch();
  for (const mission of [...missionIds, 'studio']) {
    app.route('#' + mission);
    const id = app.one('.explain a').getAttribute('href').split('#lesson/')[1];
    assert.ok(ids.has(id), 'Missing AI Fieldbook lesson: ' + id);
  }
  console.log('PASS: all seven AI Fieldbook links resolve to registered lesson IDs.');
}

function studio() {
  const {one, click, route, checkScore} = launch();
  click('.sandbox-link');
  assert.equal(one('#examples').textContent, '12');
  click('#step');
  assert.equal(one('#rounds').textContent, '1');
  click('#rewind');
  click('#train');
  assert.equal(one('#accuracy').textContent, '12/12');
  click('[data-set="Eclipse"]');
  click('#train');
  assert.equal(one('#accuracy').textContent, '24/24');
  click('[data-set="Blank"]');
  assert.ok(one('#train').disabled);
  function key(name) {
    const el = one('canvas');
    const event = el.ownerDocument.createEvent('Event');
    event.initEvent('keydown',true,true);
    event.key = name;
    el.dispatchEvent(event);
  }
  key(' ');
  click('[data-tool="1"]');
  key('ArrowRight');
  key('Enter');
  assert.equal(one('#examples').textContent, '2');
  click('#train');
  assert.equal(one('#accuracy').textContent, '2/2');
  click('[data-tool="2"]');
  key('ArrowLeft');
  assert.match(one('#report').textContent, /Aqua/);
  click('#undo');
  assert.ok(one('#train').disabled);
  assert.equal(one('#rounds').textContent, '0');
  route('#map');
  checkScore(0);
  console.log('PASS: studio patterns, gradient updates, keyboard drawing, testing and undo');
}

function briefings() {
  const { context, route, click, one, fire } = launch();
  const clips = [];
  let ducked = false;
  context.studyMusic.duck = value => { ducked = value; };
  context.Audio = class {
    play() {
      clips.push(this);
      return { catch: fn => { this.reject = fn; } };
    }
    pause() { this.paused = true; }
  };
  for (const [i,id] of [...missionIds, 'studio'].entries()) {
    route('#' + id);
    assert.equal(clips.length, i, 'no autoplay');
    assert.ok(!ducked);
    assert.equal(one('#listen').textContent, 'Listen');
    click('#listen');
    assert.ok(ducked);
    assert.equal(one('#listen').textContent, 'Stop');
    const relative = 'audio/' + id + '.mp3';
    const file = fs.readFileSync(path.join(folder, relative));
    assert.equal(clips[i].src, offline ? 'data:audio/mpeg;base64,' + file.toString('base64') : relative);
    if (i) assert.ok(clips[i-1].paused);
  }
  fire('pagehide');
  assert.ok(!ducked && clips.at(-1).paused);
  route('#labels');
  for (const action of ['#restart', '[data-label]', '#listen']) {
    click('#listen');
    click(action);
    assert.ok(!ducked && clips.at(-1).paused);
  }
  click('#listen');
  clips.at(-2).reject();
  assert.ok(ducked, 'stale errors should not cancel a new briefing');
  clips.at(-1).onended();
  assert.ok(!ducked);
  click('#listen');
  clips.at(-1).onerror();
  assert.ok(!ducked);
  assert.equal(one('#listen').textContent, 'Retry audio');
  console.log('PASS: seven optional briefings, music ducking, interruptions and retry');
}

briefings();
appearance();
campaign();
studio();
edgeCases();
crossTab();
cancellation();
lessons();
