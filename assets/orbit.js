/* Six independent lessons, with the same orbits on the portfolio and Fieldbook.
   Coordinates use a 1000 x 1000 projection shared by paths and HTML controls. */
(() => {
  'use strict';
  const worlds = [
    {name:'Learning', tint:'#ffae62', lesson:'validation',
     title:'A perfect score can hide a bad rule.',
     fact:'A model can memorize its practice questions. Testing it on new examples shows whether it learned a pattern it can use again.',
     question:'Every cat in the training photos sits on grass. Which picture tests for a shortcut?',
     choices:['Another cat on grass','A cat on a sofa'], answer:1,
     why:'A new background helps reveal whether the model learned to spot cats or just recognized grass.'},
    {name:'Attention', tint:'#70baff', lesson:'attention',
     title:'One word can change the whole picture.',
     fact:'Attention lets a model give some words more weight than others. Those clues can help it work out what a word like “it” refers to.',
     question:'“The suitcase wouldn’t fit in the locker because it was too small.” What was too small?',
     choices:['The suitcase','The locker'], answer:1,
     why:'Change “small” to “big” and the suitcase becomes the better answer. That single clue changes the meaning.'},
    {name:'Embeddings', tint:'#6be1ca', lesson:'vector-search',
     title:'Different words can land close together.',
     fact:'An embedding is a list of numbers that represents an idea. A model can learn to put similar ideas near each other, even if the sentences share no words.',
     question:'You search for “a place to nap.” Which result is closer in meaning?',
     choices:['A quiet bed','A place to park'], answer:0,
     why:'A quiet bed fits the goal. The parking space shares words with the search but misses the idea.'},
    {name:'Tools', tint:'#c4a1ff', lesson:'tool-calling',
     title:'A chatbot can ask another program for help.',
     fact:'A model can request a tool, such as a flight tracker. The app checks the request, runs the lookup and passes the result back to the model.',
     question:'Your departure gate just changed. Where should the assistant check?',
     choices:['An old itinerary','The live flight board'], answer:1,
     why:'The flight board can reflect a recent change. A model’s earlier training can’t tell it what just happened.'},
    {name:'Memory', tint:'#ff897c', lesson:'kv-cache',
     title:'Faster replies can cost more memory.',
     fact:'As a model writes, it can keep earlier calculations in a temporary store called a KV cache. This saves it from repeating work for each new piece of text.',
     question:'With the same model keeping the entire chat, which needs more cache space?',
     choices:['A whole book','A short sentence'], answer:0,
     why:'Each piece of text adds stored numbers. A longer input means more numbers to keep while the model replies.'},
    {name:'Evaluation', tint:'#ffda87', lesson:'evals',
     title:'A fluent answer can still be wrong.',
     fact:'An evaluation checks a model’s answer against a rule or a known result. A friendly tone and a correct calculation deserve separate checks.',
     question:'A bike is 12 minutes late. The shop gives 15 free minutes. Should the assistant charge a late fee?',
     choices:['Yes, it’s late','No fee'], answer:1,
     why:'Twelve minutes is inside the free period. A polite explanation of a fee would still fail this test.'}
  ];
  const tau=2*Math.PI, tilt=-.31;
  function position(i,angle){
    // The two slightly different orbital planes share a cadence. Targets
    // remain separated even when the user spins the scene by hand.
    const a=i%2?405:367, b=i%2?306:353;
    const phase=angle + tau*i/worlds.length + .036*Math.sin(2*angle+i);
    const x=a*Math.cos(phase), y=b*Math.sin(phase);
    return {x:500+x*Math.cos(tilt)-y*Math.sin(tilt),
            y:500+x*Math.sin(tilt)+y*Math.cos(tilt), depth:Math.sin(phase)};
  }
  const arrow=`<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>`;
  function sphere(i){
    return `<span class="world-surface world-${i}" style="--tint:${worlds[i].tint}" aria-hidden="true"><canvas width="320" height="320"></canvas></span>`;
  }
  function paint(el,i,mesh=false){
    const canvas=el.querySelector('canvas');
    if(window.paintWorld?.(canvas,i,mesh))canvas.parentNode.classList.add('painted');
  }
  function mount(root){
    const portfolio=root.getAttribute('data-orbit')==='portfolio';
    const prefix=portfolio?'ai/index.html':'';
    root.setAttribute('role','group');
    root.setAttribute('aria-label','Six planets to explore AI concepts');
    root.innerHTML=`<svg class="orbit-tracks" aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none">
      <g transform="rotate(${tilt*360/tau} 500 500)">
        <ellipse cx="500" cy="500" rx="405" ry="306"/>
        <ellipse cx="500" cy="500" rx="367" ry="353"/>
        <ellipse cx="500" cy="500" rx="415" ry="314" stroke-dasharray="2 11"/>
      </g>
      ${worlds.map(()=>'<path/>').join('')}
    </svg>
    ${worlds.map((w,i)=>`<button type="button" class="orbit-planet" aria-haspopup="dialog" aria-label="Explore ${w.name}" style="--tint:${w.tint}">
      ${sphere(i)}<span aria-hidden="true" class="world-label">${w.name}</span></button>`).join('')}
    <button type="button" class="orbit-guide" aria-haspopup="dialog">
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3" transform="rotate(-31 12 12)"/></svg>
      Explore 6 planets
    </button>`;
    const planets=Array.from(root.querySelectorAll('.orbit-planet'));
    const trails=Array.from(root.querySelectorAll('.orbit-tracks path'));
    const guide=root.querySelector('.orbit-guide');
    const dialog=document.createElement('dialog');
    dialog.className='world-dialog';
    dialog.setAttribute('aria-labelledby','world-title');
    dialog.innerHTML=`<div class="world-shell"><button type="button" class="world-close" aria-label="Close planet">
      <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5"/></svg></button>
      <div class="world-page" aria-live="polite"></div>
      <div class="world-nav">
        <a class="world-lesson">Read the lesson ${arrow}</a>
        <button type="button" class="world-prev" aria-label="Previous planet">${arrow}</button>
        <button type="button" class="world-next" aria-label="Next planet">${arrow}</button>
      </div></div>`;
    document.body.appendChild(dialog);
    const page=dialog.querySelector('.world-page');
    let index=0,hovered=false,focused=false,visible=true,raf=0,last=0,angle=.35,offset=0,dead=false;
    const paused=()=>document.body.classList.contains('still') || document.documentElement.dataset.motion==='off';
    const moving=()=>!dead && visible && !document.hidden && !paused() && !dialog.open && !hovered && !focused;
    function project(){
      const theta=angle+offset;
      planets.forEach((button,i)=>{
        const {x,y,depth}=position(i,theta);
        button.style.left=(x*.1)+'%';
        button.style.top=(y*.1)+'%';
        button.style.setProperty('--depth',String(1+.13*depth));
        button.classList.toggle('near-top',y<350);
        button.classList.toggle('near-left',x<220);
        button.classList.toggle('near-right',x>780);
        const start=position(i,theta-.36), mid=position(i,theta-.18);
        trails[i].setAttribute('d',`M${start.x} ${start.y}Q${2*mid.x-(start.x+x)/2} ${2*mid.y-(start.y+y)/2} ${x} ${y}`);
        trails[i].setAttribute('stroke',worlds[i].tint);
      });
    }
    function frame(now){
      raf=0;
      if(!moving())return;
      if(!last||now-last>=1000/36){
        if(last)angle+=Math.min(now-last,80)*.000090;
        last=now;project();
      }
      raf=requestAnimationFrame(frame);
    }
    function resume(){
      cancelAnimationFrame(raf);last=0;raf=0;
      if(moving())raf=requestAnimationFrame(frame);
    }
    function show(n){
      index=(n+worlds.length)%worlds.length;
      const w=worlds[index];
      dialog.style.setProperty('--tint',w.tint);
      page.innerHTML=`<div class="world-lead">
        <div><span class="world-number">0${index+1} / 06 · ${w.name}</span><h2 id="world-title">${w.title}</h2></div>
        <div class="world-portrait">${sphere(index)}</div>
      </div>
      <p class="world-fact">${w.fact}</p>
      <div class="world-check"><p>${w.question}</p>
        <div class="world-options">${w.choices.map(c=>`<button type="button" aria-pressed="false">${c}</button>`).join('')}</div>
        <div class="world-why" role="status"></div>
      </div>`;
      paint(page,index);
      const mesh=document.createElement('canvas');
      mesh.className='mesh';
      if(window.paintWorld?.(mesh,index,true))page.querySelector('.world-surface').appendChild(mesh);
      dialog.querySelector('.world-lesson').setAttribute('href',prefix+'#lesson/'+w.lesson);
      const choices=Array.from(page.querySelectorAll('.world-options button'));
      choices.forEach((b,j)=>b.onclick=()=>{
        choices.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
        b.classList.toggle('correct',j===w.answer);
        page.querySelector('.world-why').textContent=(j===w.answer?'Exactly. ':'Try again. ')+w.why;
      });
      if(!dialog.open)dialog.showModal();
      dialog.scrollTop=0;
      if(!paused())page.animate?.([{opacity:.35,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:310,easing:'ease-out'});
      resume();
    }
    guide.onclick=()=>show(index);
    planets.forEach((b,i)=>{
      b.onclick=()=>show(i);
      b.onpointerenter=e=>{if(e.pointerType!=='touch'){hovered=true;resume()}};
      b.onpointerleave=()=>{hovered=false;resume()};
      b.onpointerdown=()=>{hovered=true;resume()};
      b.onpointercancel=b.onpointerup=()=>{hovered=false;resume()};
      b.onfocus=()=>{focused=b.matches(':focus-visible');resume()};
      b.onblur=()=>{focused=false;resume()};
    });
    dialog.querySelector('.world-close').onclick=()=>dialog.close();
    dialog.querySelector('.world-prev').onclick=()=>show(index-1);
    dialog.querySelector('.world-next').onclick=()=>show(index+1);
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
    dialog.onkeydown=e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1))}
    };
    dialog.onclose=()=>{hovered=false;resume()};
    const observer=window.IntersectionObserver && new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()});
    observer?.observe(root);
    document.addEventListener('motion',resume);
    document.addEventListener('visibilitychange',resume);
    project();resume();
    // Spread the texture work over frames. CSS spheres are ready on first paint.
    let job=0,next=0;
    function texture(){
      if(dead)return;
      paint(planets[next],next);
      if(++next<planets.length)job=requestAnimationFrame(texture);
    }
    job=requestAnimationFrame(texture);
    return {
      rotate(radians){offset=radians;project()},
      resume,
      destroy(){
        dead=true;cancelAnimationFrame(raf);cancelAnimationFrame(job);
        observer?.disconnect();
        document.removeEventListener('motion',resume);
        document.removeEventListener('visibilitychange',resume);
        if(dialog.open)dialog.close();
        dialog.remove();
      }
    };
  }
  window.AIOrbit={mount};
})();
