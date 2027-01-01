// Inline diagrams for questions where the effect is easier to see than to describe.
(() => {
  'use strict';
  const examples={
    'load-data':backfill, 'cdc-pipeline':backfill, cutover:backfill,
    'isolation-levels':isolation, 'combine-rows':sets
  };
  function choices(root,labels,selected,update){
    const options=root.querySelector('.ds-options');
    options.innerHTML=labels.map(label=>`<button class="chip">${label}</button>`).join('');
    const buttons=Array.from(options.querySelectorAll('button'));
    buttons.forEach((button,index)=>button.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
      update(index);
    });
    buttons[selected].click();
  }

  function backfill(root){
    root.innerHTML=`<h3>Can the copy catch up?</h3>
      <p>After a snapshot, 90,000 changes are waiting. The source keeps adding 500 per second. Change how fast the destination applies them.</p>
      <label class="ds-range">Applied per second <output for="ds-speed"></output>
        <input id="ds-speed" type="range" min="200" max="1200" step="50" value="800"></label>
      <div class="ds-plot" aria-hidden="true"><span>180k</span><span>90k</span><span>0</span>
        <svg viewBox="0 0 300 120" preserveAspectRatio="none">
          <path d="M0 1H300 M0 60H300 M0 119H300" stroke="var(--line)" stroke-dasharray="3 3" fill="none"/>
          <path class="ds-area" fill="currentColor" opacity=".1"/>
          <path class="ds-curve" fill="none" stroke="currentColor" stroke-width="3" vector-effect="non-scaling-stroke"/>
        </svg>
        <div>Now<span>2½ min</span><span>5 min</span></div>
      </div>
      <div role="status"></div>`;
    const speed=root.querySelector('input');
    speed.oninput=()=>{
      const net=Number(speed.value)-500;
      speed.previousElementSibling.textContent=speed.value;
      const end=Math.max(0,90000-net*300);
      const x=net>300?90000/net:300;
      const path=`M0 60L${x} ${119-end/90000*59}H300`;
      root.querySelector('.ds-curve').setAttribute('d',path);
      root.querySelector('.ds-area').setAttribute('d',path+'V120H0Z');
      root.querySelector('.ds-plot').style.color=net>0?'var(--green)':'var(--rose)';
      const result=net>0?`Draining ${net}/s. The copy catches up in ${(90000/net/60).toFixed(1)} minutes.`:
        net===0?'The queue stays flat. Matching the arrival rate leaves no capacity to catch up.':
          `The queue grows by ${-net}/s. A longer wait makes the gap worse.`;
      root.querySelector('[role=status]').innerHTML=`<b>${end.toLocaleString('en-US')} changes waiting after 5 minutes</b>${result}`;
    };
    speed.oninput();
  }

  function isolation(root){
    root.innerHTML=`<h3>Who stays on duty?</h3>
      <p>Two reviewers both read the roster before either update. Each can leave only if someone else will stay. Compare two possible PostgreSQL outcomes.</p>
      <div class="inline ds-options"></div><div class="ds-roster" aria-hidden="true"></div>
      <div role="status"></div>`;
    choices(root,['Repeatable Read','Serializable'],0,protectedMode=>{
      root.querySelector('.ds-roster').innerHTML=`<span></span><b>Mina</b><b>Leo</b>
        <span>Read</span><i>2 on duty</i><i>2 on duty</i>
        <span>Write</span><i>Mina off</i><i>Leo off</i>
        <span>Result</span><i>Commit</i><i class="${protectedMode?'ds-safe':'ds-unsafe'}">${protectedMode?'Abort':'Commit'}</i>`;
      root.querySelector('[role=status]').innerHTML=protectedMode?
        '<b>1 reviewer remains</b>In this run Mina commits. PostgreSQL aborts Leo’s transaction. On retry he sees only himself on the roster and stays. Either transaction could be the one that aborts.':
        '<b>0 reviewers remain</b>Mina and Leo both commit. Each update changes a different row, so the shared snapshot lets both leave.';
    });
  }

  function sets(root,q,loadSQL){
    const a=[1,2,3,4], b=[3,4,5,6];
    const tile=(v,origin)=>`<i class="ds-cell ds-${v===null?'empty':origin}">${v??'NULL'}</i>`;
    root.innerHTML=`<h3>Where do the overlapping IDs go?</h3>
      <div class="ds-input"><b>A</b>${a.map(v=>tile(v,'a')).join('')}</div>
      <div class="ds-input"><b>B</b>${b.map(v=>tile(v,'b')).join('')}</div>
      <div class="inline ds-options"></div>
      <div class="ds-pairs" aria-hidden="true"></div><div role="status"></div>
      <button class="wordlink" id="ds-use">Try this SQL in the editor ↓</button>`;
    const ids=[...new Set([...a,...b])];
    const pairs=ids.map(i=>[a.includes(i)?i:null,b.includes(i)?i:null]);
    const cases=[
      ['UNION ALL', [...a,...b].map((v,i)=>tile(v,i<a.length?'a':'b')), 'Each input contributes all four rows, including both copies of 3 and 4.',
        'SELECT id FROM a UNION ALL SELECT id FROM b ORDER BY id;'],
      ['UNION', ids.map(i=>tile(i,a.includes(i)&&b.includes(i)?'both':a.includes(i)?'a':'b')), 'The IDs 3 and 4 now appear once each. The stripes mark values found in both inputs.',
        'SELECT id FROM a UNION SELECT id FROM b ORDER BY id;'],
      ['Inner join',pairs.filter(pair=>pair.every(v=>v!==null)), 'Only the pairs (3, 3) and (4, 4) match.',
        'SELECT a.id AS left_id, b.id AS right_id\nFROM a JOIN b ON a.id = b.id\nORDER BY a.id;'],
      ['Full join',pairs,'The two matches stay. Every unmatched ID gets NULL on the missing side.',q.code]
    ];
    choices(root,cases.map(c=>c[0]),3,index=>{
      const [,values,summary,sql]=cases[index];
      const rows=index<2?values:values.map(([l,r])=>`<span>${tile(l,'a')}${tile(r,'b')}</span>`);
      root.querySelector('.ds-pairs').innerHTML=rows.join('');
      root.querySelector('[role=status]').innerHTML=`<b>${rows.length} rows · ${index<2?'1 column':'2 columns'}</b>${summary}`;
      root.querySelector('#ds-use').onclick=()=>loadSQL(sql);
    });
  }

  window.showDataExample=(root,q,loadSQL)=>{
    if(!examples[q.id])return;
    const panel=document.createElement('div');
    panel.className='ds-example';
    const spoken=root.querySelector('.ds-spoken');
    spoken.parentNode.insertBefore(panel,spoken.nextElementSibling.nextSibling);
    examples[q.id](panel,q,loadSQL);
  };
})();
