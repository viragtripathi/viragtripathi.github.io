const fs=require('fs'), assert=require('assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../journal/morphics/index.html'),'utf8'), json=html.match(/id="original">([\s\S]*?)<\/script>/)[1], full=html.split('<script>')[1].split('</script>')[0];
const doc={getElementById(){return {textContent:json}},querySelector(){return null},querySelectorAll(){return []}};
const ux=full.split('const modal=')[0].split('"use strict";')[1];
const {compose,chapterAt,results,raw,lines,gapModel,starts,cards}=new Function('document','matchMedia',ux+';return {compose,chapterAt,results,raw,lines,gapModel,starts,cards}')(doc,()=>({matches:false}));
const program = fs.readFileSync(require('path').join(__dirname,'../journal/morphics/morphics_followup_checks.py'),'utf8');
assert.equal(raw.split('\n').slice(954).join('\n'),program,'The appendix must match the download');
const output = require('child_process').execFileSync('python3',['-I','-'],{input:program,encoding:'utf8'});
assert.equal(output.trim(),lines.slice(943,949).join('\n'),'Printed results must match the paper');
const source=JSON.parse(json);
assert.equal(source.trimEnd().split('\n').length,1138);
assert.equal(results.length,13);
const decode=s=>s.replace(/<[^>]+>/g,'').replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
let checked=0;
for(let c=0;c<=15;c++){
 const rendered=compose(c);
 let visible=rendered.matchAll(/<(div|pre|h2|p)[^>]* data-start="(\d+)" data-end="(\d+)"[^>]*>([\s\S]*?)<\/\1>/g);
 const seen=new Set(),renderedLines=[];
 for(let [,tag,a,b,v] of visible){
   a=+a;b=+b;
   const str=decode(v);
   assert.equal(str,lines.slice(a-1,b).join('\n'),'text at '+a);checked++;
   for(let n=a;n<=b;n++){assert.equal(chapterAt(n),c);assert(!seen.has(n));seen.add(n);renderedLines.push(n)}
 }
 assert.deepEqual(renderedLines,renderedLines.slice().sort((a,b)=>a-b));
 for(let a=c===0?1:starts[c]+3;a<=Math.min(1138,starts[c+1]-2);a++){
   if(lines[a-1].trim()&&!seen.has(a))throw new Error('missing line '+a)
 }
}
console.log('Checked '+checked+' exact ranges. All body lines in order and intact. All 13 results present.');
for(let k=2;k<=12;k++)for(let m=2;m<=32;m++)for(let b=0;b<6;b++){
 let gm=gapModel(k,m,b);
 let min=0;while((m-min)*k>m-1)min++;
 assert.equal(gm.minimum,min);assert.equal(gm.passes,b>=gm.bits);assert.equal(gm.failures,Math.max(0,k*m-2**b*k));
}
assert.equal(gapModel(10,16,1).bits,4);assert.equal(gapModel(10,16,1).failures,140);
console.log('2,046 gap configurations pass. '+cards().length+' bytes of diagrams + card markup');
