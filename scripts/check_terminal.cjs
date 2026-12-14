// Uses the same Domino test dependency as check_lab.cjs.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createWindow } = require('domino');
const html = fs.readFileSync(path.join(__dirname, '..', 'terminal.html'), 'utf8');

async function launch(alreadyFocused = false) {
  const { document } = createWindow(html);
  const input = document.querySelector('#cmd');
  let focused = document.body;
  Object.defineProperty(document, 'activeElement', { get: () => focused });
  Object.defineProperty(document, 'hasFocus', { value: () => true });
  Object.defineProperty(input, 'focus', { value: () => { focused = input; } });
  const window = { location: {}, matchMedia: () => ({matches: true}), addEventListener() {} };
  vm.runInNewContext(document.querySelector('script:not([src])').textContent,
    { document, window, setTimeout: queueMicrotask }, {filename: 'terminal.html'});
  if (alreadyFocused) focused = document.querySelector('.bar a');
  await new Promise(setImmediate);
  assert.equal(focused, alreadyFocused ? document.querySelector('.bar a') : input);
  function press(key, shiftKey = false) {
    const event = document.createEvent('Event');
    event.initEvent('keydown', true, true);
    Object.assign(event, { key, shiftKey });
    input.dispatchEvent(event);
    return event.defaultPrevented;
  }
  function type(text) {
    input.value = text;
    const event = document.createEvent('Event');
    event.initEvent('input', true, false);
    input.dispatchEvent(event);
  }
  return { input, press, type, window };
}

(async () => {
  await launch(true);
  const { input, press, type, window } = await launch();
  for (const value of ['', '  ', 'cat ', 'unknown']) {
    type(value);
    assert.equal(press('Tab'), false);
  }
  type('who');
  assert.equal(press('Tab', true), false);
  assert.equal(press('Tab'), true);
  assert.equal(input.value, 'whoami ');
  assert.equal(press('Tab'), false);
  type('cat de');
  assert.equal(press('Tab'), true);
  assert.equal(input.value, 'cat debezium-cockroachdb ');
  type('c');
  assert.equal(press('Tab'), true);
  assert.equal(press('Tab'), false, 'Tab should leave after ambiguous suggestions');
  type('hel');
  press('Escape');
  assert.equal(press('Tab'), false);
  assert.equal(input.value, 'hel');
  type('gui');
  press('Enter');
  assert.equal(window.location.href, 'index.html');
  console.log('PASS: terminal startup focus, Tab navigation, completion, Escape and gui');
})();
