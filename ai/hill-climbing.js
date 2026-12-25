// Each point is a synthetic result on the same 100 validation questions.
// The learner sees the whole curve. The search may inspect only its neighbors.
(() => {
  'use strict';
  const terms=['Hill climbing','Local search','Local maximum','Global maximum','Plateau','Random restart'];
  const examples=[
    {name:'Two peaks', scores:[58,70,82,76,64,79,87,94,86]},
    {name:'Plateau', scores:[58,70,82,82,82,85,89,94,86]}
  ];
  const passages=i=>i===0?'1 passage':(i+1)+' passages';

  // In a tie between two improvements, take the lower passage count.
  function nextPoint(scores,i){
    let best=i;
    for(const j of [i-1,i+1]){
      if(j>=0 && j<scores.length && scores[j]>scores[best])best=j;
    }
    return best;
  }

  function mount(main,{explain,lookup,back,btn,external,sources}){
    main.innerHTML=`<div class="wrap hill-guide">
      <div class="between inline">${back('workshop','Playground')}${lookup}</div>
      <h1>Hill climbing</h1>
      <p class="lead">Try a small change. Keep it if the score goes up. Stop when no single step improves the score.</p>
      <section class="hill-stage" aria-label="Hill climbing experiment">
        <div class="hill-plot">
          <div class="hill-heading">
            <h2>How much should the AI read?</h2>
            <p>A store assistant looks up passages from a returns policy before answering. Try one more or one fewer passage. The score counts correct answers on the same 100 questions.</p>
          </div>
          <div class="hill-switch" role="group" aria-label="Choose a score pattern">
            ${examples.map(({name},i)=>`<button type="button" data-hill-case="${i}">${name}</button>`).join('')}
          </div>
          <div class="hill-chart">
            <div class="hill-backdrop" aria-hidden="true"></div>
            <div class="hill-points" role="group" aria-label="Choose a starting point"></div>
          </div>
          <p class="hill-axis">Passages retrieved</p>
          <p class="hill-note">Select any point to start there. You can see all nine simulated scores. The search only checks adjacent points.</p>
        </div>
        <div class="hill-controls">
          <div role="status" aria-atomic="true" class="hill-result">
            <div class="eyebrow" data-hill-setting></div>
            <div class="hill-score"><strong></strong> / 100 correct</div>
            <div class="hill-trail"></div>
            <h2></h2><p></p>
          </div>
          <div class="inline hill-actions">
            <button type="button" class="btn primary" data-hill-step></button>
            <button type="button" class="btn" data-hill-finish>Finish climb</button>
          </div>
          <div class="hill-record">
            <div class="hill-best"></div>
            <div class="inline between">
              <button class="wordlink" type="button" data-hill-random>Random restart</button>
              <button class="wordlink" type="button" data-hill-reset>Reset</button>
            </div>
          </div>
        </div>
      </section>
      <section class="hill-usage">
        <div>
          <div class="eyebrow">In conversation</div>
          <h2>“We’re hill climbing on evals.”</h2>
          <p>${explain('The team uses eval results to decide what to try next. Say a support bot invents fees. Add “Quote the policy before explaining the fee” to the prompt. On the same 100 questions, correct answers with the right citation rise from 78 to 85. That’s one promising step.')}</p>
          <p>${explain('Check earlier successes too. Fixing weekend fees might break weekday answers. Keep those cases as regression tests, repeat noisy trials and reserve a fresh test set for the final check. Tuning to the same questions over and over risks overfitting.')}</p>
          ${btn('lesson/evals','Learn how to grade answers',false,'book')}
        </div>
        <div>
          <div class="eyebrow">In an algorithm</div>
          <h2>Which change counts as a step?</h2>
          <p>${explain('Hill climbing is a form of local search. Here the setting is top-k, the number of passages to retrieve. Strict steepest ascent compares both neighbors when available and takes the biggest improvement. Teams often use the phrase more loosely for repeated experiments.')}</p>
          <p>${explain('A local maximum beats or ties its neighbors. A global maximum beats or ties every choice. A random restart tries another starting point and keeps the best result across runs. A few restarts can still miss the highest peak.')}</p>
          ${btn('lesson/supermarket-rag','Explore retrieval',false,'book')}
        </div>
      </section>
      <details><summary>Why stop at a tie?</summary>
        <p>${explain('On a plateau, several settings earn the same score. In the plateau example, going from three to four passages leaves the score at 82. This version requires a strict improvement, so it stops. A variant can allow a limited number of sideways moves to cross flat ground.')}</p>
      </details>
      <details><summary>How does this differ from gradient descent?</summary>
        <p>${explain('This search can compare whole numbers or prompt edits using just their scores. Gradient descent uses the slope of a loss function to update continuous values, such as the weights in a neural network. Both can miss the best solution.')}</p>
        <a href="#lesson/neural-networks">Follow a weight update →</a>
      </details>
      <details><summary>Sources and assumptions</summary>
        <p>These examples use fixed, invented scores to make each step reproducible. In a real experiment, keep the model, retrieval order and scoring rule fixed while you vary the number of passages. With just nine inexpensive choices, you could test them all. Local search helps when testing every combination would cost too much.</p>
        ${sources.map(external).join('')}
      </details>
    </div>`;
    const find=s=>main.querySelector(s);
    const modes=Array.from(main.querySelectorAll('[data-hill-case]'));
    const points=find('.hill-points');
    const step=find('[data-hill-step]'),finish=find('[data-hill-finish]');
    let scores,trail,record,mode;

    function show(){
      const at=trail[trail.length-1], value=scores[at], next=nextPoint(scores,at);
      const stopped=next===at;
      const highest=value===Math.max(...scores);
      const flat=scores[at-1]===value || scores[at+1]===value;
      const both=at>0 && at<scores.length-1;
      const heading=!stopped?`Move to ${passages(next)}`:highest?'Global maximum':flat?'Stopped on a plateau':'Local maximum';
      const neighbors=[at-1,at+1].filter(j=>j>=0 && j<scores.length);
      const note=!stopped?(both?
        `The neighbors score ${scores[at-1]} and ${scores[at+1]}. Take ${scores[next]}, a gain of ${scores[next]-value}.`:
        `The only neighbor scores ${scores[next]}, a gain of ${scores[next]-value}.`):
        highest?'No other setting scores higher. We know because the whole chart is visible. The search itself only checked nearby scores.':
        flat?'Moving right ties at 82. The rule requires a gain, so the search stops before it reaches the higher scores.':
        'Both neighbors score lower. Reaching 94 at eight passages would mean going downhill first. Try a fresh start at six.';
      find('[data-hill-setting]').textContent=`${passages(at)} · ${trail.length-1} ${trail.length===2?'move':'moves'}`;
      find('.hill-score strong').textContent=value;
      find('.hill-trail').textContent='Scores · '+trail.map(j=>scores[j]).join(' → ');
      find('.hill-result h2').textContent=heading;
      find('.hill-result p').textContent=note;
      find('.hill-best').textContent=`Best so far · ${scores[record]}/100 with ${passages(record)}`;
      step.textContent=stopped?(highest?'Start at 1':'Start at 6'):'Take one step';
      finish.disabled=stopped;
      Array.from(points.children).forEach((point,j)=>{
        point.setAttribute('aria-pressed',String(at===j));
        point.classList.toggle('visited',trail.includes(j));
        point.classList.toggle('neighbor',neighbors.includes(j));
      });
      const line=find('.hill-route');
      line.setAttribute('points',trail.map(coord).join(' '));
    }

    // Place HTML buttons on the SVG so each point has a full keyboard target.
    const coord=i=>`${i*2+1},${100-scores[i]}`;
    function start(i){
      trail=[i];
      if(scores[i]>scores[record])record=i;
      show();
    }
    function advance(toEnd){
      let at=trail[trail.length-1];
      do {
        const next=nextPoint(scores,at);
        if(next===at)break;
        trail.push(next);
        at=next;
        if(scores[at]>scores[record])record=at;
      }while(toEnd);
      show();
    }
    function reset(i){
      mode=i;
      scores=examples[i].scores;
      record=0;
      modes.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
      const ridge=scores.map((_,j)=>coord(j)).join(' ');
      find('.hill-backdrop').innerHTML=`<svg viewBox="0 0 18 50" preserveAspectRatio="none">
        <defs><linearGradient id="hill-fill" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".33"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/>
        </linearGradient></defs>
        <path d="M0 10H18M0 20H18M0 30H18M0 40H18M0 50H18" stroke="var(--edge)" stroke-dasharray="3 5"/>
        <polygon points="1,50 ${ridge} 17,50" fill="url(#hill-fill)"/>
        <polyline points="${ridge}" stroke="currentColor" stroke-width="2.5"/>
        <polyline class="hill-route" stroke="var(--gold)" stroke-width="4"/>
      </svg>`;
      points.innerHTML=scores.map((score,j)=>`<button type="button" style="--height:${(score-50)*2}%" aria-label="Start with ${passages(j)}, score ${score} out of 100">
        <span>${score}</span><b>${j+1}</b></button>`).join('');
      Array.from(points.children).forEach((button,j)=>button.onclick=()=>start(j));
      start(0);
    }
    modes.forEach((button,i)=>button.onclick=()=>reset(i));
    step.onclick=()=>{
      const at=trail[trail.length-1];
      if(nextPoint(scores,at)!==at)advance(false);
      else start(scores[at]===Math.max(...scores)?0:5);
    };
    finish.onclick=()=>advance(true);
    find('[data-hill-random]').onclick=()=>{
      // Pick a different point so a restart always shows a change.
      const other=Math.floor(Math.random()*(scores.length-1));
      start(other>=trail[trail.length-1]?other+1:other);
    };
    find('[data-hill-reset]').onclick=()=>reset(mode);
    reset(0);
  }
  window.hillClimbing={mount,terms};
})();
