// Compare policies on the same queue snapshot. Each replica processes its own prompts.
(() => {
  'use strict';
  const number = value => value.toLocaleString('en-US');
  const policies = [
    ['round', 'Round robin', 'Take turns. A is next.'],
    ['tokens', 'Fewest tokens', 'Pick the shortest backlog.'],
    ['cache', 'Cache-aware', 'Compare wait plus prefill.']
  ];

  function range(id, label, min, max, step, value) {
    return `<div class="gpu-range">
      <label for="serve-${id}">${label}<strong data-value="${id}"></strong></label>
      <input type="range" id="serve-${id}" min="${min}" max="${max}" step="${step}" value="${value}">
    </div>`;
  }

  function lane(name) {
    return `<div class="serve-lane" data-replica="${name}">
      <div class="serve-chip"><span class="serve-sr">Replica </span>${name}</div>
      <div class="serve-load">
        <div><span class="serve-backlog"></span><b class="serve-total"></b></div>
        <div class="serve-track" aria-hidden="true"><i></i><i></i></div>
        <div class="serve-times"></div>
      </div>
    </div>`;
  }

  const extras = `<div class="serve-more">
    <details>
      <summary>What software handles my question?</summary>
      <ol class="serve-stack">
        <li><b>Chat app</b> Sends the recipe and question, then displays each chunk of the reply.</li>
        <li><b>Gateway</b> Checks access and request limits. A short queue absorbs bursts and drops expired work.</li>
        <li><b>Router</b> Picks a healthy replica. An autoscaler watches demand and starts more copies as needed.</li>
        <li><b>Inference engine</b> Groups chats into batches and manages the KV cache. Examples include vLLM and SGLang.</li>
        <li><b>Runtime and kernels</b> A framework such as PyTorch dispatches work to GPU functions such as CUDA kernels.</li>
        <li><b>GPU</b> Reads model weights and cached values from memory and computes scores for the next token.</li>
      </ol>
    </details>
    <details>
      <summary>How many replicas do we need?</summary>
      <p>Each copy of the model can stream several chats. Double the reply time and each chat holds its place twice as long. What happens to the queue?</p>
      <div class="serve-sizing">
        ${range('rate', 'New chats per second', 1, 12, 1, 6)}
        ${range('time', 'Average time in service', 1, 8, 1, 4)}
        ${range('capacity', 'Chats per replica', 1, 16, 1, 8)}
        ${range('replicas', 'Ready replicas', 1, 12, 1, 4)}
      </div>
      <div id="serve-slots" aria-hidden="true"></div>
      <p id="serve-fleet" role="status"></p>
      <p>Each box represents one replica. Every dot is a slot. We assume even routing and steady arrivals. Test bursts and long replies before deciding how much spare capacity to keep.</p>
      <a href="#gpu/surge">Try a sudden traffic spike →</a>
    </details>
    <details>
      <summary>What if an entire region goes offline?</summary>
      <p>A global router checks which regions can serve the chat. It can keep follow-ups near a warm cache while the region is healthy. Each region has its own queue, router and replicas.</p>
      <div class="serve-regions">
        <div><b>East</b><span id="serve-east"></span></div>
        <div><b>West</b><span id="serve-west"></span></div>
      </div>
      <button class="btn" id="serve-outage" type="button"></button>
      <p id="serve-failover" role="status"></p>
      <p>A second cloud can add capacity. It also needs its own quotas, deployment tests and monitoring. Keep the model version consistent across sites.</p>
    </details>
    <details>
      <summary>How would I benchmark these routing policies?</summary>
      <p>Replay the same mix of short questions, long recipes and follow-ups at the same arrival times. Keep the model, tokenizer, precision, hardware and engine version fixed. Change only the routing rule.</p>
      <p>Measure cold starts separately. Repeat each warm run and compare time to first token, gaps between tokens, completions, errors and answer quality.</p>
      <p>Suppose 95 of 100 chats start within 1.5 seconds, but ten of those fail midway. Only 85 replies both start on time and finish successfully.</p>
    </details>
  </div>`;

  window.mountGpuServe = function(root) {
    root.innerHTML = `<p class="gpu-lead">“Can I replace the eggs?” The recipe and follow-up total 1,600 tokens. Three copies of the model can answer. Replica C handled the recipe earlier. How much of that work can it reuse?</p>
      <div class="gpu-stage gpu-compare serve-stage">
        <div class="gpu-controls">
          <h2>Choose a routing rule</h2>
          <div class="serve-policies" role="group" aria-label="Routing rule">
            ${policies.map(([id, label, note]) => `<button type="button" data-route="${id}"><b>${label}</b><small>${note}</small></button>`).join('')}
          </div>
          ${range('queue', 'Tokens ahead on C', 600, 3200, 200, 1200)}
          ${range('prefix', 'Tokens C can reuse', 0, 1400, 200, 1200)}
          <button type="button" class="wordlink" id="serve-reset">Reset example</button>
        </div>
        <div class="serve-chart">
          <h2>Time to first token</h2>
          <div class="serve-legend"><span>Queue wait</span><span>Read new tokens (prefill)</span></div>
          <div class="serve-lanes">${['A', 'B', 'C'].map(lane).join('')}</div>
          <div class="gpu-result" id="serve-answer" role="status" aria-atomic="true"></div>
        </div>
      </div>
      <p class="serve-model">A prefix is the beginning of a prompt. If it matches what C has in its KV cache, C can skip reading those tokens again. Here each replica reads four tokens per millisecond. We leave out network time, batching and competing output streams.</p>
      ${extras}`;

    const find = selector => root.querySelector(selector);
    const input = (id, unit) => {
      const control = find('#serve-' + id);
      const value = Number(control.value);
      const label = number(value) + unit;
      find(`[data-value="${id}"]`).textContent = label;
      control.setAttribute('aria-valuetext', label);
      return value;
    };
    const buttons = Array.from(root.querySelectorAll('[data-route]'));
    let policy = 'cache';
    function route() {
      const queue = input('queue', '');
      const prefix = input('prefix', '');
      const replicas = [
        {name:'A', ahead:2400, saved:0},
        {name:'B', ahead:400, saved:0},
        {name:'C', ahead:queue, saved:prefix}
      ].map(({name, ahead, saved}) => {
        const wait = ahead / 4;
        const read = (1600 - saved) / 4;
        return {name, ahead, wait, read, total:wait + read};
      });
      const shortest = key => replicas.reduce((a,b) => a[key] <= b[key] ? a : b);
      const fastest = shortest('total');
      const pick = policy === 'round' ? replicas[0] : policy === 'tokens' ? shortest('ahead') : fastest;
      for (const button of buttons) {
        button.setAttribute('aria-pressed', String(button.getAttribute('data-route') === policy));
      }
      // All bars use the same 1,200 ms axis, including when the policy changes.
      for (const r of replicas) {
        const row = find(`[data-replica="${r.name}"]`);
        row.setAttribute('data-picked', String(r === pick));
        row.querySelector('.serve-backlog').textContent = number(r.ahead) + ' tokens ahead';
        row.querySelector('.serve-total').textContent = number(r.total) + ' ms';
        row.querySelector('i:first-child').style.width = r.wait / 12 + '%';
        row.querySelector('i:last-child').style.width = r.read / 12 + '%';
        row.querySelector('.serve-times').textContent = `${r.wait} ms wait + ${r.read} ms prefill`;
      }
      const extra = replicas[2].wait - replicas[1].wait;
      const delta = pick.total - fastest.total;
      const verdict = delta ? `${fastest.name} could start ${delta} ms sooner.` :
        replicas[1].total === replicas[2].total ? 'B and C tie. B has less work waiting.' :
        `${pick.name} starts ${Math.abs(extra - prefix / 4)} ms sooner than ${pick.name === 'B' ? 'C' : 'B'}.`;
      find('#serve-answer').innerHTML = `<strong>Send to ${pick.name} · ${number(pick.total)} ms</strong>
        Compared with B, C waits ${extra} ms longer and saves ${prefix / 4} ms on prefill. ${verdict}`;
    }
    buttons.forEach(button => {
      button.onclick = () => { policy = button.getAttribute('data-route'); route(); };
    });
    find('#serve-queue').oninput = find('#serve-prefix').oninput = route;
    find('#serve-reset').onclick = () => {
      policy = 'cache';
      find('#serve-queue').value = find('#serve-prefix').value = '1200';
      route();
    };
    route();

    function size() {
      const rate = input('rate', '');
      const seconds = input('time', ' s');
      const demand = rate * seconds;
      const slots = input('capacity', '');
      const ready = input('replicas', '');
      const count = Math.ceil(demand / slots);
      const spare = ready * slots - demand;
      find('#serve-slots').innerHTML = Array.from({length:ready}, (_,i) =>
        `<div>${Array.from({length:slots}, (_,j) => j * ready + i < demand ? '<i></i>' : '<span></span>').join('')}</div>`
      ).join('');
      const verdict = spare < 0 ? `The queue grows by about ${Math.round(-60*spare/seconds)} chats per minute.` :
        spare >= slots ? 'You can lose one replica and still cover the average load.' :
        'You can cover average demand. Losing one replica would put you over capacity.';
      find('#serve-fleet').innerHTML = `${rate} chats/s × ${seconds} s = ${demand} active ${demand === 1 ? 'chat' : 'chats'} needed on average. That takes ${count} ${count === 1 ? 'replica' : 'replicas'} at ${slots} ${slots===1?'slot':'slots'} each, or ${count+1} with a spare. <b>${verdict}</b>`;
    }
    for(const control of root.querySelectorAll('.serve-sizing input'))control.oninput=size;
    size();

    let outage = false;
    function region() {
      for (const [area, used] of [['east', outage ? 0 : 20], ['west', outage ? 30 : 16]]) {
        const meter = find('#serve-' + area);
        meter.textContent = used ? `${used} of 30 slots in use` : 'Offline';
        meter.setAttribute('style', `--occupied:${used / 30 * 100}%`);
      }
      find('#serve-outage').textContent = outage ? 'Restore East' : 'Take East offline';
      find('#serve-failover').textContent = outage ?
        'West can take 14 of the 20 displaced chats. Six need a short wait or a busy message. Restarting in West requires the conversation history and permission to process it there.' :
        'West has 14 free slots. If East goes offline, can West take all 20 chats?';
    }
    find('#serve-outage').onclick = () => { outage = !outage; region(); };
    region();
  };
})();
