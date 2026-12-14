// Runs only the current editor contents after an explicit click. No server-side execution.
let engine;
async function load(){
  const indexURL='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
  importScripts(indexURL+'pyodide.js');
  return loadPyodide({indexURL});
}
onmessage=async ({data:source})=>{
  let py, globals;
  try{
    py=await (engine ||= load());
    postMessage({stage:'Running Python…'});
    await py.loadPackagesFromImports(source);
    globals=py.toPy({});
    let output='';
    const line=s=>{if(output.length<64000)output+=s+'\n'};
    py.setStdout({batched:line});py.setStderr({batched:line});
    await py.runPythonAsync(source,{globals});
    postMessage({ok:true,output});
  } catch(err){
    if(!py)engine=null;
    postMessage({ok:false,output:py?String(err).slice(-5000):'Python could not load. Check your connection to jsDelivr or download the notebook or script below.'});
  } finally {globals?.destroy()}
};
