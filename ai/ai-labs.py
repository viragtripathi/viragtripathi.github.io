"""AI Engineering Fieldbook · Virag Tripathi

Use Python 3.10+ with SQLite. Each lab uses synthetic data and runs offline.
Run all labs      python3 ai-labs.py
List lab IDs      python3 ai-labs.py --list
Run one lab       python3 ai-labs.py pizza-prices
Check originals   python3 ai-labs.py --check

Edit one input in a lab function below and rerun it to test a prediction.

© 2026 Virag Tripathi. All rights reserved.
https://viragtripathi.github.io/licensing.html
"""
import argparse
from contextlib import redirect_stdout
import io


# 01 · Teach a pizza price predictor [pizza-prices]
# https://viragtripathi.github.io/ai/#lesson/supervised-learning
# Four receipts hide a pricing rule. Train a model to estimate the price of a
# five-topping mini pizza.
#
# Cut steps to 5. How much does the five-topping estimate miss by? Restore 1,000
# steps, then change the last receipt to $9.
#
# The slope is the price per topping and the intercept is the base price. Gradient
# descent takes small steps downhill on average squared error. Five toppings is
# outside the training range, so the prediction assumes the same rule continues there.
def lab_pizza_prices():
    # Each receipt holds (toppings, price in dollars).
    receipts = [(0, 1), (1, 3), (2, 5), (3, 7)]
    steps = 1000
    rate = 0.05
    slope = base = 0.0

    for step in range(steps):
        # A positive error means the estimate was too high.
        errors = [(x, slope*x + base - y) for x, y in receipts]
        n = len(errors)
        slope_grad = 2 * sum(x*err for x, err in errors) / n
        base_grad = 2 * sum(err for x, err in errors) / n
        slope -= rate * slope_grad
        base -= rate * base_grad

    print(f"Base price: ${base:.2f}")
    print(f"Per topping: ${slope:.2f}")
    print(f"Five toppings: ${base + 5*slope:.2f}")


# 02 · Catch the urgent tickets [ticket-queue]
# https://viragtripathi.github.io/ai/#lesson/probability-and-metrics
# A service desk can only review a few tickets. Pick the score at which a ticket gets
# fast-tracked.
#
# Try a threshold of 0.80, then 0.35. Which setting catches every urgent ticket? How
# many unnecessary reviews does it add?
#
# Precision asks how many alerts were useful. Recall asks how many urgent tickets you
# caught. A stricter cutoff can help one metric while hurting the other. The scores
# here are made up and need no probability interpretation.
def lab_ticket_queue():
    threshold = 0.60
    # Each pair holds (urgency score, actually urgent).
    tickets = [(0.95, True), (0.86, True), (0.72, False),
               (0.63, True), (0.54, False), (0.40, True),
               (0.25, False), (0.12, False)]
    alerts = [urgent for score, urgent in tickets if score >= threshold]
    caught = sum(alerts)
    total_urgent = sum(urgent for score, urgent in tickets)

    def percent(top, bottom):
        return f"{top/bottom:.0%}" if bottom else "undefined"

    print("Unnecessary reviews:", len(alerts) - caught)
    print("Missed urgent tickets:", total_urgent - caught)
    print("Precision:", percent(caught, len(alerts)))
    print("Recall:", percent(caught, total_urgent))


# 03 · Spot a suspicious perfect score [leaky-split]
# https://viragtripathi.github.io/ai/#lesson/validation
# A model seems to predict whether a support incident will escalate. Test it on
# incidents it has never seen.
#
# Change the default prediction to "yes". Does the perfect score on familiar incidents
# tell you anything about new customers?
#
# Repeated messages from the same incident can leak its outcome into a row-level
# split. This lookup table memorizes incident IDs and guesses on new ones. Keep each
# incident together when splitting data, and hold out entire accounts if deployment
# targets new customers.
def lab_leaky_split():
    # Each row represents a message, labeled with the final outcome.
    training = [("INC-1", "yes"), ("INC-2", "no"), ("INC-3", "yes")]
    later_messages = [("INC-1", "yes"), ("INC-2", "no")]
    new_incidents = [("INC-4", "no"), ("INC-5", "yes"), ("INC-6", "yes")]
    memorized = dict(training)
    default = "no"

    for name, rows in [("Familiar", later_messages), ("New", new_incidents)]:
        overlap = sum(key in memorized for key, _ in rows)
        hits = sum(memorized.get(key, default) == label for key, label in rows)
        print(f"{name}: {overlap} seen IDs, {hits/len(rows):.0%} accuracy")


# 04 · Build a tiny tokenizer [merge-pairs]
# https://viragtripathi.github.io/ai/#lesson/tokens-and-embeddings
# Start with letters and merge neighboring pieces. See which parts of a database word
# become reusable tokens.
#
# Replace "backup" with "backups" and then "backpack". Which merged pieces survive?
# Try moving the last merge to the front.
#
# Each rule combines a pair only after its two parts exist. A trained byte-pair
# tokenizer learns merge priorities from a corpus. This toy uses a hand-written order
# on characters and omits byte handling, whitespace rules and special tokens, so its
# counts cannot price an API call.
def lab_merge_pairs():
    word = "backup"
    pieces = list(word)
    merges = [("b", "a"), ("c", "k"), ("u", "p"), ("ba", "ck")]
    print("Start:", pieces)

    for left, right in merges:
        merged = []
        i = 0
        while i < len(pieces):
            if pieces[i:i+2] == [left, right]:
                merged.append(left + right)
                i += 2
            else:
                merged.append(pieces[i])
                i += 1
        pieces = merged
        print(f"{left} + {right}:", pieces)

    assert "".join(pieces) == word
    print("Final token count:", len(pieces))


# 05 · Mix two weather reports [attention-mixer]
# https://viragtripathi.github.io/ai/#lesson/attention
# A model has readings from two stations. Change its query to see which reading gets
# more weight.
#
# Set query to [0, 1] and then [0, 0]. Predict the mixed temperature before running
# each version.
#
# The query compares with station keys by a scaled dot product. Softmax converts the
# scores to positive weights that sum to one. Those weights mix the values. Real
# attention uses learned projections, often with many heads and masks. This example
# uses one query and hand-picked coordinates.
def lab_attention_mixer():
    import math

    query = [1, 0]
    keys = [[1, 0], [0, 1]]
    # Each station reports (degrees C, wind speed in km/h).
    values = [[10, 5], [30, 15]]

    def score(key):
        dot = sum(a*b for a, b in zip(query, key))
        return dot / math.sqrt(len(query))

    scores = [score(key) for key in keys]
    exp = [math.exp(s - max(scores)) for s in scores]
    weights = [v / sum(exp) for v in exp]
    mixed = [sum(w*v for w, v in zip(weights, column))
             for column in zip(*values)]

    print("Weights:", [round(w, 3) for w in weights])
    print(f"Temperature: {mixed[0]:.1f} C")
    print(f"Wind: {mixed[1]:.1f} km/h")


# 06 · Shrink a model update [small-adapter]
# https://viragtripathi.github.io/ai/#lesson/model-training
# A support team wants to adapt one layer for each product. Compare saving a full
# matrix with two skinny LoRA matrices.
#
# Raise rank from 8 to 64, then to 2,048. At what point do the two new matrices have
# as many entries as the original?
#
# Low-rank adaptation freezes the base weights and trains a smaller change. The update
# passes through a narrow intermediate width called rank. These counts cover one layer
# and exclude gradients, optimizer states and the frozen model itself. A smaller
# adapter still needs quality tests.
def lab_small_adapter():
    width_in = 4096
    width_out = 4096
    rank = 8
    bytes_per_weight = 2

    # A maps the input to rank dimensions. B expands it again.
    full = width_in * width_out
    a = width_in * rank
    b = rank * width_out
    adapter = a + b

    for name, count in [("Full", full), ("Adapter", adapter)]:
        size = count * bytes_per_weight / 1024**2
        print(f"{name}: {count:,} weights, {size:.3f} MiB")
    print(f"Trainable share of original: {adapter/full:.2%}")


# 07 · Change the next word odds [word-odds]
# https://viragtripathi.github.io/ai/#lesson/decoding
# A bakery assistant starts with “Freshly baked …”. Change temperature and see how
# surprising the observed word becomes.
#
# Try temperatures 0.3 and 2.0. Then set observed to "tiles" and compare how the loss
# changes at each temperature.
#
# Logits are raw scores. Softmax turns them into a probability distribution.
# Subtracting the highest score keeps the exponentials small. Lower temperature
# concentrates probability on the top word. Cross-entropy for one observed word is the
# negative natural log of its probability.
def lab_word_odds():
    import math

    temperature = 1.0
    logits = {"bread": 2, "cookies": 1, "tiles": 0}
    observed = "bread"

    if temperature <= 0:
        raise ValueError("Choose a positive temperature for this formula.")
    peak = max(logits.values())
    scores = {w: (x - peak) / temperature for w, x in logits.items()}
    total = sum(math.exp(s) for s in scores.values())
    for word, score in scores.items():
        probability = math.exp(score) / total
        print(f"{word}: {probability:.1%}")

    # This form remains stable even when a probability rounds to zero.
    loss = math.log(total) - scores[observed]
    print(f"Loss for {observed}: {loss:.3f} nats")


# 08 · Keep store answers separate [store-scope]
# https://viragtripathi.github.io/ai/#lesson/supermarket-rag
# Two supermarkets keep different opening hours under the same document ID. Retrieve
# the right sign for a shopper.
#
# Switch verified_store from "A" to "B". Then change question_word to "parking".
# Should the assistant borrow an answer from the other store?
#
# SQL placeholders keep values separate from query syntax. The store predicate
# controls which rows qualify. In production, derive that scope from verified identity
# and permissions before retrieval. This exercise supplies a mock identity and
# performs literal substring matching.
def lab_store_scope():
    import sqlite3

    verified_store = "A"
    question_word = "hours"
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE docs (store TEXT, id TEXT, body TEXT,"
               " PRIMARY KEY (store, id))")
    db.executemany("INSERT INTO docs VALUES (?, ?, ?)", [
        ("A", "1", "Hours 8 am to 9 pm"),
        ("B", "1", "Hours 7 am to 8 pm"),
        ("B", "2", "Parking on level 2")
    ])

    rows = db.execute(
        "SELECT id, body FROM docs WHERE store = ? "
        "AND instr(lower(body), lower(?)) > 0 ORDER BY id",
        (verified_store, question_word)
    ).fetchall()
    db.close()

    print("Store:", verified_store)
    for doc_id, body in rows:
        print(f"Document {doc_id}: {body}")
    if not rows:
        print("No matching evidence for this store.")


# 09 · Find the right runbook [lexical-search]
# https://viragtripathi.github.io/ai/#lesson/vector-search
# Build a tiny search engine that ranks support notes by their word counts. See when a
# reasonable question gets no answer.
#
# Try "40001", then "snapshot frequency". Why does the second search miss d1 even
# though a human might connect those ideas?
#
# Each word defines a direction in a sparse vector. Cosine compares directions after
# normalizing for length. This lexical baseline recognizes matching words and codes.
# Synonyms require additional information, such as a curated vocabulary or learned
# embeddings.
def lab_lexical_search():
    import math
    import re
    from collections import Counter

    tenant = "A"
    query = "backup schedule"
    docs = [("A", "d1", "backup schedule daily"),
            ("A", "d2", "transaction retry error 40001"),
            ("B", "d3", "backup schedule hourly")]

    def words(text):
        return Counter(re.findall(r"\w+", text.lower()))

    def cosine(a, b):
        dot = sum(n * b[word] for word, n in a.items())
        norm_a = math.sqrt(sum(n*n for n in a.values()))
        norm_b = math.sqrt(sum(n*n for n in b.values()))
        return dot / (norm_a * norm_b) if norm_a and norm_b else 0

    hits = []
    for owner, key, body in docs:
        if owner == tenant:
            score = cosine(words(query), words(body))
            if score > 0:
                hits.append((score, key, body))
    for score, key, body in sorted(hits, reverse=True)[:2]:
        print(f"{key} ({score:.3f}) {body}")
    if not hits:
        print("No match. Ask for clarification.")


# 10 · Combine two search rankings [merge-searches]
# https://viragtripathi.github.io/ai/#lesson/hybrid-search
# A user searches for “checkout error 40001”. Blend exact keyword hits with results
# from a meaning-based search.
#
# Set offset to 0, then try 60. Can a document that appears twice beat a document
# ranked first in just one list?
#
# Reciprocal rank fusion adds one contribution per list that contains a document.
# Smaller offsets favor front-runners. Larger offsets give more weight to agreement.
# These are invented rankings, so use labeled examples to check whether the new order
# helps actual users.
def lab_merge_searches():
    from collections import Counter

    offset = 60
    keyword = ["error glossary", "retry guide", "release notes"]
    semantic = ["payment tips", "refund policy", "retry guide"]
    fused = Counter()

    for ranking in [keyword, semantic]:
        for rank, doc in enumerate(ranking, start=1):
            fused[doc] += 1 / (offset + rank)

    # Break equal scores alphabetically to keep the demo repeatable.
    for doc in sorted(fused, key=lambda d: (-fused[d], d)):
        print(f"{fused[doc]:.4f}  {doc}")


# 11 · Test the tool gate [tool-checks]
# https://viragtripathi.github.io/ai/#lesson/tool-calling
# A model proposes four tool calls. Decide which should reach the database, then
# compare with the executor.
#
# Change verified_tenant to "B". Which request now succeeds? Try replacing a string ID
# with an integer.
#
# The executor checks the action, argument names, value type and document scope
# independently of the model. The tenant comes from a simulated trusted session. A
# production service also needs authentication, permission checks on every request and
# controlled error reporting.
def lab_tool_checks():
    verified_tenant = "A"
    docs = {("A", "d1"): "Daily backup", ("B", "d3"): "Hourly backup"}

    def execute(tenant, name, args):
        if name != "get_doc" or not isinstance(args, dict):
            return "Denied"
        if set(args) != {"id"} or not isinstance(args["id"], str):
            return "Denied"
        return docs.get((tenant, args["id"]), "Denied")

    proposals = [
        ("get_doc", {"id": "d1"}),
        ("get_doc", {"id": "d3"}),
        ("delete_doc", {"id": "d1"}),
        ("get_doc", {"id": "d1", "tenant": "B"})
    ]
    for number, (name, args) in enumerate(proposals, start=1):
        print(number, execute(verified_tenant, name, args))


# 12 · Stop a runaway agent [step-budget]
# https://viragtripathi.github.io/ai/#lesson/agent-workflows
# A support agent reads a runbook and finishes. Compare a healthy run, a denied lookup
# and a budget cutoff.
#
# Insert another ("read", "d1") before the finish action. How many steps does a
# complete run now need?
#
# A terminal action costs a step in this simulation, so spending the last step reading
# leaves no opportunity to finish. A real agent also needs limits for elapsed time,
# cost and retries. The action list stands in for a planner, which keeps the test
# repeatable.
def lab_step_budget():
    docs = {("A", "d1"): "Daily backup"}
    plan = [("read", "d1"), ("finish", None)]

    def run(tenant, limit):
        trace = []
        for step, (action, key) in enumerate(plan, start=1):
            if step > limit:
                return "budget exhausted", trace
            if action == "finish":
                return "completed", trace
            if action != "read" or (tenant, key) not in docs:
                return "denied", trace
            trace.append(docs[tenant, key])
        return "incomplete plan", trace

    for tenant, limit in [("A", 2), ("B", 2), ("A", 1)]:
        state, trace = run(tenant, limit)
        print(f"Tenant {tenant}, limit {limit}: {state} {trace}")


# 13 · Retry without duplicate jobs [safe-retries]
# https://viragtripathi.github.io/ai/#lesson/llmops
# A client times out after scheduling a report. Replay the same request and inspect
# the event queue.
#
# Change the second job ID to "job-2". Then reuse "job-1" with a different report. Why
# does the second change raise an error?
#
# The intent and the outgoing event commit together in a transactional outbox. Reusing
# a request ID with identical content is a safe retry. This single-connection demo
# omits concurrent writers and publisher failures. A relay can still deliver twice, so
# consumers should deduplicate by event ID.
def lab_safe_retries():
    import sqlite3

    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE jobs (id TEXT PRIMARY KEY, report TEXT)")
    db.execute("CREATE TABLE outbox (id TEXT PRIMARY KEY, report TEXT)")

    def enqueue(key, report):
        with db:  # Both inserts succeed together or roll back together.
            previous = db.execute(
                "SELECT report FROM jobs WHERE id = ?", (key,)
            ).fetchone()
            if previous is not None:
                if previous[0] != report:
                    raise ValueError("This job ID has different content.")
                return "already scheduled"
            db.execute("INSERT INTO jobs VALUES (?, ?)", (key, report))
            db.execute("INSERT INTO outbox VALUES (?, ?)", (key, report))
        return "scheduled"

    print(enqueue("job-1", "weekly summary"))
    print(enqueue("job-1", "weekly summary"))
    print("Queued events:", db.execute("SELECT count(*) FROM outbox").fetchone()[0])
    db.close()


# 14 · Find the GPU bottleneck [roofline]
# https://viragtripathi.github.io/ai/#lesson/hardware
# During one decoding step, a GPU must read weights and do arithmetic. Find which
# resource sets the tighter speed limit.
#
# Set batch to 128. What changes if you then double only the memory bandwidth? Try
# doubling only the compute rate instead.
#
# A roofline estimate uses the longer of two ideal times when compute and memory
# transfer can overlap. This simplified dense layer model reuses weights across the
# batch and counts a multiply-add as two operations. Real steps also read the KV
# cache, move activations and pay scheduling costs.
def lab_roofline():
    # Hypothetical GPU and dense model. Rates use decimal units.
    batch = 8
    parameters = 7_000_000_000
    bytes_per_weight = 2
    flops_per_second = 100e12
    bytes_per_second = 1e12

    # One weight read per batch, one multiply-add per weight per request.
    traffic = parameters * bytes_per_weight
    operations = 2 * parameters * batch
    read_ms = 1000 * traffic / bytes_per_second
    math_ms = 1000 * operations / flops_per_second

    print(f"Weight traffic: {read_ms:.2f} ms")
    print(f"Compute: {math_ms:.2f} ms")
    print(f"Ideal step floor: {max(read_ms, math_ms):.2f} ms")
    if read_ms == math_ms:
        print("Both limits coincide")
    else:
        print("Tighter limit:", "bandwidth" if read_ms > math_ms else "compute")


# 15 · Race two streaming responses [token-timing]
# https://viragtripathi.github.io/ai/#lesson/prefill-decode
# Two chat responses end at the same instant. Which starts faster and which feels
# smoother after the first word?
#
# Add 100 ms to every timestamp for stream A. Which metrics change? Now delay just the
# last token.
#
# Time to first token (TTFT) includes everything before the client sees output, such
# as queueing, network and prompt processing. Five tokens have four gaps. Divide the
# number of gaps by their total time for the decode rate. These traces assume one
# token per event and no final overhead.
def lab_token_timing():
    # Milliseconds from sending the request to each token arrival.
    streams = {"A": [100, 175, 250, 325, 400],
               "B": [300, 325, 350, 375, 400]}

    for name, times in streams.items():
        gaps = [b - a for a, b in zip(times, times[1:])]
        if not gaps or min(gaps) <= 0:
            raise ValueError("Use at least two strictly increasing times.")
        mean_gap = sum(gaps) / len(gaps)
        rate = 1000 / mean_gap
        print(f"{name}: first {times[0]} ms, last {times[-1]} ms")
        print(f"   Mean gap {mean_gap:.1f} ms, {rate:.1f} tokens/s")


# 16 · Fit chats into GPU memory [cache-sizing]
# https://viragtripathi.github.io/ai/#lesson/kv-cache
# A chat server has 24 GiB of GPU memory. Estimate how many independent conversations
# can fit alongside the model.
#
# Double tokens to 8,192. Next raise kv_heads to 32. How many full conversations fit
# now?
#
# Each cached token needs both keys and values in every attention layer. The head
# count here is for keys and values, which can be smaller than the query head count.
# The estimate assumes equal lengths, shared model weights and no shared prefixes.
# Allocator block sizes, workspaces and memory fragmentation can change actual
# capacity.
def lab_cache_sizing():
    layers, kv_heads, head_width = 32, 8, 128
    tokens = 4096
    bytes_per_element = 2
    gpu_bytes = 24 * 1024**3
    weight_bytes = 7_000_000_000 * 2
    reserve = 3 * 1024**3

    # The first 2 represents keys and values.
    per_token = 2 * layers * kv_heads * head_width * bytes_per_element
    per_chat = per_token * tokens
    free = gpu_bytes - weight_bytes - reserve

    print(f"Per token: {per_token/1024:.0f} KiB")
    print(f"Per chat: {per_chat/1024**2:.0f} MiB")
    print(f"Cache budget: {max(0, free)/1024**3:.2f} GiB")
    print("Full chats:", max(0, free) // per_chat)


# 17 · Fill the empty GPU seats [batch-scheduler]
# https://viragtripathi.github.io/ai/#lesson/batching
# Four users arrive at once. A server has two slots. Compare waiting for a whole group
# to finish with admitting the next user immediately.
#
# Change lengths to [4, 4, 4, 4]. Why does the timing advantage disappear? Try [1, 9,
# 1, 9] next.
#
# A static batch waits for its longest response. Continuous batching can refill a free
# slot at the next step. This simulation assumes equal step time, one token per active
# request per step and no prefill cost. Real scheduling also affects memory use, queue
# delays and per-user speed.
def lab_batch_scheduler():
    from collections import deque

    lengths = [7, 1, 2, 3]  # Output tokens requested by each user.
    slots = 2
    assert slots > 0 and all(n > 0 for n in lengths)

    static = sum(max(lengths[i:i+slots])
                 for i in range(0, len(lengths), slots))

    waiting = deque(lengths)
    active = []
    steps = 0
    while waiting or active:
        while waiting and len(active) < slots:
            active.append(waiting.popleft())
        steps += 1
        # Each active user gets one token. Remove completed users.
        active = [remaining - 1 for remaining in active if remaining > 1]

    print("Static batch steps:", static)
    print("Continuous batch steps:", steps)
    print("Steps saved:", static - steps)


# 18 · Squeeze weights into four bits [weight-bits]
# https://viragtripathi.github.io/ai/#lesson/quantization
# Turn six floating-point weights into small integers and reconstruct them. See which
# numbers vanish.
#
# Change bits to 8 and compare the mean error. Go back to 4 and replace 1.0 with 10.0.
# What happens to the smaller weights?
#
# One large value controls this whole group’s scale. A wider range creates coarser
# steps for the same bit count. This symmetric scheme uses −7 through 7 at four bits.
# These are simulated integers stored in Python, so the demo measures rounding error.
# Real memory savings require packed storage, and quality needs task-level evaluation.
def lab_weight_bits():
    bits = 4
    weights = [-0.94, -0.27, -0.03, 0.06, 0.45, 1.0]
    assert bits >= 2
    limit = 2**(bits - 1) - 1
    peak = max(abs(w) for w in weights)
    scale = peak / limit if peak else 1.0
    codes = [round(w / scale) for w in weights]
    restored = [value * scale for value in codes]
    errors = [abs(a-b) for a, b in zip(weights, restored)]

    print(f"Step size: {scale:.4f}")
    print("Integer codes:", codes)
    print("Restored:", [round(w, 3) for w in restored])
    print(f"Mean absolute error: {sum(errors)/len(errors):.4f}")


# 19 · Grade a search engine [retrieval-check]
# https://viragtripathi.github.io/ai/#lesson/evals
# Score retrieval on four support questions. One has two relevant documents and one
# should return nothing.
#
# Change k to 1, then set the last query to "error" while keeping its empty label.
# Which check catches the disagreement? Inspect whether that label still makes sense.
#
# Recall at k measures how much of the relevant set appears in the first k results. We
# average per question so each answerable case counts equally. Empty-label cases get a
# separate abstention check. This tiny suite tests search behavior and scope. It
# cannot establish the quality of a generated answer.
def lab_retrieval_check():
    k = 2
    docs = [("A", "d1", "backup schedule"),
            ("A", "d2", "retry error 40001"),
            ("B", "d3", "backup hourly"),
            ("A", "d4", "backup restore")]

    # Each tuple holds (tenant, keyword, expected document IDs).
    cases = [("A", "backup", {"d1", "d4"}), ("A", "40001", {"d2"}),
             ("B", "backup", {"d3"}), ("A", "unknown", set())]
    recalls, empty_checks = [], []
    for tenant, query, expected in cases:
        found = [key for owner, key, body in docs
                 if owner == tenant and query in body.split()][:k]
        allowed = {key for owner, key, body in docs if owner == tenant}
        assert set(found) <= allowed
        print(tenant, query, found)
        if expected:
            recalls.append(len(expected.intersection(found)) / len(expected))
        else:
            empty_checks.append(not found)

    print(f"Mean recall at {k}: {sum(recalls)/len(recalls):.1%}")
    print(f"Correct abstentions: {sum(empty_checks)}/{len(empty_checks)}")


# 20 · Price a resolved support case [cost-per-resolution]
# https://viragtripathi.github.io/ai/#lesson/economics
# A help desk sends 100,000 requests each day. Estimate what one useful resolution
# costs at hypothetical token rates.
#
# Cut output_tokens to 250. How low can the resolution rate fall before shorter
# answers become more expensive per resolution? Try 0.60.
#
# Input and output tokens can carry different prices. Lower spend per request may hide
# more unresolved tickets, so compare total spend with useful outcomes. This
# simplified model assumes one request per case. Add retries, human handoffs,
# retrieval and infrastructure costs before making a purchasing decision.
def lab_cost_per_resolution():
    requests = 100_000
    input_tokens = 2000
    output_tokens = 500
    resolution_rate = 0.80
    # Fictional US dollar prices per million tokens.
    input_rate, output_rate = 2, 8

    input_cost = requests * input_tokens * input_rate / 1_000_000
    output_cost = requests * output_tokens * output_rate / 1_000_000
    spend = input_cost + output_cost
    resolved = requests * resolution_rate

    print(f"Input: ${input_cost:,.2f}  Output: ${output_cost:,.2f}")
    print(f"Total per day: ${spend:,.2f}")
    print(f"Expected resolutions: {resolved:,.0f}")
    if resolved > 0:
        print(f"Cost per resolution: ${spend/resolved:.4f}")
    else:
        print("No resolutions to price.")


LABS = {
    'pizza-prices': ('Teach a pizza price predictor', lab_pizza_prices,
        'Base price: $1.00\nPer topping: $2.00\nFive toppings: $11.00\n'),
    'ticket-queue': ('Catch the urgent tickets', lab_ticket_queue,
        'Unnecessary reviews: 1\nMissed urgent tickets: 1\nPrecision: 75%\nRecall: 75%\n'),
    'leaky-split': ('Spot a suspicious perfect score', lab_leaky_split,
        'Familiar: 2 seen IDs, 100% accuracy\nNew: 0 seen IDs, 33% accuracy\n'),
    'merge-pairs': ('Build a tiny tokenizer', lab_merge_pairs,
        "Start: ['b', 'a', 'c', 'k', 'u', 'p']\nb + a: ['ba', 'c', 'k', 'u', 'p']\nc + k: ['ba', 'ck', 'u', 'p']\nu + p: ['ba', 'ck', 'up']\nba + ck: ['back', 'up']\nFinal token count: 2\n"),
    'attention-mixer': ('Mix two weather reports', lab_attention_mixer,
        'Weights: [0.67, 0.33]\nTemperature: 16.6 C\nWind: 8.3 km/h\n'),
    'small-adapter': ('Shrink a model update', lab_small_adapter,
        'Full: 16,777,216 weights, 32.000 MiB\nAdapter: 65,536 weights, 0.125 MiB\nTrainable share of original: 0.39%\n'),
    'word-odds': ('Change the next word odds', lab_word_odds,
        'bread: 66.5%\ncookies: 24.5%\ntiles: 9.0%\nLoss for bread: 0.408 nats\n'),
    'store-scope': ('Keep store answers separate', lab_store_scope,
        'Store: A\nDocument 1: Hours 8 am to 9 pm\n'),
    'lexical-search': ('Find the right runbook', lab_lexical_search,
        'd1 (0.816) backup schedule daily\n'),
    'merge-searches': ('Combine two search rankings', lab_merge_searches,
        '0.0320  retry guide\n0.0164  error glossary\n0.0164  payment tips\n0.0161  refund policy\n0.0159  release notes\n'),
    'tool-checks': ('Test the tool gate', lab_tool_checks,
        '1 Daily backup\n2 Denied\n3 Denied\n4 Denied\n'),
    'step-budget': ('Stop a runaway agent', lab_step_budget,
        "Tenant A, limit 2: completed ['Daily backup']\nTenant B, limit 2: denied []\nTenant A, limit 1: budget exhausted ['Daily backup']\n"),
    'safe-retries': ('Retry without duplicate jobs', lab_safe_retries,
        'scheduled\nalready scheduled\nQueued events: 1\n'),
    'roofline': ('Find the GPU bottleneck', lab_roofline,
        'Weight traffic: 14.00 ms\nCompute: 1.12 ms\nIdeal step floor: 14.00 ms\nTighter limit: bandwidth\n'),
    'token-timing': ('Race two streaming responses', lab_token_timing,
        'A: first 100 ms, last 400 ms\n   Mean gap 75.0 ms, 13.3 tokens/s\nB: first 300 ms, last 400 ms\n   Mean gap 25.0 ms, 40.0 tokens/s\n'),
    'cache-sizing': ('Fit chats into GPU memory', lab_cache_sizing,
        'Per token: 128 KiB\nPer chat: 512 MiB\nCache budget: 7.96 GiB\nFull chats: 15\n'),
    'batch-scheduler': ('Fill the empty GPU seats', lab_batch_scheduler,
        'Static batch steps: 10\nContinuous batch steps: 7\nSteps saved: 3\n'),
    'weight-bits': ('Squeeze weights into four bits', lab_weight_bits,
        'Step size: 0.1429\nInteger codes: [-7, -2, 0, 0, 3, 7]\nRestored: [-1.0, -0.286, 0.0, 0.0, 0.429, 1.0]\nMean absolute error: 0.0312\n'),
    'retrieval-check': ('Grade a search engine', lab_retrieval_check,
        "A backup ['d1', 'd4']\nA 40001 ['d2']\nB backup ['d3']\nA unknown []\nMean recall at 2: 100.0%\nCorrect abstentions: 1/1\n"),
    'cost-per-resolution': ('Price a resolved support case', lab_cost_per_resolution,
        'Input: $400.00  Output: $400.00\nTotal per day: $800.00\nExpected resolutions: 80,000\nCost per resolution: $0.0100\n'),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                    formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("ids", nargs="*", help="Lab IDs to run. Defaults to all labs.")
    parser.add_argument("--list", action="store_true", help="Show the lab directory.")
    parser.add_argument("--check", action="store_true", help="Compare with the original output.")
    args = parser.parse_args()
    if args.list:
        for key, (title, _, _) in LABS.items():
            print(f"{key:25} {title}")
        return
    selected = args.ids or list(LABS)
    for key in selected:
        if key not in LABS:
            parser.error(f"Unknown lab {key!r}. Use --list to see available IDs.")
    for key in selected:
        title, run, expected = LABS[key]
        print(f"\n{title} [{key}]")
        if args.check:
            with redirect_stdout(io.StringIO()) as capture:
                run()
            if capture.getvalue() != expected:
                raise SystemExit(f"Output changed for {key}. Received {capture.getvalue()!r}")
            print("Output matches.")
        else:
            run()


if __name__ == "__main__":
    main()
