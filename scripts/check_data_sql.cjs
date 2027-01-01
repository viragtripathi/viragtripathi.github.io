// Run the same worker, SQL and WebAssembly bundle as the Fieldbook. No server or npm install.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../ai');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const content = {window: {}};
vm.runInNewContext(read('content/data-sql.js'), content);
const questions = content.window.dataSql;
const worker = {
  onmessage: null,
  importScripts(file) {
    assert.equal(file, 'vendor/sqljs/sql-wasm.js');
    const init = require(path.join(root, file));
    worker.initSqlJs = ({locateFile}) => init({
      locateFile: name => path.join(root, locateFile(name))
    });
  }
};
vm.runInNewContext(read('data-worker.js'), worker, {filename: 'data-worker.js'});

async function run(setup, sql) {
  let result;
  worker.postMessage = response => { result = response; };
  await worker.onmessage({data: {setup, sql}});
  return result;
}

async function check() {
  assert.equal(questions.filter(q => q.group === 'sql').length, 6);
  assert.equal(questions.filter(q => q.group === 'postgres').length, 15);
  const runnable = questions.filter(q => q.setup);
  const byId = new Map(runnable.map(q => [q.id, q]));
  assert.equal(byId.size, 17);
  for (const q of runnable) {
    const actual = await run(q.setup, q.sqlite || q.code);
    assert.ifError(actual.error);
    assert.equal(actual.truncated, false, q.id);
    // Compare the posted values, including column names, row order and NULLs, across VM realms.
    assert.deepEqual(structuredClone(actual.columns), structuredClone(q.columns), q.id);
    assert.deepEqual(structuredClone(actual.rows), structuredClone(q.rows), q.id);
  }

  async function changed(id, change) {
    const q = byId.get(id);
    const result = await run(q.setup + '\n' + change, q.sqlite || q.code);
    assert.ifError(result.error);
    return structuredClone(result.rows);
  }

  const matched = await changed('combine-rows',
    'INSERT INTO a VALUES (3); INSERT INTO b VALUES (3),(3);');
  assert.equal(matched.filter(([a,b]) => a === 3 && b === 3).length, 6);
  assert.deepEqual(await changed('missing-pairs', 'DELETE FROM b WHERE abc_id = 2;'),
    [[1,'blue'],[2,null],[3,'green']]);
  assert.deepEqual(await changed('missing-ids', 'DELETE FROM orders;'), []);
  assert.deepEqual(await changed('running-revenue', "INSERT INTO sales VALUES ('2024-01-01',-2);"),
    [['2024-01-01',18,18],['2024-01-03',5,23]]);
  assert.deepEqual(await changed('login-streaks', `INSERT INTO logins VALUES
    (7,'2024-03-08'),(7,'2024-03-09'),(7,'2024-03-10'),
    (8,'2024-03-02'),(9,'2024-02-28'),(9,'2024-02-29'),(9,'2024-03-01');`), [[7],[9]]);
  assert.deepEqual(await changed('json-purchases', `INSERT INTO events VALUES
    (6,'{"action":"purchase","amount":"bad"}'),(7,'{"action":"purchase","amount":101}');`), [[1],[7]]);
  assert.deepEqual(await changed('no-returns','INSERT INTO returns VALUES (12);'), []);
  assert.deepEqual(await changed('top-decile','DELETE FROM customers WHERE customer_id > 10;'), [[1,100]]);
  assert.ok((await run('CREATE TABLE t(x);', 'DELETE FROM t RETURNING x;')).error);
  assert.ok((await run('', 'SELECT * FROM t;')).error, 'Runs must not share a database');
  const bounded = await run('', `WITH RECURSIVE n(i) AS (
    SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 105
  ) SELECT i FROM n;`);
  assert.equal(bounded.rows.length, 100);
  assert.equal(bounded.truncated, true);
  console.log('PASS: 17 SQL examples, edge cases, query-only mode, isolation and row limit.');
}

check().catch(error => { console.error(error); process.exitCode = 1; });
