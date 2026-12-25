// Illustrative flight records, scores and prediction choices. Nothing leaves this page.
(() => {
  'use strict';
  const talk='https://www.youtube.com/watch?v=zjkBMFhNj_g';
  window.llmTalk=talk;
  const paths={
    plane:'M22 12 14 7V3a2 2 0 0 0-4 0v4l-8 5v2l8-2v6l-3 2v2l5-1 5 1v-2l-3-2v-6l8 2Z',
    file:'M4 2h10l6 6v14H4ZM14 2v6h6M8 12h8M8 16h7',
    code:'m7 6-6 6 6 6m10-12 6 6-6 6m-3-15-4 18',
    chip:'M5 5h14v14H5ZM9 9h6v6H9ZM9 5V2m6 3V2m4 7h3m-3 6h3M9 19v3m6-3v3M5 9H2m3 6H2',
    clock:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20Zm0 4v6l4 2',
    screen:'M2 4h20v13H2ZM7 21h10m-5-4v4M6 8h4m4 0h4M6 12h4m4 0h4',
    guard:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6',
    picture:'M2 4h20v16H2ZM3 17l6-6 5 5 3-3 5 5M16 8a1 1 0 1 1 0 2 1 1 0 1 1 0-2'
  };
  const glyph=(id,size=26)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
  const prompt='Which gate for Flight 42?';
  const badge=(icon,label)=>`<div class="llm-label">${glyph(icon,18)}${label}</div>`;
  const flow=`<span class="llm-flow" aria-hidden="true"></span>`;
  const grid=`<span class="llm-matrix" aria-hidden="true">${Array.from({length:48},(_,i)=>
    `<i style="opacity:${.15+((i*7+i*i*3)%23)/28}"></i>`).join('')}</span>`;
  const line=(from,to)=>`<div class="llm-flight"><b>${from}</b><span>${glyph('plane',24)}</span><b>${to}</b></div>`;

  // The diagram nodes are buttons. Keep them in place as readers switch views.
  function highlight(view,action){
    for(const b of view.querySelectorAll('button[data-act]')){
      const selected=b.getAttribute('data-act')===action;
      b.classList.toggle('lit',selected);
      b.setAttribute('aria-pressed',String(selected));
    }
  }
  function model(view,m){
    if(!view.querySelector('.llm-files'))view.innerHTML=`<div class="llm-figure"><div class="llm-ticket">
        ${badge('plane','Flight 42 · Today')}
        ${line('TPA','JFK')}
        <p>${prompt}</p>
      </div>
      <div class="llm-connect" aria-hidden="true"></div>
      <div class="llm-files">
        <button type="button" data-act="part=weights">${grid}<b>Weights</b></button>
        <button type="button" data-act="part=code">${glyph('code',35)}<b>Run code</b></button>
      </div>
      <p class="llm-note"></p></div>`;
    highlight(view,'part='+m.part);
    view.querySelector('.llm-note').textContent=m.part==='weights'
      ? 'Learned numbers help the model associate “gate” with airports and flights. Select Run code to see how they’re used.'
      : 'Software converts your question to numbers and uses the weights to score possible continuations.';
  }

  function training(m){
    const bytes=m.bits/8, gb=m.size*bytes;
    return `${badge('file','Pretraining · A simplified example')}
      <div class="llm-train">
        <div>${glyph('file',34)}<b>~10 TB</b><small>Training text</small></div>
        ${flow}<div>${glyph('chip',38)}<b>Practice</b><small>Adjust weights</small></div>
        ${flow}<div>${grid}<b>${gb} GB</b><small>Weights</small></div>
      </div>
      <div class="llm-box">
        <div class="llm-overline">Space for weights alone</div>
        <div class="llm-measure">${m.size} billion × ${bytes} ${bytes===1?'byte':'bytes'} = <b>${gb} GB</b></div>
        <div class="llm-meter"><i style="width:${100*gb/140}%"></i></div>
      </div>
      <p class="llm-note">70B means 70 billion parameters. Each takes 2 bytes at 16 bits or 1 byte at 8 bits. Fewer bits can change answer quality.</p>`;
  }
  const predictions=[
    [['boards',62],['leaves',24],['is',14]],
    [['at',80],['soon',11],['today',9]],
    [['gate',73],['noon',19],['the',8]],
    [['B6',52],['C2',37],['A1',11]]
  ];
  function predict(m){
    const finished=m.token===predictions.length;
    const options=predictions[Math.min(m.token,predictions.length-1)];
    const words=predictions.slice(0,m.token).map((row,i)=>i===3?row[m.ending][0]:row[0][0]);
    return `${badge('code',finished?'Generated text · Unverified':'Next token probabilities')}
      <div class="llm-tokens">Flight 42 ${words.map(w=>`<b>${w}</b>`).join(' ')}${finished?'.':'<i></i>'}</div>
      <div class="llm-options">${options.map(([label,value],i)=>`<div class="${i===(finished?m.ending:0)?'lit':''}">
        <span>${label}</span><div class="llm-meter"><i style="width:${value}%"></i></div><b>${value}%</b></div>`).join('')}</div>
      <p class="llm-note">${finished?'Both B6 and C2 sound plausible. No schedule has been checked.':'One word or gate code stands for one token. Each choice changes the next set of scores.'}</p>`;
  }

  function assistant(m){
    const stages=[
      ['Base model','Flight 43 departs at noon. Flight 44 departs at…','It continued a pattern. It missed the question.'],
      ['After examples','I can help with Flight 42. Let me check the departure board.','Examples pair questions with helpful answers. The model learns to respond as an assistant.'],
      ['Human feedback','I can’t confirm the gate without a current departure board.','A reviewer prefers this answer to an invented gate. Many comparisons can guide further training.']
    ];
    const [title,reply,why]=stages[m.stage];
    return `${badge('plane','Same question · Different training')}
      <div class="llm-chat"><p>${prompt}</p><div><span class="llm-overline">${title}</span><p>${reply}</p></div></div>
      <p class="llm-note">${why}</p>`;
  }

  // A qualitative power-law curve with an arbitrary floor. Units are illustrative.
  function scale(m){
    const loss=n=>.5+1.5*Math.pow(2,-n*.4);
    const x=n=>36+n*68, y=n=>18+(2-loss(n))*110;
    const coords=Array.from({length:101},(_,i)=>`${x(i/20)},${y(i/20)}`).join(' ');
    const n=m.power;
    return `${badge('chip','Illustrative scaling law')}
      <div class="llm-focus"><div><span>Training compute</span><b>${2**n}×</b></div><div><span>Prediction loss</span><b>${loss(n).toFixed(2)}</b></div></div>
      <svg class="llm-curve" viewBox="0 0 412 196" role="img" aria-label="At ${2**n} times the compute, illustrative loss is ${loss(n).toFixed(2)}. Each tick doubles the compute.">
        <path d="M36 18H376M36 73H376M36 128H376M36 163H376" fill="none" stroke="var(--edge)"/>
        <polyline points="${coords}" stroke="var(--green)" stroke-width="3" fill="none"/>
        <path d="M${x(n)} ${y(n)}V163" stroke="var(--gold)" stroke-dasharray="4 4"/>
        ${Array.from({length:6},(_,i)=>`<circle cx="${x(i)}" cy="${y(i)}" r="${i===n?8:4}" fill="${i===n?'var(--gold)':'var(--green)'}"/>
          <text x="${x(i)}" y="187" text-anchor="middle" fill="${i===n?'var(--gold)':'var(--muted)'}">${2**i}×</text>`).join('')}
      </svg>
      <p class="llm-note">Lower loss means the model is less surprised by the next token on average. This curve uses made-up units.</p>`;
  }

  function tools(m){
    const stale=m.seen && m.seen!==m.board;
    const time=gate=>gate==='B6'?'10:00':'10:05';
    return `${badge('screen','Simulated departures · '+time(m.board))}
      <div class="llm-board">
        <div><small>Flight</small>42</div><div><small>To</small>JFK</div><div><small>Gate</small><b>${m.board}</b></div>
      </div>
      <div class="llm-evidence">
        <div class="llm-overline">${m.seen?'Last lookup · '+time(m.seen):'No lookup yet'}</div>
        <p>${m.seen?`Flight 42 boards at gate <b>${m.seen}</b>.`:'I need the current departure board.'}</p>
      </div>
      <p class="llm-note">${stale?'The board changed. The earlier reply is now stale.':m.seen?'The reply matches the last check. The weights stayed fixed.':'The assistant has your question. The board is outside its context.'}</p>`;
  }

  const resources=[
    ['picture','Pass','Read a photo','Your pass shows B6 at 09:15. An image gives the model a clue, but it may be old.'],
    ['screen','Schedule','Check the schedule','The airline reports C2 at 10:05. This newer result can replace the earlier gate in the answer.'],
    ['clock','Calculator','Work out the wait','Boarding at 10:30 minus the current time of 10:05 gives 25 minutes. The app returns the calculation.']
  ];
  function system(view,m){
    const [, ,title,copy]=resources[m.resource];
    if(!view.querySelector('.llm-network'))view.innerHTML=`<div class="llm-figure">${badge('chip','The LLM as an operating system')}
      <div class="llm-network">
        <div class="llm-hub">${glyph('chip')} Model + context</div>
        <svg aria-hidden="true" viewBox="0 0 300 45" preserveAspectRatio="none">
          ${[50,150,250].map(x=>`<path d="M150 0V8Q150 22 ${x} 22V45"/>`).join('')}
        </svg>
        <div class="llm-nodes">${resources.map(([icon,label],i)=>`<button type="button" data-act="resource=${i}">${glyph(icon)}${label}</button>`).join('')}</div>
      </div>
      <div class="llm-box"><b></b><p></p></div></div>`;
    highlight(view,'resource='+m.resource);
    Array.from(view.querySelectorAll('.llm-network>svg path')).forEach((p,i)=>p.setAttribute('class',i===m.resource?'lit':''));
    view.querySelector('.llm-box b').textContent=title;
    view.querySelector('.llm-box p').textContent=copy;
  }
  const risks=[
    ['Jailbreak','User message','Someone tries to get the assistant to bypass a rule and change a ticket.','Check the traveler’s permission independently before allowing changes.'],
    ['Prompt injection','Retrieved page','An airport page contains hidden text trying to redirect the assistant’s task.','Treat page text as evidence. Give the lookup tool read-only access.'],
    ['Data poisoning','Training material','Someone deliberately adds false airline policies to the training examples.','Track where examples came from and test against trusted policies.']
  ];
  function safety(m){
    const [risk,source,example,guard]=risks[m.risk];
    return `${badge('guard','Protect the trip')}
      <div class="llm-risk">
        <div class="llm-overline">${source}</div>
        <b>${risk}</b><p>${example}</p>
      </div>
      <div class="llm-barrier">${glyph('guard',32)}<span>Safeguard</span></div>
      <p class="llm-defense">${guard}</p>`;
  }

  const initial=()=>({part:'weights',size:70,bits:16,token:0,ending:0,stage:0,power:0,board:'B6',seen:null,resource:0,risk:1});
  function update(m,action){
    switch(action){
      case 'advance': m.token=(m.token+1)%(predictions.length+1); m.ending=0; break;
      case 'alternative': m.token=predictions.length; m.ending=1-m.ending; break;
      case 'lookup': m.seen=m.board; break;
      case 'move': m.board='C2'; break;
      case 'reset': m.seen=null; m.board='B6'; break;
      default: {
        const [prop,value]=action.split('=');
        m[prop]=prop==='part'?value:Number(value);
      }
    }
  }

  // Preserve the focused control when a diagram changes.
  function exercise(root,key,m){
    const view=root.querySelector('.figure-content'), actions=root.querySelector('.figure-actions');
    if(key==='llm-model')return model(view,m);
    if(key==='llm-system')return system(view,m);
    const choices=(prop,options)=>options.map(([val,title])=>[prop+'='+val,title,m[prop]===val]);
    const pages={
      'llm-training':[training,[...choices('size',[[7,'7B'],[70,'70B']]),...choices('bits',[[16,'16 bits'],[8,'8 bits']])]],
      'llm-predict':[predict,[['advance',m.token===3?'Try B6':m.token<4?'Next token':'Start over'],['alternative',m.ending?'Try B6':'Try C2']]],
      'llm-assistant':[assistant,choices('stage',[[0,'Base model'],[1,'Examples'],[2,'Feedback']])],
      'llm-scale':[scale,[]],
      'llm-tools':[tools,[['lookup',m.seen?'Check again':'Look up gate'],['move','Move flight'],['reset','Reset']]],
      'llm-safety':[safety,choices('risk',[[0,'Message'],[1,'Web page'],[2,'Training data']])]
    };
    const [render,buttons]=pages[key];
    view.innerHTML=`<div class="llm-figure">${render(m)}</div>`;
    if(key==='llm-scale'){
      if(!actions.firstChild)actions.innerHTML=`<label class="weight-control">Compute <input type="range" name="power" min="0" max="5" step="1"><output></output></label>`;
      const slider=actions.querySelector('input');
      slider.value=m.power;
      slider.setAttribute('aria-valuetext',(2**m.power)+' times');
      actions.querySelector('output').textContent=(2**m.power)+'×';
      return;
    }
    for(const [action,label,pressed] of buttons){
      let b=actions.querySelector(`[data-act="${action}"]`);
      if(!b){
        b=document.createElement('button');
        b.setAttribute('type','button');
        b.setAttribute('data-act',action);
        b.className='chip';
        actions.appendChild(b);
      }
      b.textContent=label;
      if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
      if(action==='alternative')b.disabled=m.token<3;
      if(action==='move'){
        if(m.board==='C2' && document.activeElement===b)actions.querySelector('[data-act="lookup"]').focus();
        b.disabled=!m.seen || m.board==='C2';
      }
    }
  }

  window.mountLLM=(root,icon)=>window.mountVisualGuide(root,icon,{
    title:'What is an <em>LLM?</em>',style:'llm-guide',label:'A large language model explained with a flight to New York',
    scenes:window.llmScenes,exercise,initial,update,controlsFirst:true,
    input(m,slider){m.power=Number(slider.value)},
    demos:{
      'llm-model':['part=code','part=weights'],
      'llm-training':['size=7','bits=8','size=70','bits=16'],
      'llm-predict':['advance','advance','advance','advance','alternative'],
      'llm-assistant':['stage=1','stage=2'],
      'llm-scale':[1,2,3,4,5].map(i=>'power='+i),
      'llm-tools':['lookup','move','lookup'],
      'llm-system':['resource=1','resource=2'],
      'llm-safety':['risk=0','risk=2','risk=1']
    },
    reference:s=>`<a class="wordlink llm-reference" href="${talk}&amp;t=${s.at}s" target="_blank" rel="noopener noreferrer">Karpathy · ${Math.floor(s.at/60)}:${String(s.at%60).padStart(2,'0')} ${icon('up',16)}</a>`,
    after:`<p>Inspired by Andrej Karpathy’s <a href="${talk}" target="_blank" rel="noopener noreferrer">Intro to Large Language Models</a>. Flight 42, the scores and the schedule are teaching examples.</p>
      <a class="wordlink" href="#chatbot">See the math behind a chatbot ${icon('arrow',16)}</a>`,
    details:`<details class="film-sources"><summary>Quick check · The gate just changed. Should we retrain?</summary>
      <p>Check the airline’s schedule again. New information changes the context available for this reply. Training changes the model’s weights, which takes longer and can’t keep a timetable current.</p>
      <p>For a different problem, such as missing the booking reference in most replies, try a clearer instruction and examples. Test the results on other flights before deciding whether to fine-tune.</p>
      <a href="#lesson/model-training">Compare context and training →</a>
      <a href="#lesson/tokens-and-embeddings">See how the tokenizer breaks up text →</a>
      <a href="#gpu">Explore the GPU that runs the model →</a>
    </details>`,
    sources:`<li><a href="${talk}">Andrej Karpathy · Intro to Large Language Models (2023)</a></li>
      <li><a href="https://www.facebook.com/reel/1806128657028933/">Visual inspiration · Hyperautomation Labs on Facebook</a></li>
      <li><a href="https://github.com/karpathy/llama2.c">Karpathy · Running a language model in C</a></li>
      <li><a href="https://arxiv.org/abs/2203.02155">Ouyang et al. · Learning from human feedback</a></li>
      <li><a href="https://arxiv.org/abs/2001.08361">Kaplan et al. · Scaling laws</a></li>
      <li><a href="https://arxiv.org/abs/2203.15556">Hoffmann et al. · Balancing model size and training data</a></li>
      <li><a href="https://genai.owasp.org/llm-top-10/">OWASP · Risks in generative AI applications</a></li>`
  });
})();
