// Use the same Domino test dependency as check_lab.cjs. This exercises the
// actual fieldbook HTML, content, events and routes. Browser layout is separate.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {createWindow} = require('domino');
const read = name => fs.readFileSync(path.join(__dirname, '../ai', name), 'utf8');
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
  localStorage:{getItem:()=>null,setItem(){}}, clearTimeout, clearInterval,
  addEventListener:(name,handler)=>events[name]=handler, matchMedia:()=>({matches:true}),
  Event:dom.Event, CustomEvent:dom.CustomEvent, Sky:{figure(){}}
});
ctx.window=ctx;
for (const tag of all('script[src]')) {
  const file=tag.getAttribute('src');
  if (file!=='art.js') vm.runInContext(read(file),ctx,{filename:file});
}
function go(hash) {
  ctx.location.hash=hash;
  events.hashchange();
}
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
