// Keep the current attempt in this tab while the reader visits other GPU examples.
(() => {
  const lessons = {
    stream: "Follow a request", chip: "Explore the GPU", batch: "Try batching",
    memory: "Inspect the cache", surge: "Replay the spike", plan: "Size a deployment",
    compare: "Compare GPUs", serve: "Test a serving policy"
  };

  const groups = ["Explain", "Calculate", "Diagnose", "Decide"];
  const questions = [
    {
      group: 0, lesson: "stream",
      ask: "You ask for a soup recipe. What happens before the first word appears?",
      choices: ["The model writes the full recipe.", "The request travels, may queue, then the model reads the prompt and starts its reply.", "The server waits for a full batch of diners."],
      correct: 1,
      why: "Time to first token includes the trip to the server, any queue, prompt processing (prefill) and delivery of the first token. Later gaps tell you how fast the rest streams."
    },
    {
      group: 0, lesson: "chip",
      ask: "One cook is chatting with a large model. Why can reading memory set the pace of each new token?",
      choices: ["Each step reads a large set of model weights with little reuse.", "Each step downloads the weights from the internet.", "One token fills the GPU’s entire memory."],
      correct: 0,
      why: "For a dense model too large for on-chip cache, each decode step can move billions of weights from GPU memory. With one cook there is little other work to share that read."
    },
    {
      group: 0, lesson: "memory",
      ask: "A diner adds “without eggs” to a long chat. What does the key/value (KV) cache keep?",
      choices: ["A library of finished recipes", "A copy of the model for every diner", "Attention keys and values for earlier tokens"],
      correct: 2,
      why: "Each attention layer can look back at earlier tokens using these saved numbers. The model avoids recomputing them, but longer chats take more space."
    },
    {
      group: 0, lesson: "compare",
      ask: "A GPU lists both TFLOPS and GB/s. Which kitchen analogy fits?",
      choices: ["Pantry size and number of diners", "How much math the cooks can do per second and how fast supplies reach them", "Two ways to measure the same speed"],
      correct: 1,
      why: "TFLOPS measures trillions of floating-point operations per second. Memory bandwidth measures bytes moved per second. A fast cook can still wait on ingredients."
    },
    {
      group: 0, lesson: "batch",
      ask: "Eight recipe chats share a decode step. How can the kitchen serve more tokens per second while each diner waits longer?",
      choices: ["A shared step reuses weights for eight chats but may take longer.", "A shared step skips the prompt.", "Every diner gets the same reply."],
      correct: 0,
      why: "If one token takes 20 ms, that chat gets 50 tokens/s. Eight tokens in 40 ms give 200 tokens/s together, yet only 25 tokens/s per chat."
    },

    {
      group: 1, lesson: "compare",
      ask: "One token needs a 20 GB weight read. With 1,000 GB/s of bandwidth, what is the ideal single-chat ceiling? Ignore other work.",
      choices: ["20 tokens/s", "500 tokens/s", "50 tokens/s"],
      correct: 2,
      why: "Divide 1,000 GB/s by 20 GB per token. That gives 50 tokens/s, or 20 ms each. Cache reads, math and other overhead can lower the observed rate."
    },
    {
      group: 1, lesson: "memory",
      ask: "You have 8 GiB free for KV cache. Each chat holds 4,096 tokens at 128 KiB each. How many such chats fit exactly?",
      choices: ["16", "8", "64"],
      correct: 0,
      why: "4,096 × 128 KiB = 524,288 KiB = 512 MiB. Each chat takes half a GiB, so 8 GiB holds 16. Leave room for growing replies in production."
    },
    {
      group: 1, lesson: "stream",
      ask: "The first token arrives at 500 ms. Another arrives every 25 ms. How many have arrived by 1,500 ms, including the one at the deadline?",
      choices: ["40", "41", "60"],
      correct: 1,
      why: "The remaining 1,000 ms holds 40 gaps of 25 ms. Count the first token too. That makes 1 + 40 = 41."
    },
    {
      group: 1, lesson: "serve",
      ask: "At a steady lunch rush, six requests arrive each second. Each spends three seconds in the system on average. How many are in flight on average?",
      choices: ["2", "6", "18"],
      correct: 2,
      why: "Little’s law multiplies the arrival rate by the average time in the system. Six per second × three seconds gives 18 requests, including any waiting in line."
    },

    {
      group: 2, lesson: "memory",
      ask: "The model loads fine. During dinner, long recipe chats trigger out-of-memory errors. Where would you look first?",
      choices: ["The model download time", "Live KV cache and temporary space for reading prompts", "The time to send the first byte over Wi-Fi"],
      correct: 1,
      why: "Weights take a fairly fixed amount of space. Active chats add cache, and processing new prompts needs workspace. Track peak memory while varying chat length and concurrency."
    },
    {
      group: 2, lesson: "batch",
      ask: "As a batch grows from 8 to 48 active chats, total output rises but each reply streams more slowly. What would you measure?",
      choices: ["Time per decode step at each batch size", "How long the weights took to download at startup", "Registered diners this month"],
      correct: 0,
      why: "A larger batch can do more work in one step while stretching the gap between tokens. Plot that gap alongside total throughput to find the limit diners tolerate."
    },
    {
      group: 2, lesson: "compare",
      ask: "A single test chat streams too slowly even with an empty queue. Would a second independent copy of the model fix that stream?",
      choices: ["Yes, it doubles memory bandwidth for this request.", "Yes, it writes every other token in parallel.", "No, this chat still runs on just one copy."],
      correct: 2,
      why: "Another replica serves other chats. For this one, measure the decode step and test a faster device or smaller weights if reading memory takes most of the time."
    },
    {
      group: 2, lesson: "chip",
      ask: "The dashboard says the GPU is 99% busy. Does that prove the math units are the bottleneck?",
      choices: ["Yes, busy time is math throughput.", "No, active GPU work can spend much of its time waiting for memory.", "No, it proves the GPU is out of storage."],
      correct: 1,
      why: "Busy time shows when kernels run. Compare measured memory bandwidth and math throughput with their attainable rates to learn what limits the workload."
    },
    {
      group: 2, lesson: "serve",
      ask: "At dinner the first token takes four seconds, then the recipe streams smoothly. What should the team trace first?",
      choices: ["Only the length of the final answer", "Only the gaps between later tokens", "Network time, queue wait and prompt processing"],
      correct: 2,
      why: "Time each stage before the first token. A queue that grows at dinner points to admission or capacity. Slow prefill on long menus may call for smaller prompt chunks."
    },

    {
      group: 3, lesson: "compare",
      ask: "Two GPUs fit the same model and chats. A has more spare memory. B reads memory twice as fast. For one bandwidth-limited stream, which would you try first?",
      choices: ["B, for its faster reads", "A, for its larger empty space", "Either, because they have similar math throughput"],
      correct: 0,
      why: "When weight reads dominate, faster memory can shorten the gap between tokens. Spare space helps fit more or longer chats. Benchmark the actual model to check the gain."
    },
    {
      group: 3, lesson: "plan",
      ask: "One model plus a single recipe chat exceeds one GPU’s memory. You need to keep the same model and precision. What can make it fit?",
      choices: ["Run more independent copies on identical GPUs.", "Use a larger GPU or split one model across GPUs.", "Accept a longer queue."],
      correct: 1,
      why: "A replica needs enough memory for the whole job. Sharding divides that job across devices, with a communication cost. Adding independent replicas helps once each replica can run."
    },
    {
      group: 3, lesson: "surge",
      ask: "A recipe app has a million accounts. Which extra data helps you size the dinner rush?",
      choices: ["Peak arrivals, overlapping chats, prompt and reply lengths, and latency targets", "Total signups since launch", "The most popular cuisine"],
      correct: 0,
      why: "Use a representative peak trace to test how much work each replica can handle within the latency target. Bursts and long chats can change capacity even with the same account count."
    },
    {
      group: 3, lesson: "batch",
      ask: "Memory fits 64 chats. Token gaps miss the target above 24. Throughput stops improving at 20. Which batch cap would you test first?",
      choices: ["64, to fill memory", "24, to spend every bit of the latency budget", "20, where throughput levels off"],
      correct: 2,
      why: "At 20 you already get the measured throughput with some room for slower turns. Replay a dinner rush and check queue delay, token gaps and memory together."
    },
    {
      group: 3, lesson: "compare",
      ask: "You want to store weights with fewer bits. What evidence would justify using this quantized model for recipe chat?",
      choices: ["The file is smaller, so every device will run faster.", "It meets speed and memory goals on your hardware and passes recipe quality checks.", "The GPU has the same peak TFLOPS as before."],
      correct: 1,
      why: "Fewer bits can reduce memory traffic. Hardware support affects speed and rounding can change answers. Compare timing and memory, then check ingredient amounts and substitutions on the same prompts."
    }
  ];

  const letters = "ABC";
  const answers = new Map();
  const retried = new Set();
  const all = questions.map((_, i) => i);
  const sections = groups.map((_, g) => all.filter(i => questions[i].group === g));
  let deck = all;
  let position = 0;
  let beforeScore = 0;

  window.mountGpuPractice = function (root) {
    function render(focus) {
      const id = deck[position];
      const item = questions[id];
      const review = deck !== all;
      const missed = all.filter(i => answers.has(i) && answers.get(i) !== questions[i].correct);
      const score = answers.size - missed.length;
      const remaining = all.length - answers.size;
      const answered = review ? retried.has(id) : answers.has(id);
      const last = position === deck.length - 1;

      const sectionsMarkup = sections.map((ids, g) => {
        const done = ids.filter(i => answers.has(i)).length;
        const right = ids.filter(i => answers.get(i) === questions[i].correct).length;
        const marks = ids.map(i => {
          const state = !answers.has(i) ? "" : answers.get(i) === questions[i].correct ? "practice-hit" : "practice-miss";
          return `<span class="${state}" ${i === id ? 'data-current' : ''}></span>`;
        }).join("");
        return `<button type="button" class="practice-group" data-practice-group="${g}"
            ${item?.group === g ? 'aria-current="step"' : ''}
            aria-label="${groups[g]}, ${done} of ${ids.length} answered, ${right} correct">
          <span>${groups[g]}</span><small>${done}/${ids.length}</small>
          <span class="practice-track" aria-hidden="true">${marks}</span>
        </button>`;
      }).join("");

      function question() {
        const number = review ? `Review ${position + 1} of ${deck.length}` : `Question ${id + 1} of ${all.length}`;
        return `<div class="eyebrow">${groups[item.group]} · ${number}</div>
          <h2 tabindex="-1" class="practice-title">${item.ask}</h2>
          <div class="practice-options" role="group" aria-label="Choose one answer">
            ${item.choices.map((choice, i) => `
              <button type="button" class="practice-choice" data-practice-option="${i}">
                <span class="practice-letter">${letters[i]}</span><span>${choice}</span>
              </button>`).join("")}
          </div>
          <div role="status" aria-atomic="true" tabindex="-1" class="practice-feedback"></div>
          <div class="practice-actions">
            <button type="button" class="practice-back btn" ${position ? "" : "disabled"}>Back</button>
            <button type="button" class="practice-next btn primary">${last ? "See score" : "Skip"} →</button>
          </div>`;
      }

      function summary() {
        const total = answers.size;
        return `<div class="eyebrow">${remaining ? "Progress so far" : "Practice complete"}</div>
          <h2 tabindex="-1" class="practice-title">${total ? `${score} of ${total} correct` : "Ready for another pass?"}</h2>
          <p>${remaining ? `${remaining} still to answer. ` : ""}${missed.length ?
            `Try the ${missed.length} you missed again. Your latest answer counts.` :
            total ? "Pick any group to revisit the explanations." : "Choose a group or return to the first question."}</p>
          <div class="practice-actions">
            ${remaining ? '<button type="button" class="practice-resume btn primary">Continue unanswered</button>' : ""}
            ${missed.length ? '<button type="button" class="practice-review btn primary">Review missed</button>' : ""}
            <button type="button" class="practice-back btn">Back</button>
          </div>`;
      }

      root.innerHTML = `<p class="gpu-lead">Pick an answer, then explain your reasoning out loud. Jump to any group or revisit missed questions from your score.</p>
      <section class="practice-lab" aria-label="Interview practice">
        <div class="practice-progress">
          <div class="practice-score">${answers.size} of ${all.length} answered <strong>${score} correct</strong></div>
          <div class="practice-groups">${sectionsMarkup}</div>
          <div class="practice-tools">
            ${item ? `<button type="button" class="practice-end">${review ? "End review" : "See score"}</button>` : ""}
            <button type="button" class="practice-reset">Start over</button>
          </div>
        </div>
        <div class="practice-card">${item ? question() : summary()}</div>
      </section>`;

      const find = selector => root.querySelector(selector);
      function go(index, list = deck) {
        if (index === list.length) beforeScore = position;
        position = index;
        deck = list;
        render(".practice-title");
      }
      for (const [g, ids] of sections.entries()) {
        find(`[data-practice-group="${g}"]`).onclick = () => go(ids.find(i => !answers.has(i)) ?? ids[0], all);
      }
      find(".practice-reset").onclick = () => {
        answers.clear();
        go(0, all);
      };
      find(".practice-back").onclick = () => go(item ? position - 1 : beforeScore);
      if (item) {
        find(".practice-end").onclick = () => go(deck.length);
        const next = find(".practice-next");
        next.onclick = () => go(position + 1);
        const selected = answers.get(id);
        item.choices.forEach((_, i) => {
          const choice = find(`[data-practice-option="${i}"]`);
          if (!answered) {
            choice.onclick = () => {
              answers.set(id, i);
              if (review) retried.add(id);
              render(".practice-feedback");
            };
          } else {
            choice.setAttribute("aria-disabled", "true");
            if (i !== selected) choice.tabIndex = -1;
            if (i === item.correct || i === selected) {
              const right = i === item.correct;
              choice.classList.add(right ? "practice-hit" : "practice-miss");
              choice.querySelector(".practice-letter").textContent = letters[i] + (right ? " ✓" : " ×");
              choice.setAttribute("aria-label", `${letters[i]}, ${item.choices[i]}, ${i === selected ? "your choice, " : ""}${right ? "correct" : "incorrect"}`);
            }
          }
        });
        if (answered) {
          if (!last) next.textContent = "Next →";
          const right = selected === item.correct;
          find(".practice-feedback").innerHTML = `<p><strong class="${right ? "practice-hit" : "practice-miss"}">${right ? "Correct." : `Answer ${letters[item.correct]} is correct.`}</strong>
            ${item.why}</p><a href="#gpu/${item.lesson}">${lessons[item.lesson]} →</a>`;
        }
      } else {
        if (remaining) find(".practice-resume").onclick = () => go(all.find(i => !answers.has(i)), all);
        if (missed.length) find(".practice-review").onclick = () => {
          retried.clear();
          go(0, missed);
        };
      }
      if (focus) find(focus).focus?.();
    }
    render();
  };
})();
