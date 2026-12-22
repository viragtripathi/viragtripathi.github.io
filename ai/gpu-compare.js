// Single-request roofline estimates. GB/s and TFLOPS use decimal units.
(() => {
  'use strict';
  const chips = [
    // GPU, GB, GB/s, dense FP16 and FP8 TFLOPS
    ['L4',   24,  300,  121,    242],
    ['L40',  48,  864,  181,    362],
    ['A100', 80, 2039,  312,   null],
    ['H100', 80, 3350,  989.5, 1979],
    ['H200',141, 4800,  989.5, 1979],
    ['B200',180, 8000, 2250,   4500],
    ['B300',288, 8000, 2250,   4500]
  ];
  // Illustrative dense models. Each layer uses 8 key/value heads of width 128.
  const layers = {1:16, 8:32, 13:40, 32:64, 70:80, 100:96, 140:112};
  const number = n => n.toLocaleString('en-US');
  const ms = n => number(Number(n.toFixed(n < 10 ? 2 : 1))) + ' ms';
  const gb = n => n.toFixed(2) + ' GB';

  function estimate(model, bits, tokens) {
    const weights = model * bits / 8;
    const cache = 2 * layers[model] * 8 * 128 * 2 * (tokens + 1) / 1e9;
    const required = weights + 3 + cache;
    const rows = chips.map(([name, capacity, bandwidth, fp16, fp8]) => {
      const peak = bits === 16 ? fp16 : fp8;
      const row = {name, capacity, bandwidth, peak};
      if (required > capacity) return {...row, reason:'Too little memory'};
      if (!peak) return {...row, reason:'No native FP8'};
      // One multiply and one add per parameter per token. Billions of
      // operations divided by trillions per second gives milliseconds.
      const read = 1000 * weights / bandwidth;
      const math = 2 * model * tokens / peak;
      return {...row, read, math, prefill:Math.max(read, math), decode:Math.max(read, 2 * model / peak)};
    });
    return {weights, cache, required, rows};
  }

  function chart(rows, fits) {
    const max = key => Math.max(0, ...fits.map(row => row[key]));
    const maxPrompt = max('prefill'), maxStep = max('decode');
    const bar = (value, limit) => `<td>${ms(value)}
      <div aria-hidden="true"><i style="width:${100 * value / limit}%"></i></div></td>`;
    return rows.map(row => `<tr>
      <th scope="row">${row.name}<small>${row.capacity} GB</small></th>
      ${row.reason ? `<td colspan="2">${row.reason}</td>` :
        bar(row.prefill, maxPrompt) + bar(row.decode, maxStep)}
    </tr>`).join('');
  }

  const references = `<details class="gpu-compare-notes">
    <summary>Check the math and GPU specifications</summary>
    <p class="gpu-compare-math"></p>
    <p>We count one multiply and one add per weight per token. We let all that math overlap with a single read of the weights, so the slower task sets the time. Decoding one token repeats the calculation with a prompt length of one.</p>
    <p class="gpu-compare-cache"></p>
    <p>These are optimistic estimates for one chat on one GPU. The model is too big to stay in the on-chip cache, so we read all the weights for each new token. We skip attention costs, cache reads, conversion overhead, networking and queueing. In practice, long conversations also slow down decoding. Test speed and answer quality with your own prompts.</p>
    <table class="gpu-compare-specs">
      <caption>Peak rates per GPU</caption>
      <thead><tr><th>GPU</th><th>GB/s</th><th>FP16</th><th>FP8</th></tr></thead>
      <tbody>${chips.map(([name, capacity, bandwidth, fp16, fp8]) =>
        `<tr><th scope="row">${name}</th><td>${number(bandwidth)}</td><td>${number(fp16)}</td><td>${fp8 ? number(fp8) : '—'}</td></tr>`).join('')}</tbody>
    </table>
    <p>GB/s measures memory bandwidth. FP16 and FP8 rates are dense Tensor Core TFLOPS (trillions of operations per second). We use SXM versions of A100, H100 and H200. For B200 and B300 we use NVIDIA’s HGX reference memory and bandwidth, dividing eight-GPU sparse math rates by eight and then by two for dense work. Usable memory and rates vary by configuration.</p>
    <a href="https://images.nvidia.com/aem-dam/Solutions/Data-Center/l4/nvidia-ada-gpu-architecture-whitepaper-V2.02.pdf#page=37">NVIDIA · L40 and L4, appendices C and D (PDF)</a>
    <a href="https://www.nvidia.com/en-us/data-center/a100/">NVIDIA · A100</a>
    <a href="https://www.nvidia.com/en-us/data-center/h100/">NVIDIA · H100</a>
    <a href="https://www.nvidia.com/en-us/data-center/h200/">NVIDIA · H200</a>
    <a href="https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components">NVIDIA · HGX reference memory and bandwidth</a>
    <a href="https://www.nvidia.com/en-us/data-center/hgx/">NVIDIA · HGX B200 and B300 compute rates</a>
  </details>`;

  window.mountGpuCompare = root => {
    root.innerHTML = `<p class="gpu-lead">Imagine asking for a recipe. <b>Prefill</b> processes your whole question and produces the first token. <b>Decode</b> adds one more token at a time. Which step changes when you paste in a cookbook?</p>
      <section class="gpu-compare-lab" aria-label="Compare seven GPUs for one chat">
        <div class="gpu-compare-board">
          <div class="gpu-compare-controls">
            <label for="gpu-compare-model">Model size</label>
            <select id="gpu-compare-model">${Object.keys(layers).map(size =>
              `<option value="${size}">${size} billion weights</option>`).join('')}</select>
            <div role="group" aria-label="Weight and compute precision" class="gpu-compare-precision">
              <button type="button" data-precision="16">FP16 <small>2 bytes</small></button>
              <button type="button" data-precision="8">FP8 <small>1 byte</small></button>
            </div>
            <label for="gpu-compare-prompt">Prompt <b></b></label>
            <input id="gpu-compare-prompt" type="range" min="100" max="32000" step="100" value="2000">
            <div class="gpu-compare-demand"></div>
            <div class="gpu-compare-share"></div>
            <button type="button" class="wordlink" data-compare-reset>Reset example</button>
          </div>
          <div class="gpu-compare-chart">
            <table class="gpu-compare-results">
              <caption>Ideal times for one chat</caption>
              <thead><tr>
                <th scope="col">GPU<small>Memory</small></th>
                <th scope="col">Prefill<small>Full prompt</small></th>
                <th scope="col">Decode<small>Next token</small></th>
              </tr></thead>
              <tbody></tbody>
            </table>
            <p>Shorter bars are faster. Each column has its own scale.</p>
          </div>
        </div>
        <div class="gpu-compare-verdict" role="status" aria-atomic="true"></div>
      </section>${references}`;
    const find = selector => root.querySelector(selector);
    const model = find('#gpu-compare-model'), prompt = find('#gpu-compare-prompt');
    const buttons = Array.from(root.querySelectorAll('[data-precision]'));
    let bits;

    function update() {
      const size = Number(model.value), tokens = Number(prompt.value);
      const {weights, cache, required, rows} = estimate(size, bits, tokens);
      const fits = rows.filter(row => !row.reason);
      const first = fits[0];
      buttons.forEach(button => button.setAttribute('aria-pressed', Number(button.getAttribute('data-precision')) === bits));
      const label = number(tokens) + ' tokens';
      find('[for="gpu-compare-prompt"] b').textContent = label;
      prompt.setAttribute('aria-valuetext', label);
      find('.gpu-compare-demand').innerHTML = `<span>Memory needed</span><b>${gb(required)}</b>
        <p>${weights} GB of weights + 3 GB of workspace + ${gb(cache)} of chat history.</p>`;
      find('.gpu-compare-results tbody').innerHTML = chart(rows, fits);
      if (first) {
        const share = Math.round(1000 * first.prefill / (first.prefill + first.decode)) / 10;
        find('.gpu-compare-share').innerHTML = `<b>First two tokens · ${first.name}</b>
          <div aria-hidden="true"><i style="width:${share}%"></i></div>
          <span>${share}% prefill</span><span>${number(100 - share)}% decode</span>`;
        find('.gpu-compare-verdict').innerHTML =
          `<b>${fits.length} of ${chips.length} GPUs can run this example.</b> The smallest compatible option is the ${first.capacity} GB ${first.name}. It takes about ${ms(first.prefill)} to start the answer and ${ms(first.decode)} for each extra token. ${first.math > first.read ?
            'Try a shorter prompt. It reduces the math up front. Each new token still needs one pass over the weights.' :
            'Here the prompt is so short that reading the weights takes at least as long as the math.'}`;
      } else {
        find('.gpu-compare-share').textContent = '';
        find('.gpu-compare-verdict').innerHTML =
          `<b>No single GPU here has ${gb(required)} free.</b> Switch to FP8 to halve the weight storage, or choose a smaller model.`;
      }
      find('.gpu-compare-math').textContent = first ?
        `On the ${first.name}, reading ${weights} GB at ${number(first.bandwidth)} GB/s takes ${ms(first.read)}. Prompt math takes 2 × ${size} billion weights × ${number(tokens)} tokens ÷ ${number(first.peak)} trillion operations per second ≈ ${ms(first.math)}.` :
        'We only estimate times for a model that fits in memory.';
      find('.gpu-compare-cache').textContent =
        `This example model has ${layers[size]} layers. Each cached token uses 2 sets of numbers (keys and values) × ${layers[size]} layers × 8 heads × 128 numbers × 2 bytes. We reserve space for ${number(tokens + 1)} tokens, including the first output token. A longer answer needs more space. Memory uses decimal GB.`;
    }
    function reset() {
      model.value = '13';
      prompt.value = '2000';
      bits = 16;
      update();
    }
    buttons.forEach(button => button.onclick = () => {
      bits = Number(button.getAttribute('data-precision'));
      update();
    });
    model.onchange = prompt.oninput = update;
    find('[data-compare-reset]').onclick = reset;
    reset();
  };
})();
