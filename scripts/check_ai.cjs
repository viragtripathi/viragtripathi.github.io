// Run with node scripts/check_ai.cjs. No npm install required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const project = path.resolve(__dirname, '../ai');
const read = file => fs.readFileSync(path.join(project, file), 'utf8');
const ctx = {lessons:[]};
ctx.window=ctx;
const scripts = Array.from(read('index.html').matchAll(/<script src="([^"]+)"/g), m=>m[1]);
for (const file of [...scripts,'python-worker.js']) {
  const script=new vm.Script(read(file),{filename:file});
  if(file.startsWith('content/')||file==='definitions.js'||file.endsWith('-scenes.js')) script.runInNewContext(ctx);
}
const { lessons, labs, interviews, pythonTopics, chatbotScenes, llmScenes, activationScenes }=ctx;
const count=(items,key)=>new Set(items.map(key)).size;
for(const group of [lessons,labs,interviews,pythonTopics]){
  assert.equal(count(group,x=>x.id),group.length);
  assert.ok(group.every(x=>/^[a-z0-9-]+$/.test(x.id) && x.title));
}
assert.equal(lessons.length,36);
assert.equal(chatbotScenes.length,9);
assert.equal(activationScenes.length,5);
assert.equal(llmScenes.length,8);
const scenes=[...chatbotScenes,...llmScenes,...activationScenes];
assert.equal(count(scenes,s=>s.key),scenes.length);
const lessonIds=new Set(lessons.map(l=>l.id));
for(const scene of scenes){
  assert.match(scene.key,/^[a-z0-9-]+$/);
  assert.ok(scene.title && scene.text.trim(),scene.key);
  assert.ok(lessonIds.has(scene.lesson),`Unknown lesson ${scene.lesson} for scene ${scene.key}`);
}
assert.equal(pythonTopics.length,16);
assert.equal(count(pythonTopics,t=>t.section),4);
for(const t of pythonTopics){
  assert.ok(t.tip && t.pitfall && t.challenge && t.explain && t.lead);
  const out=execFileSync('python3',['-I','-c',t.code],{encoding:'utf8',timeout:5000});
  assert.equal(out,t.output,t.id);
}
execFileSync('python3',['-I',path.join(project,'python-essentials.py'),'--check']);
assert.equal(count(lessons,l=>l.track),6);
const terms=lessons.flatMap(l=>l.terms);
assert.equal(count(terms,t=>t[0].toLowerCase()),terms.length);
const entries=lessons.flatMap(l=>l.terms.map(([name,meaning],i)=>({name,meaning,l,id:l.id+'-'+i})));
const definitions=ctx.createTermIndex(entries,s=>s.replaceAll('<','&lt;'));
for(const entry of entries){
  assert.equal(definitions.resolve(entry.name),entry,entry.name);
  assert.equal(definitions.find(entry.name,entry.l)[0]?.term,entry,entry.name);
  assert.ok(!definitions.render(entry.meaning,entry.l,entry.id).includes('data-term="'+entry.id+'"'));
}
const termsIn=(id,text)=>Array.from(definitions.find(text,lessons.find(l=>l.id===id)),m=>m.term.name);
assert.deepEqual(termsIn('transformers','tokens, matrices and attention weights'),['Token','Matrix','Attention weight']);
assert.deepEqual(termsIn('decoding','LLMs use top-k sampling'),['Large language model (LLM)','Top-k sampling']);
assert.deepEqual(termsIn('kv-cache','key-value (KV) cache and precision'),['KV cache','Numerical precision']);
assert.deepEqual(termsIn('probability-and-metrics','precision and recall'),['Precision','Recall']);
assert.deepEqual(termsIn('chunking','store policy and return date'),[]);
assert.deepEqual(termsIn('unsupervised-and-rl','policy and return'),['Policy','Return']);
assert.deepEqual(termsIn('attention','keys, values and queries'),['Key (K)','Value (V)','Query (Q)']);
assert.deepEqual(termsIn('mcp','request_id key and values'),[]);
assert.doesNotMatch(definitions.render('<b>logits</b>'),/<b>/);
assert.equal(definitions.render('logits and logits').match(/data-term=/g).length,1);
for(const l of lessons){
  assert.equal(lessons.filter(x=>x.track===l.track).length,6);
  const [q,choices,index,explanation]=l.quiz;
  assert.match(l.question,/^.+\?$/,l.id+' needs an opening question');
  assert.ok(l.lead.trim() && l.lead!==l.example,l.id+' needs a definition before its example');
  if(l.wordSwap){
    assert.equal(l.wordSwap.length,2);
    const [before,after]=l.wordSwap.map(s=>s.toLowerCase().match(/\w+/g));
    assert.equal(before.filter((w,i)=>w!==after[i]).length,2);
    assert.deepEqual(before.sort(),after.sort());
  }
  assert.ok(l.bridge && l.pitfall && l.example && l.steps.length>=3);
  assert.ok(q && choices.length===3 && choices[index] && explanation);
  assert.ok(l.sources.length && l.sources.every(([name,url])=>name && new URL(url).protocol==='https:'));
  assert.ok(l.terms.every(([name,definition])=>name && definition));
}
assert.equal(interviews.length,30);
for (const role of ['fde','applied','infra']) assert.equal(interviews.filter(x=>x.role===role).length,10);
for (const x of interviews) {
  assert.ok(x.answer && x.prompt && x.followup && x.rubric.length===4 && x.bridge);
  if(x.code)execFileSync('python3',['-I','-c',x.code],{timeout:5000});
}
const cells = JSON.parse(read('ai-labs.ipynb')).cells.filter(c=>c.cell_type==='code');
assert.equal(labs.length,20);
assert.equal(cells.length,labs.length);
labs.forEach((lab,i)=>{
  assert.ok(lessons.some(l=>l.id===lab.lesson),lab.lesson);
  assert.equal(cells[i].source.join('').trim(),lab.code.trim());
  const out=execFileSync('python3',['-I','-c',lab.code],{encoding:'utf8',timeout:5000});
  assert.equal(out,lab.output,lab.id);
});
execFileSync('python3',['-I',path.join(project,'ai-labs.py'),'--check']);
assert.equal(ctx.fieldbookChapters.length,6);
const clips=[
  ...ctx.fieldbookChapters.map(t=>'intro-'+t.id+'.mp3'),
  ...lessons.map(l=>'lesson-'+l.id+'.mp3'),
  ...interviews.flatMap(x=>['prompt-'+x.id+'.mp3','followup-'+x.id+'.mp3']),
  ...scenes.map(s=>'story-'+s.key+'.mp3')
];
assert.equal(clips.length,124);
const audio=path.join(project,'audio');
// Compare directory entries so a case mismatch is caught even on macOS.
const available=new Set(fs.readdirSync(audio,{withFileTypes:true})
  .filter(entry=>entry.isFile()).map(entry=>entry.name));
const missing=clips.filter(name=>!available.has(name)||!fs.statSync(path.join(audio,name)).size);
assert.deepEqual(missing,[],'Missing or empty narration in ai/audio: '+missing.join(', '));
console.log(`PASS: ${chatbotScenes.length} chatbot scenes, ${llmScenes.length} LLM scenes, ${activationScenes.length} activation scenes and ${clips.length} narration clips`);
console.log(`PASS: ${lessons.length} lessons, ${terms.length} terms, ${pythonTopics.length} Python topics, ${labs.length} notebook labs, ${interviews.length} interview cases`);
