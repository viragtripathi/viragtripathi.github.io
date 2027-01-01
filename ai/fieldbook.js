(() => {
'use strict';
const $ = (s,root=document)=>root.querySelector(s);
const $$ = (s,root=document)=>Array.from(root.querySelectorAll(s));
const main=$('#main'),finder=$('#finder'),tour=$('#tour');
const pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
  arrow:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7-7-7 7 7 7', up:'M5 19 19 5M6 5h13v13',
  check:'M4 12l5 5L20 6', pause:'M8 5v14m8-14v14', play:'M6 4l13 8-13 8z',
  mute:'M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6', sound:'M11 4 5 9H2v6h3l6 5z M15 8a6 6 0 010 8m3-11a10 10 0 010 14',
  x:'M6 6l12 12M6 18 18 6',search:'M17 10a7 7 0 11-14 0 7 7 0 0114 0zm-2 5 6 6',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5', book:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14',
  code:'M7 6l-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',bookmark:'M6 3h12v18l-6-5-6 5z'
};
const icon=(name,size=18,filled=false)=>`<svg aria-hidden="true" width="${size}" height="${size}" fill="${filled?'currentColor':'none'}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${name==='pause'?2.8:1.65}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const tracks=window.fieldbookChapters.map(t=>({...t,list:lessons.filter(l=>l.track===t.id)}));
const lesson=id=>lessons.find(l=>l.id===id),track=id=>tracks.find(t=>t.id===id);
const terms=lessons.flatMap(l=>l.terms.map(([name,meaning],i)=>({name,meaning,l,id:l.id+'-'+i}))).sort((a,b)=>a.name.localeCompare(b.name));
const definitions=createTermIndex(terms,esc);
const termPath=t=>'lesson/'+t.l.id+'/'+t.id;
const panel=$('#definition'),termTitle=$('#term-title'),termQuery=$('#term-query');
const lookup=`<button type="button" class="wordlink" data-lookup aria-haspopup="dialog">${icon('book',16)} Look up a term</button>`;
const termHelp=`<div class="term-help">${lookup} <span>or select a word with a dotted underline.</span></div>`;
let pageTerms=[], historyOfTerms=[], currentTerm;
function explainOn(scope,text,related=[]){
  pageTerms=definitions.relevant(text.flat(Infinity).join(' '),scope,terms.filter(t=>related.includes(t.l)));
  return s=>definitions.render(s,scope);
}
function termOptions(){
  const query=termQuery.value.trim(), exact=definitions.resolve(query);
  const list=query?terms.filter(t=>t===exact||matches(t.name+' '+t.meaning,query)):pageTerms;
  if(query)list.sort((a,b)=>Number(b===exact||matches(b.name,query))-Number(a===exact||matches(a.name,query)));
  $('#term-count').textContent=query?list.length+' matches across the Fieldbook':'Terms for this topic';
  const options=$('#term-options');
  options.innerHTML=list.map(t=>`<button type="button" data-term="${t.id}">${esc(t.name)}${icon('arrow',15)}</button>`).join('')||
    '<p class="muted">Try a shorter name or an abbreviation.</p>';
  options.scrollTop=0;
}
function showDefinition(term){
  currentTerm=term;
  const entry=$('#term-entry'),backButton=$('#term-back');
  backButton.hidden=!historyOfTerms.length;
  $('#term-label').hidden=!backButton.hidden;
  termTitle.textContent=term?term.name:'Look up a term';
  entry.hidden=!term;
  $('#term-search').hidden=!!term;
  if(term){
    entry.innerHTML=`<p>${definitions.render(term.meaning,term.l,term.id)}</p>
      <button class="wordlink" data-lookup>${icon('search',16)} Find another term</button>`;
  }else termOptions();
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  (term?termTitle:termQuery).focus({preventScroll:true});
}
function openDefinition(event){
  const button=event.target.closest('[data-term],[data-lookup]');
  if(!button)return;
  if(!panel.open){
    termQuery.value='';
    historyOfTerms=[];
  }else{
    historyOfTerms.push({term:currentTerm,query:termQuery.value});
  }
  showDefinition(definitions.byId.get(button.dataset.term));
}
main.addEventListener('click',openDefinition);
panel.addEventListener('click',e=>{if(e.target===panel)panel.close();else openDefinition(e)});
$('#term-back').onclick=()=>{
  const last=historyOfTerms.pop();
  termQuery.value=last.query;
  showDefinition(last.term);
};
$('#term-close').onclick=()=>panel.close();
termQuery.oninput=termOptions;
const roles={fde:'Forward Deployed Engineer',applied:'Applied AI Engineer',infra:'Inference & Hardware Engineer'};
const key='vt:fieldbook:1';
const empty=()=>({passed:[],missed:[],bookmarks:[],pythonRuns:[],runs:[],games:[],reviews:{},last:null,sprint:[],cards:[],ready:[],again:[]});
let state=empty(),persistent=true;
const ids=items=>new Set(items.map(x=>x.id));
const lessonIds=ids(lessons);
const allowed={passed:lessonIds,missed:lessonIds,bookmarks:lessonIds,pythonRuns:ids(pythonTopics),
  runs:ids(labs),games:ids(tracks),cards:ids(terms),ready:ids(window.dataGuide.bank),again:ids(window.dataGuide.bank)};
function readProgress(){
  if(!persistent)return;
  let raw;
  try{raw=localStorage.getItem(key)}catch{persistent=false;return}
  let saved;
  try{saved=JSON.parse(raw)}catch{saved=null}
  state=empty();
  if(!saved || typeof saved!=='object')return;
  for(const [bucket,valid] of Object.entries(allowed)){
    if(Array.isArray(saved[bucket]))state[bucket]=[...new Set(saved[bucket].filter(id=>valid.has(id)))];
  }
  if(lessonIds.has(saved.last))state.last=saved.last;
  for(const {id,rubric} of interviews){
    const checks=saved.reviews?.[id];
    if(Array.isArray(checks))state.reviews[id]=rubric.map((_,i)=>i).filter(i=>checks.includes(i));
  }
}
// A lesson visit can arrive before a different tab's storage event. Apply only
// the current edit to the latest record so stale tabs also respect a reset.
function save(edit){
  readProgress();
  edit();
  if(persistent)try{localStorage.setItem(key,JSON.stringify(state))}catch{persistent=false}
}
const withItem=(items,id,on)=>on?[...new Set([...items,id])]:items.filter(x=>x!==id);
const mark=(bucket,id,on=true)=>save(()=>{state[bucket]=withItem(state[bucket],id,on)});
const done=id=>state.passed.includes(id);
let cleanup=()=>{},talking=null,ctx=null,audible=false,master;
function chime(f=392,length=.45,volume=.05,delay=0) {
  if(!audible||!ctx)return;
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+delay;
  o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.025);g.gain.exponentialRampToValueAtTime(.00001,t+length);
  o.connect(g);g.connect(master);o.start(t);o.stop(t+length+.02);
}
const chord=(base=293.66,len=1.1)=>[1,1.5,2,2.5].forEach((v,i)=>chime(base*v,len,.04,i*.085));
function audio(on){
  if(on&&!ctx){
    try{ctx=new (window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.connect(ctx.destination)}
    catch{$('#sound').title='Audio unavailable';return}
  }
  if(ctx){ctx.resume().catch(()=>{});master.gain.value=on?1:0}
  audible=on;
  const b=$('#sound');b.innerHTML=icon(on?'sound':'mute');
  b.title=on?'Mute sound effects':'Turn on sound effects';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(on));
  if(on)chord(220,2);
}
$('#sound').onclick=()=>audio(!audible);
function stopSpeech(){window.fieldVoice.cancel()}
function voice(btn,words,clip){
  if(!window.Audio&&!window.speechSynthesis){btn.hidden=true;return}
  btn.onclick=()=>{
    if(talking){stopSpeech();return}
    talking=btn;btn.textContent='Stop reading';
    window.fieldVoice.play({clip,text:words,
      onStop(){btn.textContent='Listen';talking=null},
      onError(){btn.textContent='Retry audio'}
    });
  };
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function motion(still){
  document.body.classList.toggle('still',still);
  $('#motion').textContent=still?'Resume motion':'Pause motion';
  if($('#orbit')){$('#orbit').innerHTML=icon(still?'play':'pause',15);$('#orbit').setAttribute('aria-label',$('#motion').textContent);$('#orbitText').textContent=still?'Motion paused':'Drag to orbit'}
  document.dispatchEvent(new Event('motion'));
}
const still=()=>document.body.classList.contains('still');
$('#motion').onclick=()=>motion(!still());
motion(reduced.matches);reduced.addEventListener?.('change',()=>motion(reduced.matches));
const btn=(url,text,primary=false,ic='arrow')=>`<a class="btn${primary?' primary':''}" href="#${url}">${text} ${ic?icon(ic):''}</a>`;
const back=(url,text)=>`<a class="eyebrowlink" href="#${url}">${icon('back',16)} ${text}</a>`;
const row=(url,n,title,desc='',checked=false)=>`<a class="row" href="#${url}"><span class="indexnum${checked?' good':''}">${checked?icon('check'):n}</span><div><strong>${esc(title)}</strong>${desc?'<span class="small">'+esc(desc)+'</span>':''}</div>${icon('arrow')}</a>`;
const meter=(n,total)=>`<span class="track"><i style="width:${100*n/total}%"></i></span>`;
const page=(label,title,desc,content,small=false)=>`<div class="${small?'focuspage':'wrap'} page"><div class="pagehead"><div class="eyebrow">${label}</div><h1>${title}</h1><p class="lead">${desc}</p></div>${content}</div>`;
const lessonRow=l=>row('lesson/'+l.id,pad(lessons.indexOf(l)+1),l.title,l.lead,done(l.id));
const trackChips=(base,id)=>`<div class="pills">${[{id:'',title:'All chapters'},...tracks].map(t=>`<a class="chip ${t.id===id?'active':''}" href="#${base}${t.id?'/'+t.id:''}">${t.title}</a>`).join('')}</div>`;
const downloads=`<div class="inline"><a class="btn" href="ai-labs.ipynb" download>${icon('download')} Jupyter notebook</a><a class="btn" href="ai-labs.py" download>${icon('download')} Python script</a></div>`;
function chapterProgress(t){
  const count=t.list.filter(l=>done(l.id)).length;
  return `${count?count+' of ':''}${t.list.length} lessons &nbsp;·&nbsp; ${labs.filter(b=>lesson(b.lesson).track===t.id).length} labs ${icon('arrow',21)}`;
}
function cards(){
  return `<div class="trackcards">${tracks.map(t=>`<a href="#chapter/${t.id}" class="chapter" style="--color:${t.color}"><canvas data-figure="${t.n}" aria-hidden="true"></canvas><span class="eyebrow">Chapter ${pad(t.n+1)}</span><h3>${t.title.replace(' & ',' &amp;<br>')}</h3><small>${chapterProgress(t)}</small></a>`).join('')}</div>`;
}
const lessonProgress=()=>`${meter(state.passed.length,lessons.length)} ${state.passed.length} / ${lessons.length} lessons`;
const nextLesson=()=>lesson(state.last) && !done(state.last)?lesson(state.last):lessons.find(l=>!done(l.id))||lessons[0];
function dataStrip(){
  return `<a class="python-strip ds-strip" href="#data"><span class="ds-glyph">${icon('code',26)}</span><span><strong>Data systems interview</strong><small>Trace a cloud deployment, run SQL and practice ${window.dataGuide.bank.length} questions.</small></span>${icon('arrow')}</a>`;
}
function home(){
  const next=nextLesson();
  main.innerHTML=`<section class="hero"><div class="wrap"><div class="herocopy">
    <div class="eyebrow line">An interactive guide by Virag Tripathi</div>
    <h1>AI Engineering<br><em>Fieldbook</em></h1>
    <p>Learn how AI works, from first principles to production. Explore live simulations, run Python labs, and practice real-world interviews.</p>
    <div class="inline">${btn('lesson/'+next.id,state.last?'Resume learning':'Start learning',true)}<button id="intro" class="btn">${icon('play',16,true)} Play intro</button></div>
    <div class="guide-links"><a class="guide-link" href="#chatbot">${icon('play',15,true)} From numbers to ChatGPT · 80 sec</a>
    <a class="guide-link" href="#llm">${icon('play',15,true)} What is an LLM? · 1 min 44 sec</a>
    <a class="guide-link" href="#activations">${icon('play',15,true)} Why neurons need a bend · 53 sec</a>
    <a class="guide-link" href="#gpu">${icon('play',15,true)} GPU inference playground</a></div>
  </div></div>
  <div class="field-sky">
    <canvas class="galaxy" aria-hidden="true"></canvas>
    <div class="orbit-system" data-orbit="fieldbook"></div>
    <div class="motion"><span id="orbitText"></span><button class="circle" id="orbit"></button></div>
  </div></section>
  <section class="wrap course"><div class="between sectionheading"><h2>Explore chapters</h2><a class="miniprogress" href="#progress">${lessonProgress()}</a></div>${cards()}</section>
  <div class="wrap"><a class="python-strip" href="#python">${icon('code',26)}<span><strong>Python essentials</strong><small>Practice 16 everyday Python techniques, from f-strings to generators.</small></span>${icon('arrow')}</a>${dataStrip()}</div>
  <section class="wrap section"><div class="between sectionheading"><h2>Practice your way</h2></div><div class="grid3">
   ${[['workshop','01','Play the experiments','Solve six interactive challenges, from a grocery search to a live release decision.','Open playground'],['flash','02','Master the vocabulary','Test yourself on five random terms at a time. Flip each card to see a plain-English example.','Deal five cards'],['sprint','03','Prepare for an interview','Follow a three-day inference study plan, then present a recommendation under pressure.','Start the sprint']].map(([u,n,h,p,b])=>`<div class="panel"><span class="eyebrow">${n}</span><h3>${h}</h3><p>${p}</p>${btn(u,b)}</div>`).join('')}
  </div></section>`;
  $('#intro').onclick=playIntro;$('#orbit').onclick=$('#motion').onclick;motion(still());
  const orbit=AIOrbit.mount($('.orbit-system'));
  const stopSky=Sky.galaxy($('.galaxy'),orbit.rotate);
  cleanup=()=>{stopSky();orbit.destroy()};
}
function chapters(){
  main.innerHTML=page('Course library','Chapters','Six chapters, 36 short lessons. Follow the sequence or jump straight into an experiment.',cards()+
    `<div class="block inline">${btn('workshop','Playground',false,'play')}${btn('sprint','Three-day sprint')}${btn('progress','My progress')}</div>`);
}
const chapterIntros={
  foundations:'Artificial intelligence lets software do tasks such as recognizing speech. Machine learning is one way to build it. A program learns from examples, like past orders and their actual wait times.',
  models:'Generative AI creates text, pictures or sound from patterns learned in examples. A large language model (LLM) can write a reply by predicting one small piece of text at a time.',
  retrieval:'An embedding is a list of numbers that helps a computer compare meanings. Retrieval-augmented generation (RAG) lets an app look up useful information and give it to a model before it answers.',
  agents:'An AI agent can choose its next step as it works toward a goal. A tool lets it ask another program to do a specific job, like checking where a missing bag went.',
  inference:'Inference means using a trained model to get an answer. Hardware is the physical equipment doing the work, including chips like the GPU that can run many calculations at once.',
  production:'An AI app is in production when people rely on it for real tasks. The team running it checks whether it gives correct answers, protects private information and responds quickly enough.'
};
const gpuRow=()=>row('gpu','↗','GPU inference playground','Explore the chip, stream a recipe and handle a dinner rush.')+
  row('gpu/plan','↗','GPU sizing calculator','Estimate how many GPUs can serve your chats at the speed you want.');
const hillRow=()=>row('hill-climbing','↗','Hill climbing in practice','Tune a search setting and see why the first peak can fool you.');
function chapter(t){
  const intro=chapterIntros[t.id], explain=explainOn(t,[intro],t.list);
  main.innerHTML=page(back('chapters','All chapters')+' / '+pad(t.n+1),t.title,explain(intro),`${termHelp}
    <div class="inline block">${btn('lesson/'+(t.list.find(x=>!done(x.id))||t.list[0]).id,'Start chapter',true)}${btn('play/'+t.id,t.game,false,'play')}${btn('labs/'+t.id,'Python labs',false,'code')}</div>
    ${t.id==='inference'?gpuRow():''}
    ${t.id==='production'?row('data','↗','From checkout to an AI answer','Trace a write, pause replication and deploy an order service.'):''}
    ${t.id==='models'||t.id==='foundations'?row('llm','↗','What is an LLM?','Follow one flight from a predicted gate to a checked answer.'):''}
    ${t.id==='foundations'||t.id==='production'?hillRow():''}
    <div class="rows">${t.list.map(lessonRow).join('')}</div>`,true);
}
function playIntro(){
  let n=0,timer,paused=still(),voiced=false;
  tour.innerHTML=`<div class="tourbar"><span class="eyebrow"></span><div id="tourMeter"></div>
    <button class="iconbtn" aria-label="Close intro" data-close>${icon('x')}</button></div>
    <div class="stage"><canvas aria-hidden="true"></canvas><div aria-live="polite"><h2></h2><p></p></div>
    <div class="between">
      <div class="inline">
        <button id="tourVoice" class="chip" aria-pressed="false">Voice off</button>
        <button class="chip" data-music>Music</button>
        <button id="tourSound" class="circle" aria-label="Toggle sound effects"></button>
      </div>
      <div class="inline">
        <button id="prevScene" class="btn">Back</button>
        <button id="tourPlay" class="circle"></button>
        <button id="nextScene" class="btn primary">Next ${icon('arrow')}</button>
      </div>
    </div>
    <div id="tourEnd">${btn('lesson/ai-ml-genai','Start learning',true)}</div></div>`;
  const voiceButton=$('#tourVoice'), soundButton=$('#tourSound'), play=$('#tourPlay');
  const canvas=$('canvas',tour);
  const controls=()=>{
    soundButton.setAttribute('aria-pressed',String(audible));
    soundButton.innerHTML=icon(audible?'sound':'mute');
    voiceButton.setAttribute('aria-pressed',String(voiced));
    voiceButton.textContent=voiced?'Voice on':'Voice off';
    play.innerHTML=icon(paused?'play':'pause');
    play.setAttribute('aria-label',paused?'Play':'Pause');
  };
  const stop=()=>{clearTimeout(timer);stopSpeech()};
  const advance=()=>{
    if(n<5)timer=setTimeout(()=>show(n+1),voiced?500:5700);
    else {paused=true;controls()}
  };
  function show(i){
    stop();
    n=i;
    const t=tracks[n];
    $('.tourbar .eyebrow',tour).textContent=pad(n+1)+' / 06';
    $('#tourMeter').innerHTML=meter(n+1,6);
    $('h2',tour).textContent=t.title;
    $('p',tour).textContent=t.desc;
    $('#prevScene').disabled=n===0;
    $('#nextScene').disabled=n===5;
    $('#tourEnd').hidden=n!==5;
    Sky.figure(canvas,n);
    if(!still())canvas.animate?.([{opacity:.25,transform:'scale(.8) rotate(-6deg)'},{opacity:1,transform:'none'}],{duration:760,easing:'ease-out'});
    controls();
    if(paused)return;
    chord([146.83,174.61,220,196,164.81,146.83][n],4.9);
    if(voiced)window.fieldVoice.play({clip:'intro-'+t.id,text:t.title+'. '+t.desc,
      onEnd:advance,onError(){voiced=false;controls();advance()}});
    else advance();
  }
  window.studyMusic.sync();
  play.onclick=()=>{paused=!paused;if(paused){stop();controls()}else show(n)};
  voiceButton.onclick=()=>{voiced=!voiced;if(voiced)paused=false;show(n)};
  soundButton.onclick=()=>{audio(!audible);controls()};
  $('#prevScene').onclick=()=>show(n-1);
  $('#nextScene').onclick=()=>show(n+1);
  tour.onclose=stop;
  show(0);tour.showModal();
}
const lenses={
  'quantization':['Aryabhata and useful precision','In the Āryabhaṭīya, the circumference for a diameter of 20,000 is approximately 62,832. Divide and you get 3.1416. For a circle one meter across that misses the true circumference by about 0.0073 mm. For a 1,000 km diameter it misses by about 7.35 m. Which error could you tolerate? In the same spirit, compare a smaller number format on tasks where a tiny change could flip a decision. This is a modern analogy about approximation.','MacTutor · Aryabhata','https://mathshistory.st-andrews.ac.uk/Biographies/Aryabhata_I/'],
  'supermarket-rag':['Nyāya and the source of a claim','The Nyāya tradition distinguishes ways of knowing, including perception, inference, comparison and testimony. Seeing an empty shelf is an observation. Concluding the store is out of rice is an inference. A manager saying there is stock in the back is testimony. Which claim should your assistant make? Look for current inventory data and say what remains uncertain. This philosophical distinction is a useful question to ask of evidence.','Stanford Encyclopedia of Philosophy · Nyāya','https://plato.stanford.edu/entries/early-modern-india/']
};
const external=([label,url])=>`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`;
function reader(l,termId) {
  const gpuStep=window.gpuGuide.stops.find(step=>step.lesson===l.id);
  const term=definitions.byId.get(termId);
  const selected=term?.l===l?term:null;
  const hillTerm=selected && window.hillClimbing.terms.includes(selected.name);
  const t=track(l.track),ix=lessons.indexOf(l),following=lessons[ix+1],lab=labs.find(b=>b.lesson===l.id),lens=lenses[l.id];
  save(()=>{state.last=l.id});
  const explain=explainOn(l,[l.title,l.question,l.lead,l.example,l.steps,l.bridge,l.pitfall,l.quiz[0],l.quiz[1]],[l]);
  main.innerHTML=`<div class="wrap page reader"><div class="backline">${back('chapter/'+t.id,t.title)}
   <div class="inline"><button class="chip" id="listen">Listen</button><button class="chip" id="save"></button></div></div>
   <div class="columns"><article><p class="eyebrow">Lesson ${pad(ix+1)} / 36</p><h1>${esc(l.title)}</h1>
   ${selected?`<div class="selected-term"><span class="eyebrow">From the glossary</span>
     <h2>${esc(selected.name)}</h2><p>${definitions.render(selected.meaning,l,selected.id)}</p>
     ${selected.name==='Large language model (LLM)'?btn('llm','Watch the LLM introduction',false,'play'):''}
     ${hillTerm?btn('hill-climbing','Try hill climbing',false,'play'):''}</div>`:''}
   <h2 class="lesson-question">${esc(l.question)}</h2><p class="lead">${explain(l.lead)}</p>${termHelp}
   <div class="callout"><span class="eyebrow">Picture this</span>
     ${l.wordSwap?`<div class="inline between word-swap"><strong id="sentence" aria-live="polite" aria-atomic="true">${esc(l.wordSwap[0])}</strong>
       <button class="chip" id="swap" aria-controls="sentence"><span aria-hidden="true">⇄</span> Swap two words</button></div>`:''}
     ${explain(l.example)}</div>
   <details><summary>Terms in this lesson (${l.terms.length})</summary><dl>${l.terms.map(([a,b],i)=>`<dt>${esc(a)}</dt><dd>${definitions.render(b,l,l.id+'-'+i)}</dd>`).join('')}</dl></details>
   ${l.steps.map(([h,p],j)=>`<h2>${esc(h)}</h2><p>${explain(p)}</p>${l.id===t.target&&j===1?'<div id="experiment"></div>':''}`).join('')}
   ${gpuStep?btn('gpu/'+gpuStep.id,'GPU playground · '+gpuStep.name,false,'play'):''}
   ${(l.id==='ai-ml-genai'||l.id==='model-training')&&selected?.name!=='Large language model (LLM)'?btn('llm','What is an LLM?',true,'play'):''}
   ${l.id==='evals'&&!hillTerm?`<div class="callout"><span class="eyebrow">From an eval to a better answer</span>
     <p>${explain('A team might try a shorter prompt, rerun the same cases and keep the change if it helps. This is one way to use hill climbing. What if the next useful change makes the score worse at first?')}</p>
     ${btn('hill-climbing','Try hill climbing',false,'play')}</div>`:''}
   ${['validation','prompt-design','supermarket-rag'].includes(l.id)?btn('hill-climbing','Tune a setting with hill climbing',false,'play'):''}
   ${l.id==='neural-networks'?btn('activations','Try the ReLU experiment',true,'play'):''}
   <div class="box"><span class="eyebrow">From enterprise engineering</span>${explain(l.bridge)}</div>
   <h2>What can go wrong?</h2><p>${explain(l.pitfall)}</p>
   ${lens?`<div class="callout"><span class="eyebrow">Another lens · Indian thought</span><h3>${lens[0]}</h3><p>${lens[1]}</p>${external(lens.slice(2))}</div>`:''}
   <div class="inline block">${lab?btn('lab/'+lab.id,'Try the Python lab',true,'code'):''}${l.id!==t.target?btn('play/'+t.id,t.game,false,'play'):''}</div>
   <div class="box" id="quiz"><div class="inline between"><span class="eyebrow">Quick check</span>${lookup}</div><h3>${explain(l.quiz[0])}</h3>
    ${l.quiz[1].map((a,i)=>`<button class="choice" data-idx="${i}">${String.fromCharCode(65+i)}. &nbsp; ${esc(a)}</button>`).join('')}
    <div id="feedback" role="status">${done(l.id)?'<span class="good">✓ Completed. Try it again for practice.</span>':''}</div></div>
   <details><summary>Sources and further reading</summary>${l.sources.map(external).join('')}</details>
   <div class="inline between">${ix?btn('lesson/'+lessons[ix-1].id,'Previous',false,'back'):''}${following?btn('lesson/'+following.id,'Next lesson',true):btn('progress','Review progress',true)}</div>
   </article><aside class="side"><div class="eyebrow">Chapter ${pad(t.n+1)} · Contents</div>
   ${t.list.map((a,j)=>`<a href="#lesson/${a.id}" ${a===l?'aria-current="page"':''}><span class="indexnum" ${a===l?'id="here"':''}>${done(a.id)?'✓':pad(j+1)}</span>${esc(a.title)}</a>`).join('')}
   <a href="#play/${t.id}">${icon('play',15)} Experiment</a><a href="#labs/${t.id}">${icon('code',15)} Chapter labs</a><a href="#progress">My progress →</a></aside></div></div>`;
  if($('#experiment'))mountSim($('#experiment'),t.id,chime,explain);
  if(l.wordSwap){
    const sentence=$('#sentence');
    let index=0;
    $('#swap').onclick=()=>{
      index=1-index;
      sentence.textContent=l.wordSwap[index];
      if(!still())sentence.animate?.([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:200});
    };
  }
  const narration=[l.title,...(selected?[selected.name,selected.meaning]:[]),l.question,l.lead,...(l.wordSwap||[]),l.example,...l.steps.flat(),l.bridge,l.pitfall];
  voice($('#listen'),narration.map(s=>/[.!?]$/.test(s)?s:s+'.').join(' '),selected&&window.speechSynthesis?null:'lesson-'+l.id);
  const star=$('#save');
  showBookmark(l.id);
  star.onclick=()=>{mark('bookmarks',l.id,star.getAttribute('aria-pressed')!=='true');showBookmark(l.id);chime()};
  $$('.choice').forEach(b=>b.onclick=()=>{
    const ok=Number(b.dataset.idx)===l.quiz[2];
    $$('.choice').forEach(x=>x.classList.remove('correct','wrong'));
    b.classList.add(ok?'correct':'wrong');
    save(()=>{
      if(ok)state.passed=withItem(state.passed,l.id,true);
      state.missed=withItem(state.missed,l.id,!ok);
    });
    if(ok)chord();else chime(165);
    $('#here').textContent=done(l.id)?'✓':pad(t.list.indexOf(l)+1);
    const result=ok?'Correct. Lesson complete.':done(l.id)?'Try again. Your completion is saved.':'Try again.';
    $('#feedback').innerHTML=`<b class="${ok?'good':'bad'}">${result}</b> ${explain(l.quiz[3])}`;
  });
}
function showBookmark(id){
  const star=$('#save'),on=state.bookmarks.includes(id);
  star.innerHTML=icon('bookmark',15,on)+(on?'Saved':'Save');
  star.setAttribute('aria-pressed',on);
}
main.addEventListener('sim-complete',e=>{mark('games',e.detail.track);chord()});
function workshop(t){
  if(!t){main.innerHTML=page('Experiment library','Playground','Try a challenge. Change one thing at a time and watch the result.',tracks.map(t=>row('play/'+t.id,pad(t.n+1),t.game,t.title,state.games.includes(t.id))).join('')+hillRow()+gpuRow(),true);return}
  const l=lesson(t.target);
  const explain=explainOn(l,[t.title,t.desc,l.lead,l.steps],[l]);
  main.innerHTML=page(back('workshop','Playground'),t.title,explain(t.desc),`${termHelp}<div id="experiment"></div><div class="between inline block">${btn('lesson/'+t.target,'Read the lesson',false,'book')}${btn('play/'+tracks[(t.n+1)%6].id,'Next experiment',true)}</div>`,true);
  mountSim($('#experiment'),t.id,chime,explain);
}
const essentialsDownload=`<a class="btn" href="python-essentials.py" download>${icon('download')} Offline examples</a>`;
function pythonIndex(){
  const next=pythonTopics.find(x=>!state.pythonRuns.includes(x.id))||pythonTopics[0];
  const groups=Array.from(new Set(pythonTopics.map(t=>t.section)));
  main.innerHTML=page(back('labs','Python labs'),'Python essentials',
    'Learn Python by changing short programs. Each example includes a practical shortcut, a common mistake and a small challenge.',`
    <div class="inline between"><div class="inline">${btn('python/'+next.id,state.pythonRuns.length?'Continue practice':'Try the first example',true)}${essentialsDownload}</div>
    <span class="small">${state.pythonRuns.length} / ${pythonTopics.length} examples run</span></div>
    <div class="python-tip callout block">
      <div class="between"><span class="eyebrow">Practical Python</span><button class="chip" id="another-tip">Next tip ${icon('arrow',15)}</button></div>
      <div id="tip-copy" aria-live="polite"></div>
    </div>
    <label for="python-filter" class="eyebrow">Find a concept or tip</label>
    <input id="python-filter" type="search" placeholder="Try zip, sort, lists or exceptions…">
    <div id="python-list"></div>`,true);
  let pick=pythonTopics.indexOf(next);
  function showTip(){
    const t=pythonTopics[pick];
    $('#tip-copy').innerHTML=`<h3>${esc(t.title)}</h3><p>${esc(t.tip)}</p>
      <a class="wordlink" href="#python/${t.id}">Try it in Python ${icon('arrow',16)}</a>`;
  }
  $('#another-tip').onclick=()=>{pick=(pick+1)%pythonTopics.length;showTip()};
  const input=$('#python-filter');
  function list(){
    const found=pythonTopics.filter(t=>matches(Object.values(t).join(' '),input.value));
    $('#python-list').innerHTML=groups.map(section=>{
      const rows=found.filter(t=>t.section===section);
      return rows.length?`<section class="block"><h2>${esc(section)}</h2><div class="rows">${rows.map(t=>row('python/'+t.id,pad(pythonTopics.indexOf(t)+1),t.title,t.lead,state.pythonRuns.includes(t.id))).join('')}</div></section>`:'';
    }).join('')||'<p class="muted block">No matching examples. Try a shorter search.</p>';
  }
  input.oninput=list;list();showTip();
}
function pythonPage(t){
  const i=pythonTopics.indexOf(t),next=pythonTopics[i+1];
  main.innerHTML=page(back('python','Python essentials')+' / '+pad(i+1)+' · '+esc(t.section),esc(t.title),esc(t.lead),`
    <div class="callout block"><span class="eyebrow">Practical tip</span>${esc(t.tip)}</div>
    <div class="python-editor">${editor(t)}</div>
    <div class="box block"><span class="eyebrow">Common mistake</span>${esc(t.pitfall)}</div>
    <h2>Try a change</h2><p>${esc(t.challenge)}</p>
    <details><summary>Why it works</summary><p>${esc(t.explain)}</p></details>
    <div class="inline between block">${i?btn('python/'+pythonTopics[i-1].id,'Previous',false,'back'):btn('python','All examples',false,'book')}
    ${next?btn('python/'+next.id,'Next example',true):btn('labs','Try an AI lab',true)}</div>
    <div class="inline">${essentialsDownload}<a class="wordlink" href="https://docs.python.org/3/tutorial/" target="_blank" rel="noopener noreferrer">Official Python tutorial ↗</a></div>`,true);
  wireEditor(t,'pythonRuns');
}
function labIndex(id){
  const rows=labs.filter(x=>!id||lesson(x.lesson).track===id);
  main.innerHTML=page('Hands-on practice','Python labs','Edit and run 20 small programs. No API key or GPU needed. Download everything to run offline with Python 3.10+ or Jupyter.',`<a class="python-strip" href="#python">${icon('code',24)}<span><strong>Python essentials</strong><small>16 short examples, shortcuts and common mistakes</small></span>${icon('arrow')}</a>`+downloads+trackChips('labs',id)+
    '<div class="rows">'+rows.map(x=>row('lab/'+x.id,pad(labs.indexOf(x)+1),x.title,x.lead,state.runs.includes(x.id))).join('')+'</div>');
}
const labRow=b=>row('lab/'+b.id,'PY',b.title,b.lead,state.runs.includes(b.id));
function editor(l){
  return `<div class="inline between"><span class="eyebrow">Python 3 · editable</span><div class="inline"><button class="chip" id="resetCode">Reset</button><button class="chip" id="copyCode">Copy</button><button id="run" class="btn primary">${icon('play',15,true)} Run code</button></div></div>
   <textarea id="source" class="code block" aria-label="Python editor" rows="${Math.min(21,l.code.split('\n').length)}" autocapitalize="off" autocomplete="off" spellcheck="false" wrap="off"></textarea>
   <div class="between"><span class="eyebrow">Output</span><span class="small" id="runstate"></span></div>
   <pre id="output" aria-live="polite">Press Run code or Ctrl/⌘ + Enter.</pre>
   <p class="small">First run downloads Python from jsDelivr. Code runs in a browser worker and can access the network. Run only code you trust. Edits last until you leave this lab.</p>
   <details><summary>See the original program’s expected output</summary><pre>${esc(l.output)}</pre></details>`;
}
function labPage(l){
  const i=labs.indexOf(l);
  const parent=lesson(l.lesson);
  const explain=explainOn(parent,[l.title,l.lead,l.challenge,l.explain],[parent]);
  main.innerHTML=page(back('labs','Python labs')+' / '+pad(i+1),l.title,explain(l.lead),`${termHelp}
   ${editor(l)}
   <div class="callout block"><span class="eyebrow">Now change it</span>${explain(l.challenge)}</div>
   <p>${explain(l.explain)}</p><div class="inline block">${btn('lesson/'+l.lesson,'Read the lesson',false,'book')}${labs[i+1]?btn('lab/'+labs[i+1].id,'Next lab',true):btn('progress','My progress',true)}</div>${downloads}`,true);
  wireEditor(l,'runs');
}
function wireEditor(l,bucket){
  const source=$('#source'),output=$('#output'),run=$('#run'),label=$('#runstate');
  source.value=l.code;
  let runner,timer,busy=false;
  function finish(result,msg,ok=false){
    clearTimeout(timer);busy=false;run.textContent='Run code';
    label.textContent=msg;output.textContent=result||'(No printed output)';
    output.className=ok?'good':'';
    if(ok){mark(bucket,l.id);chord(261.6)}
  }
  function stop(){runner?.terminate();runner=null;clearTimeout(timer)}
  cleanup=stop;
  function fail(){stop();finish('Could not start the browser runtime. Use the hosted page with internet access, or download the Python script below.','Unavailable')}
  run.onclick=()=>{
    if(busy){stop();finish('Run stopped.','Stopped');return}
    try{
      let text=source.value;busy=true;run.textContent='Stop';label.textContent='Working';
      output.textContent=runner?'Running Python…':'Loading Python… This can take a moment.';
      runner ||=new Worker('python-worker.js');
      runner.onmessage=({data})=>{
        if(data.stage){output.textContent=data.stage;return}
        finish(data.output,data.ok?(text===l.code&&data.output.trim()===l.output.trim()?'Matches expected output':'Run complete'):'Check your code',data.ok);
      };
      runner.onerror=fail;
      runner.postMessage(text);
      timer=setTimeout(()=>{stop();finish('Time limit reached. Check the code or run it locally.','Stopped')},90000);
    }catch{fail()}
  };
  $('#resetCode').onclick=()=>{stop();source.value=l.code;finish('Ready to run.','Reset')};
  $('#copyCode').onclick=async e=>{
    const b=e.currentTarget;
    try{await navigator.clipboard.writeText(source.value);b.textContent='Copied'}catch{source.select();b.textContent='Press Ctrl/⌘ + C'}
    setTimeout(()=>b.textContent='Copy',2000)
  };
  source.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run.click()}};
}
const answerToggle=x=>`<button type="button" class="chip answer-toggle" data-answer aria-expanded="false"
  aria-controls="answer-${x.id}" aria-label="Show answer for ${esc(x.title)}"><span>Show answer</span>${icon('arrow',15)}</button>`;
function interviewAnswer(x,explain,preview=false){
  return `<div id="answer-${x.id}" class="case-answer" hidden>
    <div class="case-context">
      ${preview?`<span class="eyebrow">Interviewer</span><p>${explain(x.prompt)}</p>`:''}
      <span class="eyebrow">Follow-up</span><p>${explain(x.followup)}</p>
    </div>
    <div class="case-sample"><span class="eyebrow">One way to answer</span><p>${explain(x.answer)}</p>
      ${x.code?`<pre tabindex="0" aria-label="Example Python solution"><code>${esc(x.code)}</code></pre>`:''}
      <div class="case-bridge"><span class="eyebrow">Connect your experience</span>${explain(x.bridge)}</div>
      ${preview?btn('mock/'+x.id,'Practice this case'):''}
    </div></div>`;
}
function bindAnswer(button,x){
  const answer=document.getElementById(button.getAttribute('aria-controls'));
  button.onclick=()=>{
    answer.hidden=!answer.hidden;
    const label=answer.hidden?'Show answer':'Hide answer';
    $('span',button).textContent=label;
    button.setAttribute('aria-label',label+' for '+x.title);
    button.setAttribute('aria-expanded',String(!answer.hidden));
  };
}
function interviewRow(x,i){
  const checked=state.reviews[x.id];
  const desc=x.kind+(checked?' · '+checked.length+'/'+x.rubric.length+' checks met':'');
  const explain=s=>definitions.render(s,{id:x.id,track:x.role});
  return `<div class="case-item"><div class="case-line">
    ${row('mock/'+x.id,pad(i+1),x.title,desc,checked?.length===x.rubric.length)}
    ${answerToggle(x)}</div>${interviewAnswer(x,explain,true)}</div>`;
}
function interviewIndex(id='fde'){
  const list=interviews.filter(x=>x.role===id);
  main.innerHTML=page('Career practice','Mock interviews','Open a case to practice aloud or in writing and score your response. Choose “Show answer” to read the question, follow-up and sample response here.',`
    ${dataStrip()}
    <div class="pills">${Object.entries(roles).map(([key,title])=>`<a class="chip ${key===id?'active':''}" href="#interviews/${key}">${title}</a>`).join('')}</div>
    <div class="between inline block"><span class="muted">10 cases · optional 5-minute timer</span><div class="inline">${btn('sprint','Three-day sprint')}${btn('mock/'+list[Math.floor(Math.random()*list.length)].id,'Random case',true)}</div></div>
    ${id==='infra'?row('gpu/surge','↗','Live case · Four minutes until help arrives','Choose how to handle a 7× traffic spike while new replicas warm up.')+
      row('gpu/practice','↗','GPU interview warm-up','Try 19 short questions with worked answers and review any you miss.'):''}
    <div class="rows">${list.map(interviewRow).join('')}</div>`);
  $$('[data-answer]',main).forEach((button,i)=>bindAnswer(button,list[i]));
}
function mock(x){
  const explain=explainOn({id:x.id,track:x.role},[x.title,x.prompt,x.followup,x.rubric,x.answer,x.bridge]);
  const list=interviews.filter(y=>y.role===x.role),next=list[(list.indexOf(x)+1)%list.length];
  main.innerHTML=page(back('interviews/'+x.role,roles[x.role]),x.title,x.kind+' · Practice case '+(list.indexOf(x)+1)+' of 10',`${termHelp}
    <div class="box"><div class="inline between"><span class="eyebrow">Interviewer</span><div class="inline"><button class="chip" id="listen">Listen</button><span id="clock">05:00</span><button class="chip" id="time">Start timer</button></div></div>
    <blockquote>${explain(x.prompt)}</blockquote><div id="second" hidden><span class="eyebrow">Follow-up</span><blockquote>${explain(x.followup)}</blockquote></div>
    <div class="case-comparison">${answerToggle(x)}${interviewAnswer(x,explain)}</div>
    <label for="draft">Your answer or notes</label>
    <textarea rows="7" class="${x.code?'code':''}" id="draft" placeholder="${x.code?'Sketch your Python solution here…':'State assumptions, explain a trade-off, and name a test…'}"></textarea>
    <p class="small">Notes stay in this tab until you leave the case. Only your self-assessment is saved.</p>
    <button id="reveal" class="btn primary">Ask the follow-up ${icon('arrow')}</button></div>
    <div id="review" hidden class="block" tabindex="-1"><h2>How did you do?</h2><p class="muted">Check each point you covered in your own answer.</p>
    <div class="panel"><div class="between"><span class="eyebrow">Self-assessment</span><b id="rating" aria-live="polite"></b></div>
    ${x.rubric.map((q,i)=>`<label class="check"><input type="checkbox" value="${i}" ${state.reviews[x.id]?.includes(i)?'checked':''}> ${esc(q)}</label>`).join('')}</div>
    <div id="compare-after-review"></div>
    <div class="inline">${btn('interviews/'+x.role,'All cases')}${btn('mock/'+next.id,'Next case',true)}</div></div>`,true);
  const second=$('#second'),time=$('#time'),clock=$('#clock'),reveal=$('#reveal');
  bindAnswer($('[data-answer]',main),x);
  voice($('#listen'),x.prompt,'prompt-'+x.id);
  let remaining=300,end,timer;
  const pause=()=>{clearInterval(timer);timer=null;time.textContent='Resume'};
  cleanup=pause;
  function tick(){
    remaining=Math.max(0,Math.ceil((end-Date.now())/1000));clock.textContent=pad(Math.floor(remaining/60))+':'+pad(remaining%60);
    if(!remaining){pause();time.textContent='Restart';chord(196)}
  }
  time.onclick=()=>{
    if(timer)return pause();
    if(!remaining)remaining=300;
    end=Date.now()+remaining*1000;timer=setInterval(tick,250);tick();time.textContent='Pause';
  };
  const score=input=>{
    save(()=>{
      const checks=state.reviews[x.id]||[];
      state.reviews[x.id]=input?withItem(checks,Number(input.value),input.checked):checks;
    });
    showReview(x.id);
    if(state.reviews[x.id].length===x.rubric.length)chord()
  };
  $$('#review input').forEach(b=>b.onchange=()=>score(b));
  reveal.onclick=()=>{
    stopSpeech();
    if(second.hidden){
      second.hidden=false;
      $('.case-context').hidden=true;
      reveal.textContent='Review my answer';
      voice($('#listen'),x.followup,'followup-'+x.id);
      second.scrollIntoView({block:'center'});chime();return
    }
    pause();time.hidden=true;reveal.hidden=true;
    $('#compare-after-review').appendChild($('.case-comparison'));
    $('#review').hidden=false;score();$('#review').focus();$('#review').scrollIntoView({block:'start'})
  };
}
function showReview(id){
  const checks=state.reviews[id]||[];
  const inputs=$$('#review input');
  inputs.forEach(b=>{b.checked=checks.includes(Number(b.value))});
  $('#rating').textContent=checks.length+' / '+inputs.length;
}
function glossary(id){
  const selected=track(id);
  const subset=terms.filter(x=>!selected||x.l.track===id);
  main.innerHTML=page('Quick reference','Glossary',terms.length+' concepts in plain language. Open any term to see how it works in a lesson.',`
    <div class="inline">${btn('flash'+(id?'/'+id:''),'Play five flashcards',true,'play')}</div>
    ${trackChips('glossary',id)}<input id="filter" type="search" placeholder="Filter terms or definitions…" aria-label="Filter terms">
    <p class="small block" role="status" id="count"></p><div id="dictionary" class="rows"></div>`);
  function filter(){
    const list=subset.filter(x=>x===definitions.resolve($('#filter').value)||matches(x.name+' '+x.meaning,$('#filter').value));
    $('#count').textContent=list.length+' terms';
    $('#dictionary').innerHTML=list.length?list.map(x=>row(termPath(x),pad(lessons.indexOf(x.l)+1),x.name,x.meaning)).join(''):'Try a shorter word or search the entire guide.';
  }
  $('#filter').oninput=filter;filter()
}
function flash(id,focus=false){
  const saved=id==='saved';
  const pool=terms.filter(x=>saved?state.cards.includes(x.id):!id||x.l.track===id);
  const pick=()=>pool.splice(Math.floor(Math.random()*pool.length),1)[0];
  const hand=saved?pool:Array.from({length:Math.min(5,pool.length)},pick);
  const origin=saved?back('progress','My progress'):back('glossary'+(id?'/'+id:''),'Glossary');
  if(!hand.length){
    main.innerHTML=page(origin,'Saved flashcards','Choose “Review later” on a flashcard to add it here.',btn('flash','Play five random cards',true,'play'),true);
    return;
  }
  let i=0,known=0;const again=[];
  main.innerHTML=page(origin,saved?'Saved flashcards':'Five quick cards',
    saved?'Choose “I knew it” to remove a card from this deck. “Review later” keeps it here.':'Say the definition in your own words before you flip the card.',
    '<section id="hand"></section>',true);
  function turn(moveFocus=true){
    const a=hand[i];
    if(!a){
      const deal=saved?'Review remaining cards':'Deal five more';
      const next=saved&&!state.cards.length?btn('flash','Play five random cards',true,'play'):`<button class="btn primary" id="deal">${deal}</button>`;
      $('#hand').innerHTML=`<h2 id="recalled">${known} / ${hand.length} recalled</h2>
        <div class="inline block">${next}${!saved&&state.cards.length?btn('flash/saved','Review saved cards'):''}
        ${saved?btn('progress','My progress'):btn('glossary','Glossary')}</div>
        ${again.map(a=>row(termPath(a),'→',a.name,a.meaning)).join('')}`;
      if($('#deal'))$('#deal').onclick=()=>flash(id,true);
      const action=$('#hand .btn');
      action.setAttribute('aria-describedby','recalled');
      action.focus();chord();return;
    }
    $('#hand').innerHTML=`<div class="panel flash"><p class="eyebrow" id="card-number">Card ${i+1} / ${hand.length}</p>
      <h2 id="card-name">${esc(a.name)}</h2>
      <button class="btn" id="flip" aria-describedby="card-number card-name" aria-controls="meaning">Show definition</button>
      <div hidden id="meaning"><p id="card-meaning">${esc(a.meaning)}</p><div class="inline">
      <button class="btn" id="again" aria-describedby="card-meaning">Review later</button>
      <button class="btn primary" id="knew">I knew it</button></div></div></div>`;
    $('#flip').onclick=()=>{$('#flip').hidden=true;$('#meaning').hidden=false;$('#again').focus();chime()};
    $('#again').onclick=()=>{again.push(a);mark('cards',a.id);i++;turn()};
    $('#knew').onclick=()=>{mark('cards',a.id,false);known++;i++;turn();chime(523)};
    if(moveFocus)$('#flip').focus();
  }turn(focus)
}
function progress(){
  const saved=state.bookmarks.map(lesson).filter(Boolean),missed=state.missed.map(lesson).filter(Boolean),review=terms.filter(x=>state.cards.includes(x.id));
  main.innerHTML=page('Self-assessment','My progress',persistent?'Progress is saved in this browser. Pass a lesson’s quick check to mark it complete.':'Storage is unavailable. Progress lasts until this page closes.',`
    <div class="grid3">${[['Quick checks',state.passed.length,36,'chapters'],['Python labs run',state.runs.length,20,'labs'],['Experiments solved',state.games.length,6,'workshop']].map(([h,n,total,url])=>`<a class="panel" style="text-decoration:none" href="#${url}"><span class="eyebrow">${h}</span><h3>${n} of ${total}</h3>${meter(n,total)}</a>`).join('')}</div>
    <div class="inline block">${btn('lesson/'+(lessons.find(l=>!done(l.id))?.id||lessons[0].id),'Study next',true)}${btn('interviews','Interviews reviewed · '+Object.keys(state.reviews).length+'/30')}${btn('sprint','Study sprint')}</div>
    <a class="python-strip" href="#python">${icon('code',24)}<span><strong>Python essentials</strong><small>${state.pythonRuns.length} of ${pythonTopics.length} examples run</small></span>${icon('arrow')}</a>
    <a class="python-strip ds-strip" href="#data/questions">${icon('code',24)}<span><strong>Data systems interview</strong><small>${state.ready.length} of ${window.dataGuide.bank.length} marked ready · ${state.again.length} to review</small></span>${icon('arrow')}</a>
    ${[['To revisit',missed],['Saved lessons',saved]].map(([h,list])=>`<section class="section"><h2>${h}</h2>${list.map(lessonRow).join('')||'<p class="muted">No lessons here yet.</p>'}</section>`).join('')}
    ${review.length?`<section class="section"><h2>Flashcards to review</h2>
      ${btn('flash/saved','Review '+review.length+' saved '+(review.length===1?'card':'cards'),true,'play')}
      ${review.map(a=>row(termPath(a),'→',a.name,a.meaning)).join('')}</section>`:''}
    <details><summary>Manage study data</summary><p>Clearing removes all progress, saved lessons and scores from this browser.</p><button id="clear" class="btn">Clear my progress</button></details>`);
  $('#clear').onclick=()=>{if(confirm('Clear all fieldbook progress on this browser?')){save(()=>{state=empty()});progress()}}
}
const sprintDays=[
  ['Measure a response','A chat user waits for the first word. A batch job waits for the last one. Which system would you choose for each?',[
    ['lesson/prefill-decode','Separate prefill, decode and queuing.'],
    ['lab/'+labs.find(b=>b.lesson==='prefill-decode').id,'Race two streaming responses. Change the output length.'],
    ['mock/first-token','Explain a spike in time to first token.']]],
  ['Find the limit','You doubled the number of active chats and ran out of memory. Estimate the limit before requesting more chips.',[
    ['lesson/hardware','Work out whether bandwidth or compute is limiting.'],
    ['play/inference','Fit the workload into the available cache.'],
    ['lab/'+labs.find(b=>b.lesson==='batching').id,'Test batching with mixed request lengths.'],
    ['mock/kv-memory','Defend a memory estimate under pressure.']]],
  ['Advise the customer','The customer wants a recommendation. Bring one number, one uncertainty and one experiment that could change your mind.',[
    ['lesson/economics','Calculate cost per successful outcome.'],
    ['mock/fleet-cost','Compare serving costs and headroom.'],
    ['mock/pilot-scope','Pitch a small pilot with a measurable release gate.']]]
];
allowed.sprint=new Set(sprintDays.flatMap(([,,steps])=>steps.map(([url])=>url)));
readProgress();
// Refresh progress indicators in place. Re-routing would discard an editor,
// restart a timer or interrupt a simulation running in this tab.
function syncProgress(){
  const previous=state;
  readProgress();
  if(state===previous)return;
  const [name,id]=location.hash.slice(1).split('/');
  if(name==='progress' && $('#clear')){
    const managing=$('main details').open;
    const focused=main.contains(document.activeElement)?document.activeElement:null;
    progress();
    $('main details').open=managing;
    if(focused && focused!==main){
      const link=$$('main a').find(el=>el.getAttribute('href')===focused.getAttribute('href'));
      (link || (focused.id==='clear'?$('#clear'):$('main summary'))).focus({preventScroll:true});
    }
  }
  if(name==='sprint')$$('main input').forEach(b=>{b.checked=state.sprint.includes(b.value)});
  if(name==='mock' && $('#review') && interviews.some(x=>x.id===id))showReview(id);
  if(name==='lesson' && $('#save') && lesson(id)){
    showBookmark(id);
    const list=track(lesson(id).track).list;
    $$('.side .indexnum').forEach((el,i)=>{el.textContent=done(list[i].id)?'✓':pad(i+1)});
    if(previous.passed.includes(id)!==done(id)){
      $('#feedback').textContent=done(id)?'✓ Completed. Try it again for practice.':'';
      $$('.choice').forEach(b=>b.classList.remove('correct','wrong'));
    }
  }
  $$('.trackcards .chapter small').forEach((el,i)=>{el.innerHTML=chapterProgress(tracks[i])});
  const meterLink=$('.miniprogress'),resume=$('.herocopy a[href^="#lesson/"]');
  if(meterLink)meterLink.innerHTML=lessonProgress();
  if(resume){
    resume.setAttribute('href','#lesson/'+nextLesson().id);
    resume.firstChild.textContent=state.last?'Resume learning ':'Start learning ';
  }
}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)syncProgress()});
window.addEventListener('pageshow',e=>{if(e.persisted)syncProgress()});
function sprint(){
  main.innerHTML=page('Inference engineering','Three-day study sprint','A focused route from measurement to a customer conversation. Use the synthetic workloads here without renting a GPU. Check off each task after you can explain it aloud.',sprintDays.map(([name,desc,steps],i)=>`<section class="panel block"><p class="eyebrow">Day 0${i+1}</p><h2>${name}</h2><p>${desc}</p>${steps.map(([url,title])=>`<div class="inline" style="flex-wrap:nowrap;margin:.8em 0"><input type="checkbox" value="${url}" aria-label="Complete task: ${esc(title)}" ${state.sprint.includes(url)?'checked':''}><a href="#${url}">${esc(title)}</a></div>`).join('')}</section>`).join('')+'<p class="small">This route adapts the inference prep plan. Values from the exercises are teaching examples. Benchmark your actual traffic before quoting production performance.</p>',true);
  $$('main input').forEach(b=>b.onchange=()=>{mark('sprint',b.value,b.checked);if(b.checked)chime()})
}
function sources(){
  const links=[
    ['Google · Machine Learning Glossary','https://developers.google.com/machine-learning/glossary'],
    ['Anthropic · Claude developer articles','https://claude.dev/'],
    ['Baseten · LLM inference and performance','https://www.baseten.co/blog/llm-transformer-inference-guide/'],
    ['OpenAI · Forward deployed engineering','https://openai.com/business/forward-deployed-engineering/'],
    ...window.gpuGuide.sources,
    ['Andrej Karpathy · Intro to Large Language Models',window.llmTalk],
    ...Object.values(lenses).map(l=>l.slice(2)),
    ['Pyodide · Python in the browser','https://pyodide.org/en/0.27.7/']
  ];
  main.innerHTML=page('Further reading','Sources & context','The lessons build on the AI Engineering Fieldbook, its Python labs and the three-day inference prep plan. Each lesson links to its own references.',`
    <div class="stack">${links.map(x=>'<div>'+external(x)+'</div>').join('')}</div>
    <div class="section block"><h2>Why enterprise engineering?</h2>
    <p>Lessons draw on <a href="../resume.html">Virag Tripathi’s experience</a> with Redis, CockroachDB, integrations, developer tools and platform engineering. The examples use synthetic data, including the mock customer cases. They are here for practice and do not represent hiring questions or customer results.</p>
    <p>Two optional perspectives connect <a href="#lesson/quantization">Aryabhata and numerical precision</a> and <a href="#lesson/supermarket-rag">Nyāya and evidence</a> to engineering decisions.</p>
    <h3>How data is handled</h3><p>This static guide saves study progress on your device. It contains no account system or analytics. Narration uses synthetic voice recordings from this site. Selected definitions and unavailable recordings can use your browser’s speech service, which may be online. The optional background music is generated on your device. The Python runtime loads on demand from jsDelivr. The <a href="#data/questions">SQL exercises</a> run locally using <a href="vendor/sqljs/LICENSE">sql.js and SQLite</a>. Each run starts from sample data. Never put credentials or customer data into examples.</p></div>`,true);
}
const normalize=s=>String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const matches=(s,q)=>normalize(q).split(' ').every(word=>normalize(s).includes(word));
const searchIndex=[];
function index(label,title,desc,url,body=''){
  searchIndex.push({label,title,desc,url,head:normalize(title),text:normalize([label,title,desc,body].join(' '))})
}
for(const t of tracks){index('Chapter',t.title,t.desc,'chapter/'+t.id);index('Experiment',t.game,t.title,'play/'+t.id,t.target)}
for(const l of lessons)index('Lesson',l.title,l.lead,'lesson/'+l.id,JSON.stringify([l,lenses[l.id]]));
for(const t of terms)index('Glossary',t.name,t.meaning,termPath(t),t.l.title);
index('Visual guide','From numbers to ChatGPT','Watch how a neural network learns to answer a question.','chatbot',window.chatbotScenes.map(s=>s.text).join(' '));
index('Visual guide','What is an LLM?','An introduction to large language models inspired by Andrej Karpathy’s talk.','llm','intro to llms llm os '+JSON.stringify(window.llmScenes));
index('Visual guide','Why neurons need a bend','Separate a pond from a trail with ReLU, then train the model.','activations',JSON.stringify(window.activationScenes)+' nonlinear activation functions decision boundary gradient descent');
for(const step of window.gpuGuide.stops)index('GPU inference playground',step.title,step.desc,'gpu/'+step.id,step.name+' '+step.tags);
window.dataGuide.index(index);
index('Experiment','Hill climbing in practice','Tune retrieval, climb to a local maximum and try another starting point.','hill-climbing','hillclimbing hillclimb evals prompts top-k local optimum global optimum '+window.hillClimbing.terms.join(' '));
index('Guide','Python essentials','16 everyday concepts, shortcuts and common mistakes','python');
for(const t of pythonTopics)index('Python tip',t.title,t.tip,'python/'+t.id,Object.values(t).join(' '));
for(const l of labs)index('Python lab',l.title,l.lead,'lab/'+l.id,JSON.stringify(l));
for(const x of interviews)index('Interview · '+roles[x.role],x.title,x.prompt,'mock/'+x.id,JSON.stringify(x));
index('Study plan','Three-day study sprint','Prepare for an inference interview','sprint',JSON.stringify(sprintDays));
index('Practice','Flashcards','Review five AI terms','flash');
index('Study','My progress','Saved lessons and missed answers','progress');
index('Guide','Sources & context','Google ML Glossary, Claude, Baseten, Aryabhata and Nyāya','sources');
const q=$('#q'),hits=$('#hits');
function search(){
  const term=normalize(q.value),words=term.split(' ');
  const exact=definitions.resolve(q.value.trim());
  const rank=x=>x.title===exact?.name?11:x.head===term?10:x.head.startsWith(term)?6:x.head.includes(term)?4:x.text.includes(term)?2:1;
  const items=term?searchIndex.filter(x=>x.title===exact?.name||words.every(w=>x.text.includes(w))).sort((a,b)=>rank(b)-rank(a)):searchIndex.filter(x=>x.label==='Chapter');
  hits.innerHTML=`<p class="eyebrow">${term?items.length+' results':'Explore chapters'}</p>`+items.map(x=>`<a class="result" href="#${x.url}"><span class="eyebrow">${esc(x.label)}</span><b>${esc(x.title)}</b><span class="small">${esc(x.desc)}</span></a>`).join('')+(items.length?'':'<p>Try “GPU”, “RAG”, “memory” or “customer”.</p>');
  hits.scrollTop=0;
}
function openSearch(){
  if(tour.open)tour.close();q.value='';search();finder.showModal();q.focus();
}
$('#searchbtn').onclick=openSearch;q.oninput=search;
document.addEventListener('keydown',e=>{
  if(panel.open||$('.world-dialog[open]'))return;
  if(((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')||(e.key==='/'&&!e.target.matches('input,textarea,select,[contenteditable]'))){
    e.preventDefault();openSearch();return
  }
  if(!finder.open)return;
  const list=$$('.result'),i=list.indexOf(document.activeElement);
  if(e.key==='Enter'&&e.target===q)list[0]?.click();
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();(e.key==='ArrowDown'?list[i+1]||q:list[i-1]||q).focus()}
});
for(const d of [tour,finder])d.addEventListener('click',e=>{
  if(e.target===d||e.target.closest('[data-close],a'))d.close();
});
function route(){
  cleanup();cleanup=()=>{};stopSpeech();
  if(panel.open)panel.close();
  if(finder.open)finder.close();if(tour.open)tour.close();
  const [name,id='',termId]=(location.hash.slice(1)||'home').split('/');
  const group=({data:'interviews','hill-climbing':'chapters',gpu:'chapters',chapter:'chapters',lesson:'chapters',workshop:'chapters',play:'chapters',mock:'interviews',sprint:'interviews',flash:'glossary',lab:'labs',python:'labs'})[name]||name;
  $$('nav a').forEach(a=>{if(a.hash==='#'+group)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  if(name==='home')home();
  else if(name==='chapters')chapters();
  else if(name==='chapter'&&track(id))chapter(track(id));
  else if(name==='lesson'&&lesson(id))reader(lesson(id),termId);
  else if(['play','workshop'].includes(name))workshop(track(id));
  else if(name==='python'){const topic=pythonTopics.find(t=>t.id===id);if(topic)pythonPage(topic);else pythonIndex()}
  else if(name==='labs')labIndex(track(id)?id:'');
  else if(name==='lab'&&labs.some(b=>b.id===id))labPage(labs.find(b=>b.id===id));
  else if(name==='interviews')interviewIndex(Object.hasOwn(roles,id)?id:'fde');
  else if(name==='mock'&&interviews.some(x=>x.id===id))mock(interviews.find(x=>x.id===id));
  else if(name==='glossary')glossary(track(id)?id:'');
  else if(name==='flash')flash(id==='saved'||track(id)?id:'');
  else if(name==='data'){
    // Use the database senses of terms here. A SQL index is different from a search index.
    pageTerms=terms.filter(t=>['fresh-retrieval','llmops'].includes(t.l.id)||['Idempotency key','Idempotency','Least privilege'].includes(t.name));
    const dataTerms=createTermIndex(pageTerms,esc);
    cleanup=window.dataGuide.mount(main,id,termId,{icon,esc,btn,back,external,explain:s=>dataTerms.render(s),
      progress:()=>({ready:state.ready,again:state.again}),
      grade:(qid,mark)=>save(()=>{
        for(const bucket of ['ready','again'])state[bucket]=withItem(state[bucket],qid,bucket===mark);
      })
    });
  }
  else if(name==='hill-climbing'){
    const evals=lesson('evals');
    const explain=explainOn(evals,[window.hillClimbing.terms,'gradient descent top-k validation set test set prompt regression test overfitting']);
    window.hillClimbing.mount(main,{explain,lookup,back,btn,external,sources:evals.sources});
  }
  else if(name==='gpu'){
    const t=track('inference');
    const explain=explainOn(t,['token weights p95 latency'],t.list);
    cleanup=window.gpuGuide.mount(main,id,{icon,explain,lookup,external});
  }
  else if(name==='activations')cleanup=window.mountActivations(main,icon);
  else if(name==='llm')cleanup=window.mountLLM(main,icon);
  else if(name==='chatbot')cleanup=window.mountChatbot(main,icon);
  else if(name==='progress')progress();
  else if(name==='sources')sources();
  else if(name==='sprint')sprint();
  else home();
  $$('[data-figure]').forEach(c=>Sky.figure(c,Number(c.dataset.figure)));
  if(!still())main.animate?.([{opacity:.57,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'ease-out'});
  document.title=(name==='home'?'AI Engineering Fieldbook':$('h1',main)?.textContent+' · AI Fieldbook')+' · Virag Tripathi';
  main.focus({preventScroll:true});window.scrollTo(0,0)
}
$('.skip').onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView()};
window.addEventListener('hashchange',route);
route();
})();
