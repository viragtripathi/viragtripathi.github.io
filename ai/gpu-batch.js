// Compare two schedulers using the same four arrivals as the Python lab.
(() => {
  'use strict';
  const recipes = ['Soup', 'Toast', 'Salad', 'Pasta'];
  const letters = 'ABCDEFGH';
  const presets = [[7, 1, 2, 3], [4, 4, 4, 4]];
  const steps = n => n + (n === 1 ? ' step' : ' steps');

  // Arrivals are in queue order. At elapsed time 0 we begin writing step 1.
  // A fixed group can admit new replies only when every lane is free.
  function schedule(lengths, continuous, slots = 2, arrivals = []) {
    const lanes = Array.from({length:slots}, () => []), starts = [];
    let next = 0;
    for (let t = 0; next < lengths.length; t++) {
      if (!continuous && lanes.some(row => row.length > t)) continue;
      for (const row of lanes) {
        if (next === lengths.length || (arrivals[next] ?? 0) > t) break;
        if (row.length > t) continue;
        starts.push(t + 1);
        for (let j = 0; j < lengths[next]; j++) row[t + j] = letters[next];
        next++;
      }
    }
    return {lanes, starts, end: Math.max(...lanes.map(row => row.length))};
  }

  function timeline({lanes, starts, end}, continuous, step, total) {
    const writing = lanes.map(row => row[step - 1]).filter(Boolean);
    const waiting = starts.map((start, i) => start > step ? letters[i] : '').filter(Boolean);
    const status = step > end ? 'All four replies finished.' :
      `Writing · ${writing.join(' + ')} &nbsp; Waiting · ${waiting.join(' + ') || 'none'}`;
    const cell = ch => ch ? `<span class="batch-${ch}">${ch}</span>` : '<span class="batch-empty"></span>';
    const columns = Array.from({length: total}, (_, i) =>
      `<div class="batch-column" ${i === step - 1 && i < end ? 'aria-current="step"' : ''}>
        ${i < end ? lanes.map(row => cell(row[i])).join('') : ''}
      </div>`).join('');
    const description = lanes.map((row, i) => `Slot ${i + 1}. ` +
      Array.from({length:end}, (_, t) => row[t] || 'idle').join(', ')).join('. ');
    return `<section class="batch-track">
      <div class="batch-line"><h3>${continuous ? 'Continuous' : 'Fixed pairs'}</h3><b>${steps(end)}</b></div>
      <p>${continuous ? 'Start the next reply in any free slot.' : 'Wait for both replies before starting a new pair.'}</p>
      <div class="batch-grid" role="img" aria-label="${description}">${columns}</div>
      <div class="batch-state">${status}</div>
    </section>`;
  }

  const dinner = [...recipes, 'Tacos', 'Cake', 'Curry', 'Stew'];
  const dinnerArrivals = [0, 0, 1, 2, 3, 5, 6, 8];
  const dinnerLengths = [6, 2, 4, 3, 8, 2, 5, 3];
  const rush = `<details class="batch-rush">
    <summary>What if the requests arrive at different times?</summary>
    <p>Eight diners ask for recipes over eight steps. Soup and Toast arrive together. Salad joins one step later. Change the number of slots and watch how long Salad waits.</p>
    <div class="batch-line">
      <div class="batch-slots">
        <label class="batch-line" for="batch-slots">Slots for replies <b></b></label>
        <input type="range" id="batch-slots" min="1" max="4" value="2">
      </div>
      <div class="batch-key"><span class="batch-queued"></span> Waiting <span class="batch-writing"></span> Writing</div>
    </div>
    <div class="batch-charts"></div>
    <p class="batch-insight" role="status" aria-atomic="true"></p>
  </details>`;

  function dinnerChart(name, {starts, end}, total) {
    const waits = starts.map((step, i) => step - 1 - dinnerArrivals[i]);
    const average = waits.reduce((sum, n) => sum + n, 0) / dinner.length;
    const rows = dinner.map((dish, i) => {
      const wait = waits[i], start = starts[i] - 1, arrived = dinnerArrivals[i], length = dinnerLengths[i];
      const block = (kind, at, n) => `<i class="batch-${kind}" style="grid-column:${at + 1}/span ${n}"></i>`;
      return `<div class="batch-dish" role="img" aria-label="${dish} arrives at time ${arrived}, waits ${steps(wait)}, writes for ${steps(length)}, finishes at ${start + length}.">
        ${dish}<div>${wait ? block('queued', arrived, wait) : ''}${block('writing', start, length)}</div>
      </div>`;
    }).join('');
    return `<section class="batch-chart" style="--ticks:${total}">
      <h3>${name}</h3>
      <div class="batch-stats">Average wait <b>${average.toFixed(1)}</b> steps · Finish at <b>${end}</b></div>
      ${rows}
      <div class="batch-axis" aria-hidden="true"><span>0</span>Elapsed steps<span>${total}</span></div>
    </section>`;
  }

  const roofline = `<details class="batch-roof">
    <summary>What sets the speed of one step?</summary>
    <p>Several chats can share a single read of the model’s weights. Each chat still needs its own math. Try 100 chats, then double one speed at a time.</p>
    <div class="batch-roof-grid">
      <div>
        <label class="batch-line" for="batch-size">Chats per step <b></b></label>
        <input id="batch-size" type="range" min="1" max="128" value="8">
        <label><input type="checkbox" id="batch-memory"> Double memory bandwidth</label>
        <label><input type="checkbox" id="batch-compute"> Double math speed</label>
      </div>
      <div class="batch-bars" role="status" aria-atomic="true"></div>
    </div>
    <p class="batch-note">This hypothetical GPU starts at 1 TB/s and 100 trillion operations/s. Reading 7 billion weights at 2 bytes each moves 14 GB. Each chat needs one multiply and one add per weight. We assume perfect overlap and skip cache traffic and scheduling costs.</p>
    <a href="#lab/roofline">Calculate the speed limit in Python →</a>
  </details>`;

  window.mountGpuBatch = root => {
    root.innerHTML = `<section class="batch-lab" aria-label="Compare batching policies">
      <p>Four people ask for recipes at once. The GPU can write two replies at a time. Each step adds one piece of text, called a <b>token</b>, to each active reply.</p>
      <div class="batch-board">
        <div class="batch-controls">
          <h2>Tokens per reply</h2>
          <div class="batch-presets" role="group" aria-label="Reply lengths">
            <button type="button">Mixed</button><button type="button">Equal</button>
          </div>
          <div class="batch-lengths">${recipes.map((name, i) => `<div class="batch-${letters[i]}">
            <label class="batch-line" for="batch-${letters[i]}"><span><b>${letters[i]}</b> ${name}</span><strong></strong></label>
            <input type="range" id="batch-${letters[i]}" min="1" max="9">
          </div>`).join('')}</div>
          <div class="batch-key"><span class="batch-empty"></span> Idle slot</div>
        </div>
        <div class="batch-compare">
          <div class="batch-plots"></div>
          <div class="batch-scrub">
            <button type="button" aria-label="Previous step">←</button>
            <input type="range" aria-label="Compare both schedules at this step" min="1">
            <button type="button" aria-label="Next step">→</button>
            <b></b>
          </div>
          <p class="batch-result" role="status" aria-atomic="true"></p>
        </div>
      </div>
      <div class="batch-note">Both schedules use equal step times and skip the time to read prompts. <a href="#lab/batch-scheduler">Run the scheduler in Python →</a></div>
      ${rush}
      ${roofline}
    </section>`;
    const find = selector => root.querySelector(selector);
    const sliders = Array.from(root.querySelectorAll('.batch-lengths input'));
    const buttons = Array.from(root.querySelectorAll('.batch-presets button'));
    const [prev, next] = Array.from(root.querySelectorAll('.batch-scrub button'));
    const cursor = find('.batch-scrub input');

    function compare() {
      const lengths = sliders.map(slider => {
        slider.parentElement.querySelector('strong').textContent = slider.value;
        return Number(slider.value);
      });
      buttons.forEach((b, i) => b.setAttribute('aria-pressed', presets[i].every((n, j) => n === lengths[j])));
      const fixed = schedule(lengths, false), live = schedule(lengths, true);
      const total = Math.max(fixed.end, live.end);
      cursor.max = total;
      const step = Math.min(total, Number(cursor.value));
      cursor.value = step;
      prev.disabled = step === 1;
      next.disabled = step === total;
      find('.batch-scrub b').textContent = `Step ${step}/${total}`;
      find('.batch-plots').innerHTML = timeline(fixed, false, step, total) + timeline(live, true, step, total);
      cursor.setAttribute('aria-valuetext', `Step ${step} of ${total}. Fixed pairs. ${find('.batch-state').textContent}. Continuous. ${find('.batch-track + .batch-track .batch-state').textContent}`);
      const saved = fixed.end - live.end, lead = fixed.starts[2] - live.starts[2];
      find('.batch-result').innerHTML = `<b>${saved ? 'Continuous batching saves ' + steps(saved) : 'Both finish in ' + steps(fixed.end)}.</b>
        ${lead ? 'C starts ' + steps(lead) + ' earlier, at step ' + live.starts[2] + ' instead of ' + fixed.starts[2] + '.' :
          'A and B finish together, so both schedules start C and D at step ' + live.starts[2] + '.'}`;
    }
    function preset(i) {
      sliders.forEach((slider, j) => slider.value = presets[i][j]);
      cursor.value = 2;
      compare();
    }
    buttons.forEach((button, i) => button.onclick = () => preset(i));
    sliders.forEach(slider => slider.oninput = compare);
    cursor.oninput = compare;
    prev.onclick = () => { cursor.value = Number(cursor.value) - 1; compare(); };
    next.onclick = () => { cursor.value = Number(cursor.value) + 1; compare(); };
    preset(0);

    const slots = find('#batch-slots');
    function rushHour() {
      const count = Number(slots.value);
      find('[for="batch-slots"] b').textContent = count;
      const fixed = schedule(dinnerLengths, false, count, dinnerArrivals);
      const live = schedule(dinnerLengths, true, count, dinnerArrivals);
      const total = Math.max(fixed.end, live.end);
      find('.batch-charts').innerHTML = dinnerChart('Fixed groups', fixed, total) + dinnerChart('Continuous', live, total);
      const lead = fixed.starts[2] - live.starts[2];
      find('.batch-insight').textContent = count === 1 ?
        `With one slot, every reply waits for the previous one. Both schedules take ${steps(fixed.end)}.` :
        `Salad starts ${steps(lead)} earlier with continuous batching. ${count === 2 ?
          'It takes Toast’s slot as soon as Toast finishes.' : 'A spare slot lets it start as soon as it arrives.'}
          All eight replies finish in ${live.end} steps, saving ${steps(fixed.end - live.end)}.`;
    }
    slots.oninput = rushHour;
    rushHour();

    function roof() {
      const chats = Number(find('#batch-size').value);
      const read = 14 / (find('#batch-memory').checked ? 2 : 1);
      const math = 14 * chats / (find('#batch-compute').checked ? 200 : 100);
      const time = Math.max(read, math);
      const bar = (label, ms) => `<div class="batch-line">${label}<b>${ms.toFixed(2)} ms</b></div>
        <div class="batch-meter"><i style="width:${100 * ms / 18}%"></i></div>`;
      find('[for="batch-size"] b').textContent = chats;
      find('.batch-bars').innerHTML = bar('Read weights', read) + bar('Do the math', math) +
        `One step takes at least <b>${time.toFixed(2)} ms</b>. ${read === math ? 'Both finish together.' :
          (read > math ? 'Reading weights' : 'Doing the math') + ' takes longer.'}`;
    }
    find('.batch-roof').oninput = roof;
    roof();
  };
})();
