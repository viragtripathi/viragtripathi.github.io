// Data systems is a practice track, separate from the narrated lesson sequence.
(() => {
  'use strict';
  const bank = [...window.dataSystems, ...window.dataSql, ...window.dataCloud];
  const groups = {systems:'Data systems',sql:'SQL essentials',postgres:'PostgreSQL',cloud:'Cloud design'};
  const tabs = [
    ['map','Cloud architecture','From checkout to an AI answer','Trace a $12.99 order through Google Cloud. Pause replication, retry a write or take a database zone offline.'],
    ['deploy','Deployment','Deploy the order service','Run the example locally, plan a staged release and rehearse what happens if the new version fails.'],
    ['questions',bank.length+' questions','Data systems interview','Choose a question. Explain it out loud, compare your reasoning and try the follow-up.'],
    ['round','Mock round','Rehearse a live interview','Practice six questions from discovery through recovery. Explain assumptions and use an example before you check the answer.']
  ];
  const path = item=>'data/questions/'+item.id;
  const lookup = id=>bank.find(q=>q.id===id);
  const label = n=>String(n).padStart(2,'0');
  const all = (root,selector)=>Array.from(root.querySelectorAll(selector));
  const tags = {
    map:'Cloud SQL PostgreSQL Google Cloud deployment replication change data capture CDC Datastream BigQuery orders warehouse AI assistant architecture system design diagram zone failover',
    deploy:'canary release Docker CI/CD backups rollback deployment runbook disaster recovery connections RPO RTO',
    questions:'data interview questions and answers SQL practice software solutions sales engineer SE database fundamentals',
    round:'30 45 minutes timed interview practice'
  };
  function index(add){
    for(const [id,,title,desc] of tabs)add('Data systems',title,desc,'data/'+id,tags[id]);
    for(const q of bank)add('Interview · '+groups[q.group],q.title,q.question,path(q),
      [q.answer,q.example,q.pitfall,q.follow,q.deeper,q.code].join(' '));
  }
  function mount(root,tab,slug,tools){
    const {back,esc,icon}=tools;
    const [active,,title,lead]=tabs.find(t=>t[0]===tab)||tabs[0];
    const heading=active==='map'?'From checkout to an <em>AI answer</em>':title;
    root.innerHTML=`<section class="wrap ds">
      <div class="ds-nav">${back('interviews','Interviews')}
        <nav aria-label="Data systems">${tabs.map(([id,name])=>`<a href="#data/${id}" ${id===active?'aria-current="page"':''}>${name}</a>`).join('')}</nav>
      </div>
      <div class="ds-intro"><div><h1>${heading}</h1><p>${lead}</p></div>
      ${active==='map'?`<a href="#data/questions/combine-rows" class="btn">Practice SQL ${icon('arrow',16)}</a>`:''}</div>
      <div id="ds-body"></div></section>`;
    const body=root.querySelector('#ds-body');
    if(active==='map')return window.dataArchitecture.map(body,tools);
    if(active==='deploy')return window.dataArchitecture.deploy(body,tools);
    if(active==='round')return round(body,tools);
    const current=lookup(slug)||bank[0];
    return questions(body,current,tools);
  }
  function solution(q,{esc,external,explain},practice=false){
    const block=s=>`<pre tabindex="0"><code>${esc(s)}</code></pre>`;
    const code=q.code?`<div class="ds-code-label">${q.group==='systems'?'Worked example':'PostgreSQL'}</div>${block(q.code)}`:'';
    return `<div class="ds-answer">
      <div class="ds-label">One way to answer</div><p class="ds-spoken">${explain(q.answer)}</p>
      <p><b>Example</b> ${explain(q.example)}</p>${code}
      ${q.extraCode?`<details><summary>PostgreSQL follow-up</summary>${block(q.extraCode)}</details>`:''}
      <p class="ds-pitfall"><b>Watch for this</b> ${explain(q.pitfall)}</p>
      <details><summary>${esc(q.follow)}</summary><p>${explain(q.deeper)}</p></details>
      <div class="ds-proof small">${external(q.source)}
      ${practice?'':q.group==='cloud'?'<a href="#data/deploy">Explore deployment →</a>':q.group==='systems'?'<a href="#data/map">See the cloud design →</a>':''}</div>
    </div>`;
  }
  function resultTable(columns,rows,esc){
    return `<div class="ds-scroll" tabindex="0" role="region" aria-label="Query results"><table><thead><tr>${columns.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v===null?'<i>NULL</i>':esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  const rowCount=n=>n+' row'+(n===1?'':'s');
  function playground(q,{esc,icon}){
    const sql=q.sqlite||q.code;
    return `<section class="ds-lab" aria-label="SQL playground">
      <div class="between inline"><h3>Try the query</h3><span class="ds-label">SQLite · in memory</span></div>
      <p class="small">${q.sqlite?'This version adapts the PostgreSQL answer for SQLite. ':''}Run one query at a time. Each run starts with fresh sample data in this browser.</p>
      <details><summary>Inspect the sample tables</summary><pre tabindex="0"><code>${esc(q.setup)}</code></pre></details>
      <textarea id="ds-sql" spellcheck="false" aria-label="Edit SQLite query" class="code" rows="${Math.min(13,Math.max(4,sql.split('\n').length+1))}">${esc(sql)}</textarea>
      <div class="inline"><button class="btn primary" id="ds-execute">${icon('play',15,true)} Run SQL</button><button class="chip" id="ds-restore">Load example</button></div>
      <p class="small" role="status" id="ds-status">Example result · ${rowCount(q.rows.length)}</p>
      <div id="ds-results">${resultTable(q.columns,q.rows,esc)}</div></section>`;
  }
  function bindLab(root,q,{esc}){
    const $=selector=>root.querySelector(selector);
    const launch=$('#ds-execute'),reset=$('#ds-restore'),sql=$('#ds-sql'),status=$('#ds-status'),output=$('#ds-results');
    let worker,timer;
    function stop(){
      clearTimeout(timer);
      worker?.terminate();worker=null;
      launch.disabled=false;
    }
    function fail(reason){
      stop();
      status.textContent=reason;
      output.textContent='';
    }
    function run(){
      if(launch.disabled)return;
      const text=sql.value.trim();
      if(!text)return fail('Write a SELECT query first.');
      const unavailable='Could not start SQLite. Open the HTTP preview in a modern browser. Reset to see the example result.';
      status.textContent='Running on a fresh copy…';launch.disabled=true;
      output.textContent='';
      try{
        worker=new Worker('data-worker.js');
        worker.onerror=()=>fail(unavailable);
        worker.onmessage=({data})=>{
          stop();
          if(data.error)return fail('SQLite · '+data.error);
          status.textContent=(data.truncated?'First 100 rows':rowCount(data.rows.length))+' · Your result';
          output.innerHTML=resultTable(data.columns,data.rows,esc);
        };
        timer=setTimeout(()=>fail('Query stopped after 8 seconds. Try smaller input or a LIMIT.'),8000);
        worker.postMessage({setup:q.setup,sql:text});
      }catch{fail(unavailable)}
    }
    launch.onclick=run;
    sql.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();run()}};
    sql.oninput=()=>{stop();status.textContent='Edited · Run to refresh the result.';output.textContent=''};
    reset.onclick=()=>{
      stop();sql.value=q.sqlite||q.code;
      status.textContent='Example result · '+rowCount(q.rows.length);
      output.innerHTML=resultTable(q.columns,q.rows,esc);
    };
    return {stop,load(text){
      sql.value=text;
      sql.focus({preventScroll:true});
      sql.scrollIntoView({block:'center'});
      run();
    }};
  }
  const filter={group:'all',text:''};
  function questions(root,q,tools){
    const {esc,icon,progress,grade}=tools;
    const pos=bank.indexOf(q);
    const $=s=>root.querySelector(s);
    const options=[['all','All topics'],...Object.entries(groups),['again','Review again']];
    const inGroup=b=>filter.group==='all'||(filter.group==='again'?progress().again.includes(b.id):b.group===filter.group);
    const contains=b=>[b.title,b.question,b.answer,b.example,b.code,b.pitfall,b.follow,b.deeper].join(' ').toLowerCase().includes(filter.text.toLowerCase().trim());
    if(!inGroup(q)||!contains(q)){filter.text='';filter.group='all'}
    root.innerHTML=`<div class="ds-grid">
      <aside class="ds-browser">
        <div class="ds-tally"></div>
        <div class="ds-controls"><input aria-label="Filter interview questions" type="search" placeholder="Search all questions…" value="${esc(filter.text)}">
        <select aria-label="Question topic">${options.map(([k,v])=>`<option value="${k}" ${k===filter.group?'selected':''}>${v}</option>`).join('')}</select></div>
        <div class="ds-list" aria-label="Questions"></div>
      </aside>
      <article class="ds-question"><div class="ds-pager"><span class="ds-label">${esc(groups[q.group])} · ${label(pos+1)} / ${bank.length}</span>
        <div class="inline"><a aria-label="Previous question" class="circle" id="ds-prev">${icon('back')}</a><a aria-label="Next question" class="circle" id="ds-next">${icon('arrow')}</a></div></div>
        <h2>${esc(q.question)}</h2>
        <div class="inline"><button class="btn primary" id="ds-reveal" aria-controls="ds-model" aria-expanded="false">Show answer ${icon('arrow',16)}</button>
          ${q.setup?'<button class="btn" id="ds-attempt">Write your SQL first</button>':''}</div>
        <div id="ds-model" hidden>${solution(q,tools)}</div>
        ${q.setup?`<div id="ds-editor" hidden>${playground(q,tools)}</div>`:''}
        <div class="ds-rating" hidden><span class="small">Could you explain it?</span><div class="inline">
          <button class="chip" data-rate="again">Review again</button><button class="chip" data-rate="ready">Got it ${icon('check',16)}</button>
          <a class="btn" id="ds-forward">Next ${icon('arrow',16)}</a></div></div>
        <p id="ds-note" role="status" class="small"></p>
      </article>
    </div>`;
    const list=$('.ds-list');
    function render(){
      const {ready,again}=progress(),items=bank.filter(b=>inGroup(b)&&contains(b));
      $('.ds-tally').innerHTML=`<b>${ready.length} / ${bank.length} ready</b> <span>${again.length} to review</span>`;
      list.innerHTML=items.map(b=>`<a href="#${path(b)}" ${q===b?'aria-current="page"':''}><span>${label(bank.indexOf(b)+1)}</span>${esc(b.title)}${ready.includes(b.id)?'<i aria-label="Ready">✓</i>':again.includes(b.id)?'<i aria-label="Review again">↺</i>':''}</a>`).join('')||'<p class="small">No matching questions. Try all topics or clear your search.</p>';
      const selected=list.querySelector('[aria-current]');
      list.scrollTop=selected?selected.offsetTop-list.clientHeight/2+selected.offsetHeight/2:0;
      const next=items.find(b=>bank.indexOf(b)>pos)||items[0];
      const previous=items.filter(b=>bank.indexOf(b)<pos).pop()||items[items.length-1];
      for(const [el,dest] of [[$('#ds-next'),next],[$('#ds-prev'),previous],[$('#ds-forward'),next]]){
        el.hidden=!dest||dest===q;
        if(dest)el.href='#'+path(dest);
      }
      for(const btn of all(root,'[data-rate]'))btn.setAttribute('aria-pressed',String(progress()[btn.dataset.rate].includes(q.id)));
    }
    $('.ds-controls input').oninput=e=>{filter.text=e.target.value;render()};
    $('.ds-controls select').onchange=e=>{filter.group=e.target.value;render()};
    const lab=q.setup?bindLab(root,q,tools):null;
    let ownAttempt=false;
    if(lab)$('#ds-attempt').onclick=()=>{
      ownAttempt=true;
      $('#ds-attempt').hidden=true;
      $('#ds-editor').hidden=false;
      $('.ds-lab details').open=true;
      $('#ds-sql').value='';
      $('#ds-sql').placeholder='SELECT …';
      $('#ds-results').textContent='';
      $('#ds-status').textContent='Try a query or load the example when you are ready.';
      $('#ds-sql').focus();
    };
    window.showDataExample(root,q,lab?.load);
    $('#ds-reveal').onclick=e=>{
      const model=$('#ds-model');
      model.hidden=!model.hidden;
      $('.ds-rating').hidden=model.hidden;
      if(lab){
        $('#ds-editor').hidden=model.hidden&&!ownAttempt;
        $('#ds-attempt').hidden=!model.hidden||ownAttempt;
      }
      e.currentTarget.textContent=model.hidden?'Show answer':'Hide answer';
      e.currentTarget.setAttribute('aria-expanded',String(!model.hidden));
    };
    for(const button of all(root,'[data-rate]'))button.onclick=()=>{
      grade(q.id,button.dataset.rate);
      render();
      $('#ds-note').textContent=button.dataset.rate==='ready'?'Marked ready.':'Added to Review again.';
    };
    render();
    return lab?.stop || (()=>{});
  }

  function round(root,tools){
    const {esc,icon,grade,progress}=tools;
    const $=s=>root.querySelector(s);
    let items,minutes=30,at,remaining,started,timer,results;
    const mix=source=>{
      const result=[...source];
      for(let i=result.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [result[i],result[j]]=[result[j],result[i]];
      }
      return result;
    };
    function pick(){
      // Start with a business question and end by defending a cloud design.
      const take=(from,n)=>mix(from).sort((a,b)=>Number(progress().again.includes(b.id))-Number(progress().again.includes(a.id))).slice(0,n);
      return [...take(bank.slice(0,4),1),...take(bank.slice(4,18),1),
        ...take(bank.filter(q=>q.group==='sql'),1),...take(bank.filter(q=>q.group==='postgres'),2),
        ...take(window.dataCloud,1)];
    }
    function setup(){
      root.innerHTML=`<div class="ds-start">
        <section><span class="ds-label">What to expect</span><h2>Talk through the trade-offs</h2>
        <p>Each round draws a fresh mix, giving priority to questions you marked for review. Set aside the last minute of each answer for the follow-up.</p>
        <ol>${['Clarify the workload','Explain a systems decision','Write a SQL query','Solve two PostgreSQL problems','Defend a cloud design'].map((t,i)=>`<li>${t}<b>${[1,1,1,2,1][i]}<span> / 6</span></b></li>`).join('')}</ol>
        </section><div><span class="ds-label">Your time budget</span>
        <div class="ds-clock" id="ds-duration">30:00</div><div class="inline">${[30,45].map(n=>`<button class="chip" aria-pressed="${n===minutes}" data-length="${n}">${n} min</button>`).join('')}</div>
        <p class="small">Your notes stay in this tab and disappear when you advance. Only self-ratings count toward your progress.</p>
        <button class="btn primary" id="ds-start">Start the clock ${icon('arrow',16)}</button></div></div>`;
      const lengths=all(root,'[data-length]');
      $('#ds-duration').textContent=minutes+':00';
      lengths.forEach(b=>b.onclick=()=>{
        minutes=Number(b.dataset.length);
        lengths.forEach(c=>c.setAttribute('aria-pressed',String(c===b)));
        $('#ds-duration').textContent=minutes+':00';
      });
      $('#ds-start').onclick=()=>{
        items=pick();results=[];at=0;remaining=minutes*60000;started=Date.now();
        task();timer=setInterval(tick,300);
      };
    }
    function left(){return Math.max(0,remaining-(started?Date.now()-started:0))}
    function tick(){
      const t=Math.ceil(left()/1000);
      $('#ds-time').textContent=label(Math.floor(t/60))+':'+label(t%60);
      const pause=$('#ds-pause');
      pause.disabled=!t;
      pause.textContent=!t?'Time’s up':started?'Pause':'Resume';
      if(!t){clearInterval(timer);$('#ds-expired').textContent='Time is up. Finish the round at your own pace.'}
    }
    function focusHeading(){
      const title=$('h2');
      title.focus({preventScroll:true});
      root.scrollIntoView({block:'start'});
    }
    function task(){
      const q=items[at];
      root.innerHTML=`<div class="ds-trial">
        <div class="ds-pager"><span class="ds-label">${at+1} of 6 · ${esc(groups[q.group])}</span>
        <div class="inline"><span id="ds-time" role="timer"></span><button id="ds-pause" class="chip"></button></div></div>
        <p class="small" role="status" id="ds-expired"></p>
        <h2 tabindex="-1">${esc(q.question)}</h2>
        ${q.setup?`<details><summary>Sample tables</summary><pre tabindex="0">${esc(q.setup)}</pre></details>`:''}
        <label for="ds-notes" class="small">Your answer or SQL · optional</label>
        <textarea id="ds-notes" rows="5" placeholder="What would you ask first?"></textarea>
        <button class="btn primary" id="ds-compare">Reveal answer and follow-up</button>
        <div id="ds-feedback" hidden>${solution(q,tools,true)}
          <p>Did you explain the decision, work through an example and name a failure mode?</p>
          <div class="inline"><button class="btn" data-grade="again">Review again</button><button class="btn primary" data-grade="ready">Got it ${icon('arrow',16)}</button></div>
        </div></div>`;
      tick();focusHeading();
      $('#ds-pause').onclick=()=>{
        if(started){remaining=left();started=0}else started=Date.now();
        tick();
      };
      $('#ds-compare').onclick=e=>{
        e.currentTarget.hidden=true;
        $('#ds-feedback').hidden=false;
        $('#ds-feedback summary').focus({preventScroll:true});
        $('#ds-feedback').scrollIntoView({block:'nearest'});
      };
      for(const b of all(root,'[data-grade]'))b.onclick=()=>{
        results.push(b.dataset.grade);grade(q.id,b.dataset.grade);
        if(++at<items.length)return task();
        clearInterval(timer);
        root.innerHTML=`<section class="ds-trial"><div class="ds-label">Round complete</div>
          <h2 tabindex="-1">${results.filter(r=>r==='ready').length} of 6 marked ready</h2>
          <p>Reopen a question to study the example and try the follow-up.</p>
          <div class="ds-list">${items.map((item,i)=>`<a href="#${path(item)}"><span>${label(i+1)}</span>${esc(item.title)}<b>${results[i]==='ready'?'Ready':'Review'}</b></a>`).join('')}</div>
          <button id="ds-repeat" class="btn primary">Another round</button></section>`;
        $('#ds-repeat').onclick=()=>{setup();root.scrollIntoView({block:'start'})};
        focusHeading();
      };
    }
    setup();
    return ()=>clearInterval(timer);
  }
  window.dataGuide={bank,index,mount};
})();
