window.labs = [
  {
    "id": "pizza-prices",
    "lesson": "supervised-learning",
    "title": "Teach a pizza price predictor",
    "lead": "Four receipts hide a pricing rule. Train a model to estimate the price of a five-topping mini pizza.",
    "challenge": "Cut steps to 5. How much does the five-topping estimate miss by? Restore 1,000 steps, then change the last receipt to $9.",
    "explain": "The slope is the price per topping and the intercept is the base price. Gradient descent takes small steps downhill on average squared error. Five toppings is outside the training range, so the prediction assumes the same rule continues there.",
    "code": "# Each receipt holds (toppings, price in dollars).\nreceipts = [(0, 1), (1, 3), (2, 5), (3, 7)]\nsteps = 1000\nrate = 0.05\nslope = base = 0.0\n\nfor step in range(steps):\n    # A positive error means the estimate was too high.\n    errors = [(x, slope*x + base - y) for x, y in receipts]\n    n = len(errors)\n    slope_grad = 2 * sum(x*err for x, err in errors) / n\n    base_grad = 2 * sum(err for x, err in errors) / n\n    slope -= rate * slope_grad\n    base -= rate * base_grad\n\nprint(f\"Base price: ${base:.2f}\")\nprint(f\"Per topping: ${slope:.2f}\")\nprint(f\"Five toppings: ${base + 5*slope:.2f}\")\n",
    "output": "Base price: $1.00\nPer topping: $2.00\nFive toppings: $11.00\n"
  },
  {
    "id": "ticket-queue",
    "lesson": "probability-and-metrics",
    "title": "Catch the urgent tickets",
    "lead": "A service desk can only review a few tickets. Pick the score at which a ticket gets fast-tracked.",
    "challenge": "Try a threshold of 0.80, then 0.35. Which setting catches every urgent ticket? How many unnecessary reviews does it add?",
    "explain": "Precision asks how many alerts were useful. Recall asks how many urgent tickets you caught. A stricter cutoff can help one metric while hurting the other. The scores here are made up and need no probability interpretation.",
    "code": "threshold = 0.60\n# Each pair holds (urgency score, actually urgent).\ntickets = [(0.95, True), (0.86, True), (0.72, False),\n           (0.63, True), (0.54, False), (0.40, True),\n           (0.25, False), (0.12, False)]\nalerts = [urgent for score, urgent in tickets if score >= threshold]\ncaught = sum(alerts)\ntotal_urgent = sum(urgent for score, urgent in tickets)\n\ndef percent(top, bottom):\n    return f\"{top/bottom:.0%}\" if bottom else \"undefined\"\n\nprint(\"Unnecessary reviews:\", len(alerts) - caught)\nprint(\"Missed urgent tickets:\", total_urgent - caught)\nprint(\"Precision:\", percent(caught, len(alerts)))\nprint(\"Recall:\", percent(caught, total_urgent))\n",
    "output": "Unnecessary reviews: 1\nMissed urgent tickets: 1\nPrecision: 75%\nRecall: 75%\n"
  },
  {
    "id": "leaky-split",
    "lesson": "validation",
    "title": "Spot a suspicious perfect score",
    "lead": "A model seems to predict whether a support incident will escalate. Test it on incidents it has never seen.",
    "challenge": "Change the default prediction to \"yes\". Does the perfect score on familiar incidents tell you anything about new customers?",
    "explain": "Repeated messages from the same incident can leak its outcome into a row-level split. This lookup table memorizes incident IDs and guesses on new ones. Keep each incident together when splitting data, and hold out entire accounts if deployment targets new customers.",
    "code": "# Each row represents a message, labeled with the final outcome.\ntraining = [(\"INC-1\", \"yes\"), (\"INC-2\", \"no\"), (\"INC-3\", \"yes\")]\nlater_messages = [(\"INC-1\", \"yes\"), (\"INC-2\", \"no\")]\nnew_incidents = [(\"INC-4\", \"no\"), (\"INC-5\", \"yes\"), (\"INC-6\", \"yes\")]\nmemorized = dict(training)\ndefault = \"no\"\n\nfor name, rows in [(\"Familiar\", later_messages), (\"New\", new_incidents)]:\n    overlap = sum(key in memorized for key, _ in rows)\n    hits = sum(memorized.get(key, default) == label for key, label in rows)\n    print(f\"{name}: {overlap} seen IDs, {hits/len(rows):.0%} accuracy\")\n",
    "output": "Familiar: 2 seen IDs, 100% accuracy\nNew: 0 seen IDs, 33% accuracy\n"
  },
  {
    "id": "merge-pairs",
    "lesson": "tokens-and-embeddings",
    "title": "Build a tiny tokenizer",
    "lead": "Start with letters and merge neighboring pieces. See which parts of a database word become reusable tokens.",
    "challenge": "Replace \"backup\" with \"backups\" and then \"backpack\". Which merged pieces survive? Try moving the last merge to the front.",
    "explain": "Each rule combines a pair only after its two parts exist. A trained byte-pair tokenizer learns merge priorities from a corpus. This toy uses a hand-written order on characters and omits byte handling, whitespace rules and special tokens, so its counts cannot price an API call.",
    "code": "word = \"backup\"\npieces = list(word)\nmerges = [(\"b\", \"a\"), (\"c\", \"k\"), (\"u\", \"p\"), (\"ba\", \"ck\")]\nprint(\"Start:\", pieces)\n\nfor left, right in merges:\n    merged = []\n    i = 0\n    while i < len(pieces):\n        if pieces[i:i+2] == [left, right]:\n            merged.append(left + right)\n            i += 2\n        else:\n            merged.append(pieces[i])\n            i += 1\n    pieces = merged\n    print(f\"{left} + {right}:\", pieces)\n\nassert \"\".join(pieces) == word\nprint(\"Final token count:\", len(pieces))\n",
    "output": "Start: ['b', 'a', 'c', 'k', 'u', 'p']\nb + a: ['ba', 'c', 'k', 'u', 'p']\nc + k: ['ba', 'ck', 'u', 'p']\nu + p: ['ba', 'ck', 'up']\nba + ck: ['back', 'up']\nFinal token count: 2\n"
  },
  {
    "id": "attention-mixer",
    "lesson": "attention",
    "title": "Mix two weather reports",
    "lead": "A model has readings from two stations. Change its query to see which reading gets more weight.",
    "challenge": "Set query to [0, 1] and then [0, 0]. Predict the mixed temperature before running each version.",
    "explain": "The query compares with station keys by a scaled dot product. Softmax converts the scores to positive weights that sum to one. Those weights mix the values. Real attention uses learned projections, often with many heads and masks. This example uses one query and hand-picked coordinates.",
    "code": "import math\n\nquery = [1, 0]\nkeys = [[1, 0], [0, 1]]\n# Each station reports (degrees C, wind speed in km/h).\nvalues = [[10, 5], [30, 15]]\n\ndef score(key):\n    dot = sum(a*b for a, b in zip(query, key))\n    return dot / math.sqrt(len(query))\n\nscores = [score(key) for key in keys]\nexp = [math.exp(s - max(scores)) for s in scores]\nweights = [v / sum(exp) for v in exp]\nmixed = [sum(w*v for w, v in zip(weights, column))\n         for column in zip(*values)]\n\nprint(\"Weights:\", [round(w, 3) for w in weights])\nprint(f\"Temperature: {mixed[0]:.1f} C\")\nprint(f\"Wind: {mixed[1]:.1f} km/h\")\n",
    "output": "Weights: [0.67, 0.33]\nTemperature: 16.6 C\nWind: 8.3 km/h\n"
  },
  {
    "id": "small-adapter",
    "lesson": "model-training",
    "title": "Shrink a model update",
    "lead": "A support team wants to adapt one layer for each product. Compare saving a full matrix with two skinny LoRA matrices.",
    "challenge": "Raise rank from 8 to 64, then to 2,048. At what point do the two new matrices have as many entries as the original?",
    "explain": "Low-rank adaptation freezes the base weights and trains a smaller change. The update passes through a narrow intermediate width called rank. These counts cover one layer and exclude gradients, optimizer states and the frozen model itself. A smaller adapter still needs quality tests.",
    "code": "width_in = 4096\nwidth_out = 4096\nrank = 8\nbytes_per_weight = 2\n\n# A maps the input to rank dimensions. B expands it again.\nfull = width_in * width_out\na = width_in * rank\nb = rank * width_out\nadapter = a + b\n\nfor name, count in [(\"Full\", full), (\"Adapter\", adapter)]:\n    size = count * bytes_per_weight / 1024**2\n    print(f\"{name}: {count:,} weights, {size:.3f} MiB\")\nprint(f\"Trainable share of original: {adapter/full:.2%}\")\n",
    "output": "Full: 16,777,216 weights, 32.000 MiB\nAdapter: 65,536 weights, 0.125 MiB\nTrainable share of original: 0.39%\n"
  },
  {
    "id": "word-odds",
    "lesson": "decoding",
    "title": "Change the next word odds",
    "lead": "A bakery assistant starts with “Freshly baked …”. Change temperature and see how surprising the observed word becomes.",
    "challenge": "Try temperatures 0.3 and 2.0. Then set observed to \"tiles\" and compare how the loss changes at each temperature.",
    "explain": "Logits are raw scores. Softmax turns them into a probability distribution. Subtracting the highest score keeps the exponentials small. Lower temperature concentrates probability on the top word. Cross-entropy for one observed word is the negative natural log of its probability.",
    "code": "import math\n\ntemperature = 1.0\nlogits = {\"bread\": 2, \"cookies\": 1, \"tiles\": 0}\nobserved = \"bread\"\n\nif temperature <= 0:\n    raise ValueError(\"Choose a positive temperature for this formula.\")\npeak = max(logits.values())\nscores = {w: (x - peak) / temperature for w, x in logits.items()}\ntotal = sum(math.exp(s) for s in scores.values())\nfor word, score in scores.items():\n    probability = math.exp(score) / total\n    print(f\"{word}: {probability:.1%}\")\n\n# This form remains stable even when a probability rounds to zero.\nloss = math.log(total) - scores[observed]\nprint(f\"Loss for {observed}: {loss:.3f} nats\")\n",
    "output": "bread: 66.5%\ncookies: 24.5%\ntiles: 9.0%\nLoss for bread: 0.408 nats\n"
  },
  {
    "id": "store-scope",
    "lesson": "supermarket-rag",
    "title": "Keep store answers separate",
    "lead": "Two supermarkets keep different opening hours under the same document ID. Retrieve the right sign for a shopper.",
    "challenge": "Switch verified_store from \"A\" to \"B\". Then change question_word to \"parking\". Should the assistant borrow an answer from the other store?",
    "explain": "SQL placeholders keep values separate from query syntax. The store predicate controls which rows qualify. In production, derive that scope from verified identity and permissions before retrieval. This exercise supplies a mock identity and performs literal substring matching.",
    "code": "import sqlite3\n\nverified_store = \"A\"\nquestion_word = \"hours\"\ndb = sqlite3.connect(\":memory:\")\ndb.execute(\"CREATE TABLE docs (store TEXT, id TEXT, body TEXT,\"\n           \" PRIMARY KEY (store, id))\")\ndb.executemany(\"INSERT INTO docs VALUES (?, ?, ?)\", [\n    (\"A\", \"1\", \"Hours 8 am to 9 pm\"),\n    (\"B\", \"1\", \"Hours 7 am to 8 pm\"),\n    (\"B\", \"2\", \"Parking on level 2\")\n])\n\nrows = db.execute(\n    \"SELECT id, body FROM docs WHERE store = ? \"\n    \"AND instr(lower(body), lower(?)) > 0 ORDER BY id\",\n    (verified_store, question_word)\n).fetchall()\ndb.close()\n\nprint(\"Store:\", verified_store)\nfor doc_id, body in rows:\n    print(f\"Document {doc_id}: {body}\")\nif not rows:\n    print(\"No matching evidence for this store.\")\n",
    "output": "Store: A\nDocument 1: Hours 8 am to 9 pm\n"
  },
  {
    "id": "lexical-search",
    "lesson": "vector-search",
    "title": "Find the right runbook",
    "lead": "Build a tiny search engine that ranks support notes by their word counts. See when a reasonable question gets no answer.",
    "challenge": "Try \"40001\", then \"snapshot frequency\". Why does the second search miss d1 even though a human might connect those ideas?",
    "explain": "Each word defines a direction in a sparse vector. Cosine compares directions after normalizing for length. This lexical baseline recognizes matching words and codes. Synonyms require additional information, such as a curated vocabulary or learned embeddings.",
    "code": "import math\nimport re\nfrom collections import Counter\n\ntenant = \"A\"\nquery = \"backup schedule\"\ndocs = [(\"A\", \"d1\", \"backup schedule daily\"),\n        (\"A\", \"d2\", \"transaction retry error 40001\"),\n        (\"B\", \"d3\", \"backup schedule hourly\")]\n\ndef words(text):\n    return Counter(re.findall(r\"\\w+\", text.lower()))\n\ndef cosine(a, b):\n    dot = sum(n * b[word] for word, n in a.items())\n    norm_a = math.sqrt(sum(n*n for n in a.values()))\n    norm_b = math.sqrt(sum(n*n for n in b.values()))\n    return dot / (norm_a * norm_b) if norm_a and norm_b else 0\n\nhits = []\nfor owner, key, body in docs:\n    if owner == tenant:\n        score = cosine(words(query), words(body))\n        if score > 0:\n            hits.append((score, key, body))\nfor score, key, body in sorted(hits, reverse=True)[:2]:\n    print(f\"{key} ({score:.3f}) {body}\")\nif not hits:\n    print(\"No match. Ask for clarification.\")\n",
    "output": "d1 (0.816) backup schedule daily\n"
  },
  {
    "id": "merge-searches",
    "lesson": "hybrid-search",
    "title": "Combine two search rankings",
    "lead": "A user searches for “checkout error 40001”. Blend exact keyword hits with results from a meaning-based search.",
    "challenge": "Set offset to 0, then try 60. Can a document that appears twice beat a document ranked first in just one list?",
    "explain": "Reciprocal rank fusion adds one contribution per list that contains a document. Smaller offsets favor front-runners. Larger offsets give more weight to agreement. These are invented rankings, so use labeled examples to check whether the new order helps actual users.",
    "code": "from collections import Counter\n\noffset = 60\nkeyword = [\"error glossary\", \"retry guide\", \"release notes\"]\nsemantic = [\"payment tips\", \"refund policy\", \"retry guide\"]\nfused = Counter()\n\nfor ranking in [keyword, semantic]:\n    for rank, doc in enumerate(ranking, start=1):\n        fused[doc] += 1 / (offset + rank)\n\n# Break equal scores alphabetically to keep the demo repeatable.\nfor doc in sorted(fused, key=lambda d: (-fused[d], d)):\n    print(f\"{fused[doc]:.4f}  {doc}\")\n",
    "output": "0.0320  retry guide\n0.0164  error glossary\n0.0164  payment tips\n0.0161  refund policy\n0.0159  release notes\n"
  },
  {
    "id": "tool-checks",
    "lesson": "tool-calling",
    "title": "Test the tool gate",
    "lead": "A model proposes four tool calls. Decide which should reach the database, then compare with the executor.",
    "challenge": "Change verified_tenant to \"B\". Which request now succeeds? Try replacing a string ID with an integer.",
    "explain": "The executor checks the action, argument names, value type and document scope independently of the model. The tenant comes from a simulated trusted session. A production service also needs authentication, permission checks on every request and controlled error reporting.",
    "code": "verified_tenant = \"A\"\ndocs = {(\"A\", \"d1\"): \"Daily backup\", (\"B\", \"d3\"): \"Hourly backup\"}\n\ndef execute(tenant, name, args):\n    if name != \"get_doc\" or not isinstance(args, dict):\n        return \"Denied\"\n    if set(args) != {\"id\"} or not isinstance(args[\"id\"], str):\n        return \"Denied\"\n    return docs.get((tenant, args[\"id\"]), \"Denied\")\n\nproposals = [\n    (\"get_doc\", {\"id\": \"d1\"}),\n    (\"get_doc\", {\"id\": \"d3\"}),\n    (\"delete_doc\", {\"id\": \"d1\"}),\n    (\"get_doc\", {\"id\": \"d1\", \"tenant\": \"B\"})\n]\nfor number, (name, args) in enumerate(proposals, start=1):\n    print(number, execute(verified_tenant, name, args))\n",
    "output": "1 Daily backup\n2 Denied\n3 Denied\n4 Denied\n"
  },
  {
    "id": "step-budget",
    "lesson": "agent-workflows",
    "title": "Stop a runaway agent",
    "lead": "A support agent reads a runbook and finishes. Compare a healthy run, a denied lookup and a budget cutoff.",
    "challenge": "Insert another (\"read\", \"d1\") before the finish action. How many steps does a complete run now need?",
    "explain": "A terminal action costs a step in this simulation, so spending the last step reading leaves no opportunity to finish. A real agent also needs limits for elapsed time, cost and retries. The action list stands in for a planner, which keeps the test repeatable.",
    "code": "docs = {(\"A\", \"d1\"): \"Daily backup\"}\nplan = [(\"read\", \"d1\"), (\"finish\", None)]\n\ndef run(tenant, limit):\n    trace = []\n    for step, (action, key) in enumerate(plan, start=1):\n        if step > limit:\n            return \"budget exhausted\", trace\n        if action == \"finish\":\n            return \"completed\", trace\n        if action != \"read\" or (tenant, key) not in docs:\n            return \"denied\", trace\n        trace.append(docs[tenant, key])\n    return \"incomplete plan\", trace\n\nfor tenant, limit in [(\"A\", 2), (\"B\", 2), (\"A\", 1)]:\n    state, trace = run(tenant, limit)\n    print(f\"Tenant {tenant}, limit {limit}: {state} {trace}\")\n",
    "output": "Tenant A, limit 2: completed ['Daily backup']\nTenant B, limit 2: denied []\nTenant A, limit 1: budget exhausted ['Daily backup']\n"
  },
  {
    "id": "safe-retries",
    "lesson": "llmops",
    "title": "Retry without duplicate jobs",
    "lead": "A client times out after scheduling a report. Replay the same request and inspect the event queue.",
    "challenge": "Change the second job ID to \"job-2\". Then reuse \"job-1\" with a different report. Why does the second change raise an error?",
    "explain": "The intent and the outgoing event commit together in a transactional outbox. Reusing a request ID with identical content is a safe retry. This single-connection demo omits concurrent writers and publisher failures. A relay can still deliver twice, so consumers should deduplicate by event ID.",
    "code": "import sqlite3\n\ndb = sqlite3.connect(\":memory:\")\ndb.execute(\"CREATE TABLE jobs (id TEXT PRIMARY KEY, report TEXT)\")\ndb.execute(\"CREATE TABLE outbox (id TEXT PRIMARY KEY, report TEXT)\")\n\ndef enqueue(key, report):\n    with db:  # Both inserts succeed together or roll back together.\n        previous = db.execute(\n            \"SELECT report FROM jobs WHERE id = ?\", (key,)\n        ).fetchone()\n        if previous is not None:\n            if previous[0] != report:\n                raise ValueError(\"This job ID has different content.\")\n            return \"already scheduled\"\n        db.execute(\"INSERT INTO jobs VALUES (?, ?)\", (key, report))\n        db.execute(\"INSERT INTO outbox VALUES (?, ?)\", (key, report))\n    return \"scheduled\"\n\nprint(enqueue(\"job-1\", \"weekly summary\"))\nprint(enqueue(\"job-1\", \"weekly summary\"))\nprint(\"Queued events:\", db.execute(\"SELECT count(*) FROM outbox\").fetchone()[0])\ndb.close()\n",
    "output": "scheduled\nalready scheduled\nQueued events: 1\n"
  },
  {
    "id": "roofline",
    "lesson": "hardware",
    "title": "Find the GPU bottleneck",
    "lead": "During one decoding step, a GPU must read weights and do arithmetic. Find which resource sets the tighter speed limit.",
    "challenge": "Set batch to 128. What changes if you then double only the memory bandwidth? Try doubling only the compute rate instead.",
    "explain": "A roofline estimate uses the longer of two ideal times when compute and memory transfer can overlap. This simplified dense layer model reuses weights across the batch and counts a multiply-add as two operations. Real steps also read the KV cache, move activations and pay scheduling costs.",
    "code": "# Hypothetical GPU and dense model. Rates use decimal units.\nbatch = 8\nparameters = 7_000_000_000\nbytes_per_weight = 2\nflops_per_second = 100e12\nbytes_per_second = 1e12\n\n# One weight read per batch, one multiply-add per weight per request.\ntraffic = parameters * bytes_per_weight\noperations = 2 * parameters * batch\nread_ms = 1000 * traffic / bytes_per_second\nmath_ms = 1000 * operations / flops_per_second\n\nprint(f\"Weight traffic: {read_ms:.2f} ms\")\nprint(f\"Compute: {math_ms:.2f} ms\")\nprint(f\"Ideal step floor: {max(read_ms, math_ms):.2f} ms\")\nif read_ms == math_ms:\n    print(\"Both limits coincide\")\nelse:\n    print(\"Tighter limit:\", \"bandwidth\" if read_ms > math_ms else \"compute\")\n",
    "output": "Weight traffic: 14.00 ms\nCompute: 1.12 ms\nIdeal step floor: 14.00 ms\nTighter limit: bandwidth\n"
  },
  {
    "id": "token-timing",
    "lesson": "prefill-decode",
    "title": "Race two streaming responses",
    "lead": "Two chat responses end at the same instant. Which starts faster and which feels smoother after the first word?",
    "challenge": "Add 100 ms to every timestamp for stream A. Which metrics change? Now delay just the last token.",
    "explain": "Time to first token (TTFT) includes everything before the client sees output, such as queueing, network and prompt processing. Five tokens have four gaps. Divide the number of gaps by their total time for the decode rate. These traces assume one token per event and no final overhead.",
    "code": "# Milliseconds from sending the request to each token arrival.\nstreams = {\"A\": [100, 175, 250, 325, 400],\n           \"B\": [300, 325, 350, 375, 400]}\n\nfor name, times in streams.items():\n    gaps = [b - a for a, b in zip(times, times[1:])]\n    if not gaps or min(gaps) <= 0:\n        raise ValueError(\"Use at least two strictly increasing times.\")\n    mean_gap = sum(gaps) / len(gaps)\n    rate = 1000 / mean_gap\n    print(f\"{name}: first {times[0]} ms, last {times[-1]} ms\")\n    print(f\"   Mean gap {mean_gap:.1f} ms, {rate:.1f} tokens/s\")\n",
    "output": "A: first 100 ms, last 400 ms\n   Mean gap 75.0 ms, 13.3 tokens/s\nB: first 300 ms, last 400 ms\n   Mean gap 25.0 ms, 40.0 tokens/s\n"
  },
  {
    "id": "cache-sizing",
    "lesson": "kv-cache",
    "title": "Fit chats into GPU memory",
    "lead": "A chat server has 24 GiB of GPU memory. Estimate how many independent conversations can fit alongside the model.",
    "challenge": "Double tokens to 8,192. Next raise kv_heads to 32. How many full conversations fit now?",
    "explain": "Each cached token needs both keys and values in every attention layer. The head count here is for keys and values, which can be smaller than the query head count. The estimate assumes equal lengths, shared model weights and no shared prefixes. Allocator block sizes, workspaces and memory fragmentation can change actual capacity.",
    "code": "layers, kv_heads, head_width = 32, 8, 128\ntokens = 4096\nbytes_per_element = 2\ngpu_bytes = 24 * 1024**3\nweight_bytes = 7_000_000_000 * 2\nreserve = 3 * 1024**3\n\n# The first 2 represents keys and values.\nper_token = 2 * layers * kv_heads * head_width * bytes_per_element\nper_chat = per_token * tokens\nfree = gpu_bytes - weight_bytes - reserve\n\nprint(f\"Per token: {per_token/1024:.0f} KiB\")\nprint(f\"Per chat: {per_chat/1024**2:.0f} MiB\")\nprint(f\"Cache budget: {max(0, free)/1024**3:.2f} GiB\")\nprint(\"Full chats:\", max(0, free) // per_chat)\n",
    "output": "Per token: 128 KiB\nPer chat: 512 MiB\nCache budget: 7.96 GiB\nFull chats: 15\n"
  },
  {
    "id": "batch-scheduler",
    "lesson": "batching",
    "title": "Fill the empty GPU seats",
    "lead": "Four users arrive at once. A server has two slots. Compare waiting for a whole group to finish with admitting the next user immediately.",
    "challenge": "Change lengths to [4, 4, 4, 4]. Why does the timing advantage disappear? Try [1, 9, 1, 9] next.",
    "explain": "A static batch waits for its longest response. Continuous batching can refill a free slot at the next step. This simulation assumes equal step time, one token per active request per step and no prefill cost. Real scheduling also affects memory use, queue delays and per-user speed.",
    "code": "from collections import deque\n\nlengths = [7, 1, 2, 3]  # Output tokens requested by each user.\nslots = 2\nassert slots > 0 and all(n > 0 for n in lengths)\n\nstatic = sum(max(lengths[i:i+slots])\n             for i in range(0, len(lengths), slots))\n\nwaiting = deque(lengths)\nactive = []\nsteps = 0\nwhile waiting or active:\n    while waiting and len(active) < slots:\n        active.append(waiting.popleft())\n    steps += 1\n    # Each active user gets one token. Remove completed users.\n    active = [remaining - 1 for remaining in active if remaining > 1]\n\nprint(\"Static batch steps:\", static)\nprint(\"Continuous batch steps:\", steps)\nprint(\"Steps saved:\", static - steps)\n",
    "output": "Static batch steps: 10\nContinuous batch steps: 7\nSteps saved: 3\n"
  },
  {
    "id": "weight-bits",
    "lesson": "quantization",
    "title": "Squeeze weights into four bits",
    "lead": "Turn six floating-point weights into small integers and reconstruct them. See which numbers vanish.",
    "challenge": "Change bits to 8 and compare the mean error. Go back to 4 and replace 1.0 with 10.0. What happens to the smaller weights?",
    "explain": "One large value controls this whole group’s scale. A wider range creates coarser steps for the same bit count. This symmetric scheme uses −7 through 7 at four bits. These are simulated integers stored in Python, so the demo measures rounding error. Real memory savings require packed storage, and quality needs task-level evaluation.",
    "code": "bits = 4\nweights = [-0.94, -0.27, -0.03, 0.06, 0.45, 1.0]\nassert bits >= 2\nlimit = 2**(bits - 1) - 1\npeak = max(abs(w) for w in weights)\nscale = peak / limit if peak else 1.0\ncodes = [round(w / scale) for w in weights]\nrestored = [value * scale for value in codes]\nerrors = [abs(a-b) for a, b in zip(weights, restored)]\n\nprint(f\"Step size: {scale:.4f}\")\nprint(\"Integer codes:\", codes)\nprint(\"Restored:\", [round(w, 3) for w in restored])\nprint(f\"Mean absolute error: {sum(errors)/len(errors):.4f}\")\n",
    "output": "Step size: 0.1429\nInteger codes: [-7, -2, 0, 0, 3, 7]\nRestored: [-1.0, -0.286, 0.0, 0.0, 0.429, 1.0]\nMean absolute error: 0.0312\n"
  },
  {
    "id": "retrieval-check",
    "lesson": "evals",
    "title": "Grade a search engine",
    "lead": "Score retrieval on four support questions. One has two relevant documents and one should return nothing.",
    "challenge": "Change k to 1, then set the last query to \"error\" while keeping its empty label. Which check catches the disagreement? Inspect whether that label still makes sense.",
    "explain": "Recall at k measures how much of the relevant set appears in the first k results. We average per question so each answerable case counts equally. Empty-label cases get a separate abstention check. This tiny suite tests search behavior and scope. It cannot establish the quality of a generated answer.",
    "code": "k = 2\ndocs = [(\"A\", \"d1\", \"backup schedule\"),\n        (\"A\", \"d2\", \"retry error 40001\"),\n        (\"B\", \"d3\", \"backup hourly\"),\n        (\"A\", \"d4\", \"backup restore\")]\n\n# Each tuple holds (tenant, keyword, expected document IDs).\ncases = [(\"A\", \"backup\", {\"d1\", \"d4\"}), (\"A\", \"40001\", {\"d2\"}),\n         (\"B\", \"backup\", {\"d3\"}), (\"A\", \"unknown\", set())]\nrecalls, empty_checks = [], []\nfor tenant, query, expected in cases:\n    found = [key for owner, key, body in docs\n             if owner == tenant and query in body.split()][:k]\n    allowed = {key for owner, key, body in docs if owner == tenant}\n    assert set(found) <= allowed\n    print(tenant, query, found)\n    if expected:\n        recalls.append(len(expected.intersection(found)) / len(expected))\n    else:\n        empty_checks.append(not found)\n\nprint(f\"Mean recall at {k}: {sum(recalls)/len(recalls):.1%}\")\nprint(f\"Correct abstentions: {sum(empty_checks)}/{len(empty_checks)}\")\n",
    "output": "A backup ['d1', 'd4']\nA 40001 ['d2']\nB backup ['d3']\nA unknown []\nMean recall at 2: 100.0%\nCorrect abstentions: 1/1\n"
  },
  {
    "id": "cost-per-resolution",
    "lesson": "economics",
    "title": "Price a resolved support case",
    "lead": "A help desk sends 100,000 requests each day. Estimate what one useful resolution costs at hypothetical token rates.",
    "challenge": "Cut output_tokens to 250. How low can the resolution rate fall before shorter answers become more expensive per resolution? Try 0.60.",
    "explain": "Input and output tokens can carry different prices. Lower spend per request may hide more unresolved tickets, so compare total spend with useful outcomes. This simplified model assumes one request per case. Add retries, human handoffs, retrieval and infrastructure costs before making a purchasing decision.",
    "code": "requests = 100_000\ninput_tokens = 2000\noutput_tokens = 500\nresolution_rate = 0.80\n# Fictional US dollar prices per million tokens.\ninput_rate, output_rate = 2, 8\n\ninput_cost = requests * input_tokens * input_rate / 1_000_000\noutput_cost = requests * output_tokens * output_rate / 1_000_000\nspend = input_cost + output_cost\nresolved = requests * resolution_rate\n\nprint(f\"Input: ${input_cost:,.2f}  Output: ${output_cost:,.2f}\")\nprint(f\"Total per day: ${spend:,.2f}\")\nprint(f\"Expected resolutions: {resolved:,.0f}\")\nif resolved > 0:\n    print(f\"Cost per resolution: ${spend/resolved:.4f}\")\nelse:\n    print(\"No resolutions to price.\")\n",
    "output": "Input: $400.00  Output: $400.00\nTotal per day: $800.00\nExpected resolutions: 80,000\nCost per resolution: $0.0100\n"
  }
];
