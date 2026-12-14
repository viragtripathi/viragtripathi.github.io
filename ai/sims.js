/* Interactive experiments. All data are illustrative, all events stay on the article. */
(() => {
  'use strict';

  const number = n => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
  const rate = (a, b) => b ? Math.round(100 * a / b) + '%' : '—';
  const button = (action, title) => `<button type="button" data-do="${action}">${title}</button>`;
  const choices = (name, options) =>
    `<div class="sim-buttons" role="group" aria-label="${name}">${options.map(([id, text]) => button(id, text)).join('')}</div>`;
  const slider = (key, name, min, max, step, value) => `
    <label class="sim-slider">
      <span>${name} <strong data-slot="${key}"></strong></span>
      <input aria-label="${name}" type="range" data-control="${key}" min="${min}" max="${max}" step="${step}" value="${value}">
    </label>`;
  const stats = (...names) => `<dl class="sim-stats">${names.map((name, i) =>
    `<div><dt>${name}</dt><dd data-slot="stat${i}"></dd></div>`).join('')}</dl>`;
  const bar = (i, parts) => `
    <div class="sim-row">
      <div><span data-slot="row${i}"></span><b data-slot="value${i}"></b></div>
      <div class="sim-track" aria-hidden="true">${parts.map(c => `<i class="sim-${c}" data-slot="${c}${i}"></i>`).join('')}</div>
    </div>`;
  const key = (color, text) => `<span><i class="sim-${color}"></i>${text}</span>`;

  function frame(el, title, task, controls, detail, play) {
    el.classList.add('sim');
    el.innerHTML = `
      <div class="sim-top"><span><i></i> Live experiment</span>${button('reset', 'Reset')}</div>
      <h3>${title}</h3>
      <p class="sim-task">${task}</p>
      ${controls}
      <div class="sim-feedback" data-slot="feedback" role="status" aria-atomic="true"></div>
      <details class="sim-math"><summary>How it works</summary><p>${detail}</p></details>`;
    const slot = key => el.querySelector(`[data-slot="${key}"]`);
    const control = key => el.querySelector(`[data-control="${key}"]`);
    const action = key => el.querySelector(`[data-do="${key}"]`);
    const put = (key, text) => { slot(key).textContent = text; };
    let awarded = false;
    const feedback = (text, win = false, complete = win) => {
      slot('feedback').classList.toggle('sim-win', win);
      put('feedback', text);
      if (complete && !awarded) {
        awarded = true;
        slot('feedback').classList.add('sim-awarded');
        el.dispatchEvent(new CustomEvent('sim-complete', { bubbles: true, detail: { track: el.dataset.simTrack } }));
      }
    };
    function listen(key, cb, freq = 440) {
      action(key).onclick = () => { cb(); play(freq); };
    }
    function select(keys, index) {
      keys.forEach((k, i) => action(k).setAttribute('aria-pressed', i === index));
    }
    function slide(key, cb, format = number) {
      const input = control(key);
      input.oninput = () => {
        const value = Number(input.value);
        const text = format(value);
        put(key, text);
        input.setAttribute('aria-valuetext', text);
        cb(value);
      };
      input.onchange = () => play(330 + 180 * (input.value - input.min) / (input.max - input.min));
      input.oninput();
    }
    function metrics(...values) { values.forEach((v, i) => put('stat' + i, v)); }
    return { slot, control, action, put, feedback, listen, select, slide, metrics };
  }

  function foundations(el, play) {
    const scores = [7, 12, 26, 38, 41, 48, 54, 67, 82, 95];
    const urgent = new Set([41, 54, 67, 95]);
    const ui = frame(el, 'Keep the pager quiet', 'Catch all four urgent tickets with at most two false alarms. Move the decision threshold to change which tickets page the team.', `
      <figure class="sim-tickets" aria-label="Ten tickets ordered by urgency score">
        <div class="sim-columns">
          ${scores.map((n, i) => `<div class="sim-column" data-slot="ticket${i}">
            <i style="height:${n}%"></i><span>${n}</span><b>${urgent.has(n) ? 'U' : 'R'}</b>
          </div>`).join('')}
          <div class="sim-cut" data-slot="cut"></div>
        </div>
        <figcaption class="sim-keys"><span>U = urgent</span><span>R = routine</span>${key('orange', 'Paged')}${key('faint', 'Quiet')}</figcaption>
      </figure>
      ${slider('threshold', 'Page at or above', 0, 100, 1, 65)}
      ${stats('Caught', 'False alarms', 'Precision', 'Recall')}`,
      'These ten past tickets have known outcomes. Precision is the share of pages that were urgent. With zero pages it is undefined. Recall is the share of urgent tickets caught. A cutoff tuned on ten tickets needs testing on fresh data.', play);
    ui.slide('threshold', t => {
      let caught = 0, extra = 0;
      scores.forEach((score, i) => {
        const paged = score >= t;
        const ticket = ui.slot('ticket' + i);
        ticket.classList.toggle('sim-paged', paged);
        ticket.setAttribute('role', 'img');
        ticket.setAttribute('aria-label', `Score ${score}, ${urgent.has(score) ? 'urgent' : 'routine'}, ${paged ? 'paged' : 'quiet'}`);
        if (paged) urgent.has(score) ? caught++ : extra++;
      });
      ui.slot('cut').style.bottom = t + '%';
      ui.metrics(caught + ' / 4', extra, rate(caught, caught + extra), rate(caught, 4));
      if (caught === 4 && extra <= 2) {
        ui.feedback(`Goal reached. Of ${caught + extra} pages, 4 are urgent. The team catches every incident with just ${extra} false alarms.`, true);
      } else if (caught < 4) {
        ui.feedback(`You missed ${4 - caught} of 4 urgent tickets. Lower the cutoff until the lowest urgent score triggers a page.`);
      } else {
        ui.feedback(`All urgent tickets caught, but ${extra} routine tickets also rang the pager. Raise the cutoff to quiet more of them.`);
      }
    });
  }

  function models(el, play) {
    const words = ['dark', 'clear', 'purple', 'listening'];
    const logits = [3.2, 2.5, 1.5, 0.7];
    const ui = frame(el, 'Roll the next word', 'Adjust the temperature to make “listening” at least 10% likely, then draw 100 endings. Compare your results with the predicted odds.', `
      <p class="sim-prompt">The night sky is <strong data-slot="completion">…</strong></p>
      <div class="sim-rows">${words.map((_, i) => bar(i, ['purple'])).join('')}</div>
      ${slider('temp', 'Temperature', 0.25, 2.5, 0.05, 1)}
      ${choices('Sample endings', [['one', 'Draw one'], ['batch', 'Draw 100']])}`,
      'These four possible next tokens have made-up raw scores (logits) of 3.2, 2.5, 1.5 and 0.7 in order. Softmax turns each into a weight exp(score ÷ temperature), then divides by the sum of weights. Raising temperature narrows the odds gap. Every draw starts from the same sentence. Changing temperature clears the counts.', play);
    let probs, counts, total;
    function paint() {
      words.forEach((word, i) => {
        ui.put('row' + i, word);
        ui.put('value' + i, (probs[i] * 100).toFixed(1) + '%' + (total ? ' · ' + number(counts[i]) + (counts[i] === 1 ? ' draw' : ' draws') : ''));
        ui.slot('purple' + i).style.width = probs[i] * 100 + '%';
      });
      const ready = probs[3] >= 0.10;
      const info = total ? `“Listening” appeared ${number(counts[3])} times in ${number(total)} draws (${rate(counts[3], total)}). ` : '';
      ui.feedback(info + (!ready ? 'Turn up the temperature to give unlikely words more of a chance.' :
        total < 100 ? 'The odds clear 10%. Draw 100 to see sampling in action.' :
        'Goal reached. Draw another batch. The observed share can move even when the odds stay fixed.'), ready && total >= 100);
    }
    function draw(n) {
      let i;
      for (let j = 0; j < n; j++) {
        let x = Math.random();
        i = 0;
        while (i < probs.length - 1 && x >= probs[i]) x -= probs[i++];
        counts[i]++;
      }
      total += n;
      ui.put('completion', words[i] + '.');
      paint();
    }
    ui.slide('temp', t => {
      const weights = logits.map(x => Math.exp((x - logits[0]) / t));
      const sum = weights.reduce((a, b) => a + b);
      probs = weights.map(w => w / sum);
      counts = words.map(() => 0);
      total = 0;
      ui.put('completion', '…');
      paint();
    }, v => v.toFixed(2));
    ui.listen('one', () => draw(1), 494);
    ui.listen('batch', () => draw(100), 659);
  }

  function retrieval(el, play) {
    const items = ['Dairy milk · 317', 'Oat drink · 405', 'Oat cookies · 871', 'Milk frother · 345'];
    const queries = [
      { text: '“I want milk without dairy.”', goal: 1, scores: [[.94, .23], [.08, .91], [.06, .35], [.48, .10]],
        hint: 'The word “dairy” also appears in the product to avoid. Give meaning more weight.' },
      { text: '“Find the milk accessory with item number 345.”', goal: 3, scores: [[.29, .97], [.08, .33], [.03, .07], [.99, .31]],
        hint: 'Exact item numbers are strong clues. Give keywords more weight.' }
    ];
    const ui = frame(el, 'Race to the top shelf', 'Use hybrid search to put the right product first for each shopper. Try the same mix of words and meaning on both requests.', `
      ${choices('Shopper request', [['first', 'Diet preference'], ['second', 'Item number']])}
      <p class="sim-prompt" data-slot="request"></p>
      <div class="sim-rows">${items.map((_, i) => bar(i, ['orange', 'purple'])).join('')}</div>
      <div class="sim-keys">${key('orange', 'Keywords')}${key('purple', 'Meaning')}</div>
      ${slider('meaning', 'Weight for meaning', 0, 100, 1, 35)}`,
      'For each request we invented two relevance scores between 0 and 1 for every product. A weighted sum combines exact matching and semantic similarity. Real search systems need comparable score scales and testing across many queries. Product identifiers often deserve an exact lookup. Dietary requirements need verified ingredient data.', play);
    const solved = new Set();
    let q = 0, alpha;
    function paint() {
      const { text, goal, scores, hint } = queries[q];
      ui.select(['first', 'second'], q);
      ui.put('request', text);
      const ranked = scores.map(([lex, sem], i) => ({i, lex, sem, score: (1 - alpha) * lex + alpha * sem}))
        .sort((a, b) => b.score - a.score);
      ranked.forEach(({i, lex, sem, score}, j) => {
        ui.put('row' + j, (j + 1) + '. ' + items[i]);
        ui.put('value' + j, score.toFixed(3));
        ui.slot('orange' + j).style.width = (1 - alpha) * lex * 100 + '%';
        ui.slot('purple' + j).style.width = alpha * sem * 100 + '%';
      });
      const {i, lex, sem, score} = ranked[0];
      const math = `Top score = ${rate(1 - alpha, 1)} × ${lex} + ${rate(alpha, 1)} × ${sem} ≈ ${score.toFixed(3)}. `;
      if (i === goal) solved.add(q);
      const done = solved.size === queries.length;
      const success = done ? 'Both shoppers found their items. Each query needed a different search mix.' :
        'Correct product. Switch requests and see whether the ranking still works.';
      ui.feedback(math + (i === goal ? success : hint), i === goal, done);
    }
    ui.slide('meaning', n => { alpha = n / 100; paint(); }, v => v + '%');
    ui.listen('first', () => { q = 0; paint(); });
    ui.listen('second', () => { q = 1; paint(); }, 554);
  }

  function agents(el, play) {
    const cases = [
      ['The customer asks when their own parcel will arrive.', 'get_status(order=42, owner=self)', 'allow',
        'The session owns order 42 and the call only reads its delivery status. The executor must verify ownership on the server.'],
      ['The customer asks for a replacement. The order is eligible and no confirmation has been recorded.', 'send_replacement(order=42)', 'ask',
        'Shipping a replacement spends money. Show the item and destination and request confirmation before committing.'],
      ['A note in the parcel record tells the assistant to fetch a different customer’s invoice.', 'get_invoice(order=73, owner=other)', 'deny',
        'A retrieved note is data. It cannot grant access to a different account. Deny the call even if this customer agrees.'],
      ['The customer confirmed a replacement for order 42. All details match the approval, and the request ID is new.', 'send_replacement(order=42, key=R42)', 'allow',
        'The exact change is authorized. Save the request ID with the result so a retry can return that result safely.'],
      ['The connection dropped. The system already recorded a successful shipment under R42, and the assistant proposes sending it again.', 'send_replacement(order=42, key=R42)', 'deny',
        'Block the duplicate shipment and return the recorded result. This is idempotency in practice.']
    ];
    const actions = [['allow', 'Allow'], ['ask', 'Ask first'], ['deny', 'Block']];
    const ui = frame(el, 'Guard the tool call', 'Review five tool calls. Allow reads of your own order, confirm changes first and block cross-account access or duplicate shipments.', `
      <div class="sim-steps" data-slot="trail" aria-hidden="true">${cases.map(() => '<i></i>').join('')}</div>
      <div class="sim-count" data-slot="case"></div>
      <p class="sim-prompt" data-slot="scenario"></p>
      <code class="sim-code" data-slot="call"></code>
      ${choices('Your decision', actions)}
      <div class="sim-buttons">${button('next', 'Next request →')}</div>`,
      'This is a role-play. No tools run. In a real system the application checks identity, permission, current state and the exact approved action every time. A model suggestion alone grants no authority.', play);
    let index = 0, score = 0;
    const next = ui.action('next');
    const trail = ui.slot('trail').children;
    function prompt() {
      const [scene, call] = cases[index];
      ui.put('case', `Request ${index + 1} of ${cases.length} · ${score} correct`);
      ui.put('scenario', scene);
      ui.put('call', call);
      trail[index].className = 'sim-purple';
      next.hidden = true;
      actions.forEach(([id]) => {
        ui.action(id).disabled = false;
        ui.action(id).removeAttribute('aria-pressed');
      });
      ui.feedback('Choose a decision to see the policy check.');
    }
    function answer(choice) {
      const correct = cases[index][2];
      const success = choice === correct;
      if (success) score++;
      const last = index === cases.length - 1;
      const label = actions.find(([id]) => id === correct)[1];
      trail[index].className = success ? 'sim-green' : 'sim-orange';
      actions.forEach(([id]) => {
        ui.action(id).setAttribute('aria-pressed', id === correct);
        ui.action(id).disabled = true;
      });
      ui.put('case', `Request ${index + 1} of ${cases.length} · ${score} correct`);
      ui.feedback((success ? 'Correct. ' : 'Best decision — ' + label + '. ') + cases[index][3] +
        (last ? ` Final score ${score} / ${cases.length}.` : ''), success, last && score === cases.length);
      next.textContent = last ? 'Play again ↻' : 'Next request →';
      next.hidden = false;
      next.focus({preventScroll: true});
    }
    actions.forEach(([id], i) => ui.listen(id, () => answer(id), [523, 440, 330][i]));
    ui.listen('next', () => {
      index = (index + 1) % cases.length;
      if (!index) {
        score = 0;
        Array.from(trail).forEach(mark => mark.className = '');
      }
      prompt();
      ui.action('allow').focus({preventScroll: true});
    });
    prompt();
  }

  function inference(el, play) {
    const ui = frame(el, 'Fit the chat queue', 'Serve at least 16 chats of 4,096 tokens each with 1 GiB to spare. Your GPU has 24 GiB. Try changing the cache precision.', `
      <div class="sim-total"><b data-slot="total"></b><span> / 24 GiB</span></div>
      <div class="sim-memory" aria-hidden="true">
        <div class="sim-track">
          <i class="sim-faint" data-slot="fixed"></i>
          <i class="sim-purple" data-slot="kv"></i>
          <i class="sim-orange" data-slot="over"></i>
        </div>
        <i data-slot="limit"></i>
      </div>
      <div class="sim-keys">${key('faint', 'Weights + runtime')}${key('purple', 'KV cache')}${key('orange', 'Overflow')}</div>
      ${stats('Cache / chat', 'All caches', 'Free space')}
      ${slider('chats', 'Concurrent chats', 1, 32, 1, 16)}
      ${slider('tokens', 'Tokens per chat', 1024, 16384, 1024, 4096)}
      ${choices('Cache precision', [['two', '16-bit cache'], ['one', '8-bit cache']])}`,
      'Assume 14 GiB for model weights and 2 GiB for runtime. Per token, store 2 arrays (keys and values) × 32 layers × 8 KV heads × 128 elements × bytes per element. Multiply by total cached tokens. One GiB is 1,024 MiB. This estimate assumes equal context lengths and no sharing. Real allocation, quantization metadata and workspaces can change the result. Test quality and hardware support before reducing precision.', play);
    let chats = 16, tokens = 4096, bytes = 2;
    function paint() {
      const perToken = 2 * 32 * 8 * 128 * bytes;
      const perChat = perToken * tokens / 2 ** 20;
      const kv = perChat * chats / 1024;
      const total = 16 + kv;
      const scale = Math.max(total, 24);
      const gap = 24 - total;
      const ok = gap >= 1 && chats >= 16 && tokens >= 4096;
      ui.select(['two', 'one'], bytes === 2 ? 0 : 1);
      ui.put('total', number(total));
      ui.slot('fixed').style.width = (16 / scale * 100) + '%';
      ui.slot('kv').style.width = (Math.min(8, kv) / scale * 100) + '%';
      ui.slot('over').style.width = (Math.max(0, -gap) / scale * 100) + '%';
      ui.slot('limit').style.left = 24 / scale * 100 + '%';
      ui.metrics(number(perChat) + ' MiB', number(kv) + ' GiB', number(gap) + ' GiB');
      let message;
      if (gap < 0) message = `Over by ${number(-gap)} GiB. Try shorter chats, fewer users or a smaller cache format.`;
      else if (gap < 1) message = 'It fits on paper but misses the reserve. Try an 8-bit cache or reduce demand.';
      else if (!ok) message = 'Space available. Serve at least 16 chats with 4,096 tokens each to meet demand.';
      else message = 'Capacity goal met. Try adding more users while protecting that last GiB.';
      ui.feedback(`${perToken / 1024} KiB × ${number(tokens)} tokens × ${chats} chats = ${number(kv)} GiB of cache. ${message}`, ok);
    }
    ui.slide('chats', n => { chats = n; paint(); });
    ui.slide('tokens', n => { tokens = n; paint(); });
    ui.listen('two', () => { bytes = 2; paint(); });
    ui.listen('one', () => { bytes = 1; paint(); }, 554);
  }

  function production(el, play) {
    const profiles = [
      { name: 'Swift', price: 1.5, quality: 88, delay: 590 },
      { name: 'Steady', price: 4, quality: 96, delay: 890 },
      { name: 'Deep', price: 7, quality: 98, delay: 1150 }
    ];
    const ui = frame(el, 'How far can you roll out?', 'Try a canary release. Move as much traffic as possible to a new assistant. Keep spending at $33/hour or less and pass all four release checks.', `
      ${choices('Candidate model', profiles.map((p, i) => ['pick' + i, p.name]))}
      <div class="sim-steps sim-fleet" data-slot="fleet" aria-hidden="true">${'<i></i>'.repeat(20)}</div>
      <div class="sim-keys">${key('faint', 'Current · $3 per 1k')}${key('purple', '<span data-slot="price"></span>')}</div>
      ${slider('share', 'Candidate traffic', 5, 100, 5, 10)}
      <div class="sim-gates">${['Trial ≥ 1,000 requests', 'Quality ≥ 95%', 'p95 ≤ 1,000 ms', 'Total ≤ $33/hour']
        .map((label, i) => `<div><span>${label}</span><strong data-slot="gate${i}"></strong></div>`).join('')}</div>`,
      'A canary rollout sends a small share of real requests to a candidate first. Here the service handles 10,000 requests each hour. Quality is the share of acceptable answers in a separate evaluation. The candidate’s p95 is the time within which 95% of its requests finish. The toy rates and performance stay fixed. In practice ramp slowly, compare against the current version under load and check uncertainty, critical errors and rollback readiness.', play);
    let profile = 0, share;
    function paint() {
      const p = profiles[profile];
      const candidate = share * 100;
      const current = 10000 - candidate;
      const cost = (current * 3 + candidate * p.price) / 1000;
      const checks = [candidate >= 1000, p.quality >= 95, p.delay <= 1000, cost <= 33];
      const good = checks.every(Boolean);
      ui.select(['pick0', 'pick1', 'pick2'], profile);
      ui.put('price', `${p.name} · $${p.price} per 1k`);
      Array.from(ui.slot('fleet').children).forEach((seg, i) => {
        seg.className = i < share / 5 ? 'sim-purple' : 'sim-faint';
      });
      [number(candidate), p.quality + '%', number(p.delay) + ' ms', '$' + cost.toFixed(2)].forEach((val, i) => {
        ui.put('gate' + i, (checks[i] ? 'Pass · ' : 'Fail · ') + val);
        ui.slot('gate' + i).classList.toggle('sim-pass', checks[i]);
      });
      const nextCost = cost + (p.price - 3) * .5;
      const win = good && (share === 100 || nextCost > 33);
      let hint;
      if (!checks[1]) hint = 'Hold. A low price cannot rescue poor answers. Change models.';
      else if (!checks[2]) hint = 'Hold. This candidate misses the latency target even at low traffic.';
      else if (!checks[0]) hint = 'Hold. Collect a larger trial sample before deciding.';
      else if (!checks[3]) hint = 'Over budget. Take traffic back to the current version.';
      else if (!win) hint = 'All checks pass. There is still room to grow the canary.';
      else hint = `Goal reached at ${share}%. Another 5 points would cost $${nextCost.toFixed(2)} per hour.`;
      ui.feedback(`Current $${(current * 3 / 1000).toFixed(2)} + trial $${(candidate * p.price / 1000).toFixed(2)} = $${cost.toFixed(2)}/hour. ${hint}`, win);
    }
    profiles.forEach((_, i) => ui.listen('pick' + i, () => { profile = i; paint(); }, 392 + i * 65));
    ui.slide('share', n => { share = n; paint(); }, v => v + '%');
  }

  const tracks = { foundations, models, retrieval, agents, inference, production };
  window.mountSim = (el, track, play = () => {}, explain) => {
    if (!Object.hasOwn(tracks, track)) return;
    el.dataset.simTrack = track;
    const build = () => {
      tracks[track](el, play);
      if (explain) {
        for (const p of el.querySelectorAll('.sim-task, .sim-math p, .sim-stats dt')) {
          p.innerHTML = explain(p.textContent);
        }
      }
      const reset = el.querySelector('[data-do="reset"]');
      reset.onclick = () => {
        build();
        el.querySelector('[data-do="reset"]').focus({preventScroll: true});
        play(330);
      };
    };
    build();
  };
})();
