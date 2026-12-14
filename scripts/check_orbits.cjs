// Run with the same Domino dependency as check_definitions.cjs.
// Exercise the real page entry points and dialogues without graphics or timers.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {createWindow} = require('domino');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const saved = new Map();

function openPage(file) {
  const url = 'https://example.test/'+file;
  const dom = createWindow(read(file),url), document = dom.document;
  const one = sel => document.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));
  const frames = new Map(), events = {}, textures = new Set();
  let time = 0, id = 0;
  function tick(count=3) {
    for (let i=0;i<count;i++) {
      time += 50;
      for (const [key,fn] of [...frames]) if (frames.delete(key)) fn(time);
    }
  }

  // Domino's style parser predates CSS variables. Keep per-element positions
  // so the motion assertions can compare actual projections frame by frame.
  const styles = new WeakMap();
  for (const tag of [dom.HTMLDialogElement,dom.HTMLButtonElement]) {
    if (Object.hasOwn(tag.prototype,'style')) continue;
    Object.defineProperty(tag.prototype,'style',{get(){
      if (!styles.has(this)) styles.set(this,{setProperty(name,value){this[name]=value}});
      return styles.get(this);
    }});
  }
  if (!document.body.dataset) {
    const data = new WeakMap();
    Object.defineProperty(dom.HTMLElement.prototype,'dataset',{get(){
      if (!data.has(this)) data.set(this,Object.fromEntries(Array.from(this.attributes)
        .filter(a=>a.name.startsWith('data-'))
        .map(a=>[a.name.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),a.value])));
      return data.get(this);
    }});
  }
  const sun = one('.sun canvas');
  if (sun) Object.defineProperty(sun,'getContext',{value:()=>null});
  const reduced = {matches:true,addEventListener(){}};
  const ctx = vm.createContext({
    document, location:{hash:''}, lessons:[], Event:dom.Event, CustomEvent:dom.CustomEvent,
    localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},
    scrollTo(){}, matchMedia:()=>reduced, addEventListener:(k,f)=>events[k]=f,
    requestAnimationFrame(f){ frames.set(++id,f);return id },
    cancelAnimationFrame(key){ frames.delete(key) },
    Sky:{figure(){},galaxy(){return ()=>{}}},
    paintWorld(canvas,index,mesh){
      assert.equal(canvas.localName,'canvas');
      if (!mesh) textures.add(index);
      return false; // exercise the CSS fallback
    }
  });
  ctx.window = ctx;
  for (const tag of all('script[src]')) {
    const name = new URL(tag.getAttribute('src'),url).pathname.slice(1);
    if (name==='ai/art.js' || name==='assets/worlds.js') continue;
    if (name.startsWith('assets/') && !['assets/theme.js','assets/orbit.js','assets/solar.js'].includes(name)) continue;
    vm.runInContext(read(name),ctx,{filename:name});
  }
  document.dispatchEvent(new dom.Event('DOMContentLoaded'));
  function mockModal(dialog) {
    if (!dialog || Object.hasOwn(dialog,'showModal')) return;
    Object.defineProperty(dialog,'showModal',{value(){this.open=true}});
    Object.defineProperty(dialog,'close',{value(){this.open=false;this.onclose?.()}});
  }
  function route(hash) {
    ctx.location.hash = hash;
    events.hashchange();
    mockModal(one('.world-dialog'));
  }
  const dialog = one('.world-dialog');
  assert.ok(dialog,file);
  mockModal(dialog);
  function checkTheme(initial,next) {
    const button = one('[data-theme-toggle]');
    assert.equal(document.documentElement.dataset.theme,initial);
    const label = button.getAttribute('aria-label');
    button.click();
    assert.equal(document.documentElement.dataset.theme,next);
    assert.equal(saved.get('vt:theme'),next);
    assert.notEqual(button.getAttribute('aria-label'),label);
  }

  const planets = all('.orbit-planet');
  assert.equal(planets.length,6);
  const positions = () => planets.map(p=>[p.style.left,p.style.top]);
  const motion = one('#orbit') || one('.sky .motion');
  assert.ok(!motion.hidden,'pause control is available without canvas');
  const initial = positions();
  tick(10);
  assert.deepEqual(positions(),initial,'reduced motion should start paused');
  assert.equal(textures.size,6,'all six textures requested while paused');
  assert.ok(!one('.world-surface.painted'));
  motion.click();
  tick();
  const moved = positions();
  assert.notDeepEqual(moved,initial,'manual play');
  motion.click();
  tick();
  assert.deepEqual(positions(),moved,'manual pause');

  const lessons = new Set(), facts = new Set();
  const destination = () => new URL(one('.world-lesson').getAttribute('href'),url);
  for (const planet of planets) {
    assert.equal(planet.getAttribute('aria-haspopup'),'dialog');
    assert.ok(planet.getAttribute('aria-label'));
    planet.click();
    assert.ok(dialog.open);
    assert.ok(document.getElementById(dialog.getAttribute('aria-labelledby')).textContent.trim());
    const fact = one('.world-fact').textContent.trim();
    assert.ok(fact);
    facts.add(fact);
    const link = destination();
    assert.equal(link.origin,new URL(url).origin);
    assert.equal(link.pathname,'/ai/index.html');
    assert.match(link.hash,/^#lesson\/[a-z0-9-]+$/);
    lessons.add(link.hash);
    const buttons = all('.world-options button'), feedback = one('.world-why');
    assert.equal(buttons.length,2);
    assert.equal(feedback.textContent,'');
    assert.equal(feedback.getAttribute('role'),'status');
    const right = [];
    for (const b of buttons) {
      b.click();
      if (b.classList.contains('correct')) right.push(b);
      assert.equal(b.getAttribute('aria-pressed'),'true');
      assert.equal(all('.world-options [aria-pressed="true"]').length,1);
      assert.ok(feedback.textContent.trim());
    }
    assert.equal(right.length,1,link.hash);
    buttons.find(b=>b!==right[0]).click();
    const retry = feedback.textContent;
    right[0].click();
    assert.notEqual(feedback.textContent,retry,'feedback changes after a successful retry');
    one('.world-close').click();
    assert.ok(!dialog.open);
  }
  assert.equal(lessons.size,6);
  assert.equal(facts.size,6);

  motion.click();
  tick();
  one('.orbit-guide').click();
  const stopped = positions(), start = destination().hash;
  one('.world-options button').click();
  tick();
  assert.deepEqual(positions(),stopped,'hold the orbits while a dialog is open');
  const tour = new Set();
  for (let i=0;i<6;i++) {
    tour.add(destination().hash);
    one('.world-next').click();
    assert.equal(one('.world-why').textContent,'');
    assert.ok(!one('.world-options [aria-pressed="true"]'));
  }
  assert.equal(destination().hash,start);
  assert.deepEqual(tour,lessons);
  one('.world-prev').click();
  assert.notEqual(destination().hash,start);
  dialog.onkeydown({key:'ArrowRight',preventDefault(){}});
  assert.equal(destination().hash,start);
  dialog.click();
  assert.ok(!dialog.open);
  tick();
  assert.notDeepEqual(positions(),stopped,'resume after backdrop dismissal');
  return {ctx,one,all,route,lessons,frames,checkTheme};
}

const portfolio = openPage('index.html');
portfolio.checkTheme('dark','light');
const book = openPage('ai/index.html');
book.checkTheme('light','dark');
assert.deepEqual(book.lessons,portfolio.lessons);
for (const hash of book.lessons) {
  const lesson = book.ctx.lessons.find(l=>'#lesson/'+l.id===hash);
  assert.ok(lesson,hash);
  book.one('.orbit-guide').click();
  book.route(hash);
  assert.equal(book.one('article h1').textContent,lesson.title);
  assert.equal(book.all('.world-dialog').length,0);
  assert.equal(book.frames.size,0,'route change cancels movement and texture jobs');
  book.route('#home');
  assert.equal(book.all('.world-dialog').length,1);
  assert.equal(book.all('.orbit-planet').length,6);
}
console.log('PASS: six planets on both pages, quiz retries, navigation, motion, saved theme and lesson cleanup');
