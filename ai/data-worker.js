// One disposable, in-memory SQLite database per run. Only SQL crosses the worker boundary.
'use strict';
importScripts('vendor/sqljs/sql-wasm.js');
const runtime = initSqlJs({locateFile:file => 'vendor/sqljs/'+file});
onmessage = async ({data:{setup,sql}}) => {
  let db, statement;
  try {
    const SQL = await runtime;
    db = new SQL.Database();
    db.run(setup);
    db.run('PRAGMA query_only = ON');
    // Prepare one statement so a pasted script cannot silently execute secondary statements.
    statement = db.prepare(sql);
    const columns = statement.getColumnNames();
    if(!columns.length) throw Error('Use a SELECT query that returns columns.');
    const rows = [];
    let truncated = false;
    while(statement.step()){
      if(rows.length===100){truncated=true;break}
      const values = statement.get();
      if(values.length>40 || values.some(v=>v instanceof Uint8Array || String(v).length>4096))
        throw Error('This result is too wide. Select fewer columns or shorten large values.');
      rows.push(values);
    }
    postMessage({columns,rows,truncated});
  } catch(error) {
    postMessage({error:error.message || String(error)});
  } finally {
    statement?.free();
    db?.close();
  }
};
