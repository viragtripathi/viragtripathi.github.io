// Offline prediction and evidence games. Only the optional NASA links need a connection.
(() => {
  'use strict';

  const endings = ['moons', 'stars', 'comets'];
  const prompt = 'I see';
  const original = ['I see stars.', 'I see moons.', 'I see stars.', 'I see comets.', 'I see stars.'];
  const symbols = {
    moons: '<path fill="currentColor" d="M21 14.5A9.7 9.7 0 0 1 9.5 3 9.6 9.6 0 1 0 21 14.5Z"/><path fill="#fffc" d="m17 1 1.3 4.5L22 7l-3.7 1.3L17 12l-1.3-3.7L12 7l3.7-1.5Z"/>',
    stars: '<path fill="currentColor" d="m10 1 2.6 8L21 12l-8.4 2.8L10 23l-2.7-8.2L0 12l7.3-3Z"/><path fill="#fff3ce" d="m20 1 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
    comets: '<path stroke="currentColor" stroke-linecap="round" stroke-width="1.5" d="m4 13 9-9m-1 8L22 2M11 20l9-9"/><circle cx="7.5" cy="16.5" r="6" fill="currentColor"/><circle cx="6" cy="17" r="2.3" fill="#fff"/>'
  };

  // Count continuations for our two-word context. Each observation has equal weight.
  function model(sentences) {
    const counts = {moons: 0, stars: 0, comets: 0};
    for (const example of sentences) {
      const [first, second, next] = example.slice(0, -1).split(' ');
      if (first + ' ' + second === prompt && endings.includes(next)) counts[next]++;
    }
    const total = Object.values(counts).reduce((a, b) => a + b);
    const top = Math.max(...Object.values(counts));
    const leaders = endings.filter(word => counts[word] === top);
    return {counts, total, leaders};
  }

  function predict(root, api) {
    let samples = original.slice(), editing = false, finished = false;
    const icon = word => `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">${symbols[word]}</svg>`;
    root.innerHTML = `<div class="ll-game ll-predict">
      <p class="ll-prompt" tabindex="-1">Pick the most likely next word after “${prompt} …”</p>
      <div class="ll-pair">
        <div class="ll-pane">
          <div class="ll-label">Training examples <span class="ll-total"></span></div>
          <div class="ll-stack">${endings.map(word => `
            <div class="ll-sample ll-${word}">
              ${icon(word)}<span>${prompt} <b>${word}.</b></span>
              <span class="ll-count"></span>
              <button type="button" class="ll-add" hidden aria-label="Add one example of I see ${word}">+</button>
            </div>`).join('')}</div>
        </div>
        <div class="ll-pane">
          <div class="ll-label">Next word <span class="ll-result" aria-live="polite"></span></div>
          <div class="ll-stack">${endings.map(word => `
            <button type="button" class="ll-word ll-${word}">
              <span class="ll-row"><b>${word}</b><span class="ll-prob"></span></span>
              <span class="ll-track"><span></span></span>
            </button>`).join('')}</div>
        </div>
      </div>
      <div class="ll-bottom">
        <span class="ll-note" role="status">The longer the bar, the more often that word came next.</span>
        <button type="button" class="ll-reset" hidden>Reset examples</button>
        <button type="button" class="ll-submit" hidden>Test Pip</button>
      </div>
    </div>`;

    const find = selector => root.querySelector(selector);
    const instruction = find('.ll-prompt'), test = find('.ll-submit'), reset = find('.ll-reset');
    const note = find('.ll-note');
    const rows = endings.map(word => {
      const example = find('.ll-sample.ll-' + word), button = find('.ll-word.ll-' + word);
      return {
        word, button, add: example.querySelector('.ll-add'), count: example.querySelector('.ll-count'),
        bar: button.querySelector('.ll-track span'), number: button.querySelector('.ll-prob')
      };
    });

    function refresh() {
      const {counts, total, leaders} = model(samples);
      find('.ll-total').textContent = total + ' lines';
      find('.ll-result').textContent = editing ? (leaders.length === 1 ? leaders[0] : 'Tie') : '';
      rows.forEach(({word, button, add, count, number, bar}) => {
        const fraction = counts[word] / total;
        count.textContent = '×' + counts[word];
        number.textContent = +(fraction * 100).toFixed(1) + '%';
        bar.style.transform = 'scaleX(' + fraction + ')';
        add.hidden = !editing;
        button.disabled = editing;
        button.classList.toggle('ll-best', editing && leaders.includes(word));
      });
      test.hidden = reset.hidden = !editing;
      return {counts, total, leaders};
    }

    rows.forEach(({word, button, add}) => {
      button.addEventListener('click', () => {
        if (finished || editing) return;
        const {counts, total, leaders} = model(samples);
        if (!leaders.includes(word)) {
          note.textContent = 'Try the word that appears in the most examples.';
          api.say('“' + word + '” appears once. Can you find the longest bar?', 'confused');
          return;
        }
        editing = true;
        instruction.textContent = 'Use + to make “comets” the only winner. Then test Pip.';
        note.textContent = 'Each + adds one whole sentence.';
        refresh();
        api.say('Right! “' + word + '” came next ' + counts[word] + ' out of ' + total + ' times.', 'happy');
        instruction.focus();
      });
      add.addEventListener('click', () => {
        if (finished || !editing) return;
        samples.push(prompt + ' ' + word + '.');
        const {counts, total, leaders} = refresh();
        const progress = 'Comet sightings · ' + counts.comets + ' of ' + total + '. ';
        note.textContent = progress + (leaders.includes('comets')
          ? leaders.length === 1 ? 'Ready to test!' : 'It’s a tie. Add one more.'
          : 'Its bar needs to be the longest.');
      });
    });
    reset.addEventListener('click', () => {
      if (finished) return;
      samples = original.slice();
      refresh();
      note.textContent = 'Back to five examples. Try adding a few comet sightings.';
    });
    test.addEventListener('click', () => {
      if (finished || !editing) return;
      const {leaders, counts, total} = model(samples);
      if (leaders.length !== 1 || leaders[0] !== 'comets') {
        const needed = Math.max(counts.moons, counts.stars) + 1 - counts.comets;
        note.textContent = 'Add ' + needed + ' more “I see comets” ' + (needed === 1 ? 'line.' : 'lines.');
        api.say(leaders.length > 1 ? 'I have a tie. The comet bar needs to win by itself.'
          : 'I still predict “' + leaders[0] + '.” Change the examples to change my guess.', 'thinking');
        return;
      }
      finished = true;
      api.complete('“I see comets.” That ending won with ' + counts.comets + ' of ' + total
        + ' examples. You changed my prediction by changing the data. Larger language models learn more complex patterns.');
    });
    refresh();
  }

  const files = [
    {
      name: 'Mercury', url: 'mercury/facts',
      facts: ['Mercury is closest to the Sun.', 'A year on Mercury lasts 88 Earth days.']
    },
    {
      name: 'Venus', url: 'venus/venus-facts',
      facts: ['Venus is second from the Sun.', 'Venus is the hottest planet because its thick atmosphere traps heat.'],
      evidence: 1
    },
    {
      name: 'Mars', url: 'mars/facts',
      facts: ['Rust gives Mars its red color.', 'Mars has two small moons.']
    },
    {
      name: 'Saturn', url: 'saturn/facts',
      facts: ['Saturn’s rings contain pieces of ice and rock.', 'Saturn is sixth from the Sun.']
    }
  ];

  function ground(root, api) {
    let current = files[0], selected = null, finished = false;
    root.innerHTML = `<div class="ll-game ll-ground">
      <p class="ll-prompt">Open a planet file and pick a fact that fixes Pip’s guess.</p>
      <div class="ll-guess"><span>Unchecked guess</span> “Mercury is the hottest planet in our solar system.”</div>
      <div class="ll-pair">
        <div class="ll-atlas" role="group" aria-label="Planet files">
          ${files.map(file => `<button class="ll-file" type="button">
            <span class="ll-orb ll-${file.name.toLowerCase()}" aria-hidden="true"></span>${file.name}
          </button>`).join('')}
        </div>
        <div class="ll-pane">
          <div class="ll-label"><span class="ll-name" aria-live="polite"></span>
            <a class="ll-source" target="_blank" rel="noopener noreferrer">NASA facts ↗</a>
          </div>
          <div role="group" aria-label="Select supporting evidence" class="ll-evidence">
            <button type="button" class="ll-fact"></button>
            <button type="button" class="ll-fact"></button>
          </div>
        </div>
      </div>
      <div class="ll-bottom">
        <span class="ll-note" role="status">Find evidence about heat. A true fact can still be irrelevant.</span>
        <button type="button" class="ll-submit" disabled>Send correction</button>
      </div>
    </div>`;

    const planets = [...root.querySelectorAll('.ll-file')];
    const facts = [...root.querySelectorAll('.ll-fact')];
    const note = root.querySelector('.ll-note'), submit = root.querySelector('.ll-submit');
    function open(file) {
      current = file;
      selected = null;
      submit.disabled = true;
      planets.forEach((planet,i) => planet.setAttribute('aria-pressed', String(files[i] === file)));
      root.querySelector('.ll-name').textContent = file.name;
      const source = root.querySelector('.ll-source');
      source.href = 'https://science.nasa.gov/' + file.url + '/';
      source.setAttribute('aria-label', 'NASA facts about ' + file.name + ' (opens in a new tab)');
      facts.forEach((button,i) => {
        button.textContent = file.facts[i];
        button.setAttribute('aria-pressed', 'false');
      });
    }
    planets.forEach((button,i) => button.addEventListener('click', () => {
      if (finished || current === files[i]) return;
      open(files[i]);
      note.textContent = 'Which fact tells us why a planet gets so hot?';
    }));
    facts.forEach((button,i) => button.addEventListener('click', () => {
      if (finished) return;
      selected = i;
      facts.forEach((fact,j) => fact.setAttribute('aria-pressed', String(j === i)));
      note.textContent = 'Source attached · NASA’s ' + current.name + ' file';
      submit.disabled = false;
    }));
    submit.addEventListener('click', () => {
      if (finished || selected === null) return;
      if (current.evidence !== selected) {
        note.textContent = current.evidence === undefined ? 'Hint — look in the second planet’s file.'
          : 'Look for the sentence about trapped heat.';
        api.say('That fact is true. Does it tell us which planet is hottest and why?', 'confused');
        return;
      }
      finished = true;
      const guess = root.querySelector('.ll-guess');
      guess.classList.add('ll-checked');
      guess.textContent = current.facts[selected];
      api.complete('Venus is hottest because its thick atmosphere traps heat. You grounded my answer by checking it against a reliable source.');
    });
    open(current);
  }

  window.LabLanguage = {predict, ground};
})();
