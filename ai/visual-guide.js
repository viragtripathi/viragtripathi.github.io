// Shared controls for the narrated Fieldbook guides. All content comes from local scripts.
(() => {
  'use strict';
  const pad = n => String(n).padStart(2,'0');
  window.mountVisualGuide = (root,icon,guide) => {
    const {scenes,exercise,initial}=guide;
    root.innerHTML=`<div class="wrap chatbot ${guide.style || ''}">
      <div class="film-header">
        <div><a class="eyebrowlink" href="#home">${icon('back',16)} AI Fieldbook</a>
          <h1>${guide.title}</h1></div>
        <span class="eyebrow">Visual guide · ${scenes.length} scenes</span>
      </div>
      <section class="film" aria-label="${guide.label}">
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
        ${guide.after}
      </div>
      ${guide.details || ''}
      <details class="film-sources"><summary>Transcript and sources</summary>
        ${scenes.map(s=>`<h3>${s.title}</h3><p>${s.text}</p>`).join('')}
        <p>Further reading</p>
        <ul>
          ${guide.sources}
        </ul>
      </details>
    </div>`;
    const find = selector => root.querySelector(selector);
    const play=find('#story-play'), voice=find('#story-voice'), back=find('#story-back'),
      next=find('#story-next'), hint=find('#story-hint');
    const chapters=Array.from(root.querySelectorAll('.scene-list button'));
    // Keep transport buttons in reach when a guide has tall, variable-height scenes.
    if(guide.controlsFirst)find('.film').insertBefore(find('.scene'),hint);
    const player=window.Audio ? new Audio() : null;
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
        <a class="wordlink" href="#lesson/${s.lesson}">Read the lesson ${icon('arrow',16)}</a>
        ${guide.reference?.(s) || ''}`;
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
      if(index!==i)find('.figure-actions').innerHTML='';
      demoStep=0;
      index=i;
      remaining=0;
      finished=false;
      hint.textContent='';
      show();
    }
    function act(action) {
      guide.update(model,action);
      exercise(root,scenes[index].key,model);
    }
    function demonstrate() {
      const {key,demoDelay,demoInterval=1000}=scenes[index];
      const actions = guide.demos[key];
      if(!actions || demoStep>=actions.length || document.body.classList.contains('still'))return;
      if(!demoStep){
        model=initial(model);
        exercise(root,scenes[index].key,model);
      }
      function step() {
        if(!playing || document.body.classList.contains('still'))return;
        act(actions[demoStep++]);
        if(demoStep<actions.length)example=setTimeout(step,demoInterval);
      }
      const delay=demoDelay ?? (actions.length===1?4200:1800);
      example=setTimeout(step,demoStep?demoInterval:delay);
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
    function takeControl() {
      pause();
      // Continue the narration without replaying the demo over the reader's edits.
      demoStep=guide.demos[scenes[index].key]?.length || 0;
    }
    find('.scene-art').onclick=e=>{
      const control=e.target.closest('[data-act]');
      if(control){takeControl();act(control.getAttribute('data-act'))}
    };
    find('.figure-actions').oninput=e=>{
      takeControl();
      guide.input(model, e.target);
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
