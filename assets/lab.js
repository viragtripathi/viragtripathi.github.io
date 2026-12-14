(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const main = $('#main');
  const sound = $('#sound'), motion = $('#motion');
  const storageKey = 'vt.pip-lab.v1';
  const missions = [
    {
      id:'labels', title:'Name the aliens', topic:'Training data', run:window.LabAliens.label,
      definition:'Training data means the examples I learn from. A label is the answer you give each one.',
      intro:'I’m Pip! You’re my teacher. Show me which aliens are Lumas and which are Novas.',
      lesson:'supervised-learning', badge:'Data scout',
      detail:'In supervised learning, examples come with correct answers called labels. Here Pip compares two possible rules on your labeled examples. Matching every example can still leave the wrong rule tied for first place.'
    },
    {
      id:'shortcuts', title:'Break the shortcut', topic:'Testing & bias', run:window.LabAliens.shortcut,
      definition:'Bias can mean making the same kind of mistake again and again. Testing me on new aliens can reveal it.',
      intro:'I thought all aqua aliens were Lumas. Oops! Lumas have one eye and Novas have two.',
      lesson:'validation', badge:'Bias detective',
      detail:'Pip chooses the rule with fewer mistakes on the training set. Color wins a tie. If color and eye count always go together, the model has no reason to reject the shortcut. A counterexample separates the rules. Two tests are a start. Real evaluations need many more unseen cases.'
    },
    {
      id:'signals', title:'Trace the signal', topic:'Nearest neighbors', run:window.LabAliens.nearest,
      definition:'A nearest neighbor is the example that’s most like a new one. Here, it’s the closest sound on the chart.',
      intro:'These alien calls have two clues. Pitch means high or low, and volume means loud or quiet.',
      lesson:'tokens-and-embeddings', badge:'Signal tracker',
      detail:'Each signal becomes a pair of numbers. The nearest neighbor model measures straight-line distance on this grid, then copies the label of the closest example. Pitch and volume have the same scale here. Changing the scale could change the winner.'
    },
    {
      id:'words', title:'Predict a word', topic:'Language models', run:window.LabLanguage.predict,
      definition:'A language model learns patterns in words so it can guess what might come next.',
      intro:'I learned a few space sentences. Can you change which word I’m most likely to say next?',
      lesson:'decoding', badge:'Word wizard',
      detail:'This small language model counts the word that follows two other words. Divide each count by the total to get a probability. A large language model uses a neural network and much longer context to predict tokens, which may be whole words or pieces of words.'
    },
    {
      id:'evidence', title:'Check the facts', topic:'Grounding', run:window.LabLanguage.ground,
      definition:'Grounding means using evidence from a source you can check to build an answer.',
      intro:'I made a confident guess about the planets. Can you find evidence to check it?',
      lesson:'supermarket-rag', badge:'Fact finder',
      detail:'A language model can invent a convincing answer. This is called a hallucination. You’re playing the role of a retriever, finding a relevant passage to support a correction. In retrieval-augmented generation (RAG), software can provide that evidence before a model answers. We still need to check the source and the claim.'
    },
    {
      id:'rover', title:'Reward the rover', topic:'Reinforcement learning', run:window.LabRover,
      definition:'Reinforcement learning means trying moves and using rewards to learn which ones work best over time.',
      intro:'My rover learns by trial and error. Which rewards will teach it to take a safe detour?',
      lesson:'unsupervised-and-rl', badge:'Rover pilot',
      detail:'The rover practices 2,400 trips with a technique called Q-learning. It updates a table of how valuable each move is, given its location and the crystals already collected. A move’s value combines the reward right now with the best expected future rewards. The rover can only optimize what we reward.'
    }
  ];

  const freePlay = {
    id:'studio',
    definition:'A neural network is a team of tiny calculations. As it practices, it changes how they work together to make better guesses.',
    intro:'I can learn from the stars you draw. Can you get me to match every example?'
  };

  let progress = new Set(), persistent = true;
  function localOnly() {
    persistent = false;
    $('#privacy').textContent='Progress is available for this session only';
  }
  function readProgress() {
    if (!persistent) return false;
    let raw, saved;
    try { raw = localStorage.getItem(storageKey); } catch { localOnly(); return false; }
    try { saved = JSON.parse(raw); } catch { saved = []; }
    const ids = missions.filter(m => Array.isArray(saved) && saved.includes(m.id)).map(m=>m.id);
    if (progress.size === ids.length && ids.every(id => progress.has(id))) return false;
    progress = new Set(ids);
    return true;
  }
  readProgress();

  const star = '<svg viewBox="0 0 24 24" aria-hidden="true" class="gold-star"><path fill="#ffb229" stroke="#ffda6d" d="m12 1 3.5 7.2 7.5.9-5.5 5.4 1.4 7.7L12 18.5l-6.9 3.7 1.4-7.7L1 9.1l7.5-.9Z"/><path fill="#fff4ad" d="M12 3 9.5 9l-6 .7 6.5 1z"/></svg>';
  const number = i => String(i+1).padStart(2,'0');
  const nextMission = () => missions.find(m=>!progress.has(m.id));
  function score() {
    $('#stars').innerHTML = star + progress.size+' / '+missions.length;
    $('#stars').setAttribute('aria-label',progress.size+' of '+missions.length+' stars earned');
  }

  let audio;
  function chime(mood) {
    if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
    const notes = mood === 'celebrate' ? [523,659,784,1046] : mood === 'happy' ? [659,880] : mood === 'confused' ? [392,330] : [522];
    notes.forEach((frequency,i) => {
      const at = audio.currentTime + i*.09;
      const tone = audio.createOscillator(), level = audio.createGain();
      tone.frequency.value = frequency;
      level.gain.setValueAtTime(.0001,at);
      level.gain.exponentialRampToValueAtTime(.05,at+.012);
      level.gain.exponentialRampToValueAtTime(.0001,at+.3);
      tone.connect(level).connect(audio.destination);
      tone.start(at); tone.stop(at+.32);
    });
  }
  sound.title = 'Turn sound effects on';
  if (!window.AudioContext) sound.hidden = true;
  sound.addEventListener('click', () => {
    const on = sound.getAttribute('aria-pressed') !== 'true';
    if (on) {
      audio = audio || new AudioContext();
      audio.resume();
    }
    sound.setAttribute('aria-pressed', String(on));
    sound.title = on ? 'Turn sound effects off' : 'Turn sound effects on';
    chime('happy');
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function useMotion(enabled) {
    document.documentElement.dataset.motion = enabled ? 'on' : 'off';
    motion.setAttribute('aria-pressed',String(enabled));
    motion.title = enabled ? 'Pause motion' : 'Turn motion on';
  }
  useMotion(!reduced.matches);
  motion.addEventListener('click', () => useMotion(motion.getAttribute('aria-pressed')!=='true'));
  reduced.addEventListener('change', () => useMotion(!reduced.matches));

  function display(html, refresh=false) {
    const focused = refresh && main.contains(document.activeElement) ? document.activeElement : null;
    main.innerHTML=html;
    if (refresh) {
      if (focused) {
        const target = focused.id ? $('#'+focused.id) : $('main a[href="'+focused.getAttribute('href')+'"]');
        (target && !target.closest('[hidden]') ? target : $('.start')).focus({preventScroll:true});
      }
      return;
    }
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
  // The preview stays open while the pointer travels from a planet to Pip.
  // Each planet remains a direct link, including on a touch screen.
  function previewPlanets() {
    const system = $('.system');
    let focused = null;
    function show(planet) {
      const id = planet?.getAttribute('aria-describedby');
      system.querySelectorAll('.planet-fact').forEach(fact => { fact.hidden = fact.id !== id; });
      system.classList.toggle('previewing', Boolean(planet));
    }
    system.querySelectorAll('.planet').forEach(planet => {
      planet.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'touch') show(planet);
      });
      planet.addEventListener('focus', () => { focused = planet; show(planet); });
      planet.addEventListener('blur', () => { focused = null; show(null); });
    });
    system.addEventListener('pointerleave', () => show(focused));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') { focused = null; show(null); }
    }, {signal:active.signal});
  }
  function map(refresh=false) {
    active = new AbortController();
    const next = nextMission(), finished = !next;
    const action = finished ? 'Play again' : progress.size ? 'Continue mission '+number(missions.indexOf(next)) : 'Start playing';
    display(`<section class="map screen">
      <div class="welcome">
        <p class="overline"><i></i> ${finished?'All six stars collected':'An AI adventure'}</p>
        <h1>Pip’s <em>AI Lab</em></h1>
        <p>${finished?'You taught Pip to recognize aliens, check evidence and guide a rover. Revisit any planet or open the Fieldbook to keep learning.':'I’m Pip, a little robot with a lot to learn. Teach me to spot patterns, predict words and steer a rover through space.'}</p>
        <a class="primary start" href="#${(next || missions[0]).id}">${action} <span aria-hidden="true">→</span></a>
        <a href="#studio" class="sandbox-link">Free play · Train a neural network →</a>
        <div class="map-note">${finished?'Choose any planet to replay its mission.':'6 missions · Start anywhere · No time limit'}</div>
        ${progress.size ? '<button class="text-button" id="reset">Reset progress</button>' : ''}
        <div id="reset-choice" hidden><p>Erase all your stars on this device?</p>
          <button class="text-button" id="keep">Keep stars</button><button class="text-button" id="erase">Erase stars</button></div>
      </div>
      <div class="system" role="group" aria-label="Choose a mission">
        <div class="rings" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="pilot">${Pip.art(finished?'celebrate':'idle')}</div>
        ${missions.map((m,i)=>`<a class="planet p${i} ${m===next?'next':''} ${progress.has(m.id)?'done':''}" href="#${m.id}"
          aria-label="Mission ${i+1}, ${m.title}. ${m.topic}. ${progress.has(m.id)?'Completed.':''}" aria-describedby="fact-${m.id}">
          <div class="globe"><i></i><b>${progress.has(m.id)?star:number(i)}</b></div>
          <span>${m.title}</span></a>`).join('')}
        ${missions.map(m=>`<div class="planet-fact" id="fact-${m.id}" role="tooltip" hidden>
          <span aria-hidden="true">${m.topic}</span>${m.definition}</div>`).join('')}
      </div></section>`,refresh);
    previewPlanets();
    if (progress.size) {
      $('#reset').addEventListener('click', () => {
        $('#reset').hidden=true; $('#reset-choice').hidden=false; $('#keep').focus();
      });
      $('#keep').addEventListener('click', () => {
        $('#reset').hidden=false; $('#reset-choice').hidden=true; $('#reset').focus();
      });
      $('#erase').addEventListener('click', () => {
        progress.clear();
        if (persistent) try {localStorage.removeItem(storageKey);} catch {localOnly();}
        route();
      });
    }
  }

  // The portable edition fills this map with the seven audio data URLs.
  const offlineBriefings = null;
  function briefing(id, signal) {
    if (!window.Audio) return () => {};
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'listen';
    const topic = $('.brief .overline');
    topic.parentNode.insertBefore(button, topic.nextSibling);
    let player;
    function label(text) {
      button.textContent = text;
      button.setAttribute('aria-label', text === 'Listen' ? 'Listen to the opening briefing' : text);
    }
    label('Listen');
    function stop() {
      if (!player) return;
      player.onended = player.onerror = null;
      player.pause();
      player = null;
      window.studyMusic?.duck(false);
      label('Listen');
    }
    signal.addEventListener('abort', stop, {once:true});
    window.addEventListener('pagehide', stop, {signal});
    button.addEventListener('click', () => {
      if (player) return stop();
      const clip = player = new Audio();
      function failed() {
        if (player !== clip) return;
        stop();
        label('Retry audio');
      }
      clip.onerror = failed;
      clip.onended = stop;
      label('Stop');
      window.studyMusic?.duck(true);
      clip.src = offlineBriefings ? offlineBriefings[id] : 'audio/' + id + '.mp3';
      clip.play().catch(failed);
    }, {signal});
    return stop;
  }

  let active;
  function studio() {
    active = new AbortController();
    display(`<section class="mission screen">
      <div class="toolbar"><a class="text-button" href="#map">← Mission map</a><span>Free play</span></div>
      <div class="brief">
        <div class="speaker">${Pip.art('thinking')}</div>
        <div><p class="overline">Neural networks</p><h1>Paint a prediction</h1>
        <p class="concept">${freePlay.definition}</p>
        <p role="status" id="speech">${freePlay.intro}</p></div>
      </div>
      <div class="board"></div>
      <details class="explain"><summary>How does the AI work?</summary>
        <p>Each star has a location and a label. Ten tiny math units called neurons combine the two coordinates. During training, the network adjusts its connections to reduce errors. Each round uses all your points once. The background shows how the network would label any location. The bright line marks a tie.</p>
        <p>Matched counts correct guesses on your own examples. A perfect score doesn’t tell you if the network learned the right rule elsewhere. Try a ring of gold stars and just one aqua point in the center. Probe the empty space, then draw more examples and train again. Undo resets the network so it can forget the last point. Your drawings disappear when you leave this page.</p>
        <a href="../ai/index.html#lesson/neural-networks">Explore neural networks in the Fieldbook ↗</a></details>
    </section>`);
    const stop = briefing(freePlay.id, active.signal);
    window.LabStudio($('.board'), {signal:active.signal, say(text,mood){
      stop();
      $('#speech').textContent=text;
      Pip.react($('.speaker'),mood);
      chime(mood);
    }});
  }

  function launch(m) {
    const i = missions.indexOf(m);
    const controller = new AbortController();
    active = controller;
    display(`<section class="mission screen">
      <div class="toolbar">
        <a class="text-button" href="#map">← Mission map</a>
        <span>${number(i)} / 06</span>
        <button type="button" id="restart" class="text-button">Restart ↻</button>
      </div>
      <div class="brief">
        <div class="speaker">${Pip.art('idle')}</div>
        <div><p class="overline">${m.topic}</p><h1>${m.title}</h1><p class="concept">${m.definition}</p><p role="status" id="speech">${m.intro}</p></div>
      </div>
      <div class="board"></div>
      <details class="explain"><summary>How does the AI work?</summary>
        <p>${m.detail}</p><a href="../ai/index.html#lesson/${m.lesson}">Explore in the AI Fieldbook ↗</a></details>
    </section>`);
    const stop = briefing(m.id, controller.signal);
    $('#restart').addEventListener('click', () => { controller.abort(); launch(m); });
    function say(text, mood='idle') {
      if (controller.signal.aborted) return;
      stop();
      $('#speech').textContent=text;
      Pip.react($('.speaker'),mood);
      chime(mood);
    }
    function complete(message) {
      if (controller.signal.aborted) return;
      controller.abort();
      // Another tab may have earned or cleared stars before its event arrived.
      readProgress();
      const replay = progress.has(m.id);
      progress.add(m.id);
      if (persistent) try { localStorage.setItem(storageKey,JSON.stringify([...progress])); } catch { localOnly(); }
      score();
      chime('celebrate');
      const next=nextMission(), final=!next && !replay;
      display(`<section class="won screen">
        <div class="celebration">${Pip.art('celebrate')}
          ${Array.from({length:16},(_,j)=>'<i style="--a:'+j*22.5+'deg;--d:'+(.04*j)+'s"></i>').join('')}</div>
        <p class="overline">${star} ${replay?'Mission replayed':'+1 star'} · ${m.badge}</p>
        <h1>${final?'All six stars are yours!':'Mission complete!'}</h1>
        <p id="takeaway"></p>
        <div class="star-row" aria-label="${progress.size} of 6 stars">
          ${missions.map(l=>'<span class="'+(progress.has(l.id)?'won-star':'')+'">'+star+'</span>').join('')}
        </div>
        <div class="after"><a class="primary" href="${next?'#'+next.id:'#map'}">${next?'Next · '+next.title:'See my mission map'} →</a>
          ${next?'<a class="text-button" href="#map">Mission map</a>':'<a class="text-button" href="../ai/index.html">Explore the Fieldbook ↗</a>'}
          <button class="text-button" id="again">Replay ↻</button>
        </div>
        ${!next?'<a class="sandbox-link" href="#studio">Free play · Paint a prediction →</a>':''}
        <details class="explain"><summary>What did I teach Pip?</summary><p>${m.detail}</p>
          <a href="../ai/index.html#lesson/${m.lesson}">Explore in the AI Fieldbook ↗</a></details>
      </section>`);
      $('#takeaway').textContent=message;
      $('#again').addEventListener('click', () => launch(m));
    }
    m.run($('.board'), {say, complete, signal:controller.signal});
  }
  function syncProgress() {
    if (!readProgress()) return;
    score();
    // Never restart a mission or clear a drawing when another tab saves.
    if ($('.map')) {
      active.abort();
      map(true);
    } else if ($('.won')) {
      const next=nextMission(), proceed=$('.after .primary');
      $('.star-row').setAttribute('aria-label',progress.size+' of 6 stars');
      document.querySelectorAll('.star-row span').forEach((el,i)=>el.classList.toggle('won-star',progress.has(missions[i].id)));
      proceed.setAttribute('href',next?'#'+next.id:'#map');
      proceed.textContent=(next?'Next · '+next.title:'See my mission map')+' →';
      if (next) $('.won h1').textContent='Mission complete!';
    }
  }
  addEventListener('storage',e=>{if(e.key===storageKey || e.key===null)syncProgress()});
  addEventListener('pageshow',e=>{if(e.persisted)syncProgress()});
  function route() {
    if (active) active.abort();
    const current = missions.find(m => '#'+m.id===location.hash);
    document.title=(current ? current.title+' · ' : '')+'Pip’s AI Lab · Virag Tripathi';
    score();
    if (location.hash==='#studio') {
      document.title='Paint a prediction · Pip’s AI Lab';
      studio();
    } else if (current) launch(current);
    else map();
  }
  addEventListener('hashchange',route);
  route();
})();
