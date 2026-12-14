(() => {
  'use strict';
  const cols = 7, rows = 5, size = cols * rows;
  const start = 21, base = 27, crystals = [8, 12], lava = [10, 17];
  const trials = 2400;
  // State records position and which crystals were already picked up.
  // The same crystal can only earn points once per trial.
  function train(bonus, penalty) {
    let seed = 9321;
    const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
    const table = Array.from({length: size * 4}, (_, state) => {
      const cell = state % size;
      const moves = [cell - cols, cell + cols, cell - 1, cell + 1];
      return moves.filter(n => n >= 0 && n < size &&
        (Math.abs(n - cell) === cols || Math.floor(n / cols) === Math.floor(cell / cols))
      ).map(n => {
        const before = Math.floor(state / size);
        const after = before | (n === crystals[0] ? 1 : n === crystals[1] ? 2 : 0);
        const reward = -1 + (after !== before ? bonus : 0)
          + (lava.includes(n) ? penalty : 0) + (n === base ? 20 : 0);
        return {cell: n, next: n + size * after, reward, q: 0};
      });
    });
    const best = state => table[state].reduce((a, b) => a.q >= b.q ? a : b);
    // Episodic tabular Q-learning. A fixed seed makes reward changes comparable.
    // No discount, so the learned return matches the points shown on screen.
    for (let trial = 0; trial < trials; trial++) {
      let state = start;
      for (let i = 0; i < 64; i++) {
        const options = table[state];
        const action = random() < .6 ? options[Math.floor(random() * options.length)] : best(state);
        const future = action.cell === base ? 0 : best(action.next).q;
        action.q += .55 * (action.reward + future - action.q);
        if (action.cell === base) break;
        state = action.next;
      }
    }
    const path = [];
    let state = start;
    while (state % size !== base && path.length < 30) {
      const action = best(state);
      path.push(action);
      state = action.next;
    }
    return path;
  }

  function icon(body) {
    return `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">${body}</svg>`;
  }
  const crystal = icon(`
    <ellipse cx="32" cy="56" rx="19" ry="3" fill="#32ffef" opacity=".24"/>
    <path d="M32 5 49 19 45 41 32 55 17 40 16 21Z" fill="#21dace" stroke="#acfff6" stroke-width="1.5"/>
    <path d="m32 5 9 21-17-1Z" fill="#a2fff3"/><path d="m16 21 8 4 8 30-15-15Z" fill="#12a8c2"/>
    <path d="m49 19-8 7-9 29 13-14Z" fill="#14769d"/><path d="m24 25 17 1-9 29Z" fill="#51f2e0"/>
    <path d="m32 5-8 20-8-4m8 4 17 1m-9-21 9 21 8-7" stroke="white" stroke-width="1.4"/>
    <path d="m49 4 1.7 5.3L56 11l-5.3 1.7L49 18l-1.7-5.3L42 11l5.3-1.7Z" fill="white"/>`);
  const vent = icon(`
    <path d="M7 30 16 14 34 9 51 17 58 36 46 51 29 56 11 47Z" fill="#8b2535" stroke="#ff7650" stroke-width="2"/>
    <path d="m10 32 17 3-1 16-12-6Zm8-15 8 12-15-1Zm4-1 15-3-9 12Zm27 4-4 10-11-2 7-13Zm5 14-7 11-7-9Zm-11 14-12 4-1-14Z" fill="#3e2334"/>
    <path d="m9 30 16 2 15-19-7 16 20 4-19 2 9 14-14-12-2 16-1-18Z" fill="#ff8941"/>
    <path d="m18 31 11-1 7-9-5 10 11 2-11 1-3 9-1-9Z" fill="#ffdf78"/>`);
  const dock = icon(`
    <path d="M6 41 32 29 58 41v7L32 60 6 48Z" fill="#995119"/>
    <path d="M6 41 32 29 58 41 32 53Z" fill="#51321f" stroke="#ffd275" stroke-width="2"/>
    <path d="m17 41 15-7 15 7-15 7Z" fill="#ffaf3f"/>
    <path d="M27 41V8" stroke="#fff2d2" stroke-width="3" stroke-linecap="round"/>
    <path d="M29 8 53 16 29 26Z" fill="#ffb235" stroke="#ffe2a3" stroke-width="1.5"/>`);
  const rover = icon(`
    <ellipse cx="32" cy="53" rx="25" ry="5" fill="#000" opacity=".6"/>
    <path d="M22 17 17 5" stroke="#dbe8ff" stroke-width="2"/><circle cx="17" cy="5" r="3" fill="#ffb13a"/>
    <rect x="11" y="28" width="42" height="22" rx="7" fill="#fa971e" stroke="#ffe0a5" stroke-width="1.7"/>
    <rect x="8" y="15" width="48" height="23" rx="10" fill="#eff6ff"/>
    <rect x="12" y="19" width="40" height="16" rx="7" fill="#152435"/>
    <path d="M25 25v4m14-4v4" stroke="#6efaf9" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M26 42h12" stroke="#fff8de" stroke-width="2.5" stroke-linecap="round"/>
    <g stroke="#b3c4e1" stroke-width="2" fill="#39465f">
      <circle cx="16" cy="47" r="8"/><circle cx="48" cy="47" r="8"/>
    </g>
    <circle cx="16" cy="47" r="3" fill="#ffae36"/><circle cx="48" cy="47" r="3" fill="#ffae36"/>`);
  const signed = n => n > 0 ? '+' + n : String(n).replace('-', '−');
  function choices(key, title, symbol, values) {
    return `<fieldset class="lr-choice"><legend>${symbol}${title}</legend><div>
      ${values.map(n => `<label><input type="radio" name="lr-${key}" value="${n}" ${n === 0 ? 'checked' : ''}>
        <span>${signed(n)}</span></label>`).join('')}
    </div></fieldset>`;
  }
  const x = n => n % cols;
  const y = n => Math.floor(n / cols);
  const point = n => (x(n) + .5) * 64 + ',' + (y(n) + .5) * 64;

  window.LabRover = function LabRover(root, api) {
    const cells = Array.from({length: size}, (_, n) => {
      const tile = n === base ? dock : crystals.includes(n) ? crystal : lava.includes(n) ? vent : '';
      return `<div class="lr-tile">${tile}</div>`;
    });
    root.innerHTML = `
      <p class="lr-task">Set the points to teach the rover to collect both crystals, avoid lava and reach the flag.</p>
      <div class="lr-stage">
        <div class="lr-map">
          <div class="lr-board" role="img" aria-label="The flag is straight ahead. Two crystals lie two rows above, with lava between them. The top row is safe.">
            ${cells.join('')}
            <svg class="lr-trail" viewBox="0 0 448 320" aria-hidden="true"><polyline fill="none" stroke="#ffbf50" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/></svg>
            <div class="lr-bot" aria-hidden="true">${rover}</div>
          </div>
          <div class="lr-readout">
            <span>${crystal}<b>0/2</b> crystals</span><span>${vent}<b>0</b> lava</span><strong>0 pts</strong>
          </div>
        </div>
        <div class="lr-controls">
          ${choices('crystal', 'Each crystal', crystal, [0, 1, 6])}
          ${choices('lava', 'Each lava tile', vent, [0, -1, -5])}
          <div class="lr-fixed">Each step −1 <span>${dock} Flag +20</span></div>
          <button type="button" class="lr-run">Train and run</button>
        </div>
      </div>`;
    const get = s => root.querySelector(s);
    const tiles = root.querySelectorAll('.lr-tile');
    const bot = get('.lr-bot');
    const trail = get('.lr-trail polyline');
    const button = get('.lr-run');
    const [gemsReadout, lavaReadout] = root.querySelectorAll('.lr-readout b');
    const scoreReadout = get('.lr-readout strong');
    const settings = get('.lr-controls');
    const reward = key => Number(get(`[name="lr-${key}"]:checked`).value);
    const reduced = () => document.documentElement.dataset.motion === 'off' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;
    let running = false;
    function display(n, dots, gems, hazards, score) {
      bot.style.transform = `translate(${x(n)*100}%, ${y(n)*100}%)`;
      trail.setAttribute('points', dots);
      gemsReadout.textContent = gems + '/2';
      lavaReadout.textContent = hazards;
      scoreReadout.textContent = score + ' pts';
    }
    function reset() {
      bot.classList.remove('lr-moving');
      tiles.forEach(t => t.classList.remove('lr-picked', 'lr-hot'));
      display(start, point(start), 0, 0, 0);
    }
    reset();
    settings.addEventListener('change', () => {
      reset();
      api.say('Each step costs a point. Will this detour be worth it?', 'thinking');
    });
    button.addEventListener('click', () => {
      if (running || api.signal.aborted) return;
      running = true;
      reset();
      button.setAttribute('aria-disabled', 'true');
      button.textContent = 'Training…';
      const path = train(reward('crystal'), reward('lava'));
      settings.querySelectorAll('fieldset').forEach(field => field.disabled = true);
      api.say(`The rover gets ${trials.toLocaleString('en-US')} practice runs. Let’s see the route it learned!`, 'thinking');
      let i = 0, gems = 0, hazards = 0, score = 0, dots = point(start);
      function step() {
        if (api.signal.aborted) return;
        bot.classList.add('lr-moving');
        button.textContent = 'Running…';
        const jump = reduced();
        do {
          const {cell, reward} = path[i++];
          score += reward;
          if (crystals.includes(cell) && !tiles[cell].classList.contains('lr-picked')) {
            gems++;
            tiles[cell].classList.add('lr-picked');
          }
          if (lava.includes(cell)) {
            hazards++;
            tiles[cell].classList.add('lr-hot');
          }
          dots += ' ' + point(cell);
          display(cell, dots, gems, hazards, score);
        } while (jump && i < path.length);
        if (i < path.length) setTimeout(step, 310);
        else setTimeout(finish, jump ? 300 : 600);
      }
      function finish() {
        if (api.signal.aborted) return;
        if (gems === 2 && !hazards && path[path.length - 1].cell === base) {
          button.textContent = 'Mission complete';
          api.complete('Both crystals, no lava! Rewarding crystals made a detour worthwhile. A bigger lava penalty taught the rover to take the safe route.');
          return;
        }
        running = false;
        button.textContent = 'Train again';
        button.removeAttribute('aria-disabled');
        settings.querySelectorAll('fieldset').forEach(field => field.disabled = false);
        api.say(gems < 2
          ? 'The rover skipped the crystals to save steps. Try giving each crystal more points!'
          : 'The rover crossed lava to save two steps. Make lava cost more than the detour!', 'confused');
      }
      setTimeout(step, reduced() ? 0 : 380);
    });
  };
})();
