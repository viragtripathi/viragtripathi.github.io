// Use the same Domino test dependency as check_lab.cjs. This exercises the
// actual fieldbook HTML, content, events and routes. Browser layout is separate.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createWindow} = require('domino');
const read = name => fs.readFileSync(path.join(__dirname, '../ai', name), 'utf8');
function launch(saved=new Map()){
  const dom = createWindow(read('index.html'));
  const document = dom.document;
  const one = (sel,root=document) => root.querySelector(sel);
  const all = sel => Array.from(document.querySelectorAll(sel));

  // Domino doesn't implement dataset or native modal behavior.
  const data = new WeakMap();
  if (!document.body.dataset) {
    Object.defineProperty(dom.HTMLElement.prototype,'dataset',{get(){
      if (!data.has(this)) {
        const entries = Array.from(this.attributes)
          .filter(a => a.name.startsWith('data-'))
          .map(a => [a.name.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase()),a.value]);
        data.set(this,Object.fromEntries(entries));
      }
      return data.get(this);
    }});
  }
  for (const el of all('dialog')) {
    Object.defineProperty(el,'showModal',{value:()=>{el.open=true}});
    Object.defineProperty(el,'close',{value:()=>{el.open=false}});
  }
  const events = {};
  const ctx = vm.createContext({
    document, lessons:[], location:{hash:'#lesson/transformers'}, scrollTo(){},
    localStorage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}, clearTimeout, clearInterval,
    confirm:()=>true,
    addEventListener(name,handler){(events[name]??=[]).push(handler)}, matchMedia:()=>({matches:true}),
    Event:dom.Event, CustomEvent:dom.CustomEvent, Sky:{figure(){},galaxy(){return ()=>{}}},
    requestAnimationFrame(){}, cancelAnimationFrame(){}
  });
  ctx.window=ctx;
  for (const tag of all('script[src]')) {
    const file=tag.getAttribute('src');
    if (file!=='art.js') vm.runInContext(read(file),ctx,{filename:file});
  }
  function fire(name,event={}){
    for(const f of events[name]||[])f(event);
  }
  function go(hash) {
    ctx.location.hash=hash;
    fire('hashchange');
  }
  return {ctx,go,one,all,fire};
}
const {ctx,go,one,all}=launch();
function openTerm(button,expected) {
  const before=ctx.location.hash;
  button.click();
  assert.ok(one('#definition').open,before);
  assert.equal(one('#term-title').textContent,expected);
  assert.ok(one('#term-entry p').textContent);
  assert.equal(ctx.location.hash,before);
}

openTerm(all('article .lead .term').find(b=>b.textContent==='attention'),'Attention');
openTerm(one('#term-entry .term'),'Model');
one('#term-back').click();
assert.equal(one('#term-title').textContent,'Attention');
one('#term-close').click();
assert.ok(!one('#definition').open);

for (const l of ctx.lessons) {
  go('#lesson/'+l.id);
  assert.equal(one('.lesson-question').textContent,l.question);
  assert.equal(one('.lead').textContent,l.lead);
  assert.ok(one('article .term'),l.id);
  assert.ok(!one('.choice .term,button button,a button,label .term'));
  one('[data-lookup]').click();
  const names=all('#term-options button').map(b=>b.textContent);
  for (const [name] of l.terms) assert.ok(names.includes(name),name);
  one('#term-close').click();
}
for (const page of [...ctx.labs.map(x=>'lab/'+x.id),...ctx.interviews.map(x=>'mock/'+x.id)]) {
  go('#'+page);
  one('textarea').value='unsaved work';
  one('[data-lookup]').click();
  const query=one('#term-query');
  query.value='LLM';
  query.oninput();
  openTerm(one('#term-options button'),'Large language model (LLM)');
  one('#term-back').click();
  assert.equal(query.value,'LLM');
  one('#term-close').click();
  assert.equal(one('textarea').value,'unsaved work');
}
for (const track of new Set(ctx.lessons.map(l=>l.track))) {
  go('#chapter/'+track);
  assert.ok(one('.lead .term'),track);
  go('#play/'+track);
  const count=all('#experiment .term').length;
  assert.ok(count,track);
  one('[data-do="reset"]').click();
  assert.equal(all('#experiment .term').length,count);
}

go('#labs');
assert.equal(one('.python-strip').getAttribute('href'),'#python');
go('#python');
assert.equal(all('#python-list .row').length,ctx.pythonTopics.length);
const tips=new Set();
for (const t of ctx.pythonTopics) {
  tips.add(one('#tip-copy .wordlink').getAttribute('href'));
  one('#another-tip').click();
}
assert.equal(tips.size,ctx.pythonTopics.length);
one('#python-filter').value='enumerate';
one('#python-filter').oninput();
assert.ok(one('#python-list a[href="#python/enumerate-zip"]'));
// Exercise editor routing and separate progress buckets. check_ai.cjs
// independently executes each program in Python and verifies every output.
let worker;
ctx.Worker=class {
  constructor(file){assert.equal(file,'python-worker.js');worker=this}
  postMessage(source){this.source=source}
  terminate(){this.stopped=true}
};
ctx.setTimeout=setTimeout;
for(const t of ctx.pythonTopics){
  go('#python/'+t.id);
  assert.equal(one('#source').value,t.code);
  one('#source').value='print(123)';
  one('#resetCode').click();
  one('#run').click();
  assert.equal(worker.source,t.code);
  worker.onmessage({data:{ok:true,output:t.output}});
  assert.equal(one('#output').textContent,t.output);
  assert.equal(one('#runstate').textContent,'Matches expected output');
}
go('#progress');
assert.ok(worker.stopped);
assert.match(one('.python-strip').textContent,/16 of 16 examples run/);
assert.match(one('a[href="#labs"].panel').textContent,/0 of 20/);
console.log('PASS: Python tips, search, editable examples, output and independent progress');

go('#glossary');
const links=all('#dictionary .row');
assert.equal(links.length,ctx.lessons.reduce((sum,l)=>sum+l.terms.length,0));
for (const link of links) {
  go(link.getAttribute('href'));
  assert.equal(one('.selected-term h2').textContent,one('strong',link).textContent);
  assert.equal(one('.selected-term p').textContent,one('.small',link).textContent);
}
console.log(`PASS: ${links.length} term links, nested definitions, lesson lookups, editor state and experiment resets`);

// Deliberately delay the storage events. A visit or answer in another tab
// must not overwrite a change that has not been delivered here yet.
const key='vt:fieldbook:1', saved=new Map();
const record=()=>JSON.parse(saved.get(key));
const a=launch(saved), b=launch(saved);
const answer=a.ctx.lessons.find(l=>l.id==='transformers').quiz[2];
a.one('#save').click();
a.all('.choice')[answer].click();
b.go('#lesson/attention');
assert.deepEqual(record().bookmarks,['transformers']);
assert.deepEqual(record().passed,['transformers']);
a.all('.choice')[(answer+1)%3].click();
assert.deepEqual(record().passed,['transformers']);
assert.deepEqual(record().missed,['transformers']);
assert.equal(record().last,'attention');
assert.equal(a.one('#here').textContent,'✓');
b.go('#progress');
a.all('.choice')[answer].click();
b.fire('storage',{key});
assert.deepEqual(record().missed,[]);
assert.match(b.one('a[href="#chapters"].panel').textContent,/1 of 36/);

// Reset in one tab, then save in the stale tab without reviving old data.
b.one('#clear').click();
a.go('#lesson/tool-calling');
assert.deepEqual(record().bookmarks,[]);
assert.deepEqual(record().passed,[]);
b.go('#lesson/tool-calling');
b.one('#save').click();
a.fire('pageshow',{persisted:true});
assert.equal(a.one('#save').getAttribute('aria-pressed'),'true');
a.go('#lab/'+a.ctx.labs[0].id);
a.one('#source').value='draft in progress';
b.one('#save').click();
a.fire('storage',{key});
assert.equal(a.one('#source').value,'draft in progress');

const interview=a.ctx.interviews[0];
for(const tab of [a,b])tab.go('#mock/'+interview.id);
for(const [i,tab] of [a,b].entries()){
  const check=tab.all('#review input')[i];
  check.checked=true;
  check.onchange();
}
assert.deepEqual(record().reviews[interview.id],[0,1]);
a.fire('storage',{key});
assert.equal(a.one('#rating').textContent,'2 / 4');

// A progress event should update the overview without restarting the artwork.
a.ctx.AIOrbit={mount:()=>({destroy(){}})};
a.go('#home');
const canvas=a.one('.galaxy');
b.go('#lesson/transformers');
b.all('.choice')[answer].click();
a.fire('storage',{key});
assert.match(a.one('.miniprogress').textContent,/1 \/ 36/);
assert.equal(a.one('.galaxy'),canvas);
a.go('#sprint');
b.go('#sprint');
const task=b.one('main input');
task.checked=true;
task.onchange();
a.fire('pageshow',{persisted:true});
assert.ok(a.one('main input').checked);
console.log('PASS: cross-tab saves, reset, restored pages, preserved drafts and practice completion');

saved.set(key,JSON.stringify({passed:null,missed:{},bookmarks:['transformers','old','transformers'],
  runs:'oops',reviews:{[interview.id]:[2,2,14,'bad']},last:1,sprint:[false]}));
const repaired=launch(saved);
assert.deepEqual(record().passed,[]);
assert.deepEqual(record().reviews,{[interview.id]:[2]});
assert.deepEqual(record().bookmarks,['transformers']);
assert.equal(repaired.one('#save').getAttribute('aria-pressed'),'true');
saved.set(key,'{');
repaired.go('#lesson/attention');
assert.equal(record().last,'attention');
for(const failure of ['get','set']){
  const store=new Map();
  store[failure]=()=>{throw Error('blocked')};
  const tab=launch(store);
  tab.one('#save').click();
  tab.all('.choice')[answer].click();
  tab.fire('pageshow',{persisted:true});
  tab.go('#progress');
  assert.match(tab.one('main').textContent,/Storage is unavailable/);
  assert.match(tab.one('a[href="#chapters"].panel').textContent,/1 of 36/);
  assert.ok(tab.one('a.row[href="#lesson/transformers"]'));
}
console.log('PASS: malformed progress recovery and in-session progress with blocked reads or writes');

// Domino has no native focus tracking. Capture focus requests on each new
// control, including when the previous card's buttons have been removed.
{
  const store=new Map(), deck=launch(store);
  const cards=()=>JSON.parse(store.get(key)).cards;
  const targets=['button','a'].map(tag=>Object.getPrototypeOf(deck.one(tag)));
  let focused;
  for(const proto of targets)Object.defineProperty(proto,'focus',{configurable:true,value(){focused=this}});
  const grade=action=>{
    deck.one('#flip').click();
    assert.equal(focused,deck.one('#again'));
    assert.ok(!deck.one('#meaning').hidden);
    deck.one(action).click();
    assert.equal(focused,deck.one('#flip')||deck.one('#hand .btn'));
  };
  deck.go('#flash/saved');
  assert.ok(!deck.one('#flip'));
  assert.ok(deck.one('main a[href="#flash"]'));
  deck.go('#flash/models');
  const modelTerms=new Map();
  for(const l of deck.ctx.lessons.filter(l=>l.track==='models')){
    l.terms.forEach(([name],i)=>modelTerms.set(name,l.id+'-'+i));
  }
  const drawn=[];
  for(let n=0;n<5;n++){
    const name=deck.one('#card-name').textContent;
    assert.ok(modelTerms.has(name));
    drawn.push(modelTerms.get(name));
    grade(n<2?'#again':'#knew');
  }
  assert.equal(new Set(drawn).size,5);
  assert.deepEqual(cards(),drawn.slice(0,2));
  assert.ok(deck.one('#hand a[href="#flash/saved"]'));
  deck.one('#deal').click();
  assert.equal(focused,deck.one('#flip'));
  deck.go('#progress');
  const review=deck.one('main a[href="#flash/saved"]');
  assert.match(review.textContent,/2 saved cards/);
  deck.go(review.getAttribute('href'));
  const first=modelTerms.get(deck.one('#card-name').textContent);
  assert.ok(cards().includes(first));
  grade('#again');
  const second=modelTerms.get(deck.one('#card-name').textContent);
  assert.ok(second!==first && cards().includes(second));
  grade('#knew');
  assert.deepEqual(cards(),[first]);
  assert.match(deck.one('#recalled').textContent,/1 \/ 2/);
  deck.one('#deal').click();
  assert.equal(focused,deck.one('#flip'));
  assert.equal(modelTerms.get(deck.one('#card-name').textContent),first);
  grade('#knew');
  assert.deepEqual(cards(),[]);
  assert.ok(!deck.one('#deal'));
  deck.go('#progress');
  assert.ok(!deck.one('main a[href="#flash/saved"]'));
  for(const proto of targets)delete proto.focus;
  console.log('PASS: five distinct chapter cards, saved-only review, retries, cleanup and keyboard focus');
}

// Follow links through the actual router, including pages reached directly from the footer.
{
  const tab=launch();
  const {ctx,go,one,all}=tab;
  ctx.AIOrbit={mount:()=>({destroy(){}})};
  ctx.removeEventListener=()=>{};
  const clips=[];
  ctx.Audio=class {
    getAttribute(name){return this[name]}
    play(){clips.push(this);return Promise.resolve()}
    pause(){this.paused=true}
  };
  const titles={'#progress':'My progress','#sources':'Sources & context','#chatbot':'From numbers to ChatGPT'};
  for(const a of all('footer [data-route]')){
    const path=a.getAttribute('href');
    assert.ok(!one(path),'A footer ID would scroll the page away from its heading');
    go(path);
    assert.equal(one('h1').textContent,titles[path]);
  }
  go('#home');
  assert.equal(one('.guide-link').getAttribute('href'),'#chatbot');
  assert.ok(one('.guide-link[href="#llm"]'));
  one('#searchbtn').click();
  one('#q').value='karpathy';
  one('#q').oninput();
  assert.ok(one('#hits a[href="#llm"]'));
  one('#q').value='chatgpt';
  one('#q').oninput();
  assert.ok(one('#hits a[href="#chatbot"]'));
  one('#q').value='activation functions';
  one('#q').oninput();
  assert.ok(one('#hits a[href="#activations"]'));
  for(const route of ['#chapter/foundations','#chapter/models','#lesson/ai-ml-genai','#lesson/model-training']){
    go(route);
    assert.ok(one('main a[href="#llm"]'),route);
  }
  go('#lesson/ai-ml-genai/ai-ml-genai-8');
  assert.ok(one('.selected-term a[href="#llm"]'));
  go('#llm');
  assert.equal(one('h1').textContent,'What is an LLM?');
  assert.ok(one('.llm-ticket'));
  go('#lesson/neural-networks');
  assert.ok(one('article a[href="#activations"]'));
  go('#activations');
  assert.equal(one('h1').textContent,'Why neurons need a bend');
  assert.ok(one('#pond-range'));
  go('#home');
  assert.ok(one('.guide-link[href="#activations"]'));
  go('#chatbot');
  one('#story-play').click();
  assert.equal(clips.at(-1).src,'audio/story-numbers.mp3');
  go('#home');
  assert.ok(clips.at(-1).paused);
  one('#intro').click();
  assert.equal(clips.length,1,'opening the intro does not enable audio');
  one('#tourVoice').click();
  for(const t of ctx.fieldbookChapters){
    assert.equal(one('#tour h2').textContent,t.title);
    assert.equal(clips.at(-1).src,'audio/intro-'+t.id+'.mp3');
    if(t.n<5)one('#nextScene').click();
  }
  one('#tour').onclose();
  assert.ok(clips.every(c=>c.paused));
  go('#lesson/attention');
  one('#listen').click();
  assert.equal(clips.at(-1).src,'audio/lesson-attention.mp3');
  go('#mock/first-token');
  assert.ok(clips.at(-1).paused);
  one('#listen').click();
  assert.equal(clips.at(-1).src,'audio/prompt-first-token.mp3');
  one('#second').scrollIntoView=()=>{};
  one('#reveal').click();
  assert.ok(clips.at(-1).paused);
  one('#listen').click();
  assert.equal(clips.at(-1).src,'audio/followup-first-token.mp3');
  one('#listen').click();
  assert.ok(clips.every(c=>c.paused));
  console.log('PASS: direct routes, search, story, intro, lesson and interview narration');
}

// Reading a sample should not advance an interview or record a self-assessment.
{
  const storage=new Map();
  const {ctx,go,one,all}=launch(storage);
  const reviews=()=>JSON.parse(storage.get(key)).reviews;
  const before=reviews();
  function toggle(button,x,extra){
    const panel=one('#'+button.getAttribute('aria-controls'));
    assert.ok(panel?.hidden,x.id);
    assert.equal(button.getAttribute('aria-expanded'),'false');
    button.click();
    assert.equal(button.getAttribute('aria-expanded'),'true');
    assert.equal(button.textContent.trim(),'Hide answer');
    assert.ok(!panel.hidden,x.id);
    for(const text of [extra,x.followup,x.answer,x.code].filter(Boolean)){
      assert.ok(panel.textContent.includes(text),x.id);
    }
    button.click();
    assert.ok(panel.hidden,x.id);
    assert.equal(button.getAttribute('aria-expanded'),'false');
    assert.equal(button.textContent.trim(),'Show answer');
  }
  for(const role of ['fde','applied','infra']){
    go('#interviews/'+role);
    const cases=ctx.interviews.filter(x=>x.role===role);
    const buttons=all('button[data-answer]');
    assert.equal(buttons.length,10);
    assert.equal(new Set(buttons.map(b=>b.getAttribute('aria-controls'))).size,10);
    buttons.forEach((b,i)=>toggle(b,cases[i],cases[i].prompt));
    for(const x of cases){
      go('#mock/'+x.id);
      one('#draft').value='work in progress';
      assert.equal(all('button[data-answer]').length,1);
      toggle(one('button[data-answer]'),x,x.bridge);
      assert.equal(one('#draft').value,'work in progress');
      assert.ok(one('#second').hidden && one('#review').hidden);
    }
  }
  assert.deepEqual(reviews(),before);
  const toggleAnswer=one('button[data-answer]');
  toggleAnswer.click();
  one('#second').scrollIntoView=one('#review').scrollIntoView=()=>{};
  one('#reveal').click();
  assert.ok(!one('#second').hidden && one('.case-context').hidden);
  one('#reveal').click();
  assert.equal(one('#review button[data-answer]'),toggleAnswer);
  assert.equal(toggleAnswer.getAttribute('aria-expanded'),'true');
  toggleAnswer.click();
  assert.ok(one('#review .case-answer').hidden);
  assert.equal(one('#draft').value,'work in progress');
  console.log('PASS: answer reveals on all three role pages and 30 mock cases preserve drafts and scores');
}

// A glossary deep link should lead to the experiment regardless of spelling.
{
  const {ctx,go,one,all}=launch();
  const term=ctx.lessons.find(l=>l.id==='evals').terms.findIndex(t=>t[0]==='Hill climbing');
  const url='#lesson/evals/evals-'+term;
  for(const spelling of ['hillclimbing','hill climbing','hill-climbing']){
    go('#glossary');
    one('#filter').value=spelling;
    one('#filter').oninput();
    assert.ok(one('#dictionary a[href="'+url+'"]'));
    one('#searchbtn').click();
    one('#q').value=spelling;
    one('#q').oninput();
    assert.equal(one('#hits a').getAttribute('href'),url);
    assert.ok(one('#hits a[href="#hill-climbing"]'));
  }
  for(const id of [url,'#lesson/evals','#lesson/validation','#lesson/prompt-design','#lesson/supermarket-rag',
      '#workshop','#chapter/foundations','#chapter/production']){
    go(id);
    assert.ok(one('main a[href="#hill-climbing"]'),id);
  }
  go('#hill-climbing');
  const score=()=>Number(one('.hill-score strong').textContent);
  const step=()=>one('[data-hill-step]').click();
  const finish=()=>one('[data-hill-finish]').click();
  const start=k=>all('.hill-points button')[k-1].click();
  assert.equal(score(),58);
  step();
  assert.equal(score(),70);
  finish();
  assert.equal(score(),82);
  assert.equal(one('.hill-result h2').textContent,'Local maximum');
  assert.ok(one('[data-hill-finish]').disabled);
  assert.match(one('.hill-trail').textContent,/58 → 70 → 82/);
  step();
  assert.equal(score(),79);
  finish();
  assert.match(one('.hill-result h2').textContent,/Global maximum/);
  assert.equal(score(),94);
  one('[data-hill-random]').click();
  assert.ok(score()<94);
  assert.match(one('.hill-best').textContent,/94\/100/);
  const endScores=[82,82,82,82,94,94,94,94,94];
  for(const mode of [0,1]){
    one('[data-hill-case="'+mode+'"]').click();
    endScores.forEach((expected,i)=>{
      start(i+1);
      finish();
      assert.equal(score(),expected);
      assert.equal(all('.hill-points [aria-pressed="true"]').length,1);
      if(mode===1&&i<4)assert.match(one('.hill-result h2').textContent,/plateau/);
    });
  }
  one('[data-hill-reset]').click();
  assert.match(one('.hill-best').textContent,/58\/100/);
  console.log('PASS: hill climbing search, step choices, both landscapes, restarts and best score');
}

// The GPU playground shares the router, glossary and search with the course.
{
  const {ctx,go,one,all}=launch();
  const change=(selector,value)=>{
    const field=one(selector);
    field.value=String(value);
    field.oninput();
  };
  go('#chapter/inference');
  assert.ok(one('main a[href="#gpu"]'));
  assert.ok(one('main a[href="#gpu/plan"]'));
  go('#interviews/infra');
  assert.ok(one('main a[href="#gpu/surge"]'));
  assert.ok(one('main a[href="#gpu/practice"]'));
  one('#searchbtn').click();
  one('#q').value='autoscaling';
  one('#q').oninput();
  assert.ok(one('#hits a[href="#gpu/surge"]'));
  go('#gpu');
  assert.equal(all('.gpu-toc a').length,9);
  assert.equal(all('[data-part]').length,9);
  one('[data-cell="3"]').click();
  assert.equal(one('.gpu-formula').textContent,'3 × 0 + 4 × 3 = 12');
  for (const button of all('[data-part]')) {
    one('#gpu-trace').click();
    assert.equal(one('[data-part][aria-pressed="true"]'),button);
    assert.ok(one('.gpu-readout h2').textContent);
  }
  assert.match(one('.gpu-scores p').textContent,/Roast/);
  change('#gpu-soft',2);
  assert.match(one('.gpu-scores p').textContent,/tie/);
  change('#gpu-soft',3);
  assert.match(one('.gpu-scores p').textContent,/Mash/);

  go('#gpu/stream');
  assert.match(one('.gpu-result').textContent,/First token 0.80 s · Last 2.00 s/);
  assert.equal(all('.gpu-deadline .early').length,8);
  change('#gpu-deadline',700);
  assert.equal(all('.gpu-deadline .early').length,0);
  change('#gpu-deadline',800);
  assert.equal(all('.gpu-deadline .early').length,1);
  change('#gpu-deadline',2000);
  assert.equal(all('.gpu-deadline .early').length,13);
  change('#gpu-count',1);
  change('#gpu-speed',40);
  assert.match(one('.gpu-result').textContent,/First token 0.80 s · Last 0.80 s/);
  go('#gpu/memory');
  assert.match(one('.gpu-result').textContent,/0.71 GB free · 9 chats fit/);
  change('#gpu-tokens',8192);
  assert.match(one('.gpu-result').textContent,/Over by 3.59 GB · 4 chats fit/);
  one('[data-big]').click();
  assert.match(one('.gpu-result').textContent,/0 chats fit/);
  change('#gpu-devices',2);
  assert.match(one('.gpu-result').textContent,/10 chats fit/);
  for(const count of [1,16,17,64]){
    change('#gpu-page-count',count);
    assert.equal(all('.gpu-blocks .used').length,count);
    assert.equal(all('.gpu-blocks .unallocated').length,4-Math.ceil(count/16));
  }

  go('#gpu/batch');
  assert.match(one('.batch-result').textContent,/saves 3 steps/);
  all('.batch-presets button')[1].click();
  assert.match(one('.batch-result').textContent,/Both finish in 8 steps/);
  assert.match(one('.batch-bars').textContent,/14.00 ms.*1.12 ms/s);
  const waits=[['11.8','33','11.8','33'],['5.4','23','2.9','17'],['4.4','19','0.3','13'],['3.4','19','0.0','11']];
  waits.forEach((expected,i)=>{
    change('#batch-slots',i+1);
    assert.deepEqual(all('.batch-stats b').map(b=>b.textContent),expected);
  });

  go('#gpu/compare');
  assert.equal(all('.gpu-compare-results tbody tr').length,7);
  assert.match(one('.gpu-compare-demand').textContent,/29.33 GB/);
  assert.match(all('.gpu-compare-results tbody tr')[3].textContent,/H100.*52.6 ms.*7.76 ms/s);
  one('#gpu-compare-model').value='140';
  one('#gpu-compare-model').onchange();
  change('#gpu-compare-prompt',32000);
  assert.match(one('.gpu-compare-verdict').textContent,/No single GPU/);
  one('[data-precision="8"]').click();
  assert.match(one('.gpu-compare-verdict').textContent,/2 of 7 GPUs/);
  one('[data-compare-reset]').click();
  assert.match(one('.gpu-compare-verdict').textContent,/6 of 7 GPUs/);

  go('#gpu/plan');
  assert.match(one('.plan-budget').textContent,/20 chats.*23 chats.*163,840/s);
  assert.match(one('.plan-verdict').textContent,/1 GPU.*cache is full/s);
  assert.match(one('.plan-timing h2').textContent,/5.08 s/);
  change('#gpu-plan-users',21);
  assert.match(one('.plan-verdict').textContent,/2 GPUs.*11 chats/s);
  assert.equal(all('.plan-strip .outside').length,1);
  for(const [preset,count] of [[1,3],[2,2],[3,1]]){
    one('[data-workload="'+preset+'"]').click();
    assert.ok(one('.plan-verdict h2').textContent.startsWith(count+' GPU'));
  }
  change('#gpu-plan-target',100);
  assert.match(one('.plan-verdict').textContent,/Even one chat/);
  assert.ok(one('.plan-timing').hidden);
  change('#gpu-plan-device',16);
  assert.match(one('.plan-verdict').textContent,/Weights and workspace/);
  one('[data-plan-reset]').click();
  change('#gpu-plan-reply',1);
  assert.match(one('.plan-timing h2').textContent,/0.40 s/);
  change('#gpu-plan-reply',1000);
  change('#gpu-plan-context',9);
  assert.equal(Number(one('#gpu-plan-reply').value),511);

  go('#gpu/serve');
  assert.match(one('#serve-answer').textContent,/Send to C · 400 ms/);
  one('[data-route="round"]').click();
  assert.match(one('#serve-answer').textContent,/Send to A · 1,000 ms/);
  one('[data-route="tokens"]').click();
  assert.match(one('#serve-answer').textContent,/Send to B · 500 ms/);
  one('[data-route="cache"]').click();
  change('#serve-queue',1600);
  assert.match(one('#serve-answer').textContent,/B and C tie/);
  change('#serve-prefix',0);
  assert.ok(one('[data-replica="B"][data-picked="true"]'));
  change('#serve-time',8);
  assert.match(one('#serve-fleet').textContent,/48 active chats.*7 with a spare/);
  assert.match(one('#serve-fleet').textContent,/120 chats per minute/);
  change('#serve-replicas',7);
  assert.match(one('#serve-fleet').textContent,/lose one replica/);
  change('#serve-capacity',7);
  assert.match(one('#serve-fleet').textContent,/Losing one replica/);
  one('#serve-outage').click();
  assert.match(one('#serve-failover').textContent,/14 of the 20/);
  one('#serve-outage').click();
  assert.match(one('#serve-east').textContent,/20 of 30/);
  go('#gpu/surge');
  const starts=()=>one('.surge-count b').textContent;
  assert.equal(starts(),'80');
  one('[data-surge-policy="full"]').click();
  assert.equal(starts(),'40');
  one('[data-surge-policy="queue"]').click();
  assert.equal(starts(),'14,400');
  for (const [scale,waiting,price] of [[5,'9,600',80],[10,'21,600',180],[7,'14,400',120]]) {
    one('[data-surge-scale="'+scale+'"]').click();
    assert.equal(starts(),waiting);
    assert.ok(one('.surge-cost').textContent.includes(price+' replica-hours'));
    assert.equal(one('.surge-key span').textContent,40*scale+' needed');
  }
  change('.surge-scrub input',6);
  assert.equal(starts(),'62,400');
  assert.match(one('.surge-plan').textContent,/391.8 replica-hours/);
  one('[data-surge-day="weekend"]').click();
  assert.match(one('.surge-plan').textContent,/479.5 replica-hours/);
  go('#gpu/practice');
  assert.equal(all('[data-practice-group]').length,4);
  one('[data-practice-option="0"]').click();
  assert.ok(one('.practice-feedback a[href="#gpu/stream"]'));
  go('#gpu/stream');
  go('#gpu/practice');
  assert.match(one('.practice-score').textContent,/1 of 19 answered.*0 correct/);
  one('.practice-end').click();
  one('.practice-review').click();
  one('[data-practice-option="1"]').click();
  assert.match(one('.practice-feedback').textContent,/Correct/);
  assert.match(one('.practice-score').textContent,/1 correct/);
  one('.practice-reset').click();
  assert.match(one('.practice-score').textContent,/0 of 19 answered/);
  for(const step of ctx.gpuGuide.stops){
    assert.ok(ctx.lessons.some(l=>l.id===step.lesson));
    go('#gpu/'+step.id);
    assert.equal(one('h1').textContent,step.title);
    assert.ok(one('main a[href="#lesson/'+step.lesson+'"]'));
  }
  console.log('PASS: GPU map, timing, memory, scheduling, device comparison, sizing, routing, traffic and practice');
}

// Use the same navigation, controls and local progress as a reader.
{
  const saved=new Map();
  const {ctx,go,one,all}=launch(saved);
  const bank=ctx.dataGuide.bank;
  assert.equal(bank.length,43);
  assert.equal(new Set(bank.map(q=>q.id)).size,43);
  for(const q of bank){
    for(const field of ['title','question','answer','example','pitfall','follow','deeper'])assert.ok(q[field]?.trim(),q.id+' '+field);
    assert.match(q.source[1],/^https:\/\//);
    go('#data/questions/'+q.id);
    assert.equal(one('.ds-question h2').textContent,q.question);
    assert.ok(one('#ds-model').hidden);
    one('#ds-reveal').click();
    assert.ok(!one('#ds-model').hidden);
    assert.equal(one('.ds-spoken').textContent,q.answer);
    if(q.setup)assert.equal(one('#ds-sql').value,q.sqlite||q.code);
  }
  go('#data');
  assert.equal(all('.ds-node').length,6);
  for (const b of all('.ds-node')){
    b.click();
    assert.ok(bank.some(q=>one('#ds-detail a').getAttribute('href')==='#data/questions/'+q.id));
  }
  one('#ds-stream').click();
  one('#ds-buy').click();
  one('#ds-retry').click();
  assert.equal(one('#ds-kpi-2').textContent,'1');
  assert.match(one('#ds-outcome').textContent,/129\.90/);
  one('#ds-stream').click();
  assert.match(one('#ds-outcome').textContent,/142\.89/);
  one('#ds-fail').click();
  one('#ds-buy').click();
  assert.match(one('#ds-outcome').textContent,/503/);
  one('#ds-fail').click();
  one('#ds-retry').click();
  one('#ds-retry').click();
  assert.match(one('#ds-outcome').textContent,/155\.88/);
  go('#data/deploy');
  assert.equal(all('.ds-road details').length,6);
  one('#ds-regression').checked=true;
  one('#ds-regression').onchange();
  assert.match(one('#ds-release-msg').textContent,/0\.5%/);
  one('#ds-backout').click();
  assert.match(one('#ds-release-msg').textContent,/Stable/);
  one('#ds-units').value='30';
  one('#ds-units').oninput();
  assert.match(one('#ds-budget').textContent,/Over by 40/);
  go('#data/questions/isolation-levels');
  one('#ds-reveal').click();
  one('[data-rate="again"]').click();
  one('.ds-options button:last-child').click();
  assert.match(one('.ds-example [role="status"]').textContent,/1 reviewer remains/);
  const next=launch(saved);
  next.go('#data/questions/isolation-levels');
  assert.equal(next.one('[data-rate="again"]').getAttribute('aria-pressed'),'true');
  next.go('#data/round');
  next.one('[data-length="45"]').click();
  assert.equal(next.one('#ds-duration').textContent,'45:00');
  console.log('PASS: Data systems questions, order flow, failover, rollout, connection budget and interview review');
}
