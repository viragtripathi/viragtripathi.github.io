// One synthetic pond throughout. The score, outline and errors use the same model.
(() => {
  'use strict';
  const times = (n, make) => Array.from({length:n}, (_,i)=>make(i));
  const polar = (a,r) => [r*Math.cos(a),r*Math.sin(a)];
  const relu = x => Math.max(0,x);
  const fmt = x => String(+x.toFixed(2)).replace('-', '−');
  const samples = times(16, i => {
    const a=i*Math.PI/8;
    return [
      {xy:polar(a+.1,[.14,.32,.44,.47][i%4]), trail:0},
      {xy:polar(a,.84+.07*Math.sin(3*a)), trail:1}
    ];
  }).flat();
  const square = [[-1,-1],[1,-1],[1,1],[-1,1]];
  // Each opposite pair of hidden units measures one absolute projection.
  // Scale the diagonal terms so the feature equals 1 at (1,0) in either model.
  function distance(x,y,units,enabled) {
    const projections=[x,y];
    if(units===8)projections.push((x+y)/Math.SQRT2,(x-y)/Math.SQRT2);
    const f=enabled?relu:z=>z;
    return projections.reduce((sum,z)=>sum+f(z)+f(-z),0)/(units===4?1:1+Math.SQRT2);
  }
  function initial() {
    return {bias:0, layers:1, input:-1.5, units:4, enabled:true, height:false,
      steps:0, weight:1, intercept:-.1};
  }
  // Binary cross-entropy for the trail label. Keep the eight hidden units fixed.
  function evaluate(m) {
    let loss=0, dw=0, db=0;
    for(const {xy,trail} of samples) {
      const d=distance(...xy,8,true);
      const z=5*(m.weight*d+m.intercept);
      const p=1/(1+Math.exp(-z));
      loss+=Math.log1p(Math.exp(z))-trail*z;
      db+=5*(p-trail);
      dw+=5*(p-trail)*d;
    }
    const n=samples.length;
    return {loss:loss/n, dw:dw/n, db:db/n};
  }
  function update(m,action) {
    if(action==='train') {
      const {dw,db}=evaluate(m);
      m.weight-=.075*dw;
      m.intercept-=.075*db;
      m.steps++;
    } else if(action==='reset') Object.assign(m,initial());
    else if(action==='toggle') m.enabled=!m.enabled;
    else if(action==='height') m.height=!m.height;
    else {
      const [param,value]=action.split('=');
      m[param]=Number(value);
    }
  }
  // Clip the map square at score zero. The negative half-plane predicts water.
  function halfPlane(score) {
    const water=[],edge=[];
    square.forEach(([x,y],i)=>{
      const [u,v]=square[(i+1)%4], a=score(x,y), b=score(u,v);
      if(a<=0)water.push([x,y]);
      if((a<=0)!==(b<=0)) {
        const t=a/(a-b), point=[x+t*(u-x),y+t*(v-y)];
        water.push(point);
        edge.push(point);
      }
    });
    return {water,edge};
  }
  function modelFor(key,m) {
    if(key==='activation-line'||key==='activation-stack') {
      // s starts at 0.8x + 0.6y; every extra layer computes 0.8s + 0.08.
      const stack=key==='activation-stack', scale=stack ? .8**(m.layers-1) : 1;
      const b=stack ? .4*(1-scale) : m.bias;
      const score=(x,y)=>scale*(.8*x+.6*y)+b;
      const formula=`${fmt(.8*scale)}x + ${fmt(.6*scale)}y ${b<0?'−':'+'} ${fmt(Math.abs(b))}`;
      return {score,...halfPlane(score),formula,description:'Straight boundary'};
    }
    const train=key==='activation-train', units=train?8:m.units, enabled=train||m.enabled;
    const threshold=train?-m.intercept/m.weight:.58;
    const feature=(x,y)=>distance(x,y,units,enabled);
    const score=(x,y)=>feature(x,y)-threshold;
    // On each sector the feature is affine, so the contour has exact straight sides.
    const water=enabled?times(units,i=>polar(i*2*Math.PI/units,threshold)):square;
    const formula=train?`Step ${m.steps} · Loss ${evaluate(m).loss.toFixed(3)}`:
      enabled?`${units} ReLUs · Water if distance ≤ 0.58`:'No ReLU · All distances are zero';
    const description=enabled?`${units}-sided shoreline`:'Every point is classified as water';
    return {score,water,edge:enabled?[...water,water[0]]:[],formula,description,feature};
  }

  const gold='var(--gold)', green='var(--green)', ink='var(--ink)', bg='var(--bg)';
  const svg=(label,body)=>`<svg class="pond-plot" viewBox="0 0 560 344" role="img" aria-label="${label}">${body}</svg>`;
  const curve=(points,stroke,width=1,opacity=1,fill='none')=>
    `<polyline points="${points.map(p=>p.map(v=>v.toFixed(2)).join(',')).join(' ')}" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linejoin="round" fill="${fill}" fill-opacity=".16"/>`;
  const label=(x,y,text,color=ink)=>
    `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle">${text}</text>`;
  function hinge(value) {
    const x=280+72*value, y=258-72*relu(value);
    const rule=`ReLU(${fmt(value)}) = ${fmt(relu(value))}`;
    return svg(rule, times(7,i=>curve([[64+72*i,32],[64+72*i,266]],ink,1,.14)).join('')+
      times(4,i=>curve([[64,258-i*72],[496,258-i*72]],ink,1,.14)).join('')+
      curve([[280,24],[280,266]],ink,2,.5)+curve([[64,258],[502,258]],ink,2,.5)+
      curve([[64,258],[280,258],[496,42]],gold,6)+
      curve([[x,258],[x,y],[280,y]],green,2,.9)+
      `<circle cx="${x}" cy="${y}" r="19" fill="${green}" opacity=".2"/><circle cx="${x}" cy="${y}" r="10" fill="${green}" stroke="${bg}" stroke-width="3"/>`+
      label(140,92,'Output',green)+label(140,130,fmt(relu(value)),green)+
      [-3,0,3].map(n=>label(280+n*72,293,fmt(n))).join('')+label(280,332,'Input'))+
      `<div class="pond-calc">${rule}</div>`;
  }
  function pond(key,m) {
    const {score,water,edge,formula,description,feature}=modelFor(key,m);
    const raised=key==='activation-shore' && m.height;
    const project=([x,y],z=0)=>raised?[280+149*x-110*y,230+42*x+60*y-59*z]:[280+163*x,172-163*y];
    const base=xy=>project(xy);
    const surface=xy=>project(xy,feature(...xy));
    const board=curve([...square,square[0]].map(base),ink,1.5,.28,'var(--paper)');
    const grid=times(17,i=>i/8-1).flatMap(v=>[[[-1,v],[1,v]],[[v,-1],[v,1]]]);
    let art=board+grid.map(line=>curve(line.map(base),ink,1,.12)).join('');
    art+=curve(water.map(base),'none',0,0,green)+curve(edge.map(base),green,3.5);
    if(raised) {
      // Sample the rectified surface in both directions, then lift the decision contour.
      for(const [[x,y],[u,v]] of grid) {
        const line=times(17,i=>surface([x+(u-x)*i/16,y+(v-y)*i/16]));
        art+=curve(line,gold,1.45,.52);
      }
      for(const p of water)art+=curve([base(p),surface(p)],green,1.4,.7);
      art+=curve(edge.map(surface),green,3);
    }
    let correct=0;
    for(const {xy,trail} of samples) {
      const [x,y]=base(xy);
      const hit=Number(score(...xy)>0)===trail;
      correct+=Number(hit);
      art+=`<g transform="translate(${x} ${y})" stroke="${bg}" stroke-width="2">${
        trail?`<path d="M0 -10L10 0 0 10 -10 0Z" fill="${gold}"/>`:`<circle r="8" fill="${green}"/>`
      }${hit?'':`<path d="M-10 -10L10 10M-10 10L10 -10" stroke="${ink}" stroke-width="3"/>`}</g>`;
    }
    const count=`${correct} / ${samples.length} correct`;
    return svg(`${raised?'Height view':'Map'}. ${description}. ${count}.`,art)+
      `<div class="pond-legend"><span>● Water</span><span>◆ Trail</span><b>${count}</b></div>
       <div class="pond-calc">${formula}</div>`;
  }

  function exercise(root,key,m) {
    const target=root.querySelector('.figure-content'), controls=root.querySelector('.figure-actions');
    target.innerHTML=key==='activation-hinge'?hinge(m.input):pond(key,m);
    const ranges={
      'activation-line':['Bias','bias',-.75,.75,.05],
      'activation-stack':['Layers','layers',1,6,1],
      'activation-hinge':['Input','input',-3,3,.25]
    };
    // Keep the actual controls in place through input, autoplay and keyboard use.
    if(ranges[key]) {
      const [title,name,min,max,step]=ranges[key];
      if(!controls.querySelector('input'))controls.innerHTML=`<label class="weight-control">${title}
        <input id="pond-range" type="range" name="${name}" min="${min}" max="${max}" step="${step}">
        <output for="pond-range"></output></label>`;
      controls.querySelector('input').value=String(m[name]);
      controls.querySelector('output').textContent=fmt(m[name]);
      return;
    }
    const options=key==='activation-shore'?
      [['units=4','4 units',m.units===4],['units=8','8 units',m.units===8],
       ['toggle',m.enabled?'ReLU on':'ReLU off',m.enabled],['height',m.height?'Map view':'Height view']]:
      [['train','Train one step'],['reset','Reset']];
    for(const [action,title,pressed] of options) {
      let button=controls.querySelector(`[data-act="${action}"]`);
      if(!button) {
        button=document.createElement('button');
        button.className='chip';
        button.setAttribute('data-act',action);
        controls.appendChild(button);
      }
      button.textContent=title;
      if(pressed!==undefined)button.setAttribute('aria-pressed',String(pressed));
    }
  }
  window.mountActivations=(root,icon)=>window.mountVisualGuide(root,icon,{
    scenes:window.activationScenes, exercise, initial, update, style:'activation-guide',
    title:'Why neurons need <em>a bend</em>',
    label:'How activation functions change a decision boundary',
    input(m,slider) { m[slider.getAttribute('name')]=Number(slider.value); },
    demos:{
      'activation-line':['bias=-0.35','bias=-0.65','bias=0','bias=0.3','bias=0.55','bias=0'],
      'activation-stack':times(5,i=>'layers='+(i+2)),
      'activation-hinge':[-3,-2,-1,0,1,2,3].map(n=>'input='+n),
      'activation-shore':['height','height','units=8','toggle','toggle'],
      'activation-train':Array(7).fill('train')
    },
    after:`<p>The same 32 points appear in every pond view. Try getting all 32 right, then see if you can explain why the line alone can’t do it.</p>
      <a class="wordlink" href="../lab/index.html#studio">Draw your own data with Pip ${icon('arrow',16)}</a>`,
    details:`<details class="film-sources"><summary>See the math behind the pond</summary>
      <h3>Where does the line come from?</h3>
      <p>Each location has two coordinates, x and y. The first score is 0.8x + 0.6y + bias. A score of zero marks the edge. Scores at or below zero predict water.</p>
      <p>The layer experiment starts again with zero bias. Each extra layer replaces the score s with 0.8s + 0.08. After two layers that gives 0.64x + 0.48y + 0.08. The display rounds coefficients to two decimals.</p>
      <h3>How can four neurons surround a pond?</h3>
      <p>For x = −3, ReLU(x) gives 0 and ReLU(−x) gives 3. For x = 3 they trade places. Their sum is always |x|. Do the same with y and you get d = |x| + |y|. The points with d ≤ 0.58 form a diamond.</p>
      <p>Eight units add the two diagonal distances |x + y| / √2 and |x − y| / √2. Divide the new total by 1 + √2 to keep the same scale along the axes. The edge now has eight sides. Turn off ReLU and each opposite pair adds to zero everywhere.</p>
      <h3>What learns in the last scene?</h3>
      <p>The eight directions stay fixed. The model predicts the chance of a trail point with sigmoid(5 × (w × d + b)). It starts at w = 1 and b = −0.1. The shoreline sits where w × d + b = 0.</p>
      <p>Each click updates w and b using the gradient of mean binary cross-entropy over the 32 points, with a learning rate of 0.075. Loss can keep falling after every label is correct as the predictions become more confident.</p>
      <p>In a larger network the hidden weights can learn too. Smooth activations such as GELU and SiLU also introduce nonlinearity. Many transformer feed-forward layers use one of these functions.</p>
      <a class="wordlink" href="#chatbot">See how this fits into a chatbot ${icon('arrow',16)}</a>
    </details>`,
    sources:`<li><a href="https://developers.google.com/machine-learning/crash-course/neural-networks/activation-functions">Google · Activation functions</a></li>
      <li><a href="https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation">Google · Backpropagation</a></li>
      <li><a href="https://www.facebook.com/reel/1915461742772847">Inspiration · Overfitted AI and ML on Facebook</a></li>`
  });
})();
