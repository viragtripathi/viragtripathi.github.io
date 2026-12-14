// Interactive companion to the Fieldbook. Values are illustrative, not model internals.
(() => {
  'use strict';
  const scenes = window.chatbotScenes;
  const fmt = n => String(+n.toFixed(2)).replace('-', '−');
  const wordRows = [['At', 7, [.2,.4,-.3]], ['night', 35, [.8,-.2,.7]],
    ['the', 12, [-.3,.5,.1]], ['sky', 9, [.6,.1,.9]], ['is', 18, [.5,.2,-.7]]];
  const pad = n => String(n).padStart(2,'0');
  const text = (x,y,value,size=24,color='var(--ink)') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}">${value}</text>`;
  const tag = (x,y,value) => text(x,y,value,20,'var(--muted)');
  const gold = 'var(--gold)', mint = 'var(--green)';
  function orb(x,y,r,value,tint='amber') {
    const color = tint === 'amber' ? gold : mint;
    return `<g transform="translate(${x} ${y})">
      <circle r="${r*1.7}" fill="url(#${tint}-aura)"/>
      <circle r="${r+6}" fill="none" stroke="${color}" opacity=".3" stroke-dasharray="1.5 5"/>
      <circle r="${r}" fill="url(#${tint}-glass)" stroke="${color}" stroke-width="1.5"/>
      ${text(0,r*.25,value,Math.min(41,r*.88,r*2.85/String(value).length),color)}</g>`;
  }
  function wire(x,y,X,Y,delay=0,width=1.8,color=gold) {
    const d = `M${x},${y} C${(x+X)/2},${y} ${(x+X)/2},${Y} ${X},${Y}`;
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity=".46"/>
      <path class="signal" d="${d}" fill="none" pathLength="100" stroke="${color}" stroke-linecap="round"
        stroke-width="${width+1.5}" stroke-dasharray="3 97" style="animation-delay:${delay}s"/>`;
  }
  function chart(description, content) {
    return `<svg class="math-figure" role="img" aria-label="${description}" viewBox="0 0 560 304">
      <defs>${['amber','mint'].map((id,i)=>`<radialGradient id="${id}-glass" cx=".33" cy=".19" r=".88">
        <stop stop-color="${i?mint:gold}" stop-opacity=".34"/><stop offset="1" stop-color="var(--orb)"/></radialGradient>
        <radialGradient id="${id}-aura"><stop stop-color="${i?mint:gold}" stop-opacity=".26"/><stop offset="1" stop-color="${i?mint:gold}" stop-opacity="0"/></radialGradient>`).join('')}</defs>
      ${content}</svg>`;
  }
  function sum() {
    const rings = [88,100,112].map((r,i)=>`<ellipse cx="446" cy="151" rx="${r}" ry="${r*.52}" transform="rotate(${-28+i*56} 446 151)" fill="none" stroke="${mint}" opacity=".31" stroke-dasharray="${i?'2 6':'none'}"/>`);
    return chart('One plus one equals two. Two inputs, one output.',
      rings.join('')+wire(75,151,444,151,0,1)+
      orb(74,151,46,'1')+orb(220,151,46,'1')+orb(446,151,64,'2','mint')+
      '<g style="paint-order:stroke;stroke:var(--bg);stroke-width:6">'+text(147,164,'+',36)+text(320,164,'=',36)+'</g>'+tag(147,256,'INPUTS')+tag(446,256,'SUM'));
  }
  function neuron(weight, activation) {
    const w=fmt(weight), sum=fmt(weight+1), result=fmt(Math.max(0,weight));
    const x=activation?281:372;
    return chart(activation ? `Weighted sum ${sum}, minus one, then ReLU gives ${result}.` :
      `One times ${w} plus one times one equals ${sum}.`,
      wire(80,81,x,146,0,1+Math.abs(weight)*2,weight<0?mint:gold)+wire(80,211,x,146)+
      orb(67,81,33,'1')+orb(67,211,33,'1')+
      text(160,66,'× '+w,24,gold)+text(160,238,'× 1',24,gold)+
      (activation?wire(x,146,488,146,.7,3,mint)+orb(x,146,44,w)+tag(x,65,'BIAS −1')+
       tag(394,122,'ReLU')+orb(488,146,42,result,'mint')+tag(488,224,'OUTPUT')+
       text(280,291,`max(0, ${sum} − 1) = ${result}`,23):
       orb(x,146,62,sum,'mint')+tag(x,242,'WEIGHTED SUM')+text(280,291,`1 × ${w} + 1 × 1 = ${sum}`,23)));
  }
  function network() {
    const layers = [[104,191],[48,114,180,246],[48,114,180,246],[104,191]];
    let nodes='',lines='';
    layers.forEach((ys,i)=>ys.forEach((y,j)=>{
      const x=67+i*142;
      if (i) layers[i-1].forEach((prev,k)=>{
        lines+=wire(x-142,prev,x,y,i*.4+k*.08,.8+((j+k)%3)*.62,i===3?mint:gold);
      });
      nodes+=orb(x,y,18,'',i===3?'mint':'amber');
    }));
    return chart('Two inputs connect to two layers of four neurons, then two outputs.',
      lines+nodes+tag(67,293,'INPUTS')+tag(280,293,'HIDDEN LAYERS')+tag(493,293,'OUTPUTS'));
  }
  function vectors(index) {
    const [word,id,values]=wordRows[index];
    const x=68+index*106;
    return chart(`Token ${word}, ID ${id}, embedding ${values.join(', ')}`,
      wordRows.map(([token],i)=>text(68+i*106,50,token,27,i===index?gold:'var(--muted)')).join('')+
      wire(x,62,280,125)+orb(280,126,34,id)+tag(212,134,'ID')+
      values.map((val,i)=>wire(280,161,139+i*141,227,.6,2,mint)+orb(139+i*141,227,36,fmt(val),'mint')).join('')+
      tag(280,300,'EMBEDDING'));
  }
  function attention(when) {
    const terms=['At',when,'the','sky','is'];
    return chart(`At ${when} the sky is. The token “is” attends strongly to ${when} and sky.`,
      terms.slice(0,4).map((word,i)=>`<path d="M492 162 Q${276+i*53} ${-85+i*47} ${60+108*i} 162"
        stroke="${i===1?gold:mint}" stroke-width="${[2,7,1.5,5][i]}" fill="none" opacity=".8"/>`).join('')+
      terms.map((t,i)=>text(60+108*i,199,t,30,i===1?gold:'var(--ink)')).join('')+
      tag(280,243,'A POSSIBLE NEXT TOKEN')+text(280,287,when==='night'?'dark':'blue',32,mint));
  }
  function odds(prompt, choices) {
    return `<div class="odds"><p>${prompt} <b>…</b></p>${choices.map(([word,p])=>
      `<div><span>${word}</span><i><i style="width:${p}%"></i></i><strong>${p}%</strong></div>`).join('')}</div>`;
  }
  const endings = [
    [['dark',82],['bright',18]], [['and',70],['above',30]], [['full',62],['clear',38]],
    [['of',97],['on',3]], [['stars',85],['clouds',15]], [['.',91],[',',9]]
  ];
  function sentence(n) {
    const words=endings.slice(0,n).map(row=>row[0][0]).join(' ').replace(' .','.');
    return `At night the sky is <b>${words}</b>`;
  }
  const button = (action, title, pressed) => `<button class="chip" type="button" data-act="${action}"${
    pressed===undefined?'':' aria-pressed="'+pressed+'"'}>${title}</button>`;
  function exercise(root,key,model) {
    const {weight,token,when,steps,generated,followup}=model;
    let content='', tools='';
    switch (key) {
      case 'numbers': content=sum();break;
      case 'weights':
      case 'neuron':
        content=neuron(weight,key==='neuron');
        tools=`<label class="weight-control">Weight <input id="story-weight" type="range" min="-2" max="2" step="0.25" value="${weight}"><output for="story-weight">${fmt(weight)}</output></label>`;
        break;
      case 'network':content=network();break;
      case 'tokens':
        content=vectors(token);
        tools=wordRows.map(([t],i)=>button('token-'+i,t,i===token)).join('');
        break;
      case 'attention':
        content=attention(when);
        tools=button('night','At night',when==='night')+button('noon','At noon',when==='noon');
        break;
      case 'training': {
        const p=Math.round(100/(1+Math.exp(-model.logit)));
        content=odds('At night the sky is',[['dark',p],['blue',100-p]])+
          `<div class="caption-line">Target <b>dark</b> · Step ${steps} · Weight ${fmt(model.logit)}</div>`;
        tools=button('train',steps===10?'Train again from zero':'Train one step')+button('reset','Reset');
        break;
      }
      case 'reply':
        content=generated===endings.length?`<div class="odds"><p>${sentence(generated)}</p>Sentence complete</div>`:
          odds(sentence(generated),endings[generated]);
        tools=button('generate',generated===endings.length?'Start again':'Add next token');
        break;
      case 'chat':
        content=`<div class="sky-chat"><p>What color is the sky at night?</p><p>It usually looks dark.</p>${
          followup?'<p>What about noon?</p><p>On a clear day, it usually looks blue.</p>':''}</div>`;
        tools=button('ask',followup?'Reset chat':'Ask “What about noon?”');
        break;
    }
    root.querySelector('.figure-content').innerHTML=content;
    const actions=root.querySelector('.figure-actions');
    const slider=actions.querySelector('input');
    // Preserve pointer capture and keyboard focus while sliding.
    if (slider && (key==='neuron'||key==='weights')) {
      actions.querySelector('output').textContent=fmt(weight);
    } else {
      const focused=actions.contains(document.activeElement) && document.activeElement.getAttribute('data-act');
      actions.innerHTML=tools;
      if (focused) actions.querySelector('[data-act="'+focused+'"]')?.focus({preventScroll:true});
    }
  }

  window.mountChatbot = (root,icon) => {
    root.innerHTML=`<div class="wrap chatbot">
      <div class="film-header">
        <div><a class="eyebrowlink" href="#home">${icon('back',16)} AI Fieldbook</a>
          <h1>From numbers to <em>ChatGPT</em></h1></div>
        <span class="eyebrow">Visual guide · 9 scenes</span>
      </div>
      <section class="film" aria-label="How a chatbot works">
        <div class="scene">
          <div class="scene-art">
            <div class="figure-content" aria-live="polite" aria-atomic="true"></div>
            <div class="figure-actions"></div>
          </div>
          <div class="scene-copy" aria-live="polite" aria-atomic="true"></div>
        </div>
        <div class="film-controls">
          <button id="story-play" class="btn primary"></button>
          <div class="inline story-settings">
            <button class="chip" id="story-voice" aria-pressed="true">Voice</button>
            <button class="chip" data-music aria-label="Play soft background music" aria-pressed="false">Music</button>
          </div>
          <div class="inline story-nav">
            <button class="circle" id="story-back" aria-label="Previous scene">${icon('back')}</button>
            <span id="story-count"></span>
            <button class="circle" id="story-next" aria-label="Next scene">${icon('arrow')}</button>
          </div>
        </div>
        <div class="scene-list" role="group" aria-label="Jump to a scene">
          ${scenes.map((s,i)=>`<button aria-label="${i+1}. ${s.label}"><span>${s.label}</span></button>`).join('')}
        </div>
        <div role="status" id="story-hint"></div>
      </section>
      <div class="film-after">
        <p>These small examples use illustrative numbers. They show how language models work without connecting to ChatGPT.</p>
        <a class="wordlink" href="../lab/index.html#studio">Train a network with Pip ${icon('arrow',16)}</a>
      </div>
      <details class="film-sources"><summary>Transcript and sources</summary>
        ${scenes.map(s=>`<h3>${s.title}</h3><p>${s.text}</p>`).join('')}
        <p>Further reading</p>
        <ul>
          <li><a href="https://developers.google.com/machine-learning/crash-course/neural-networks/nodes-hidden-layers">Google · Nodes and hidden layers</a></li>
          <li><a href="https://developers.google.com/machine-learning/crash-course/llm/transformers">Google · Large language models</a></li>
          <li><a href="https://help.openai.com/en/articles/7842364-how-chatgpt-and-our-foundation-models-are-developed">OpenAI · How ChatGPT and foundation models are developed</a></li>
          <li><a href="https://openai.com/index/instruction-following/">OpenAI · Learning to follow instructions</a></li>
        </ul>
      </details>
    </div>`;
    const find = selector => root.querySelector(selector);
    const play=find('#story-play'), voice=find('#story-voice'), back=find('#story-back'),
      next=find('#story-next'), hint=find('#story-hint');
    const chapters=Array.from(root.querySelectorAll('.scene-list button'));
    const player=window.Audio ? new Audio() : null;
    const initial=()=>({weight:2,token:1,when:'night',steps:0,logit:0,generated:0,followup:false});
    let model=initial(), index=0, playing=false, voiced=true, finished=false;
    let auto, example, silentStart=0, remaining=0, demoStep=0;
    function updateControls() {
      play.innerHTML=icon(playing?'pause':'play',16,true)+(playing?'Pause':finished?'Replay':index?'Play from here':'Play story');
      play.title=playing?'Pause story':voiced?'Play with narration':'Play with captions only';
      voice.setAttribute('aria-pressed',String(voiced));
      voice.textContent=voiced?'Voice on':'Voice off';
      find('.film').classList.toggle('playing',playing);
    }
    function show() {
      const s=scenes[index];
      find('.scene-copy').innerHTML=`<span class="eyebrow line">${pad(index+1)} · ${s.label}</span>
        <h2>${s.title}</h2><p>${s.text}</p><p class="scene-note">${s.note}</p>
        <a class="wordlink" href="#lesson/${s.lesson}">Read the lesson ${icon('arrow',16)}</a>`;
      find('#story-count').textContent=pad(index+1)+' / '+pad(scenes.length);
      back.disabled=index===0;
      next.disabled=index===scenes.length-1;
      chapters.forEach((b,i)=>{
        if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
        b.classList.toggle('past',i<index);
      });
      exercise(root,s.key,model);
      updateControls();
    }
    function pause() {
      if (!playing) return;
      if (silentStart) remaining=Math.max(250,remaining-(Date.now()-silentStart));
      silentStart=0;
      clearTimeout(auto);
      clearTimeout(example);
      playing=false;
      window.fieldVoice.cancel();
      updateControls();
    }
    function select(i) {
      pause();
      if(player?.currentTime)player.currentTime=0;
      demoStep=0;
      index=i;
      remaining=0;
      finished=false;
      hint.textContent='';
      show();
    }
    function act(action) {
      if(action==='noon'||action==='night')model.when=action;
      if(action.startsWith('token-'))model.token=Number(action.slice(6));
      if(action==='ask')model.followup=!model.followup;
      if(action==='generate') model.generated=(model.generated+1)%(endings.length+1);
      if(action==='reset'||(action==='train'&&model.steps===10)){
        model.steps=model.logit=0;
      } else if(action==='train') {
        // Gradient descent on binary cross-entropy, target 1, input 1, learning rate 1.
        model.logit+=1-1/(1+Math.exp(-model.logit));
        model.steps++;
      }
      exercise(root,scenes[index].key,model);
    }
    function demonstrate() {
      const actions = {
        tokens:['token-3','token-4'], attention:['noon'], training:['train','train','train','train'],
        reply:Array(endings.length).fill('generate'), chat:['ask']
      }[scenes[index].key];
      if(!actions || demoStep>=actions.length || document.body.classList.contains('still'))return;
      if(!demoStep){
        model={...initial(),weight:model.weight};
        exercise(root,scenes[index].key,model);
      }
      function step() {
        if(!playing || document.body.classList.contains('still'))return;
        act(actions[demoStep++]);
        if(demoStep<actions.length)example=setTimeout(step,1000);
      }
      example=setTimeout(step,demoStep?1000:actions.length===1?4200:1800);
    }
    function advance() {
      if(!playing)return;
      silentStart=0;
      if(index===scenes.length-1){
        finished=true;
        pause();
      }else{
        select(index+1);
        start();
      }
    }
    function timed() {
      remaining=remaining||Math.max(7000,scenes[index].text.split(' ').length*390);
      silentStart=Date.now();
      auto=setTimeout(advance,remaining);
    }
    function start() {
      if(finished){model=initial();select(0)}
      playing=true;
      updateControls();
      const s=scenes[index];
      demonstrate();
      if(voiced) {
        window.fieldVoice.play({player, clip:'story-'+s.key,text:s.text,onEnd:advance,
          onError:()=>{
            voiced=false;
            hint.textContent='Narration unavailable. Continuing with text.';
            updateControls();
            timed();
          }});
      } else timed();
    }
    play.onclick=()=>playing?pause():start();
    voice.onclick=()=>{
      const resume=playing;
      pause();
      voiced=!voiced;
      hint.textContent='';
      updateControls();
      if(resume)start();
    };
    back.onclick=()=>select(index-1);
    next.onclick=()=>select(index+1);
    chapters.forEach((b,i)=>b.onclick=()=>select(i));
    find('.figure-actions').onclick=e=>{
      const control=e.target.closest('[data-act]');
      if(control){pause();demoStep=0;act(control.getAttribute('data-act'))}
    };
    find('.figure-actions').oninput=e=>{
      pause();
      model.weight=Number(e.target.value);
      exercise(root,scenes[index].key,model);
    };
    const hide=()=>{if(document.hidden)pause()};
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',pause);
    window.studyMusic.sync();
    show();
    return ()=>{
      pause();
      document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('pagehide',pause);
    };
  };
})();
