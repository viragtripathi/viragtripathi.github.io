/* The same glossary powers flashcards, in-place definitions and term search.
   Keep the original term indices stable. A learner's saved cards use them. */
(() => {
'use strict';
const aliases = {
  'Model':['AI model','machine learning model'],
  'Training':['train a model','model training'],
  'Decision threshold':['threshold','cutoff'],
  'False positive':['false alarm'],
  'Validation':['model validation'],
  'Training set':['training data','training examples'],
  'Dataset':['data set'],
  'Neural network':['neural net'],
  'Loss function':['loss metric'],
  'Rectified linear unit (ReLU)':['rectifier'],
  'Token':['text token'],
  'Tokenizer':['tokenization'],
  'Positional encoding':['position vector','positional embedding'],
  'Causal mask':['causal masking','masked self-attention','causal attention'],
  'Probability distribution':['distribution of probabilities'],
  'Top-p sampling':['nucleus sampling','top-p'],
  'Diffusion model':['diffusion'],
  'Multimodal model':['multimodal AI'],
  'RAG':['retrieval-augmented generation','retrieval-augmented generation (RAG)'],
  'Lexical search':['keyword search'],
  'Multi-hop retrieval':['multi-step retrieval'],
  'RRF':['reciprocal rank fusion'],
  'Reranker':['reranking','re-ranking'],
  'Index':['search index'],
  'CDC':['change data capture'],
  'ACL':['access control list'],
  'ANN search':['approximate nearest neighbor search'],
  'k-NN':['k-nearest neighbors','k-nearest neighbor'],
  'L2 distance':['Euclidean distance'],
  'Function calling':['tool calling','tool call','function call'],
  'MCP':['model context protocol','model context protocol (MCP)'],
  'Agent':['AI agent'],
  'AI memory':['agent memory'],
  'GPU':['graphics processing unit','graphics processing unit (GPU)'],
  'CPU':['central processing unit'],
  'TPU':['tensor processing unit'],
  'TTFT':['time to first token','time-to-first-token'],
  'ITL':['inter-token latency','intertoken latency'],
  'TPOT':['time per output token'],
  'KV cache':['key-value cache','key/value cache','key-value (KV) cache'],
  'KV head':['key-value head','key/value head'],
  'Batching':['batch'],
  'Roofline model':['roofline'],
  'Memory bandwidth':['bandwidth'],
  'Quantization':['quantized','quantize'],
  'FDE':['forward-deployed engineer'],
  'Eval':['evaluation','AI evaluation'],
  'Hill climbing':['hillclimbing','hill climb','hillclimb'],
  'Local maximum':['local maxima','local optimum','local optima'],
  'Global maximum':['global maxima','global optimum','global optima'],
  'Discovery':['customer discovery'],
  'Cost per resolution':['cost per successful outcome'],
  'Shadow deployment':['shadow mode'],
  'Canary release':['canary'],
  'Numerical precision':['cache precision'],
  'LLMOps':['large language model operations'],
  'MLOps':['machine learning operations'],
  'p95 latency':['95th percentile latency','p95'],
  'PII':['personally identifiable information'],
  'RBAC':['role-based access control']
};
// Common words have a more specific meaning in certain lessons. For example,
// a shop's returns policy isn't a reinforcement learning policy.
const limited = {
  'Query (Q)':['attention','transformers','kv-cache'],
  'Key (K)':['attention','transformers','kv-cache'],
  'Value (V)':['attention','transformers','kv-cache'],
  'Policy':['unsupervised-and-rl'], 'State':['unsupervised-and-rl'],
  'Return':['unsupervised-and-rl'], 'Action':['unsupervised-and-rl'],
  'Resource':['mcp'], 'Transport':['mcp'], 'Harness':['agent-workflows'],
  'Demonstration':['prompt-design','model-training'],
  'Label':['foundations','prompt-design','evals'], 'Feature':['foundations'],
  'Position':['models','kv-cache'], 'Noise':['multimodal-ai'], 'Temperature':['models','prompt-design','applied'],
  'Generation':['models','retrieval'], 'Index':['retrieval','production'],
  'Seed':['decoding'], 'Prefix':['models','inference'],
  'Context':['models','agents','retrieval','inference'],
  'Pilot':['discovery','economics','llmops'], 'Slice':['evals','observability'],
  'Discovery':['discovery'], 'Layer':['neural-networks','models','inference'],
  'Precision':['probability-and-metrics','evals','hybrid-search','vector-search'],
  'Agent':['agents','discovery','advanced-rag'], 'Trace':['observability','agents','infra'],
  'Bias':['neural-networks'], 'Streaming':['inference','infra'],
  'Observation':['agent-workflows'], 'Log':['observability','safety','agents'],
  'Span':['observability'], 'Alert':['observability'], 'Ranking':['retrieval'],
  'Reward':['unsupervised-and-rl','model-training'], 'Entity':['advanced-rag']
};
const key = s => s.toLowerCase().replace(/[‑–-]/g,' ');
const escapePattern = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const irregular = {matrix:'matrices',index:'indices',corpus:'corpora',bias:'biases',loss:'losses'};
function plural(s){
  if(irregular[s])return irregular[s];
  if(/[^aeiou]y$/.test(s))return s.slice(0,-1)+'ies';
  if(/(?:ch|sh|x)$/.test(s))return s+'es';
  return /s$/.test(s)?s:s+'s';
}
window.createTermIndex = (terms,esc) => {
  const names=new Map();
  const byId=new Map(terms.map(t=>[t.id,t]));
  const register=(text,term)=>{
    const name=key(text);
    if(name.length>1)names.set(name,term);
  };
  for(const term of terms){
    const [,name,abbr]=term.name.match(/^(.+?)(?: \(([^)]+)\))?$/);
    register(term.name,term);
    register(name,term);
    if(abbr)register(abbr,term);
  }
  for(const term of terms){
    for(const alias of aliases[term.name]||[])register(alias,term);
  }
  for(const [name,term] of [...names]){
    const variant=plural(name);
    if(!names.has(variant))names.set(variant,term);
  }
  // Longest match first so e.g. “large language model” stays one term.
  const alternatives=Array.from(names.keys()).sort((a,b)=>b.length-a.length)
    .map(s=>escapePattern(s).replace(/ /g,'[ ‑–-]')).join('|');
  const pattern=new RegExp('(^|[^a-z0-9_])('+alternatives+')(?![a-z0-9_])','gi');
  function find(text,scope={}){
    const matches=[];
    for(const m of text.matchAll(pattern)){
      const phrase=m[2];
      let term=names.get(key(phrase));
      if(term.name==='Precision' && (scope.track==='inference'||scope.track==='infra'))term=names.get('numerical precision');
      if(term.name==='Top-k' && scope.id==='decoding')term=names.get('top k sampling');
      if(term.name==='Weight' && scope.id==='attention')term=names.get('attention weight');
      const allowed=limited[term.name];
      if(allowed && !allowed.includes(scope.id) && !allowed.includes(scope.track) &&
        key(phrase).split(' ').length===1)continue;
      if(term.name==='ReAct' && phrase!=='ReAct')continue;
      if(term.name==='Recall' && /^recall (a|an|the) /i.test(text.slice(m.index+m[1].length)))continue;
      matches.push({term,phrase,at:m.index+m[1].length});
    }
    return matches;
  }
  function render(text,scope,skip){
    let html='',end=0;
    const seen=new Set([skip]);
    for(const {term,phrase,at} of find(text,scope)){
      if(seen.has(term.id))continue;
      seen.add(term.id);
      html+=esc(text.slice(end,at))+`<button type="button" class="term" data-term="${term.id}" aria-haspopup="dialog" aria-label="Define ${esc(phrase)}">${esc(phrase)}</button>`;
      end=at+phrase.length;
    }
    return html+esc(text.slice(end));
  }
  function relevant(text,scope,extra=[]){
    const ids=new Set(extra.map(t=>t.id));
    for(const {term} of find(text,scope))ids.add(term.id);
    return terms.filter(t=>ids.has(t.id));
  }
  return {byId,render,find,relevant,resolve:name=>names.get(key(name))};
};
})();
