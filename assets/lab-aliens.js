// Three tiny models, trained and tested entirely on the player's device.
(() => {
  'use strict';
  const names = ['Luma','Nova'];
  const colors = [['aqua','#80fff2','#02becf','#126290'],['orange','#ffe59d','#ff9931','#b83948']];
  const sample = (color, eyes, antenna = 0) => ({color, eyes, antenna, label: eyes-1});
  const initial = [sample(0,1),sample(1,2,1),sample(1,2),sample(0,1,1)];
  const describe = a => colors[a.color][0]+' alien with '+a.eyes+(a.eyes===1?' eye':' eyes');
  let artId = 0;
  function alien(a) {
    const id = 'skin' + artId++;
    const [,shine,body,shade] = colors[a.color];
    const eye = x => `<ellipse cx="${x}" cy="85" rx="17" ry="20" fill="#fff"/>
      <ellipse cx="${x+1}" cy="86" rx="12.5" ry="16" fill="#122043"/>
      <circle cx="${x+5}" cy="80" r="4.5" fill="white"/><circle cx="${x-3}" cy="93" r="2" fill="${shine}"/>`;
    return `<svg viewBox="0 0 180 160" role="img" aria-label="${describe(a)}">
      <defs><radialGradient id="${id}" cx=".33" cy=".19" r=".86">
      <stop stop-color="${shine}"/><stop offset=".48" stop-color="${body}"/><stop offset="1" stop-color="${shade}"/></radialGradient></defs>
      <ellipse cx="90" cy="149" rx="51" ry="5" fill="${body}" opacity=".17"/>
      <g class="wiggle">
      <g stroke="${body}" stroke-width="5" stroke-linecap="round" fill="${shine}">
      ${a.antenna ? '<path d="M71 53Q63 29 48 22M111 56Q116 33 132 22" fill="none"/><circle cx="48" cy="22" r="7"/><circle cx="132" cy="22" r="7"/>'
      : '<path d="M90 54Q83 26 97 17" fill="none"/><circle cx="97" cy="17" r="8"/>'}</g>
      <g fill="url(#${id})"><ellipse cx="63" cy="132" rx="19" ry="10"/><ellipse cx="117" cy="132" rx="19" ry="10"/>
      <path d="M31 105Q32 43 88 39Q144 38 149 105C155 147 26 147 31 105Z" stroke="${shine}" stroke-width="2"/>
      <ellipse cx="30" cy="109" rx="10" ry="16" transform="rotate(-32 30 109)"/>
      <ellipse cx="151" cy="99" rx="10" ry="16" transform="rotate(42 151 99)"/></g>
      <path d="M54 63q8-12 26-14" fill="none" stroke="#ffffff88" stroke-width="5" stroke-linecap="round"/>
      ${a.eyes===1 ? eye(90) : eye(68)+eye(112)}
      <path d="M80 111q10 12 20 0" stroke="#152441" stroke-width="4" fill="none" stroke-linecap="round"/>
      <g fill="#ffbea8" opacity=".8"><ellipse cx="52" cy="106" rx="9" ry="4"/><ellipse cx="128" cy="106" rx="9" ry="4"/></g>
      </g></svg>`;
  }

  // A one-split classifier. Choose the feature with the fewest training errors.
  // A tie goes to color, deliberately exposing a shortcut in the first sample.
  function train(rows) {
    const rules = [
      {name:'color', predict:a => a.color},
      {name:'eyes', predict:a => a.eyes-1}
    ];
    function errors(rule) {
      return rows.filter(a => rule.predict(a) !== a.label).length;
    }
    return errors(rules[0]) <= errors(rules[1]) ? rules[0] : rules[1];
  }

  function label(root, api) {
    const data = [];
    root.innerHTML = `<p class="task">Count the eyes. Give each visitor a name.</p>
      <div class="sorter">
        <div class="scanner"><span class="micro"></span><div class="visitor"></div></div>
        <div class="sort-side"><div class="bins">
          <button type="button" class="choice" data-label="0"><i class="eyes"></i>Luma<small>One eye</small></button>
          <button type="button" class="choice" data-label="1"><i class="eyes two"></i>Nova<small>Two eyes</small></button>
        </div><div class="collection" aria-label="Labeled examples"></div></div>
      </div>`;
    const find = s => root.querySelector(s);
    function show() {
      find('.collection').innerHTML = initial.map((a,i) => i<data.length
        ? '<div>'+alien(a)+'<span>'+names[a.label]+'</span></div>' : '<div>?</div>').join('');
      find('.micro').textContent = data.length+' / 4 labeled';
      find('.visitor').innerHTML = data.length < initial.length ? alien(initial[data.length]) : '';
    }
    root.querySelectorAll('[data-label]').forEach((button,index) => {
      button.addEventListener('click', () => {
        const a = initial[data.length];
        if (!a) return;
        if (a.label !== index) {
          api.say('Look closely at the big white eyes. '+(a.eyes===1?'One eye means Luma.':'Two eyes means Nova.'),'confused');
          return;
        }
        data.push(a);
        show();
        if (data.length === initial.length) {
          const rule = train(data);
          api.complete('You gave me four labeled examples. I got all four right by looking at '+rule.name+'! But what if the next Luma is orange?');
        } else {
          api.say(['','A Luma! That name is its label. Try the next visitor.','Halfway there! Do antennae matter?','One more example for my training set.'][data.length],'happy');
        }
      });
    });
    show();
  }

  function shortcut(root, api) {
    const training = initial.slice();
    const choices = [sample(1,2,1),sample(0,1),sample(1,1),sample(0,1,1)];
    const hidden = [sample(0,2),sample(1,1,1)];
    root.innerHTML = `<p class="task">Pick one example that proves color can fool Pip.</p>
      <div class="experiment">
        <div class="training"><span class="micro">What Pip learned from</span>
          <div class="sample-row">${initial.map(a => '<span>'+alien(a)+names[a.label]+'</span>').join('')}</div></div>
        <div class="test"><span class="micro">First test</span><div>${alien(hidden[0])}
          <div><s>Pip guessed Luma</s><strong>It’s a Nova</strong><small>Two eyes, even in aqua.</small></div></div></div>
      </div>
      <div class="pick-sample">${choices.map((a,i)=>'<button class="choice" type="button" data-example="'+i+'" aria-pressed="false">'+alien(a)+names[a.label]+'</button>').join('')}</div>
      <div class="experiment-foot"><p role="status">Lumas have one eye. Novas have two.</p>
        <button type="button" class="primary retrain" disabled>Train &amp; test</button></div>`;
    const options = [...root.querySelectorAll('[data-example]')];
    const button = root.querySelector('.retrain');
    const feedback = root.querySelector('.experiment-foot p');
    let chosen;
    options.forEach((option,i) => option.addEventListener('click',() => {
      options.forEach(item => item.setAttribute('aria-pressed',String(item===option)));
      chosen=choices[i];
      feedback.textContent = 'Adding an '+describe(chosen)+' to the training set.';
      button.disabled = false;
    }));
    button.addEventListener('click', () => {
      if (!chosen) return;
      const model = train([...training,chosen]);
      const score = hidden.filter(a => model.predict(a)===a.label).length;
      if (score === hidden.length) {
        api.complete('2 out of 2 on the test! An orange Luma broke the color shortcut. Counting eyes now works better than matching colors.');
      } else {
        feedback.textContent = 'Test score '+score+'/2. I still used color. Try an orange Luma.';
        api.say('More of the same can’t fix this. Find a Luma with a color I haven’t seen on a Luma before.','confused');
      }
    });
  }

  // Queries use a genuine one-nearest-neighbor classifier with two numeric features.
  function nearest(root,api) {
    const data = [[1,2,0],[3,8,0],[8,3,1],[9,8,1]];
    const questions = [[6,2],[2,6],[7,9]];
    let step = 0;
    root.innerHTML = `<p class="task">Tap the dot closest to the new signal ★.</p>
      <div class="radar-wrap">
        <div class="radar-frame"><div class="radar" role="group" aria-label="Map of signals, each square is one unit">
          <div class="target" role="img"></div>
          ${data.map(([x,y,c],i)=>`<button type="button" style="left:${10*x}%;bottom:${10*y}%" aria-label="${names[c]} at ${x}, ${y}" class="beacon b${c}"><span>${'ABCD'[i]}</span></button>`).join('')}
        </div></div>
        <div class="radar-hud"><span class="micro">Radio scanner</span><h3></h3>
          <p>Each dot is a call from an alien we know. The star is a mystery call.</p>
          <div class="legend"><span><i></i>Luma</span><span><i></i>Nova</span></div>
          <div class="distance" role="status"></div>
          <button type="button" class="primary next-signal" hidden>Next signal →</button>
        </div>
      </div>`;
    const find = s => root.querySelector(s);
    const marker = find('.target'), output = find('.distance'), next = find('.next-signal');
    const beacons = [...root.querySelectorAll('.beacon')];
    const distance = ([x,y]) => Math.hypot(x-questions[step][0],y-questions[step][1]);
    function show() {
      const [x,y] = questions[step];
      marker.style.left = x*10+'%';
      marker.style.bottom = y*10+'%';
      marker.setAttribute('aria-label','Unknown signal at '+x+', '+y);
      find('.radar-hud h3').textContent = 'Signal '+(step+1)+' of '+questions.length;
      output.textContent = 'Signal at ('+x+', '+y+'). Compare pitch → and volume ↑.';
      next.hidden = true;
      beacons.forEach(button => { button.disabled=false; button.classList.remove('match'); });
    }
    beacons.forEach((button,i) => button.addEventListener('click', () => {
      if (!next.hidden || step >= questions.length) return;
      const d = distance(data[i]);
      const closest = Math.min(...data.map(distance));
      const match = d === closest;
      const name = names[data[i][2]];
      output.textContent = 'ABCD'[i]+' is '+d.toFixed(1)+' squares away. '+(match ? 'Pip predicts '+name+'.' : 'Another dot is closer.');
      if (!match) {
        api.say('Measure a straight line to the star. Which dot is just a couple of squares away?', 'confused');
        return;
      }
      button.classList.add('match');
      api.say('The closest example is '+name+'. That’s my best guess for this new call.', 'happy');
      if (step === questions.length-1) {
        api.complete('Three signals matched! You used the nearest neighbor rule. A close match gives us a prediction, but we still need the real label to know if it’s right.');
      } else {
        next.hidden = false;
        next.focus({preventScroll:true});
      }
    }));
    next.addEventListener('click', () => {step++;show();beacons[0].focus({preventScroll:true});});
    show();
  }

  window.LabAliens = {label, shortcut, nearest};
})();
