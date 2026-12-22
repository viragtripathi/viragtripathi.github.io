// One replica sustains one new full-length chat per second in this teaching model.
(() => {
  'use strict';
  // A two-minute linear ramp. Order a second fleet immediately, then
  // top up to observed demand each minute. Only warm replicas take work.
  function incident(multiplier) {
    const peak = 40 * multiplier;
    const midway = (40 + peak) / 2;
    const demand = [40, midway, peak, peak, peak, peak, peak];
    const ready = [40, 40, 40, 40, 80, midway, peak];
    const moments = [
      'A feature sends visitors to the app. Start 40 more replicas immediately. They’ll be ready at 8:04.',
      `Demand is up to ${midway} chats per second. Start ${midway-80} more replicas, counting the 40 already warming up.`,
      `Demand hits ${multiplier}×. Start another ${peak-midway} replicas. The first wave still needs two minutes.`,
      `All ${peak-40} extra replicas are still loading or warming up. Keep serving on the original 40.`,
      `The first 40 pass their health checks. Capacity doubles, but demand is still ${multiplier}× normal.`,
      `Another ${midway-80} come online. Short replies can now cover new demand if they halve the work per chat.`,
      `The last ${peak-midway} are ready. Try “Queue all” to see why an earlier backlog still matters.`
    ];
    return {demand, ready, moments};
  }
  const clock = minute => `8:0${minute} pm`;

  // For the queue policy, integrate arrivals between snapshots. Replicas come
  // online in steps. A new arrival waits behind the entire existing line.
  function queueAt(minute, {demand, ready}) {
    let waiting = 0;
    for (let i = 0; i < minute; i++) {
      const rate = (demand[i] + demand[i + 1]) / 2;
      waiting = Math.max(0, waiting + 60 * (rate - ready[i]));
    }
    let remaining = waiting, seconds = 0;
    for (let i = minute; remaining > 0; i++) {
      const speed = ready[Math.min(i, ready.length - 1)];
      seconds += Math.min(60, remaining / speed);
      remaining -= 60 * speed;
    }
    return {waiting, seconds: Math.round(seconds)};
  }

  function outcome(minute, policy, scenario) {
    const {demand, ready} = scenario;
    const requests = demand[minute], capacity = ready[minute];
    if (policy === 'queue') {
      const {waiting, seconds} = queueAt(minute, scenario);
      const delay = `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
      return `<p class="surge-count"><b>${waiting.toLocaleString('en-US')}</b> chats waiting</p>
        <p>${waiting ? `A new arrival waits about ${delay} just to start. ${minute === 6 ?
          'The fleet can now match arrivals, but clearing the line takes extra capacity.' :
          'Each new chat joins the back of the line.'}` : 'Everyone can start now. Advance the clock to see the line build up.'}</p>
        <div class="surge-chat"><b>Any ideas for chickpeas?</b>
          <span>${waiting ? 'You’re in line. Waiting for a reply…' : 'Try chickpea toast. Start by mashing…'}</span></div>`;
    }
    const short = policy === 'short' && requests > capacity;
    const starts = Math.min(requests, capacity * (short ? 2 : 1));
    const missed = requests - starts;
    const message = missed ?
      `${missed} people get a retry message and keep their draft. ${short ?
        'Short replies let twice as many people start in this example.' :
        'Everyone who gets through receives the full recipe.'}` :
      short ? 'A quick answer now fits for everyone. Full recipes would still leave some people out.' :
        'Everyone can get a full reply. All available capacity is in use.';
    return `<p class="surge-count"><b>${starts}</b> of ${requests} chats start this second</p>
      <div class="surge-meter" aria-hidden="true"><i style="width:${100 * starts / requests}%"></i></div>
      <p>${message}</p>
      <div class="surge-chat"><b>Any ideas for chickpeas?</b>
        <span>${short ? 'Quick idea · Mash with olive oil and lemon. Spread on toast.' :
          'Try chickpea toast. Here’s a ten-minute recipe for two…'}</span>
        ${missed ? '<span class="surge-retry"><strong>At capacity</strong> · Your draft is saved. Please try again in 30 seconds.</span>' : ''}</div>`;
  }

  // The SVG uses minutes on x and replica counts on y. HTML labels stay
  // readable when the plot is compressed on a phone.
  const x = minute => minute * 100;
  const y = replicas => 320 * (1 - replicas / 440);
  function chart({demand,ready}) {
    const ticks = demand.slice(0, 3);
    const needed = demand.map((n, i) => `${x(i)} ${y(n)}`).join(' L');
    const fleet = ready.map((n, i) => i ? `H${x(i)} V${y(n)}` : `M0 ${y(n)}`).join(' ');
    const gap = ready.slice(0, -1).reverse().map((n, i) => `V${y(n)} H${x(5-i)}`).join(' ');
    return `<div class="surge-plot" role="img" aria-label="Full replies need 40 replicas at 8 pm, ${demand[1]} at 8:01 and ${demand[2]} from 8:02. Ready replicas stay at 40 until 8:04, then rise to 80, ${ready[5]} and ${ready[6]} in one-minute steps.">
      <svg viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="surge-hatch" width="14" height="14" patternUnits="userSpaceOnUse">
            <path d="M-1 1 L1 -1 M0 14 L14 0 M13 15 L15 13" stroke="var(--gold)" opacity=".23"/>
          </pattern>
        </defs>
        <path d="${ticks.map(n=>`M0 ${y(n)} H600`).join(' ')}" fill="none" stroke="var(--edge)"/>
        <path d="M${needed} ${gap} Z" fill="url(#surge-hatch)"/>
        <path d="${fleet} V320 H0 Z" fill="var(--green)" opacity=".09"/>
        <path d="M${needed}" fill="none" stroke="var(--gold)" stroke-width="3"/>
        <path d="${fleet}" fill="none" stroke="var(--green)" stroke-width="3" stroke-dasharray="6 4"/>
      </svg>
      ${ticks.map(n => `<span style="top:${100 * y(n) / 320}%">${n}</span>`).join('')}
      <div class="surge-cursor"><i></i><i></i></div>
    </div>`;
  }

  // Example hourly targets, starting at midnight. Charge five extra minutes
  // per increase and ten minutes of stabilization on each decrease.
  const hours = [8,7,6,5,5,5,7,9,12,13,13,14,16,16,16,18,21,24,30,36,40,30,20,12];
  function budget(multiplier) {
    const targets = hours.map(n => Math.ceil(n * multiplier));
    const total = targets.reduce((minutes, n, i) => {
      const delta = n - targets[(i + 23) % 24];
      return minutes + 60 * n + (delta > 0 ? 5 * delta : -10 * delta);
    }, 0) / 60;
    return {targets, total};
  }
  const weekday = budget(1), weekend = budget(1.2);
  function dailyPlan({targets, total}) {
    const peak = Math.max(...targets);
    const weeklyAverage = (5 * weekday.total + 2 * weekend.total) / 7;
    return `<div class="surge-daybars" role="img" aria-label="Hourly plan from midnight. Low of ${Math.min(...targets)} replicas before dawn, high of ${peak} at 8 pm.">
        ${targets.map((n, i) => `<i title="${i}:00 · ${n} replicas" style="height:${100*n/48}%"></i>`).join('')}
      </div>
      <div class="surge-axis"><span>Midnight</span><span>Noon</span><span>11 pm</span></div>
      <p><b>${Math.min(...targets)} to ${peak} replicas · ${total.toFixed(1)} replica-hours</b> including startup and cooldown.
        ${total > 432 ? `Over the daily budget. If weekdays can cover weekends, the week averages ${weeklyAverage.toFixed(1)} replica-hours per day.` :
          'Within the daily budget. Keep the rest for unexpected traffic.'}</p>`;
  }

  window.mountGpuSurge = root => {
    root.innerHTML = `<section class="surge-lab" aria-label="Dinner rush simulation">
      <p class="surge-brief">At 8 pm a recipe app gets featured. Traffic jumps <b><span class="surge-peak"></span> in two minutes</b>. Each replica runs one copy of the model. New replicas need <b>four minutes</b> to load and warm up.</p>
      <div class="surge-desk">
        <div class="surge-timeline">
          <div class="surge-head"><h3>Replicas for full replies</h3><span class="surge-clock"></span></div>
          <div class="surge-key"><span></span><span></span></div>
          <div class="surge-graph"></div>
          <div class="surge-scrub">
            <input type="range" min="0" max="6" step="1" value="2" aria-label="Move the clock through the dinner rush">
            <div class="surge-axis" aria-hidden="true"><span>8:00</span><span>8:02</span><span>8:04</span><span>8:06</span></div>
          </div>
          <p class="surge-now" role="status"></p>
          <div class="surge-scale"><span>Traffic spike</span>
            <div class="surge-options" role="group" aria-label="Traffic spike">
              ${[5,7,10].map(m=>`<button type="button" data-surge-scale="${m}">${m}×</button>`).join('')}
            </div>
          </div>
        </div>
        <div class="surge-route">
          <h3>What should new visitors see?</h3>
          <div class="surge-options" role="group" aria-label="How to handle new arrivals">
            <button type="button" data-surge-policy="short">Short replies</button>
            <button type="button" data-surge-policy="full">Full replies</button>
            <button type="button" data-surge-policy="queue">Queue all</button>
          </div>
          <div class="surge-result" role="status" aria-atomic="true"></div>
        </div>
      </div>
      <p class="surge-note">Move the clock and compare policies. This example assumes each replica can start one full reply per second or two short ones.</p>
      <details><summary>What would you ask before designing the system?</summary>
        <p>How quickly should a reply start? How often can we turn people away? What did the last outage look like? Ask for prompt and reply lengths, concurrent chats per replica, GPU quotas and the cost limit.</p>
        <p>Here, the normal targets are a first token in under 1.5 seconds for at least 95% of chats and fewer than 1% rejected. Once or twice a month, traffic can jump 5–10× in two to three minutes and stay high for 30–120 minutes. People prefer shorter answers to errors.</p>
      </details>
      <details><summary>Can we afford a normal day?</summary>
        <p>One replica running for one hour costs one replica-hour. The budget averages 18 replicas, or 432 replica-hours a day. Compare an example weekday with 20% more traffic on weekends.</p>
        <div class="surge-options" role="group" aria-label="Day of the week">
          <button type="button" data-surge-day="weekday">Weekday</button>
          <button type="button" data-surge-day="weekend">Weekend</button>
        </div>
        <div class="surge-plan" role="status" aria-atomic="true"></div>
        <p>Use past traffic to set hourly targets. Round up to whole replicas and start additions five minutes early. If the queue grows or active chats approach the limit measured in load tests, add more immediately. Count replicas already starting.</p>
        <p>After ten quiet minutes, stop assigning new chats to spare replicas. Let open replies finish before shutdown. The estimate excludes extra drain time and surprise spikes.</p>
      </details>
      <details><summary>How would you handle the four-minute gap?</summary>
        <p>Protect active streams. Route new requests to ready replicas with room in their cache. Offer concise answers under pressure. Save enough time for processing before allowing a short wait in line. If the line is full, keep the draft and say “We’re busy. Try again in 30 seconds.” Vary retry times so people don’t all return at once.</p>
        <p>The two reply policies here skip the wait and turn away excess arrivals. “Queue all” keeps every request in order for a full reply. It counts arrivals between clock ticks, subtracts available service, then estimates the delay using future capacity. It assumes nobody gives up or retries.</p>
        <p>Each wave needs GPUs, a roughly 140 GB model download per replica and a warm-up check. Confirm both the supply and the spending limit. <span class="surge-cost"></span> Test how much shorter answers actually save.</p>
      </details>
      <details><summary>What breaks first, and what would you monitor?</summary>
        <p>Watch the oldest waiting chat. As its wait grows, the first-token target is at risk. Compare incoming, admitted, shortened, rejected and retried requests. Fast replies can hide a high rejection rate.</p>
        <p>Track the 95th percentile of first-token delay and gaps between tokens, cache use, and requested versus ready replicas. If readiness stalls, check GPU supply and weight downloads. Restore full replies gradually once waits fall and spare capacity returns.</p>
        <a href="https://docs.vllm.ai/en/stable/design/metrics/">vLLM serving metrics</a>
        <a href="https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/">AWS on handling overload</a>
      </details>
    </section>`;
    const find = selector => root.querySelector(selector);
    const slider = find('.surge-scrub input');
    let policy = 'short', scenario;
    function update() {
      const minute = Number(slider.value);
      const {demand, ready, moments} = scenario;
      const loads = [demand[minute], ready[minute]];
      slider.setAttribute('aria-valuetext', clock(minute));
      find('.surge-clock').textContent = clock(minute);
      find('.surge-key span:first-child').textContent = `${loads[0]} needed`;
      find('.surge-key span:last-child').textContent = `${loads[1]} ready`;
      find('.surge-cursor').style.left = `${100 * minute / 6}%`;
      loads.forEach((n, i) => find(`.surge-cursor i:nth-child(${i + 1})`).style.top = `${100 * y(n) / 320}%`);
      find('.surge-now').textContent = moments[minute];
      find('.surge-result').innerHTML = outcome(minute, policy, scenario);
    }
    function options(attribute, initial, change) {
      const buttons = Array.from(root.querySelectorAll(`[${attribute}]`));
      function select(value) {
        buttons.forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute(attribute) === value)));
        change(value);
      }
      buttons.forEach(b => b.onclick = () => select(b.getAttribute(attribute)));
      select(initial);
    }
    slider.oninput = update;
    options('data-surge-scale', '7', value => {
      scenario = incident(Number(value));
      const extra = scenario.demand[2] - 40;
      find('.surge-peak').textContent = value + '×';
      find('.surge-graph').innerHTML = chart(scenario);
      find('.surge-cost').textContent = `Running ${extra} extra replicas for half an hour costs ${extra/2} replica-hours.`;
      update();
    });
    options('data-surge-policy', policy, value => {policy = value; update()});
    options('data-surge-day', 'weekday', value => {
      find('.surge-plan').innerHTML = dailyPlan(value === 'weekday' ? weekday : weekend);
    });
  };
})();
