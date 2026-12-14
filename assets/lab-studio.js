/* A tiny 2 → 10 → 1 classifier. Each player trains a fresh model in their own tab. */
(() => {
  'use strict';
  const hidden = 10;

  function neuralNet() {
    const size = hidden * 4 + 1;
    const weights = new Float64Array(size);
    const neurons = new Float64Array(hidden);
    const grad = new Float64Array(size);
    const mean = new Float64Array(size);
    const variance = new Float64Array(size);
    let step = 0, seed = 871;
    for (let i = 0; i < size - 1; i++) {
      seed = Math.imul(seed,1664525) + 1013904223 >>> 0;
      weights[i] = (seed / 4294967296 - .5) * 2;
    }

    // Coordinates are normalized to [-1,1]. The output is the orange-class score.
    function predict(x,y) {
      let logit = weights[size-1];
      for (let i=0; i<hidden; i++) {
        const j = i*4;
        neurons[i] = Math.tanh(x*weights[j] + y*weights[j+1] + weights[j+2]);
        logit += weights[j+3]*neurons[i];
      }
      return 1/(1+Math.exp(-logit));
    }

    function learn(points) {
      if (!points.length) return;
      grad.fill(0);
      for (const {x,y,label} of points) {
        // Backpropagate the gradient of binary cross-entropy through tanh.
        const error = (predict(x,y) - label)/points.length;
        grad[size-1] += error;
        for (let i=0; i<hidden; i++) {
          const j=i*4, a=neurons[i];
          const delta = error*weights[j+3]*(1-a*a);
          grad[j] += delta*x;
          grad[j+1] += delta*y;
          grad[j+2] += delta;
          grad[j+3] += error*a;
        }
      }
      // One full-batch Adam update per round.
      step++;
      const mScale=1/(1-.9**step), vScale=1/(1-.999**step);
      for (let j=0; j<size; j++) {
        mean[j]=.9*mean[j]+.1*grad[j];
        variance[j]=.999*variance[j]+.001*grad[j]*grad[j];
        weights[j]-=.048*mean[j]*mScale/(Math.sqrt(variance[j]*vScale)+1e-8);
      }
    }
    return {predict, learn, rounds:() => step};
  }

  const presets = {
    Islands: () => [[-.77,-.48],[-.45,-.7],[-.42,-.35],[.62,.37],[.66,.68],[.35,.66]].flatMap(([x,y]) =>
      [{x,y,label:1},{x:-x,y,label:0}]),
    Eclipse: () => Array.from({length:24}, (_,i) => {
      const angle = i*Math.PI/(i<16 ? 8 : 4), radius = i<16 ? .8 : .29;
      return {x:Math.cos(angle)*radius,y:Math.sin(angle)*radius,label:i<16 ? 1:0};
    }),
    Blank: () => []
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {neuralNet,presets};
    return;
  }

  window.LabStudio = (root, api) => {
    root.innerHTML=`<p class="task">Draw two kinds of stars. Train Pip to separate them.</p>
      <div class="studio">
        <div class="field">
          <canvas tabindex="0" width="720" height="720" role="application" aria-label="Training sky. Arrow keys move the cursor. Press Space to draw or test."></canvas>
          <div class="field-note">Tap, drag, or use the arrow keys and Space.</div>
        </div>
        <div class="tuner">
          <div class="micro">Sky pattern</div>
          <div class="options presets">${Object.keys(presets).map(p=>'<button type="button" data-set="'+p+'">'+p+'</button>').join('')}</div>
          <div class="micro">Brush</div>
          <div class="options tools">
            <button type="button" data-tool="0">● Aqua</button>
            <button type="button" data-tool="1">▲ Gold</button>
            <button type="button" data-tool="2">◎ Probe</button>
          </div>
          <div class="gauges">
            <span>Examples<b id="examples"></b></span>
            <span>Rounds<b id="rounds"></b></span>
            <span>Matched<b id="accuracy"></b></span>
          </div>
          <button class="primary" id="train">Train 100 rounds</button>
          <div class="options commands"><button id="step">+1 round</button><button id="undo">Undo</button><button id="rewind">Reset AI</button></div>
          <p id="report" role="status"></p>
        </div>
      </div>`;

    const find = s => root.querySelector(s);
    const canvas = find('canvas');
    const ctx = canvas.getContext('2d');
    const tile = document.createElement('canvas');
    const n = 120;
    tile.width = tile.height = n;
    const surface = tile.getContext('2d');
    const field = surface.createImageData(n,n);
    const values = new Float64Array(n*n);
    const slider = find('#train'), step = find('#step'), undo = find('#undo');
    const report = find('#report');
    const clamp = v => Math.max(-.96,Math.min(.96,v));
    const pixel = v => (v+1)*360;
    let points=[], net, tool=0, cursor={x:0,y:0}, dragging=false, active=0, pattern='Islands';

    function background() {
      for (let i=0; i<n*n; i++) {
        const p = net.rounds() ? net.predict((i%n+.5)*2/n-1,(Math.floor(i/n)+.5)*2/n-1) : .5;
        values[i]=p;
        const strength = Math.abs(p-.5)*2;
        const glow = net.rounds() ? 56*Math.exp(-strength*5) + 11*Math.cos(strength*6*Math.PI)*(1-strength) : 0;
        const tint = p>.5 ? [128,53,0] : [0,84,108];
        for (let k=0; k<3; k++) field.data[i*4+k]=[15,18,38][k]+tint[k]*strength+glow;
        field.data[i*4+3]=255;
      }
      surface.putImageData(field,0,0);
    }
    // Find the 50% decision contour by interpolating neighboring predictions.
    function contour() {
      ctx.beginPath();
      const scale=720/n;
      const corners=[0,1,n+1,n,0], dx=[0,1,1,0,0], dy=[0,0,1,1,0];
      for (let y=0; y<n-1; y++) for (let x=0; x<n-1; x++) {
        const i=y*n+x;
        let started=false;
        for (let k=0;k<4;k++) {
          const a=values[i+corners[k]], b=values[i+corners[k+1]];
          if ((a>.5)===(b>.5)) continue;
          const t=(.5-a)/(b-a);
          const px=(x+.5+dx[k]*(1-t)+dx[k+1]*t)*scale;
          const py=(y+.5+dy[k]*(1-t)+dy[k+1]*t)*scale;
          if (started) ctx.lineTo(px,py);
          else ctx.moveTo(px,py);
          started=!started;
        }
      }
      ctx.save();
      ctx.strokeStyle='#fff6c6';ctx.lineWidth=2.4;ctx.lineCap='round';
      ctx.shadowBlur=11;ctx.shadowColor='#ffe999';ctx.stroke();
      ctx.restore();
    }
    function paint() {
      ctx.drawImage(tile,0,0,720,720);
      if (net.rounds()) contour();
      ctx.fillStyle='#ffffff2d';
      for (let x=20;x<720;x+=40) for (let y=20;y<720;y+=40) ctx.fillRect(x,y,2.4,2.4);
      for (const a of points) {
        const x=pixel(a.x), y=pixel(a.y);
        ctx.beginPath();
        if (a.label) {
          ctx.moveTo(x,y-15);ctx.lineTo(x+14,y+10);ctx.lineTo(x-14,y+10);ctx.closePath();
        } else ctx.arc(x,y,12,0,2*Math.PI);
        ctx.fillStyle = a.label ? '#ffb52f' : '#53fbea';
        ctx.lineWidth=4;
        ctx.strokeStyle='#101326';
        ctx.stroke();ctx.fill();
        if (net.rounds() && +(net.predict(a.x,a.y)>.5)!==a.label) {
          ctx.beginPath();ctx.arc(x,y,20,0,2*Math.PI);
          ctx.strokeStyle='#ffb5cd';ctx.stroke();
        }
      }
      if (document.activeElement===canvas || tool===2) {
        const x=pixel(cursor.x),y=pixel(cursor.y);
        ctx.strokeStyle='#fff';ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(x,y,19,0,2*Math.PI);ctx.moveTo(x-26,y);ctx.lineTo(x+26,y);ctx.moveTo(x,y-26);ctx.lineTo(x,y+26);ctx.stroke();
      }
    }
    function update() {
      const correct = points.filter(p => +(net.predict(p.x,p.y)>.5)===p.label).length;
      find('#rounds').textContent=net.rounds();
      find('#examples').textContent=points.length;
      find('#accuracy').textContent=net.rounds() && points.length ? correct+'/'+points.length : '—';
      const ready = points.some(p=>p.label===0) && points.some(p=>p.label===1);
      slider.disabled=step.disabled=!ready;
      undo.disabled=!points.length;
      background();paint();
      report.textContent = !ready ? 'Add at least one aqua circle and one gold triangle.'
        : !net.rounds() ? 'Train Pip. The sky will light up with its guesses.'
        : correct===points.length ? 'Every training point matches. Try Probe in an empty area. Does the guess make sense?'
        : 'Pink rings mark misses. Try more rounds or add clearer examples.';
    }
    function stop() {
      if (active) cancelAnimationFrame(active);
      active=0;
      slider.textContent='Train 100 rounds';
    }
    api.signal.addEventListener('abort',stop,{once:true});
    function train(count) {
      if (active) {stop();return;}
      const animate = count>1 && document.documentElement.dataset.motion!=='off';
      function advance() {
        if (api.signal.aborted) return;
        const batch = animate ? Math.min(4,count) : count;
        for (let i=0;i<batch;i++) net.learn(points);
        count-=batch;
        update();
        if (count>0) {
          slider.textContent='Pause training';
          active=requestAnimationFrame(advance);
        } else {
          stop();
          if (animate || batch>1) api.say('Check my score, then test me somewhere new with Probe!', 'happy');
        }
      }
      advance();
    }
    function select(value) {
      tool=value;
      root.querySelectorAll('[data-tool]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===tool)));
      if (tool===2) report.textContent='Tap anywhere to see my prediction without adding a point.';
      else report.textContent='Draw '+(tool?'gold triangles':'aqua circles')+' on the sky, then train me again.';
      paint();
    }
    function edit() {
      if (tool===2) {
        const p=net.predict(cursor.x,cursor.y);
        report.textContent=net.rounds() ? (p>.5?'Gold':'Aqua')+' · model score '+(Math.max(p,1-p)*100).toFixed(1)+'%. Check the guess against a real example.' : 'Train the network before testing a new spot.';
        paint();return;
      }
      stop();
      if (points.length>=100) {report.textContent='100 examples! Undo a point or start with a blank sky.';return;}
      if (points.some(p=>Math.hypot(cursor.x-p.x,cursor.y-p.y)<.08)) {paint();return;}
      points.push({...cursor,label:tool});
      update();
      if (net.rounds()) report.textContent='The new point is on the map. Train again to learn from it.';
    }
    function place(e) {
      const {left,top,width,height}=canvas.getBoundingClientRect();
      cursor={x:clamp((e.clientX-left)/width*2-1),y:clamp((e.clientY-top)/height*2-1)};
      edit();
    }
    canvas.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button!==0) return;
      canvas.setPointerCapture(e.pointerId);dragging=true;place(e);
    });
    canvas.addEventListener('pointermove',e=>{if(dragging && e.isPrimary)place(e);});
    for (const event of ['lostpointercapture','pointercancel','pointerup']) canvas.addEventListener(event,()=>{dragging=false;});
    canvas.addEventListener('keydown', e=>{
      const moves={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if (e.key===' ' || e.key==='Enter') {e.preventDefault();edit();}
      if (!Object.hasOwn(moves,e.key)) return;
      e.preventDefault();
      const [dx,dy]=moves[e.key];
      cursor.x=clamp(cursor.x+dx*.1);cursor.y=clamp(cursor.y+dy*.1);
      if (tool===2) edit();
      else {paint();report.textContent='Cursor at '+cursor.x.toFixed(1)+', '+(-cursor.y).toFixed(1)+'. Press Space to draw.';}
    });
    canvas.addEventListener('focus',paint);
    canvas.addEventListener('blur',paint);
    slider.addEventListener('click',()=>train(100));
    step.addEventListener('click',()=>{stop();train(1);});
    undo.addEventListener('click',()=>{stop();points.pop();net=neuralNet();update();});
    find('#rewind').addEventListener('click',()=>{stop();net=neuralNet();update();});
    root.querySelectorAll('[data-tool]').forEach((button,i)=>button.addEventListener('click',()=>select(i)));
    function load(name) {
      stop();pattern=name;
      points=presets[pattern]();net=neuralNet();cursor={x:0,y:0};
      root.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-set')===name)));
      select(0);update();
    }
    root.querySelectorAll('[data-set]').forEach(button=>button.addEventListener('click',()=>load(button.getAttribute('data-set'))));
    load(pattern);
  };
})();
