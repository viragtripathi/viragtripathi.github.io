// The diagram is a map of responsibilities. The experiments below use synthetic workloads.
(() => {
  'use strict';
  const stops = [
    {id:'chip', name:'GPU map', title:'Inside a GPU', lesson:'hardware',
      desc:'Follow a recipe question from the CPU to the GPU. Select any part to see its job.',
      tags:'H100 architecture CUDA tensor cores HBM PCIe NVLink streaming multiprocessor L2'},
    {id:'stream', name:'First token', title:'When will the answer appear?', lesson:'prefill-decode',
      desc:'Change the wait, then watch a recipe arrive one token at a time.',
      tags:'latency deadline timeline TTFT prefill decode streaming ITL'},
    {id:'memory', name:'Memory', title:'How many chats fit?', lesson:'kv-cache',
      desc:'Make the conversation longer and watch the GPU run out of room.',
      tags:'paged KV cache blocks weights quantization precision sharding parallelism'},
    {id:'batch', name:'Batching', title:'Why do short replies have to wait?', lesson:'batching',
      desc:'Compare two ways of sharing a GPU across four conversations.',
      tags:'continuous batching fixed throughput roofline bandwidth'},
    {id:'compare', name:'Compare', title:'Which GPU would you choose?', lesson:'quantization',
      desc:'Compare how seven GPUs read a prompt and write a reply. Try smaller weights.',
      tags:'comparison L4 A100 H100 H200 B200 B300 precision bandwidth peak FLOPS'},
    {id:'plan', name:'Sizing', title:'How many GPUs do we need?', lesson:'kv-cache',
      desc:'Try four workloads and find the first limit on each GPU. How much memory and speed does each chat need?',
      tags:'calculator context concurrency scale up out fleet sizing throughput capacity planning'},
    {id:'serve', name:'Routing', title:'Where should the next chat go?', lesson:'parallelism',
      desc:'Pick a server for the next request and see how waiting time changes the answer.',
      tags:'router serving load balancing prefix caching benchmarking regions queue deployment'},
    {id:'surge', name:'Dinner rush', title:'Four minutes until help arrives', lesson:'parallelism',
      desc:'Practice an autoscaling interview with a recipe app and a sudden 7× spike.',
      tags:'traffic burst scaling replicas overload queue admission control SLO capacity budget'},
    {id:'practice', name:'Practice', title:'Can you explain the trade-offs?', lesson:'prefill-decode',
      desc:'Answer 19 questions on timing, hardware and serving decisions. Review the reasoning behind each answer.',
      tags:'interview quiz questions troubleshooting calculations review'}
  ];
  const sources = [
    ['NVIDIA · H100 specifications', 'https://www.nvidia.com/en-us/data-center/h100/'],
    ['NVIDIA · Hopper architecture', 'https://developer.nvidia.com/blog/?p=45555'],
    ['NVIDIA · Inference metrics', 'https://docs.nvidia.com/nim/benchmarking/llm/metrics'],
    ['Hugging Face · How the KV cache works', 'https://huggingface.co/docs/transformers/en/cache_explanation'],
    ['Swapnil Tiwari · Inference Engineering course and labs', 'https://inferenceengineering.tech/']
  ];
  const parts = [
    ['host','CPU + RAM','Prepare the question',
      'You type “Any ideas for chickpeas?” The server’s CPU turns the message into numbers called token IDs and schedules the work. RAM holds data the CPU needs.',
      'Host memory','RAM','Runs the app','CPU'],
    ['pcie','PCIe','Send the numbers',
      'PCIe connects the host to the GPU. Once the model is loaded, the server can send a small list of token IDs for the question. The model can stay on the GPU between requests.',
      'Connection','PCIe Gen 5','On each request','Token IDs'],
    ['hbm','HBM3','Keep the model close',
      'High-bandwidth memory holds the model’s learned numbers, called weights. It also holds temporary workspace and the KV cache, the notes the model keeps about this conversation.',
      'Capacity','80 GB','Peak bandwidth','3.35 TB/s'],
    ['bus','Memory bus','Move the numbers',
      'The GPU needs to read the weights to write a reply. Even fast math units can sit idle waiting for those numbers. The bus carries data between memory and the chip.',
      'Read 16 GB once','≈ 4.78 ms¹','At peak','3.35 TB/s'],
    ['l2','L2 cache','Reuse a recent read',
      'This small, fast store on the chip can save a second trip to HBM when two workers need the same data. The hardware manages it. The serving software manages the separate KV cache for each chat.',
      'Shared L2','50 MB','Reuses','Recent data'],
    ['sm','Streaming multiprocessor','Divide up the work',
      'Think of a streaming multiprocessor (SM) as one team. Many teams work in parallel on different parts of the same problem. Each SM contains both kinds of core shown on the map.',
      'Teams on this GPU','132 SMs','Inside each SM','4 Tensor Cores'],
    ['tensor','Tensor Cores','Multiply grids of numbers',
      'Each token becomes a list of numbers. Tensor Cores multiply grids of these numbers by weights. Pick a result to see the row and column that made it.',
      'On this GPU','528 cores','Generation','4th'],
    ['cuda','CUDA Cores','Work on individual numbers',
      'These cores handle general arithmetic in parallel. For example, many workers can each add a different adjustment to a score at the same time.',
      'FP32 cores per SM','128','Across 132 SMs','16,896'],
    ['link','NVLink','Share a big model',
      'One large model can span several GPUs. They use links like NVLink to exchange partial results. If the model fits on one GPU, a single chat can skip this trip.',
      'Connects','GPU to GPU','Peak aggregate','900 GB/s']
  ];
  const number = n => n.toLocaleString('en-US');
  const button = (key, content='') => {
    const label = parts.find(p=>p[0]===key)[1];
    return `<button type="button" class="gpu-part gpu-${key}" data-part="${key}" aria-pressed="false">
      <b>${label}</b>${content}</button>`;
  };
  const coils = `<svg class="gpu-wires" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 4h29l8 8h83M0 12h23l4 4h93M0 20h120M0 28h21l4-4h95" fill="none" stroke="currentColor" opacity=".35"/>
    <path d="M0 4h29l8 8h83M0 20h120" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="8 112"/>
  </svg>`;
  const board = `<div class="gpu-board" role="group" aria-label="Select a part of the host or GPU">
    <div class="gpu-hostline">${button('host','<span>Host</span>')}${coils}${button('pcie')}${coils}</div>
    <div class="gpu-package">
      <div class="gpu-silk">NVIDIA H100 SXM <i></i></div>
      ${button('hbm','<span class="gpu-stacks"><span>Weights</span><span>Other</span><span>KV cache</span></span>')}
      ${button('bus')}
      ${button('l2')}
      <div class="gpu-sm-box">
        ${button('sm','<span>1 of 132</span>')}
        <div>${button('tensor')}${button('cuda')}</div>
      </div>
      ${button('link','<span>To other GPUs ↗</span>')}
    </div>
  </div>`;

  const weights = [[2,0],[1,3]];
  const scores = ([soft,crisp]) => weights[0].map((w,i)=>soft*w+crisp*weights[1][i]);
  const inputs = [[1,2],[3,4]];
  function tile() {
    return `<div class="gpu-product" role="group" aria-label="Choose a result to see which numbers get multiplied">
      ${[inputs.flat(),weights.flat(),inputs.flatMap(scores)].map((grid,g) =>
        `${['','×','='][g]}<div>${grid.map((v,i)=>g===2 ?
          `<button type="button" data-cell="${i}" aria-pressed="false">${v}</button>` : `<span>${v}</span>`).join('')}</div>`).join('')}
      </div><div class="gpu-formula" role="status"></div>`;
  }
  function prediction(root) {
    const input=root.querySelector('#gpu-soft');
    const output=root.querySelector('.gpu-scores');
    function predict() {
      const soft=slider(root,'soft',number);
      const [mash,roast]=scores([soft,2]);
      const answer=mash===roast?'Both words tie.':mash>roast?'“Mash” wins.':'“Roast” wins.';
      const bar=(name,score,i)=>`<div><span>${name}</span><div><i style="width:${score*10}%"></i></div><b>${score}</b>
        <small>${soft} × ${weights[0][i]} + 2 × ${weights[1][i]}</small></div>`;
      output.innerHTML=bar('Mash',mash,0)+bar('Roast',roast,1)+`<p>${answer}</p>`;
    }
    input.oninput=predict;
    predict();
  }

  function map(root, {explain,icon}) {
    root.innerHTML = `<div class="gpu-map-intro"><p class="gpu-lead">${stops[0].desc}</p>
        <button type="button" id="gpu-trace" class="wordlink">${icon('play',14,true)} Start at the CPU</button></div>
      <div class="gpu-stage">
        <div class="gpu-art">${board}</div>
        <div class="gpu-info">
          <div class="gpu-readout" aria-live="polite" aria-atomic="true"></div>
          <div class="gpu-part-nav">
            <button type="button" class="circle" aria-label="Previous component">${icon('back')}</button>
            <button type="button" class="btn" id="gpu-next-part"></button>
          </div>
        </div>
      </div>
      <p class="gpu-fine">This map groups parts by job. It shows one of the GPU’s 132 streaming multiprocessors (SMs) in detail.</p>
      <section class="gpu-prediction">
        <div><div class="eyebrow">Try one prediction</div>
          <h2>Mash or roast?</h2>
          <p>Our tiny model picks the first word of a chickpea recipe. The two inputs are how much you like soft and crispy foods. We keep crispy at 2. Move soft from 1 to 3.</p>
          ${range('soft','Preference for soft food',0,4,1,1)}
        </div>
        <div><div class="gpu-scores" role="status" aria-atomic="true"></div>
          <p class="small">Each word gets a score from one column in the Tensor Core example. We chose these numbers by hand. A language model learns weights from data and can choose among thousands of tokens.</p></div>
      </section>
      <details><summary>How fast are the Tensor Cores?</summary>
        <p>${explain('For dense matrix math, an H100 SXM can reach about 990 trillion operations per second with FP16 inputs and about 1,980 trillion with FP8. FP8 uses eight bits per number. These are theoretical peaks. The higher rates on the spec sheet assume a special pattern of zeros called structured sparsity.')}</p>
        <p>Reading the weights from memory can take longer than multiplying them. Use the speed comparison under Batching to try both limits.</p>
        <a href="#gpu/batch">Compare memory bandwidth and math speed →</a>
      </details>`;
    prediction(root);
    const buttons = [...root.querySelectorAll('[data-part]')];
    const readout = root.querySelector('.gpu-readout');
    let selected, tracing=false;
    const start = root.querySelector('#gpu-trace');
    function show(i) {
      selected = i;
      if(i===parts.length-1)tracing=false;
      start.innerHTML=tracing ? icon('arrow',15)+'Next · '+(i+1===5?'SM':parts[i+1][1]) : icon('play',14,true)+'Start at the CPU';
      const [key,name,title,copy,a,b,c,d] = parts[i];
      buttons.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.part===key)));
      readout.innerHTML = `<div class="eyebrow">${String(i+1).padStart(2,'0')} / 09 · ${name}</div>
        <h2>${title}</h2><p>${explain(copy)}</p>
        ${key==='tensor'?tile():''}
        ${key==='cuda'?'<div class="gpu-vector"><span>2 + 1 = 3</span><span>5 + 2 = 7</span><span>8 + 1 = 9</span></div>':''}
        <dl><div><dt>${a}</dt><dd>${b}</dd></div><div><dt>${c}</dt><dd>${d}</dd></div></dl>
        ${key==='bus'?'<small>¹ 16 GB ÷ 3,350 GB/s ≈ 4.78 ms before overhead.</small>':''}`;
      if(key==='tensor'){
        const grids = readout.querySelectorAll('.gpu-product > div');
        const choose = n => {
          const row = Math.floor(n/2), col = n%2;
          Array.from(grids[0].children).forEach((el,k)=>el.classList.toggle('picked',Math.floor(k/2)===row));
          Array.from(grids[1].children).forEach((el,k)=>el.classList.toggle('picked',k%2===col));
          Array.from(grids[2].children).forEach((el,k)=>el.setAttribute('aria-pressed',String(k===n)));
          readout.querySelector('.gpu-formula').textContent =
            `${inputs[row][0]} × ${weights[0][col]} + ${inputs[row][1]} × ${weights[1][col]} = ${grids[2].children[n].textContent}`;
        };
        Array.from(grids[2].children).forEach((el,k)=>el.onclick=()=>choose(k));
        choose(0);
      }
      root.querySelector('#gpu-next-part').innerHTML = `${i===parts.length-1?'Start at the CPU':parts[i+1][1]} ${icon('arrow')}`;
    }
    start.onclick=()=>{
      const i=tracing?selected+1:0;
      tracing=true;
      show(i);
    };
    buttons.forEach((el,i)=>el.onclick=()=>{tracing=false;show(i)});
    root.querySelector('.gpu-part-nav .circle').onclick = ()=>show((selected+parts.length-1)%parts.length);
    root.querySelector('#gpu-next-part').onclick = ()=>show((selected+1)%parts.length);
    show(6);
  }

  const range = (id, name, min, max, step, value) => `<div class="gpu-range">
    <label for="gpu-${id}">${name} <strong></strong></label>
    <input type="range" id="gpu-${id}" min="${min}" max="${max}" step="${step}" value="${value}">
  </div>`;
  function slider(root,id,format) {
    const input = root.querySelector('#gpu-'+id);
    const value = +input.value;
    const label = format(value);
    input.parentElement.querySelector('strong').textContent = label;
    input.setAttribute('aria-valuetext',label);
    return value;
  }
  function stream(root,{explain,icon}) {
    const words = 'Mash chickpeas with lemon and olive oil, then spread them on warm toast and top with herbs for a quick lunch at home today'.split(' ');
    root.innerHTML = `<p class="gpu-lead">One word stands for one token here. Real models can split a word into several tokens.</p>
      <div class="gpu-stage gpu-compare">
        <div class="gpu-controls">
          <h2>Recipe request</h2>
          ${range('wait','Time in line',0,2000,100,300)}
          ${range('read','Read the prompt',100,1500,100,500)}
          ${range('count','Reply length',1,words.length,1,13)}
          ${range('speed','Writing speed',4,40,2,10)}
          ${range('deadline','Time limit',100,10000,100,1500)}
          <button type="button" class="wordlink" data-reset>Reset example</button>
        </div>
        <div class="gpu-playback">
          <div class="gpu-chat">Any ideas for chickpeas?</div>
          <div class="gpu-reply"><span class="eyebrow">Recipe assistant</span><p></p></div>
          <div class="gpu-clockline"><b>0.00 s</b><button type="button" class="btn primary"></button></div>
          <div class="gpu-timebar" aria-hidden="true"><i></i><i></i><i></i><em></em></div>
          <div class="gpu-key"></div>
          <div class="gpu-result" role="status"></div>
          <div class="gpu-deadline" role="status"></div>
        </div>
      </div>
      <details><summary>What makes the first token late?</summary>
        <p>${explain('A long queue delays the start. A long prompt can also take more time to read. This reading stage, called prefill, produces the first token. Each decode step uses earlier tokens to write the next one.')}</p>
        <p>Try a one-token answer. Changing writing speed has no effect because there are no gaps left. This example leaves out network travel and uses even gaps between tokens.</p>
        <p>With a deadline, get the first token on screen sooner to leave more writing time. You can also write faster or ask for a shorter answer. Each green block represents a word that arrived on time.</p>
        <a href="#lab/token-timing">Measure two streams in Python →</a>
      </details>`;
    const find = s => root.querySelector(s);
    const play = find('.gpu-clockline button');
    const answer = find('.gpu-reply p');
    let frame, elapsed, first, duration, count, speed;
    const seconds = ms => (ms / 1000).toFixed(2)+' s';
    function paint(ms) {
      elapsed = Math.min(ms,duration);
      const n = elapsed===duration ? count : elapsed<first ? 0 : 1+Math.floor((elapsed-first)*speed/1000);
      answer.textContent = n ? words.slice(0,n).join(' ')+(n===count?'.':'') : elapsed<+find('#gpu-wait').value ? 'Waiting in line…' : 'Reading the question…';
      find('.gpu-clockline b').textContent=seconds(elapsed);
      find('.gpu-timebar em').style.left=100*elapsed/duration+'%';
    }
    function stop(){
      cancelAnimationFrame(frame);
      frame = null;
      play.innerHTML = icon('play',14,true)+(elapsed>=duration?'Replay':'Resume');
    }
    function update() {
      const wait = slider(root,'wait',seconds), read = slider(root,'read',seconds);
      count = slider(root,'count',v=>v+(v===1?' token':' tokens'));
      speed = slider(root,'speed',v=>v+' tokens/s');
      first = wait + read;
      duration = first + (count-1)*1000/speed;
      const deadline=slider(root,'deadline',seconds);
      const onTime=deadline<first?0:Math.min(count,1+Math.floor((deadline-first)*speed/1000));
      const dots=words.slice(0,count).map((_,i)=>`<i class="${i<onTime?'early':'late'}"></i>`).join('');
      find('.gpu-deadline').innerHTML=`<b>${onTime} of ${count} by ${seconds(deadline)}</b>
        <div aria-hidden="true">${dots}</div>
        ${onTime===0?'Still waiting for the first token.':onTime===count?'The whole answer fits.':'Try a shorter reply or a faster start.'}
        Including the initial wait, the full reply averages ${(count*1000/duration).toFixed(1)} tokens/s.`;
      const lengths=[wait,read,duration-first];
      Array.from(root.querySelectorAll('.gpu-timebar i')).forEach((el,i)=>el.style.width=100*lengths[i]/duration+'%');
      find('.gpu-key').innerHTML=['Queue','Prefill','Decode'].map((s,i)=>`<span>${s} <b>${seconds(lengths[i])}</b></span>`).join('');
      find('.gpu-result').innerHTML=`<strong>First token ${seconds(first)} · Last ${seconds(duration)}</strong>
        <span>${count===1?'The first token is the whole answer.':`After the first token, ${count-1} gap${count===2?'':'s'} at ${speed} tokens/s add ${seconds(duration-first)}.`}</span>`;
      paint(duration);
      stop();
      play.innerHTML=icon('play',14,true)+'Run request';
    }
    play.onclick=()=>{
      if(frame!=null){stop();return}
      if(elapsed>=duration)paint(0);
      const start = performance.now() - elapsed;
      play.innerHTML=icon('pause',14)+'Pause';
      function tick(now){
        paint(Math.max(0,now-start));
        if(elapsed<duration)frame=requestAnimationFrame(tick);
        else stop();
      }
      frame=requestAnimationFrame(tick);
    };
    Array.from(root.querySelectorAll('input')).forEach(el=>el.oninput=update);
    find('[data-reset]').onclick=()=>{
      Array.from(root.querySelectorAll('input')).forEach(el=>el.value=el.defaultValue);
      update();
    };
    update();
    document.addEventListener('motion',stop);
    return ()=>{cancelAnimationFrame(frame);document.removeEventListener('motion',stop)};
  }

  const choice = (id,title,options) => `<label class="gpu-choice">${title}
    <select id="gpu-${id}">${options.map(([val,name])=>`<option value="${val}">${name}</option>`).join('')}</select>
  </label>`;
  function pages(root) {
    const input=root.querySelector('#gpu-page-count');
    function fill() {
      const n=slider(root,'page-count',number);
      const blocks=Math.ceil(n/16), unused=blocks*16-n;
      root.querySelector('.gpu-blocks').innerHTML=Array.from({length:4},(_,row)=>
        `<div class="${row>=blocks?'unallocated':''}"><span>${row+1}</span>
        ${Array.from({length:16},(_,i)=>`<i class="${16*row+i<n?'used':''}"></i>`).join('')}</div>`).join('');
      root.querySelector('.gpu-block-summary').textContent=
        `${n===1?'1 token occupies':n+' tokens occupy'} ${blocks} ${blocks===1?'block':'blocks'} with ${unused} spare ${unused===1?'slot':'slots'}. Reserving all four up front would leave ${64-n} empty.`;
    }
    input.oninput=fill;
    fill();
  }
  function memory(root,{explain}) {
    root.innerHTML = `<p class="gpu-lead">${explain('One copy of the weights serves every chat. Each conversation needs its own KV cache to remember earlier tokens.')}</p>
      <div class="gpu-stage gpu-compare">
        <div class="gpu-controls">
          <div class="gpu-choices">
            ${choice('size','Model',[[8,'8B weights'],[70,'70B weights']])}
            ${choice('bits','Weight format',[[16,'FP16'],[8,'INT8'],[4,'INT4']])}
            ${choice('capacity','Per GPU',[[24,'24 GB'],[48,'48 GB'],[80,'80 GB']])}
            ${choice('devices','Split across',[[1,'1 GPU'],[2,'2 GPUs'],[4,'4 GPUs']])}
          </div>
          ${range('chats','Active chats',1,64,1,8)}
          ${range('tokens','Tokens per chat',1024,32768,1024,4096)}
          <div class="inline">
            <button type="button" class="wordlink" data-reset>Reset example</button>
            <button type="button" class="wordlink" data-big>Try a 70B model</button>
          </div>
        </div>
        <div class="gpu-memory">
          <div class="eyebrow">Device memory · GB</div>
          <h2></h2>
          <div class="gpu-pools" aria-hidden="true"></div>
          <dl class="gpu-legend"></dl>
          <div class="gpu-result" role="status" aria-atomic="true"></div>
        </div>
      </div>
      <section class="gpu-prediction">
        <div><div class="eyebrow">Zoom in · One chat</div>
          <h2>Why allocate in blocks?</h2>
          <p>Imagine a chat that could grow to 64 tokens. The server gives it 16 slots at a time. Try moving from 16 to 17. Free blocks can go to someone else.</p>
          ${range('page-count','Tokens so far',1,64,1,17)}
        </div>
        <div><div class="gpu-blocks" aria-hidden="true"></div>
          <p class="gpu-block-summary" role="status"></p>
          <p class="small">${explain('PagedAttention lets the GPU read these blocks in order even if they sit in different parts of memory.')}</p></div>
      </section>
      <details><summary>Where do the numbers come from?</summary>
        <p class="gpu-math"></p>
        <p>B means billion. We use decimal GB and reserve 3 GB on each GPU for the runtime and temporary work. Both example models have eight KV heads, each 128 numbers wide. Keys and values stay at 16 bits even when weights shrink.</p>
        <p>We split the weights and cache evenly across devices and assume no shared prompts. Real deployments need room for extra allocations, growing replies and quantization data. Check quality and speed on the actual hardware.</p>
        <a href="#lesson/quantization">What changes when we round the weights? →</a>
        <a href="#lab/cache-sizing">Try a 24 GiB example in Python →</a>
      </details>`;
    const find=s=>root.querySelector(s);
    const fields=['size','bits','capacity','devices','chats','tokens'].map(id=>find('#gpu-'+id));
    const fmt=gb=>gb.toFixed(2)+' GB';
    function update() {
      const [size,bits,cap,devices]=fields.map(el=>Number(el.value));
      const chats=slider(root,'chats',number), tokens=slider(root,'tokens',number);
      const layers=size===8?32:80;
      const perToken=2*layers*8*128*2;
      const weights=size*bits/8, reserved=devices*3, perChat=perToken*tokens/1e9;
      const cache=chats*perChat, demand=weights+reserved+cache, budget=cap*devices;
      const spare=budget-demand, maxChats=Math.max(0,Math.floor((budget-weights-reserved)/perChat));
      const pieces=[weights,reserved,cache,Math.max(0,spare)];
      const names=['Weights','Workspace','KV cache','Free'];
      // Keep the physical boundary visible when the requested allocation overflows.
      const scale=Math.max(demand,budget);
      const bars=pieces.map(n=>`<i style="width:${n/scale*100}%"></i>`).join('');
      find('.gpu-memory h2').textContent=`${fmt(demand)} of ${budget} GB`;
      find('.gpu-pools').innerHTML=Array.from({length:devices},(_,i)=>
        `<div><span>GPU ${i+1}</span><div class="gpu-pool">${bars}<em style="width:${Math.max(0,-spare)/scale*100}%"></em></div></div>`).join('');
      find('.gpu-legend').innerHTML=pieces.map((n,i)=>`<div><dt>${names[i]}</dt><dd>${fmt(n)}</dd></div>`).join('');
      const advice=spare<0 ?
        (weights+reserved>budget?'Even an empty server is too large. Try smaller weights or more GPUs.':
        'The striped area exceeds capacity. Try shorter chats or fewer of them.') :
        (tokens>16384?'Try halving the conversation length.':'Try doubling the conversation length.')+' The weights stay the same.';
      const result=find('.gpu-result');
      result.classList.toggle('over',spare<0);
      result.innerHTML=`<strong>${spare<0?'Over by '+fmt(-spare):fmt(spare)+' free'} · ${maxChats} chat${maxChats===1?'':'s'} fit${maxChats===1?'s':''}</strong>
        <span>Each chat uses ${fmt(perChat)} of cache. ${advice}</span>`;
      find('.gpu-math').textContent=`${size} billion weights × ${bits} bits ÷ 8 = ${weights} GB. One cached token uses 2 × ${layers} layers × 8 heads × 128 numbers × 2 bytes = ${number(perToken)} bytes. Multiply by ${number(tokens)} tokens and ${chats} chat${chats===1?'':'s'} for ${fmt(cache)}.`;
    }
    fields.forEach(input=>input.oninput=update);
    function preset(values){fields.forEach((el,i)=>el.value=values[i]);update()}
    const reset=()=>preset([8,16,24,1,8,4096]);
    find('[data-reset]').onclick=reset;
    find('[data-big]').onclick=()=>preset([70,16,80,1,8,4096]);
    pages(root);
    reset();
  }

  function mount(main,id,helpers) {
    const {icon,lookup,external}=helpers;
    const index=Math.max(0,stops.findIndex(s=>s.id===id));
    const current=stops[index], next=stops[index+1];
    main.innerHTML=`<div class="wrap gpu-guide">
      <div class="gpu-topline"><a class="eyebrowlink" href="#chapter/inference">${icon('back',15)} Inference &amp; hardware</a>${lookup}</div>
      <div class="gpu-toc" role="navigation" aria-label="GPU inference playground">
        ${stops.map((s,i)=>`<a href="#gpu/${s.id}" ${i===index?'aria-current="step"':''}><span>0${i+1}</span>${s.name}</a>`).join('')}
      </div>
      <h1>${current.title}</h1>
      <div class="gpu-content"></div>
      <div class="gpu-after">
        <a class="wordlink" href="#lesson/${current.lesson}">${icon('book',17)} Read the lesson</a>
        ${next?`<a class="btn primary" href="#gpu/${next.id}">Next · ${next.name} ${icon('arrow')}</a>`:
          `<a class="btn primary" href="#mock/fleet-cost">Practice a fleet interview ${icon('arrow')}</a>`}
      </div>
      <details class="gpu-sources"><summary>Sources and assumptions</summary>
        <p>These examples run locally. The map uses published H100 SXM specifications. Timing, capacity and traffic examples use separate teaching models. Benchmark a real workload before choosing hardware.</p>
        ${sources.map(external).join('')}
      </details>
    </div>`;
    const render={chip:map,stream,memory,batch:window.mountGpuBatch,compare:window.mountGpuCompare,
      plan:window.mountGpuPlan,serve:window.mountGpuServe,surge:window.mountGpuSurge,practice:window.mountGpuPractice};
    return render[current.id](main.querySelector('.gpu-content'),{...helpers,range,slider}) || (()=>{});
  }
  window.gpuGuide={mount,stops,sources};
})();
