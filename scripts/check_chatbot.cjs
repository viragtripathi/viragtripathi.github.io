// Exercise the Fieldbook's real story, voice and music controls without playing audio.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createWindow} = require('domino');
const read = name => fs.readFileSync(path.join(__dirname, '../ai', name), 'utf8');
const dom = createWindow(read('index.html'));
const document = dom.document;
const one = sel => document.querySelector(sel);
const all = sel => Array.from(document.querySelectorAll(sel));
const click = sel => one(sel).click();
const pressed = sel => one(sel).getAttribute('aria-pressed');
const text = sel => one(sel).textContent.trim();
const play = () => click('#story-play');
const act = name => click('[data-act="'+name+'"]');
const playing = () => one('.film').classList.contains('playing');
const label = () => one('.math-figure[role="img"]').getAttribute('aria-label');

// Domino doesn't track focus. Verify that replacing a control restores focus.
let focused = null;
Object.defineProperty(document, 'activeElement', {get:()=>focused});
Object.defineProperty(dom.HTMLButtonElement.prototype, 'focus', {value(){ focused=this; }});
let now = 1000;
const timers = new Map();
function tick(ms) {
  const end = now + ms;
  while (timers.size) {
    const [fn,due] = [...timers].sort((a,b)=>a[1]-b[1])[0];
    if (due > end) break;
    timers.delete(fn);
    now = due;
    fn();
  }
  now = end;
}
function timeToAdvance() {
  assert.equal(timers.size,1);
  return [...timers.values()][0]-now;
}
const loads = [], spoken = [], page = new EventTarget();
let player, ducked = false, music = false;
class Audio {
  constructor() { player=this; this.paused=true; this.currentTime=0; }
  set src(value) { this.url=value; this.currentTime=0; loads.push(value); }
  getAttribute(name) { return name==='src' ? this.url : null; }
  play() { this.paused=false; return Promise.resolve(); }
  pause() { this.paused=true; }
}
const ctx = vm.createContext({
  document, Audio, AudioContext:class {},
  createAmbience:()=>({
    start(){ music=true; return true; }, stop(){ music=false; }, duck(value){ ducked=value; }
  }),
  SpeechSynthesisUtterance:class { constructor(text){ this.text=text; } },
  speechSynthesis:{
    getVoices:()=>[
      {lang:'en-US',name:'Default',default:true}, {lang:'fr-FR',name:'Premium',default:true},
      {lang:'en-GB',name:'Natural',default:false}
    ],
    speak(utterance){ spoken.push(utterance); }, cancel(){}
  },
  addEventListener:page.addEventListener.bind(page),
  removeEventListener:page.removeEventListener.bind(page),
  Date:{now:()=>now},
  setTimeout(fn,ms){ timers.set(fn,now+ms); return fn; },
  clearTimeout(fn){ timers.delete(fn); }
});
ctx.window=ctx;
for (const tag of all('script[src]')) {
  const file=tag.getAttribute('src');
  if (['../assets/music.js','voice.js','visual-guide.js','chatbot-scenes.js','chatbot.js',
       'activation-scenes.js','activations.js','llm-scenes.js','llm.js'].includes(file))
    vm.runInContext(read(file),ctx,{filename:file});
}
const mount = () => ctx.mountChatbot(one('main'),()=>'');
const cleanup = mount();
const scenes = ctx.chatbotScenes;
const chapters = all('.scene-list button');
const jump = i => chapters[i].click();
function scene(i) {
  const s=scenes[i];
  assert.equal(text('.scene-copy h2'),s.title);
  assert.equal(text('.scene-copy p'),s.text);
  assert.equal(text('.scene-note'),s.note);
  assert.equal(one('.scene-copy a').getAttribute('href'),'#lesson/'+s.lesson);
  assert.equal(text('#story-count'),'0'+(i+1)+' / 09');
  assert.equal(one('#story-back').disabled,i===0);
  assert.equal(one('#story-next').disabled,i===8);
  assert.equal(all('.scene-list [aria-current]').length,1);
  assert.equal(chapters[i].getAttribute('aria-current'),'step');
}
scene(0);
assert.equal(chapters.length,9);
assert.equal(pressed('#story-voice'),'true');
assert.ok(!playing() && !music && !ducked && player.paused);
assert.equal(one('.film-after a').getAttribute('href'),'../lab/index.html#studio');
scenes.forEach((s,i)=>{
  jump(i);
  scene(i);
  assert.equal(all('.film-sources h3')[i].textContent,s.title);
  assert.equal(all('.film-sources p')[i].textContent,s.text);
});
assert.equal(loads.length,0);
click('.film [data-music]');
assert.ok(music && all('[data-music]').every(b=>b.getAttribute('aria-pressed')==='true'));
click('[data-music]');
assert.ok(!music && pressed('.film [data-music]')==='false');

// Explore the examples manually, including both branches of the activation.
jump(0);
assert.match(label(),/one plus one equals two/i);
click('#story-next');
scene(1);
function adjust(value) {
  const slider=one('#story-weight');
  slider.value=String(value);
  slider.dispatchEvent(new dom.Event('input',{bubbles:true}));
  assert.equal(one('#story-weight'),slider);
  assert.equal(text('.figure-actions output'),String(value).replace('-','−'));
}
click('#story-voice');
play();
adjust(-1.5);
assert.ok(!playing() && !timers.size);
assert.match(label(),/equals −0.5/);
click('#story-next');
assert.match(label(),/sum −0.5.*ReLU gives 0/);
adjust(1.25);
assert.match(label(),/ReLU gives 1.25/);
click('#story-back');
assert.match(label(),/equals 2.25/);
jump(3);
assert.match(label(),/layers of four neurons/);
jump(4);
one('[data-act="token-3"]').focus();
act('token-3');
assert.equal(document.activeElement,one('[data-act="token-3"]'));
assert.equal(pressed('[data-act="token-3"]'),'true');
assert.match(label(),/Token sky, ID 9, embedding 0.6, 0.1, 0.9/);
jump(5);
act('noon');
assert.match(text('.math-figure'),/blue/);
act('night');
assert.match(text('.math-figure'),/dark/);
jump(6);
assert.equal(text('.odds strong'),'50%');
act('train');
assert.equal(text('.odds strong'),'62%');
for(let i=1;i<10;i++) act('train');
assert.match(text('.caption-line'),/Step 10/);
act('train');
assert.equal(text('.odds strong'),'50%');
act('train');
act('reset');
assert.match(text('.caption-line'),/Step 0/);
jump(7);
for(let i=0;i<6;i++) act('generate');
assert.equal(text('.odds p'),'At night the sky is dark and full of stars.');
act('generate');
assert.equal(text('.odds strong'),'82%');
jump(8);
act('ask');
assert.equal(all('.sky-chat p').length,4);
act('ask');
assert.equal(all('.sky-chat p').length,2);

// Captions-only playback preserves elapsed time across a pause and ends once.
jump(0);
play();
const duration = timeToAdvance();
assert.ok(duration>=7000);
tick(1000);
play();
tick(duration);
scene(0);
play();
tick(duration-1001);
scene(0);
tick(1);
scene(1);
tick(180000);
scene(8);
assert.equal(text('#story-play'),'Replay');
assert.equal(all('.sky-chat p').length,4);
assert.ok(!playing() && !timers.size && !loads.length && !spoken.length);
play();
scene(0);
jump(6);
play();
tick(5000);
assert.match(text('.caption-line'),/Step 4/);
act('reset');
assert.ok(!playing() && !timers.size);
document.body.classList.add('still');
jump(6);
play();
tick(5000);
assert.match(text('.caption-line'),/Step 0/);
act('train');
assert.match(text('.caption-line'),/Step 1/);
document.body.classList.remove('still');

// Resume the same clip in place, rewind on navigation and ignore stale callbacks.
jump(0);
click('#story-voice');
play();
assert.ok(ducked && !player.paused);
player.currentTime=3;
play();
assert.ok(!ducked && player.paused);
play();
assert.equal(player.currentTime,3);
assert.deepEqual(loads,['audio/story-numbers.mp3']);
const staleEnd=player.onended;
jump(1);
assert.equal(player.currentTime,0);
assert.ok(!playing() && player.paused);
jump(0);
play();
staleEnd();
scenes.forEach((s,i)=>{
  scene(i);
  assert.equal(player.url,'audio/story-'+s.key+'.mp3');
  player.onended();
});
assert.ok(!playing() && !ducked && !timers.size);
play();
document.hidden=true;
document.dispatchEvent(new dom.Event('visibilitychange'));
assert.ok(!playing() && player.paused);
document.hidden=false;
play();
page.dispatchEvent(new Event('pagehide'));
assert.ok(!playing() && player.paused);

// A failed recording falls back to English speech, then timed captions.
play();
player.onerror();
assert.equal(spoken[0].voice.name,'Natural');
for(let i=0;i<spoken.length;i++) {
  assert.ok(i<scenes[0].text.length,'Device narration did not finish');
  spoken[i].onend();
}
assert.equal(spoken.map(u=>u.text).join(' '),scenes[0].text);
scene(1);
player.onerror();
spoken.at(-1).onerror();
assert.ok(!ducked && playing());
assert.equal(pressed('#story-voice'),'false');
assert.match(text('#story-hint'),/unavailable/i);
tick(timeToAdvance());
scene(2);
click('#story-voice');
assert.ok(playing() && ducked && !player.paused);
const lateEnd=player.onended;
cleanup();
lateEnd();
assert.ok(!playing() && !ducked && player.paused && !timers.size);
// Definitions and failed clips go through the same English browser voice.
ctx.fieldVoice.play({text:'AI and GenAI. OpenAI’s AI-powered tools can TRAIN.'});
assert.equal(spoken.at(-1).text,'A-I and Gen A-I.');
spoken.at(-1).onend();
assert.equal(spoken.at(-1).text,'Open A-I’s A-I-powered tools can TRAIN.');
spoken.at(-1).onend();
assert.ok(!ducked);
delete ctx.Audio;
delete ctx.SpeechSynthesisUtterance;
const dispose=mount();
play();
assert.equal(pressed('#story-voice'),'false');
assert.ok(playing() && timers.size);
all('.scene-list button')[6].click();
play();
assert.equal(timers.size,2); // Both the example and the scene transition.
dispose();
assert.equal(timers.size,0);
console.log('PASS: chatbot scenes, exercises, transcript, motion, narration, music, captions and cleanup');

// Use the same player on the pond. Move the actual controls and check the
// resulting boundaries, the training objective and the narrated walkthrough.
ctx.Audio=Audio;
const stopPond=ctx.mountActivations(one('main'),()=>'');
const step=i=>all('.scene-list button')[i].click();
const description=()=>one('.pond-plot').getAttribute('aria-label');
function setRange(value) {
  const slider=one('#pond-range');
  slider.value=String(value);
  slider.dispatchEvent(new dom.Event('input',{bubbles:true}));
  assert.equal(one('#pond-range'),slider);
}
assert.equal(all('.scene-list button').length,5);
assert.match(description(),/Straight boundary/);
for(let i=-15;i<=15;i++) {
  setRange(i/20);
  assert.doesNotMatch(description(),/32 \/ 32 correct/);
}
step(1);
setRange(2);
assert.equal(text('.pond-calc'),'0.64x + 0.48y + 0.08');
setRange(6);
assert.match(description(),/Straight boundary/);
step(2);
for(const x of [-2,0,1.25]){
  setRange(x);
  assert.ok(description().endsWith('= '+Math.max(0,x)));
}
step(3);
assert.match(description(),/4-sided shoreline/);
assert.doesNotMatch(description(),/32 \/ 32 correct/);
act('units=8');
assert.match(description(),/8-sided shoreline. 32 \/ 32 correct/);
act('height');
assert.match(description(),/Height view/);
act('toggle');
assert.equal(pressed('[data-act="toggle"]'),'false');
assert.match(description(),/16 \/ 32 correct/);
assert.match(text('.pond-calc'),/distances are zero/);
act('toggle');
assert.match(description(),/32 \/ 32 correct/);
step(4);
const loss=()=>Number(text('.pond-calc').split(' ').at(-1));
assert.equal(loss(),.809);
for(let i=0;i<7;i++){
  const before=loss();
  act('train');
  assert.ok(loss()<before);
}
assert.match(description(),/32 \/ 32 correct/);
act('reset');
assert.equal(loss(),.809);
assert.match(description(),/16 \/ 32 correct/);
step(0);
play();
tick(2000);
setRange(.4);
assert.ok(!playing() && player.paused);
play();
tick(3000);
assert.equal(one('#pond-range').value,'0.4','Resuming should keep manual changes');
ctx.activationScenes.forEach((s,i)=>{
  assert.equal(text('.scene-copy p'),s.text);
  assert.equal(all('.film-sources:last-child p')[i].textContent,s.text);
  assert.equal(player.url,'audio/story-'+s.key+'.mp3');
  tick(10500);
  if(i===3)assert.match(description(),/8-sided shoreline. 32 \/ 32 correct/);
  if(i===4)assert.match(description(),/32 \/ 32 correct/);
  player.onended();
});
assert.equal(text('#story-play'),'Replay');
document.body.classList.add('still');
play();
assert.ok(!timers.size);
setRange(.25);
assert.ok(player.paused && !playing());
stopPond();
assert.ok(!ducked && !timers.size);
console.log('PASS: activation guide boundaries, slopes, gradient steps, reset, narration and reduced motion');

// The Flight 42 guide uses the shared player with controls specific to each scene.
document.body.classList.remove('still');
const stopLLM=ctx.mountLLM(one('main'),()=>'');
const talk='https://www.youtube.com/watch?v=zjkBMFhNj_g';
assert.equal(all('.scene-list button').length,8);
assert.ok(one('.film-sources a[href="'+talk+'"]'));
assert.ok(one('.film-after a[href="#chatbot"]'));
assert.equal(text('.llm-files .lit b'),'Weights');
const codeButton=one('[data-act="part=code"]');
codeButton.focus();
act('part=code');
assert.equal(document.activeElement,one('[data-act="part=code"]'));
assert.equal(pressed('[data-act="part=code"]'),'true');
assert.equal(text('.llm-files .lit b'),'Run code');
step(1);
assert.equal(text('.llm-measure b'),'140 GB');
act('bits=8');
assert.equal(text('.llm-measure b'),'70 GB');
act('size=7');
assert.equal(text('.llm-measure b'),'7 GB');
step(2);
for(let i=0;i<4;i++)act('advance');
assert.deepEqual(all('.llm-tokens b').map(b=>b.textContent),['boards','at','gate','B6']);
assert.equal(text('.llm-tokens'),'Flight 42 boards at gate B6.');
act('alternative');
assert.match(text('.llm-tokens'),/C2\.$/);
assert.match(text('.llm-label'),/Unverified/);
act('advance');
assert.equal(all('.llm-tokens b').length,0);
step(3);
assert.equal(text('.llm-chat .llm-overline'),'Base model');
act('stage=1');
assert.equal(text('.llm-chat .llm-overline'),'After examples');
act('stage=2');
assert.equal(text('.llm-chat .llm-overline'),'Human feedback');
step(4);
play();
const compute=one('.figure-actions input[name="power"]');
const initialLoss=Number(text('.llm-focus div:last-child b'));
compute.value='5';
compute.dispatchEvent(new dom.Event('input',{bubbles:true}));
assert.ok(!playing() && player.paused && !timers.size);
assert.equal(one('.figure-actions input'),compute);
assert.equal(compute.getAttribute('aria-valuetext'),'32 times');
assert.ok(Number(text('.llm-focus div:last-child b'))<initialLoss);

// A gate change should leave the prior reply untouched until another lookup.
step(5);
assert.ok(one('[data-act="move"]').disabled);
act('lookup');
assert.equal(text('.llm-evidence b'),'B6');
act('move');
assert.equal(text('.llm-board b'),'C2');
assert.equal(text('.llm-evidence b'),'B6');
assert.match(text('.llm-note'),/stale/);
act('lookup');
assert.equal(text('.llm-evidence b'),'C2');
act('reset');
assert.equal(text('.llm-board b'),'B6');
assert.ok(!one('.llm-evidence b'));
step(6);
act('resource=1');
assert.match(text('.llm-box p'),/C2/);
act('resource=2');
assert.match(text('.llm-box p'),/25 minutes/);
step(7);
['Jailbreak','Prompt injection','Data poisoning'].forEach((risk,i)=>{
  act('risk='+i);
  assert.equal(text('.llm-risk b'),risk);
  assert.ok(text('.llm-defense'));
});

step(0);
play();
ctx.llmScenes.forEach((s,i)=>{
  assert.equal(text('.scene-copy h2'),s.title);
  assert.equal(all('.film-sources:last-child p')[i].textContent,s.text);
  assert.equal(one('.scene-copy a').getAttribute('href'),'#lesson/'+s.lesson);
  assert.equal(one('.llm-reference').getAttribute('href'),talk+'&t='+s.at+'s');
  assert.equal(player.url,'audio/story-'+s.key+'.mp3');
  tick(11000);
  if(s.key==='llm-predict')assert.match(text('.llm-tokens'),/C2\.$/);
  if(s.key==='llm-tools')assert.equal(text('.llm-evidence b'),'C2');
  player.onended();
});
assert.equal(text('#story-play'),'Replay');
assert.ok(!playing() && !timers.size);
play();
const endedAfterExit=player.onended;
assert.ok(timers.size);
stopLLM();
endedAfterExit();
assert.ok(!playing() && !timers.size && player.paused && !ducked);
console.log('PASS: LLM flight guide, predictions, gate lookups, source links, narration and cleanup');
