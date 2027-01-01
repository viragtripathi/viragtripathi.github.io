(() => {
  'use strict';
  const docs = [
    ['Cloud Run · Authentication','https://cloud.google.com/run/docs/authenticating/service-to-service'],
    ['Cloud Run · Connect to Cloud SQL','https://cloud.google.com/sql/docs/postgres/connect-run'],
    ['Cloud SQL · Regional high availability','https://cloud.google.com/sql/docs/postgres/high-availability'],
    ['Datastream · PostgreSQL source','https://cloud.google.com/datastream/docs/configure-cloudsql-psql'],
    ['Datastream · BigQuery destination','https://cloud.google.com/datastream/docs/destination-bigquery'],
    ['BigQuery · Authorized views','https://cloud.google.com/bigquery/docs/authorized-views'],
    ['Cloud Run · Revision rollouts','https://cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration'],
    ['Cloud SQL · Disaster recovery','https://cloud.google.com/sql/docs/postgres/intro-to-cloud-sql-disaster-recovery'],
    ['Cloud SQL · Connection management','https://cloud.google.com/sql/docs/postgres/manage-connections'],
    ['Datastream · Network connectivity','https://cloud.google.com/datastream/docs/network-connectivity-options'],
    ['BigQuery · Change data capture','https://cloud.google.com/bigquery/docs/change-data-capture'],
    ['Cloud Run · Instance limits','https://cloud.google.com/run/docs/configuring/max-instances']
  ];
  const components=[
    ['Checkout','Signed request','A customer orders tea',
      'The shop sends an order ID, the product code and a price of 1,299 cents. It keeps that ID if the network drops before the receipt arrives.',
      'Only a trusted caller can invoke this service. In a storefront, verify the customer and derive the price on the server.',
      'system-of-record'],
    ['Cloud Run','Order API','Handle a retry safely',
      'A stateless container validates the request and writes one row. The database enforces a unique order ID even if two copies reach different containers.',
      'Return 201 for a new order, 200 for an identical retry and 409 if the same ID arrives with a different payload.',
      'containers'],
    ['Cloud SQL','PostgreSQL · HA','Commit in two zones',
      'PostgreSQL owns the order. Regional high availability (HA) synchronously replicates writes to storage in a second zone. Checkout can finish before analytics catches up.',
      'A zone failure drops connections. Reconnect and retry with the same ID. A standby in this region cannot cover the loss of the entire region.',
      'regional-recovery'],
    ['Datastream','Change capture','Copy committed changes',
      'Change data capture (CDC) reads the database log. An initial backfill copies existing rows while a stream picks up changes. The order service writes to just one database.',
      'Track replication lag and retained write-ahead log bytes. Delays can fill the source disk even when checkout still looks healthy.',
      'cdc-pipeline'],
    ['BigQuery','Reporting view','Keep scans off checkout',
      'Merge changes by primary key into an analytics table. A view groups the orders and sums the integer amounts. A sales dashboard and an assistant can share this definition.',
      'Backfill and streaming can overlap. Verify coverage and freshness before reporting. A change log in append-only mode needs a different query.',
      'oltp-olap'],
    ['Assistant','Grounded reply','Answer with evidence',
      'A restricted tool runs a fixed query against the approved view. It returns an order count, a total and a freshness check. The assistant explains those values.',
      'For a current receipt, use an authorized lookup on the order service. If the reporting copy is behind, withhold the current total and show the last verified value.',
      'fresh-answer']
  ];
  // Original isometric symbols. Each component remains a keyboard-operable HTML button.
  const tile=`<path fill="var(--block)" d="M6 49 50 29 94 49v7L50 77 6 56Z"/>
    <path fill="currentColor" fill-opacity=".18" d="M6 49 50 29 94 49 50 70Z"/><path d="m6 49 44 21 44-21M50 70v7M15 56l12 6m4 2 2 1"/>`;
  const drum=y=>`<g transform="translate(0 ${y})"><path fill="var(--block)" d="M24 11v11a26 9 0 0 0 52 0V11"/>
    <ellipse fill="var(--surface)" cx="50" cy="11" rx="26" ry="9"/><path opacity=".7" d="M30 20v4m4-3v4m4-2v4"/><circle fill="currentColor" cx="68" cy="22" r="1"/></g>`;
  const cube=(x,y)=>`<g transform="translate(${x} ${y})"><path fill="var(--block)" d="M0 8 17 0l17 8v17l-17 8-17-8Z"/>
    <path fill="var(--surface)" d="M0 8 17 0l17 8-17 8Z"/><path d="M17 16v17M4 15l8 4m-8 1 8 4m10-4 7-4"/></g>`;
  const drawings=[
    `<path fill="var(--block)" d="m26 13 7 2 5-4 6 2 6-4 6 2 6-4 12 4v40L42 63l-16-7Z"/>
    <path fill="var(--surface)" d="m26 13 16 6v44l-16-7Z"/><path d="m49 26 18-7m-18 14 14-5m-14 13 18-7m-18 17 6-2m6-2 6-2M31 25l6 3m-6 6 6 3"/>
    <path d="m14 25 5 2m-3 11 5-2M81 12v10m-5-5h10"/>`,
    cube(13,24)+cube(53,24)+cube(33,4)+`<path d="m38 43 12 6 12-6v13l-12 6-12-6Z" fill="var(--block)"/><path d="m48 51 6 2-6 4Z" fill="currentColor"/>`,
    drum(29)+drum(16)+drum(3)+`<ellipse cx="50" cy="14" rx="14" ry="4" opacity=".6"/>`,
    `<g fill="var(--block)"><path d="M16 48V19l11-6 11 5v30l-11 6Z M62 48V19l11-6 11 5v30l-11 6Z"/>
    <path d="m16 19 11 5 11-6m-11 6v30m35-35 11 5 11-6m-11 6v30"/></g>
    <path d="M27 32c11 12 20-14 46 0M27 43c23-13 26 14 46 0"/>
    <g fill="currentColor"><circle cx="42" cy="31" r="3"/><circle cx="56" cy="27" r="2"/><circle cx="61" cy="46" r="3"/><circle cx="49" cy="43" r="2"/></g>`,
    `<path fill="var(--block)" d="m21 46 16 7V30l-16-7Zm24 9 15-7V9l-15 7Zm23-10 14-7V18l-14 7Z"/>
    <path fill="var(--surface)" d="M21 23l10-5 16 7-10 5Zm24-7-10-5 15-7 10 5ZM68 25l-8-4 14-7 8 4Z"/>
    <circle fill="var(--block)" cx="58" cy="42" r="15"/><path stroke-width="4" d="m69 53 11 11"/><path d="M51 48v-7m7 7V33m7 15V38" stroke-width="3"/>`,
    `<path fill="var(--block)" d="M18 16q0-8 8-8h48q8 0 8 8v27q0 7-8 7H52L36 62V50H26q-8 0-8-7Z"/>
    <path fill="var(--surface)" d="M50 13q1 15 15 16-14 1-15 16-1-15-15-16 14-1 15-16Z"/>
    <path d="M68 15v9m-4-5h8M31 36v7m-4-4h8M22 13v29"/>`
  ];
  function glyph(i){
    return `<svg viewBox="0 0 100 80" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">${tile}${drawings[i]}</svg>`;
  }
  const formatMoney=n=>'$'+(n*1299/100).toFixed(2);
  const references=(external,indices)=>`<details class="ds-links"><summary>Architecture references</summary>${indices.map(i=>external(docs[i])).join('')}</details>`;
  function map(root,{icon,external,btn,explain:define}){
    const $=s=>root.querySelector(s);
    root.innerHTML=`<section class="ds-figure" aria-label="Google Cloud order pipeline simulation">
      <div class="ds-stage">
        <div class="ds-stagehead"><span class="ds-label"><i></i> Google Cloud · simulation</span>
          <button id="ds-trace" class="chip">${icon('play',13,true)} Trace order</button></div>
        <div class="ds-map">${components.map(([title,role],i)=>`<button class="ds-node n${i}" data-step="${i+1}" aria-pressed="false">
          ${glyph(i)}<b>${title}</b><small>${role}</small></button>`).join('')}
          ${['HTTPS','SQL','WAL','CDC','View'].map((name,i)=>`<div class="ds-wire w${i}" aria-hidden="true"><span>${name}</span><i></i></div>`).join('')}
        </div>
        <div class="ds-legend"><span>● &nbsp; Order write</span><span>● &nbsp; Replication</span><span>● &nbsp; Analytics &amp; AI</span></div>
      </div>
      <div class="ds-inspect">
        <div class="ds-pager"><span class="ds-label" id="ds-part"></span><div class="inline">
          <button id="ds-left" class="circle" aria-label="Previous component">${icon('back',16)}</button>
          <button id="ds-right" class="circle" aria-label="Next component">${icon('arrow',16)}</button>
        </div></div>
        <div id="ds-detail" aria-live="polite"></div>
      </div>
    </section>
    <section class="ds-sim" aria-label="Order and replication controls">
      <div class="ds-pager"><h2>What if the data falls behind?</h2><button class="wordlink" id="ds-reset">Reset</button></div>
      <p class="muted">${define('Pause CDC, place two orders and compare both stores. Then resume CDC to catch up.')}</p>
      <div class="ds-actions">
        <button class="btn primary" id="ds-buy">+ Place order</button>
        <button class="btn" id="ds-retry">Retry last ID</button>
        <button class="btn" id="ds-stream">Pause CDC</button>
        <button class="btn" id="ds-fail">Fail over database</button>
      </div>
      <div class="ds-counters">
        ${['Cloud SQL · orders','BigQuery · orders','Pending changes','Last committed ID'].map((v,i)=>`<div>${v}<b id="ds-kpi-${i}"></b></div>`).join('')}
      </div>
      <div id="ds-outcome" role="status"></div>
      <p class="small">Each click represents a completed step. A healthy stream catches up within that step. Here the assistant requires zero pending changes. Real systems measure end-to-end lag against a freshness target.</p>
    </section>
    <div class="ds-related">${btn('data/deploy','Deploy this design',true)}${btn('data/questions/fresh-answer','Practice the AI question')}${btn('lesson/tool-calling','How tools work')}</div>
    ${references(external,[0,1,2,3,4,5,10])}`;
    const nodes=Array.from(root.querySelectorAll('.ds-node'));
    let selected=0,orders,applied,paused,offline,zone,tour,retryId;
    const trace=$('#ds-trace');
    function inspect(i){
      selected=(i+nodes.length)%nodes.length;
      const [name,,title,explain,watch,question]=components[selected];
      nodes.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===selected)));
      $('#ds-part').textContent=`0${selected+1} / 06 · ${name}`;
      $('#ds-detail').innerHTML=`<h2>${title}</h2><p>${define(explain)}</p>
        <p class="ds-tip">${define(watch)}</p><a class="wordlink" href="#data/questions/${question}">Interview question ${icon('arrow',15)}</a>`;
    }
    function stop(){
      clearInterval(tour);tour=null;
      trace.innerHTML=document.body.classList.contains('still')?'Next step →':icon('play',13,true)+' Trace order';
    }
    function step(i){stop();inspect(i)}
    nodes.forEach((b,i)=>b.onclick=()=>step(i));
    $('#ds-left').onclick=()=>step(selected-1);
    $('#ds-right').onclick=()=>step(selected+1);
    trace.onclick=()=>{
      if(document.body.classList.contains('still'))return step(selected+1);
      if(tour)return stop();
      inspect(selected+1);
      if(selected===5)return;
      trace.innerHTML=icon('pause',12,true)+' Pause trace';
      tour=setInterval(()=>{inspect(selected+1);if(selected===5)stop()},4500);
    };
    document.addEventListener('motion',stop);
    const stream=$('#ds-stream'),fail=$('#ds-fail');
    function update(message){
      const lag=orders-applied;
      const synced=!offline&&!paused;
      const map=$('.ds-map');
      map.classList.toggle('ds-dberror',offline);
      map.classList.toggle('ds-lag',!synced);
      nodes[2].querySelector('small').textContent=offline?'Switching zones':'Primary · zone '+zone;
      nodes[3].querySelector('small').textContent=paused?'Paused':offline?'Disconnected':'Change capture';
      nodes[5].querySelector('small').textContent=synced?'Grounded reply':'Freshness check';
      stream.textContent=paused?'Resume CDC':'Pause CDC';
      fail.textContent=offline?'Reconnect':'Fail over database';
      [orders,applied,lag,'ord-'+(1031+orders)].forEach((n,i)=>$('#ds-kpi-'+i).textContent=n);
      $('#ds-outcome').innerHTML=`<div><b>Order service</b>${message}</div>
        <div><b>Assistant · “What are sales now?”</b>${synced?`The ${applied} orders total ${formatMoney(applied)}. The reporting copy is current.`:
        `I can’t verify the current total. The last verified report showed ${formatMoney(applied)} across ${applied} orders.`}</div>`;
    }
    function reset(){
      orders=applied=10;paused=offline=false;zone='A';retryId=1041;step(0);
      update('Ten orders at $12.99 each are already in both stores. The next order ID is ord-1042.');
    }
    function write(retry){
      if(!retry)retryId=1032+orders;
      if(offline){step(2);return update(`503 · No write for ord-${retryId} while switching zones. Reconnect, then retry the same ID.`)}
      if(retryId<=1031+orders){step(1);return update(`200 · ord-${retryId} already exists. The service returned the original receipt. No duplicate sale.`)}
      orders++;if(!paused)applied=orders;step(paused?3:2);
      update(`201 · ord-${1031+orders} committed in zone ${zone}. ${paused?'Analytics has not seen it yet.':'The reporting copy has caught up.'}`);
    }
    $('#ds-buy').onclick=()=>write(false);
    $('#ds-retry').onclick=()=>write(true);
    stream.onclick=()=>{
      paused=!paused;step(3);
      const pending=orders-applied;
      if(!paused&&!offline)applied=orders;
      update(paused?'Capture paused. Committed writes accumulate in PostgreSQL’s write-ahead log (WAL).':
        offline?'Capture is enabled but must wait for the new primary.':`Capture resumed. Applied ${pending} pending changes by order ID and checked both totals.`);
    };
    fail.onclick=()=>{
      offline=!offline;step(2);
      if(!offline){zone=zone==='A'?'B':'A';if(!paused)applied=orders}
      update(offline?'The primary is unavailable. Existing connections dropped. Try a write, then reconnect.':
        `The standby in zone ${zone} took over. Connections are open. ${paused?'Capture remains paused.':'Capture reconnected and both stores agree.'}`);
    };
    $('#ds-reset').onclick=reset;
    reset();
    return ()=>{clearInterval(tour);document.removeEventListener('motion',stop)};
  }

  const runbook=[
    ['Run the write path locally','Developer machine',
      'Unzip the starter. Follow the README to create the local passwords and start PostgreSQL 16 and the order service with Docker Compose. One database is enough for this exercise. No cloud account is required.',
      `docker compose up --build -d --wait
curl -i http://127.0.0.1:8080/orders \\
  -H 'Content-Type: application/json' \\
  -d '{"order_id":"ord-1042","sku":"tea","amount_cents":1299}'`,
      'Send the same request twice. Expect 201 then 200, with the same creation time. Change 1299 to 1399 and expect 409. Read back /orders/ord-1042 and check that the original amount survived.'],
    ['Protect the database','Platform team',
      'Use an isolated project, billing alerts and one region for the API and database. Create a regional Cloud SQL for PostgreSQL instance with backups and point-in-time recovery. Use an administrator for the schema migration and a narrowly scoped role for the service.',
      `SELECT current_user, current_database();
SELECT has_table_privilege(
  'orders_app', 'public.orders', 'DELETE'
) AS may_delete;`,
      'Check that the API role cannot delete orders. Keep credentials in Secret Manager. In staging, restore to a separate instance, run a business check and record how long it took.'],
    ['Release an authenticated API','Application team',
      'Test the image in CI, scan it and record its digest. Run the same image on Cloud Run under a dedicated service account. Grant access to the database connector and only the required secret. Pin the secret version. Require caller authentication and grant invocation only to the shop service.',
      `Caller with invoker permission
    ↓  HTTPS + identity token
orders-api  →  Secret Manager
    ↓  /cloudsql/PROJECT:REGION:orders-pg
orders.public.orders`,
      'The example uses the managed Cloud SQL connection and a public IP without an open allowlist. A health check tests the process. Check the database with a real order lookup. Verify an unauthenticated request is denied.'],
    ['Roll out a revision','Release owner',
      'For an update, add backward-compatible columns first and deploy with no traffic. Test the tagged revision directly. Start with a small canary, compare errors, p95 latency and database load by revision, and increase traffic only after enough requests have completed.',
      `Build → test → stage → 5% → 50% → 100%
                           ↘ route back on failure`,
      'Rehearse routing all traffic to the known-good revision. Keep both revisions compatible with stored data. A traffic rollback cannot undo writes, so remove obsolete columns only after the rollback window closes.'],
    ['Add a reporting copy','Data team · extension',
      'Plan a separate secure Datastream connection. For example, use a private database address and a reachable private network from Datastream. The API socket cannot be reused. Enable logical decoding during a maintenance window, scope a publication to public.orders and create a dedicated replication slot and least-privilege reader.',
      `PostgreSQL log → Datastream → BigQuery
public.orders                 analytics.public_orders`,
      'Start the backfill and ongoing CDC in merge mode. Compare IDs, counts and amounts at a common cutoff. Monitor lag, retained log bytes, disk headroom and warehouse apply times. Set a freshness target and a budget for merges.'],
    ['Ground the assistant','Analytics team · extension',
      'Publish a restricted reporting view. In this single-store example every order is in USD. Let a dashboard or a read-only tool access just that view. Compute totals in SQL and attach a verified sync timestamp. Keep raw customer records and credentials away from the model.',
      `-- GoogleSQL for the single-store demo
SELECT COUNT(*) AS orders,
       COALESCE(SUM(CAST(amount_cents AS NUMERIC)), 0)
         / 100 AS sales_usd
FROM \`analytics.public_orders\`;`,
      'Test duplicate events, stale data, missing permissions and empty results. Withhold an unverified current total. For multiple stores, enforce caller scope before aggregation. Track cost per answer and remove unused services, streams and replication slots when the lab ends.']
  ];
  function deploy(root,{icon,esc,btn,external,explain}){
    const $=s=>root.querySelector(s);
    root.innerHTML=`<div class="ds-release">
      <section>
        <div class="ds-pager"><span class="ds-label">Release simulator</span><button id="ds-clear" class="wordlink">Reset</button></div>
        <h2>Shift traffic in stages</h2>
        <p class="small">Inspect a simulated batch of 2,000 requests. A canary sends a small share to the new version before a wider release.</p>
        <div class="ds-allocation" aria-hidden="true"><i></i></div>
        <div class="ds-split"><span id="ds-stable"></span><span id="ds-candidate"></span></div>
        <div class="inline" id="ds-ramp">${[0,5,50,100].map(n=>`<button class="chip" data-percent="${n}">${n}%</button>`).join('')}</div>
        <label class="ds-check"><input id="ds-regression" type="checkbox"> Introduce a failing revision</label>
        <div id="ds-release-msg" role="status"></div>
        <button id="ds-backout" class="btn">Roll back to stable</button>
      </section>
      <section>
        <span class="ds-label">Capacity check</span><h2>Can the database keep up?</h2>
        <p class="small">Example limit of 100 connections, with 20 reserved. Count all active revisions, including old instances still draining.</p>
        <label class="ds-range">Total instances <output for="ds-units"></output><input id="ds-units" type="range" min="1" max="30" value="12"></label>
        <label class="ds-range">Connections per instance <output for="ds-slots"></output><input id="ds-slots" type="range" min="1" max="12" value="4"></label>
        <div id="ds-pool-chart" aria-hidden="true">${Array.from({length:40},()=>'<i></i>').join('')}</div>
        <div id="ds-budget" role="status"></div>
        <p class="small">Plan for peak demand. Include every worker’s pool or active connections. An instance cap can be briefly exceeded during scaling. Verify actual sessions under load.</p>
      </section>
    </div>
    <div class="ds-download"><div><div class="ds-label">Runnable starter · Python + PostgreSQL</div>
      <h2>Build the order service</h2>
      <p>Includes the API, schema, tests, Docker Compose and a Cloud Run deployment guide. The analytics and AI steps are design extensions. Cloud resources incur charges. Nothing here provisions them automatically.</p></div>
      <a class="btn primary" href="order-service.zip" download>${icon('download',17)} Download starter</a></div>
    <div class="ds-road">
      ${runbook.map(([title,owner,body,code,check],i)=>`<details ${i===0?'open':''}>
        <summary><span class="ds-label">0${i+1}</span><b>${esc(title)}</b><small>${esc(owner)}</small></summary>
        <div><p>${explain(body)}</p><pre tabindex="0"><code>${esc(code)}</code></pre><p class="ds-tip"><b>Verify</b> ${explain(check)}</p></div></details>`).join('')}
    </div><div class="ds-related">${btn('data/questions/cutover','Practice the cutover',true)}
      ${btn('data/questions/regional-recovery','Plan regional recovery')}${btn('lesson/llmops','Release an AI change')}</div>
      ${references(external,[0,1,2,3,4,5,6,7,8,9,10,11])}`;
    const shares=Array.from(root.querySelectorAll('[data-percent]'));
    const regression=$('#ds-regression'),units=$('#ds-units'),slots=$('#ds-slots');
    let share=5;
    function budget(){
      const count=Number(units.value)*Number(slots.value);
      for(const slider of [units,slots])slider.previousElementSibling.textContent=slider.value;
      const chart=$('#ds-pool-chart');
      Array.from(chart.children).forEach((bar,i)=>bar.className=i*2<count?'filled':'');
      chart.classList.toggle('over',count>80);
      $('#ds-budget').innerHTML=`<b>${count} / 80 connections</b>${count>80?`Over by ${count-80}. Reduce the per-instance limit or scale more gradually.`:`${80-count} connections left in this budget. Each block represents up to two connections.`}`;
    }
    function rollout(n){
      share=n;
      const count=20*n,bad=regression.checked;
      const errors=bad?count/10:0;
      $('.ds-allocation i').style.width=n+'%';
      $('#ds-stable').textContent=`Stable · ${100-n}%`;
      $('#ds-candidate').textContent=`New · ${n}%`;
      shares.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.percent)===n)));
      $('#ds-backout').disabled=n===0;
      $('#ds-release-msg').innerHTML=n===0?'<b>Stable revision only</b>No requests reach the new version. Verify recovery and reconcile any affected writes.':
        `<b>New revision · ${errors} errors in ${count} calls</b>${bad?`Roll back. The new version fails 10% of calls even though the overall error rate is ${(errors/20).toFixed(1)}%.`:
        'No errors in this sample. Check latency and capacity before accepting this stage.'}`;
    }
    shares.forEach(b=>b.onclick=()=>rollout(Number(b.dataset.percent)));
    $('#ds-backout').onclick=()=>rollout(0);
    regression.onchange=()=>rollout(share);
    units.oninput=slots.oninput=budget;
    $('#ds-clear').onclick=()=>{units.value=12;slots.value=4;regression.checked=false;budget();rollout(5)};
    rollout(5);budget();
    return ()=>{};
  }
  window.dataArchitecture={map,deploy};
})();
