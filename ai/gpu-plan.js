// One copy of the model per GPU. Treat the busiest replica as the latency bound.
(() => {
  'use strict';
  const workloads=[
    ['Recipe chat',13,20], ['Support chat',11,64],
    ['Coding agent',15,6], ['Long documents',16,2]
  ];
  const n=value=>value.toLocaleString('en-US');
  const unit=suffix=>v=>n(v)+' '+suffix;
  const secs=ms=>(ms/1000).toFixed(2)+' s';
  const chats=k=>n(k)+(k===1?' chat':' chats');
  const context=v=>Math.round(2**v/64)*64;
  const inputs=[
    ['context','Peak tokens per chat',9,17,.25,13,v=>n(context(v))],
    ['users','Active chats',1,128,1,20,n],
    ['reply','Tokens in the reply',1,1000,1,101,n],
    ['first','Time to first token',50,3000,50,400,unit('ms')],
    ['target','Minimum writing speed',2,100,1,20,unit('tokens/s')],
    ['device','Device memory',16,192,1,80,unit('GiB')],
    ['weights','Model weights',2,160,1,50,unit('GiB')],
    ['other','Other memory in use',1,40,1,10,unit('GiB')],
    ['kv','Cache per token',16,512,16,128,unit('KiB')],
    ['bandwidth','Memory bandwidth',200,4000,50,2000,unit('GB/s')],
    ['compute','Math per chat per step',.1,5,.1,1,unit('ms')]
  ];

  // Both panels share a batch axis. Only the vertical scales differ.
  function plot(label,rate,selected,maxBatch,memCap,target=0) {
    const peak=Math.max(rate(1),rate(maxBatch),target);
    const top=peak>10?Math.ceil(peak*1.08):Math.ceil(peak*10.8)/10;
    const x=b=>10+212*(b-1)/(maxBatch-1), y=v=>98-88*v/top;
    const points=Array.from({length:maxBatch},(_,i)=>x(i+1)+','+y(rate(i+1))).join(' ');
    const limit=memCap<1?10:x(Math.min(maxBatch,memCap));
    const dot=x(selected);
    return `<div class="plan-curve">
      <div>${label} <b>${rate(selected).toFixed(1)} tok/s</b></div>
      <svg viewBox="-32 0 264 125" role="img" aria-label="${label} in tokens per second. ${rate(1).toFixed(1)} at one chat, ${rate(selected).toFixed(1)} at ${selected} and ${rate(maxBatch).toFixed(1)} at ${maxBatch}. Memory fits ${chats(memCap)}.">
        <path d="M222 10H10V98H222 M10 54H222" stroke="var(--edge)" fill="none"/>
        <rect x="${limit}" y="10" width="${222-limit}" height="88" fill="var(--rose)" opacity=".13"/>
        ${target?`<path d="M10 ${y(target)}H222" fill="none" stroke="var(--ink)" stroke-dasharray="4 4"/>`:''}
        <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M${dot} 10V98" stroke="currentColor" opacity=".5"/>
        <circle cx="${dot}" cy="${y(rate(selected))}" r="4.5" fill="currentColor" stroke="var(--paper)" stroke-width="1.5"/>
        <g fill="var(--muted)" font-size="12">
          <text text-anchor="end" x="3" y="14">${n(top)}</text>
          <text text-anchor="end" x="3" y="101">0</text>
          <text x="7" y="116">1</text><text x="116" y="116" text-anchor="middle">Chats per GPU</text>
          <text x="225" y="116" text-anchor="end">${maxBatch}</text>
        </g>
      </svg></div>`;
  }

  window.mountGpuPlan=(root,{range,slider,explain})=>{
    const find=s=>root.querySelector(s);
    const control=([id,...args])=>range('plan-'+id,...args);
    root.innerHTML=`<p class="gpu-lead">Start with 20 people asking for recipes at once. Add one more. Can everyone still get a fast reply?</p>
      <div role="group" aria-label="Workload examples" class="plan-examples">
        ${workloads.map(([name,power,count],i)=>`<button type="button" data-workload="${i}">
          <b>${name}</b><span>${count} × ${n(context(power))} tokens</span></button>`).join('')}
      </div>
      <div class="gpu-stage gpu-compare plan-stage">
        <div class="gpu-controls">
          <div class="between"><h2>Workload</h2><button type="button" class="wordlink" data-plan-reset>Reset all</button></div>
          <div class="plan-preview" aria-hidden="true"></div>
          ${inputs.slice(0,5).map(control).join('')}
          <p class="plan-hint">Peak tokens include the conversation and the reply. The writing speed applies to each chat after its first token.</p>
          <details><summary>Change the GPU and model</summary>
            ${inputs.slice(5).map(control).join('')}
            <p class="plan-hint">${explain('A GiB is 1,024 × 1,024 KiB. Bandwidth here uses decimal gigabytes per second.')}</p>
          </details>
        </div>
        <div class="plan-results">
          <div class="plan-verdict" role="status" aria-atomic="true"></div>
          <div class="plan-budget"></div>
          <div class="plan-curves"></div>
          <p class="plan-key"></p>
        </div>
      </div>
      <section class="plan-timing">
        <div><div class="eyebrow">One reply · Estimated</div><h2></h2><p></p></div>
        <div class="plan-timers"></div>
      </section>
      <details><summary>Check the math and assumptions</summary>
        <div class="plan-math"></div>
        <p>Each GPU holds a full model copy. Each step reads all the weights once, then does a little math for every active chat. We add those times here. The batching exercise shows an optimistic case where both happen at once.</p>
        <p>We assume constant batches, even distribution, a fixed first-token delay and no cache sharing. Real speeds also depend on cache reads, prompt processing and scheduling. Leave room for allocation overhead, traffic bursts and failures. Test your actual workload before buying capacity.</p>
        <a href="#gpu/memory">Explore splitting one model across devices →</a>
        <a href="#gpu/serve">See how the router can change the wait →</a>
      </details>`;
    const fields=Object.fromEntries(inputs.map(([id])=>[id,find('#gpu-plan-'+id)]));
    const examples=Array.from(root.querySelectorAll('[data-workload]'));
    function update(){
      const length=context(+fields.context.value);
      // Keep at least one token for the prompt, even in the shortest example.
      fields.reply.max=Math.min(1000,length-1);
      if(+fields.reply.value>length-1)fields.reply.value=length-1;
      const {users,reply,first,target,device,weights,other,kv,bandwidth:bw,compute:math}=
        Object.fromEntries(inputs.map(row=>[row[0],slider(root,'plan-'+row[0],row[6])]));
      examples.forEach((button,i)=>button.setAttribute('aria-pressed',context(workloads[i][1])===length && workloads[i][2]===users));
      const free=device-weights-other;
      const tokens=Math.floor(Math.max(0,free)*1048576/kv);
      const capacity=Math.floor(tokens/length);
      const read=weights*1073741824/(bw*1e6);
      const step=b=>read+math*b, each=b=>1000/step(b), total=b=>each(b)*b;
      const speed=Math.max(0,Math.floor((1000/target-read)/math+1e-9));
      const per=Math.min(capacity,speed);
      const copies=per?Math.ceil(users/per):0;
      const load=copies?Math.ceil(users/copies):1;
      const reason=capacity===speed?'Memory and speed both':capacity<speed?'Memory':'Writing speed';
      let heading,advice;
      if(!per){
        heading='Change the setup first';
        advice=free<=0?`Weights and workspace take ${weights+other} GiB of ${device} GiB. Use a larger GPU or smaller weights.`:
          !capacity?`One chat needs ${n(length)} cache slots. Only ${n(tokens)} fit. Shorten the context or use more memory.`:
          `Even one chat gets only ${each(1).toFixed(1)} tokens/s. Try faster memory or smaller weights.`;
        advice+=' Extra copies can’t fix a single chat.';
      }else{
        heading=copies===1?'1 GPU can serve this batch':`${copies} GPUs for ${chats(users)}`;
        advice=`${reason} ${capacity===speed?'limit':'limits'} one GPU to ${chats(per)}. `;
        if(copies>1)advice+=`Spread requests across ${copies} copies, with at most ${chats(load)} on each.`;
        else if(users*length===tokens)advice+='The cache is full. Leave room for longer replies before going live.';
        else if(users===per)advice+='One more chat would need another copy at this target.';
        else advice+=`There’s room for ${n(per-users)} more at this length and speed.`;
      }
      const action=copies===0?'Scale up or change the model':copies>1?'Scale out · Minimum estimate':'Minimum estimate';
      find('.plan-preview').textContent=copies?
        `${copies} ${copies===1?'GPU':'GPUs'} · ${secs(first+(reply-1)*step(load))} per reply`:action;
      find('.plan-verdict').innerHTML=`<div class="eyebrow">${action}</div>
        <h2>${heading}</h2><p>${advice}</p>`;
      const segments=Array.from({length:users},(_,i)=>`<i class="${i<capacity?'':'outside'}"></i>`).join('');
      find('.plan-budget').innerHTML=`<div><span>Memory fits <b>${chats(capacity)}</b></span>
        <span>Speed allows <b>${chats(speed)}</b></span></div>
        <div class="plan-strip" aria-hidden="true"><div style="width:${100*users*length/Math.max(tokens,users*length)}%">${segments}</div></div>
        <p>${chats(users)} ${users===1?'needs':'need'} ${n(users*length)} cache slots. One GPU has ${n(tokens)}.${capacity<users?' Stripes mark chats that won’t fit.':''}</p>`;
      const maxBatch=Math.min(128,Math.max(32,2**Math.ceil(Math.log2(users))));
      find('.plan-curves').innerHTML=plot('Per chat',each,users,maxBatch,capacity,target)+plot('All chats',total,users,maxBatch,capacity);
      find('.plan-key').textContent=`Dots show ${chats(users)} on one GPU. The dashed line marks ${target} tokens/s per chat.`+
        (capacity<maxBatch?' Shaded batches exceed memory. Their rates are hypothetical.':'');
      const timing=find('.plan-timing');
      timing.hidden=!copies;
      if(copies){
        const cost=step(load), full=first+(reply-1)*cost;
        find('.plan-timing h2').textContent=`${secs(full)} to finish`;
        find('.plan-timing p').textContent=reply===1?'A one-token answer is complete as soon as it starts. The sizing target still reserves capacity for longer answers.':
          `With ${chats(load)} on the busiest GPU, each gets ${each(load).toFixed(1)} tokens/s. Alone, one chat would finish in ${secs(first+(reply-1)*step(1))}.`;
        const bar=(a,b,v,w)=>`<div class="between"><span>${a}</span><span>${b}</span></div>
          <div class="plan-split" aria-hidden="true"><i style="width:${100*v/(v+w)}%"></i></div>`;
        find('.plan-timers').innerHTML=bar(`Read ${read.toFixed(2)} ms`,`Math ${(math*load).toFixed(2)} ms`,read,math*load)+
          bar(`First token ${secs(first)}`,`Writing ${secs(full-first)}`,first,full-first);
      }
      find('.plan-math').innerHTML=`<p><b>Memory.</b> ${device} GiB − ${weights} GiB of weights − ${other} GiB of other allocations leaves ${Math.max(0,free)} GiB for the cache. At ${kv} KiB per token that holds ${n(tokens)} tokens, or up to ${n(Math.floor(tokens/users))} per chat if all ${users} share one GPU.</p>
        <p><b>Speed.</b> Reading ${weights} GiB at ${n(bw)} GB/s takes ${read.toFixed(2)} ms. Add ${math} ms for each chat. At ${target} tokens/s each step must finish in ${(1000/target).toFixed(2)} ms. That allows ${chats(speed)} per GPU.</p>
        ${copies?`<p><b>Reply.</b> With ${chats(load)} on the busiest GPU, allow ${first} ms for the first token and ${reply-1} gaps of ${step(load).toFixed(2)} ms. Round only at the end.</p>`:''}`;
    }
    examples.forEach((btn,i)=>btn.onclick=()=>{
      fields.context.value=workloads[i][1];
      fields.users.value=workloads[i][2];
      update();
    });
    Object.values(fields).forEach(el=>el.oninput=update);
    find('[data-plan-reset]').onclick=()=>{
      inputs.forEach(row=>fields[row[0]].value=row[5]);
      update();
    };
    update();
  };
})();
