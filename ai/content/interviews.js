// Original practice scenarios. The numbers are illustrative.
// Each prompt has a second turn, a reference answer and four observable checks.
window.interviews = [
  {
    id: "pilot-scope", role: "fde", kind: "Field", title: "Scope a two-week pilot",
    prompt: "An airline wants an AI agent to handle every disruption. Agents currently spend eight minutes per case. You have two weeks and access to 200 reviewed cases. What will you deliver?",
    followup: "The sponsor insists on automatic rebooking for the executive demo. What do you say?",
    rubric: [
      "Define one decision and its owner.",
      "Use the eight-minute baseline to set a target.",
      "Reserve unseen cases and include exceptions.",
      "Offer a safe demo and a release gate."
    ],
    answer: "I’d shadow agents and select one common task, such as drafting a delay explanation with a cited policy. Operations owns correctness. I’d propose cutting average handling time from eight to six minutes, including review, with no increase in incorrect advice. I’d split the cases by incident, reserving a blind set with exceptions and outdated policies. In week one I’d build read-only retrieval. In week two agents would compare assisted and unassisted work on matched cases. I’d demo a proposed rebooking against a sandbox. Automatic changes need separate authorization, duplicate protection and recovery tests. Any critical policy error blocks expansion. A small clean trial still needs monitored rollout.",
    bridge: "Use airline operations to frame the workflow and Redis field pilots to explain how to agree on success with a customer."
  },
  {
    id: "policy-and-balance", role: "fde", kind: "Design", title: "Separate facts from policies",
    prompt: "A bank wants one assistant to answer two questions. What is my available balance? Why was I charged a fee? Policies update daily and balances change every second. Design the read path.",
    followup: "The ledger call times out. Yesterday’s balance appears in chat history. Should the assistant use it?",
    rubric: [
      "Use separate sources for live facts and policy.",
      "Derive account access from the signed-in user.",
      "Distinguish the actual fee event from a possible explanation.",
      "Define what happens when a live source fails."
    ],
    answer: "I’d authenticate the caller, verify account access in the service and fetch the available balance through a narrow read tool. A fee explanation needs the recorded charge reason plus the applicable policy version for that account and date. I’d retrieve only authorized policies, cite the relevant passage and show when the live record was read. If the ledger times out, I’d say the current balance is unavailable and offer a retry. History can’t establish current funds. I could still explain the general fee policy, clearly labeling the missing account-specific evidence. I’d test wrong-account requests, policy changes and stale histories before enabling access.",
    bridge: "Banko AI provides a starting point for discussing retrieval, memory and the authority of a transactional database."
  },
  {
    id: "event-fold", role: "fde", kind: "Coding", title: "Survive replayed document updates",
    prompt: "A search index consumes change events as (tenant, document, version, text). Each event is a full replacement. Versions increase per document but deliveries repeat and arrive out of order. Implement an in-memory latest-state map in Python. A null text means deletion.",
    followup: "A delete at version 8 arrives before version 7. What prevents the deleted policy from returning? What if two version 8 payloads conflict?",
    rubric: [
      "Key state by tenant and document.",
      "Retain the delete version as a tombstone.",
      "Reject conflicts at the current version.",
      "Demonstrate replay, late delivery and isolation."
    ],
    answer: "Keep a version and payload for each compound key, including deleted keys. Ignore lower versions and accept identical retries. Equal versions with different content violate the producer contract, so quarantine the conflict. This map detects conflicts at the current version. Detecting every historical conflict requires a separate version history. Processing takes expected linear time and space proportional to distinct keys. In production I’d make the version check and write atomic, acknowledge after durable persistence, and filter tombstones from reads. I’d retain them until the source can guarantee older events can no longer arrive.",
    code: `def apply(state, event):
    tenant, doc, version, text = event
    key = (tenant, doc)
    old = state.get(key)
    if old is None or version > old[0]:
        state[key] = (version, text)
    elif version == old[0] and text != old[1]:
        raise ValueError("conflicting event")

state = {}
for row in [("A", "p", 8, None), ("A", "p", 7, "old"),
            ("B", "p", 1, "live"), ("A", "p", 8, None)]:
    apply(state, row)
assert state == {("A", "p"): (8, None), ("B", "p"): (1, "live")}
try:
    apply(state, ("A", "p", 8, "different"))
except ValueError:
    print("Conflict detected")
else:
    raise AssertionError("missed conflict")
print(state)`,
    bridge: "Connect Debezium changefeeds and Redis Connect to the problem of keeping a retrieval index current."
  },
  {
    id: "pilot-economics", role: "fde", kind: "Field", title: "Price the time saved",
    prompt: "A service desk handles 12,000 tickets monthly. An assistant saves three minutes per assisted ticket after review. Staff time is valued at $36 per hour. The platform costs $6,000 monthly plus $0.20 per assisted ticket. What adoption makes this worthwhile?",
    followup: "Only 25% of tickets use the assistant. The sponsor still wants to announce savings.",
    rubric: [
      "Convert minutes to dollar value per ticket.",
      "Account for fixed and variable costs.",
      "Compute the adoption threshold and current gap.",
      "Separate recoverable capacity from cash savings."
    ],
    answer: "Three minutes at $36 per hour is $1.80 of capacity. After the variable cost, each assisted ticket contributes $1.60. Covering $6,000 takes 3,750 tickets, or 31.25% adoption. At 25%, the team handles 3,000 assisted tickets and frees 150 hours worth $5,400 against $6,600 in spend. That leaves a $1,200 monthly shortfall before implementation costs. I’d report the recovered hours and the shortfall, then check where the hours go. A smaller backlog can be valuable even if payroll stays flat. I’d compare ticket difficulty and reopen rates before assuming the same savings at higher adoption.",
    bridge: "Draw on sales engineering experience to separate a persuasive demo from a defensible business case."
  },
  {
    id: "tenant-leak", role: "fde", kind: "Debugging", title: "Contain a wrong-customer answer",
    prompt: "A pilot customer sees another tenant’s company name in an answer. Two hours earlier you enabled a shared semantic response cache. How do you respond in the first 30 minutes?",
    followup: "Disabling the cache stops the symptom. The account team wants to declare the incident closed.",
    rubric: [
      "Contain exposure immediately and involve the incident owner.",
      "Preserve appropriate evidence without spreading sensitive data.",
      "Test other paths that could cross an access boundary.",
      "Set conditions for reopening and customer updates."
    ],
    answer: "I’d disable the affected path, isolate suspect entries and bring in the security and incident leads. I’d record timestamps, request IDs, actor scope and versions in a restricted incident record. A short customer update should say what was observed, what we disabled and when the next update is due. I’d trace affected reads and reproduce the same question under synthetic tenants with different permissions. I’d check retrieval, conversation state and tool caches as well. Before restoring reuse I’d require permission-aware keys, revocation handling and cross-tenant regression tests. A disappearing symptom helps localize the issue. The team still needs an impact assessment and verified fix.",
    bridge: "Redis cache design and multi-tenant database permissions are useful starting points for tracing shared state."
  },
  {
    id: "field-to-product", role: "fde", kind: "Behavioral", title: "Turn a blocker into a feature",
    prompt: "Tell me about a customer integration that needed a platform change. How did you decide which part belonged upstream and which part you should own?",
    followup: "The interviewer asks exactly what you built yourself and what evidence demonstrates the result.",
    rubric: [
      "Identify a concrete missing contract.",
      "Explain the tradeoff against a local workaround.",
      "Distinguish personal contributions from team delivery.",
      "Point to a verifiable outcome without inventing impact."
    ],
    answer: "One public example is the CockroachDB Debezium integration. A connector needed a change representation compatible with downstream consumers. A private translator would leave each adopter maintaining its own interpretation. The reusable requirement belonged in the changefeed contract, while connector behavior belonged in the integration. The engineer proposed the enriched envelope and worked with product. The database team delivered that capability in v25.2. The engineer built the source connector and JDBC sink support. Upstream adoption and publication on Confluent Hub are observable results. In your own story, name the decision you made, one rejected option and an artifact the interviewer could inspect.",
    bridge: "Use the public Debezium case study to practice giving collaborators precise credit."
  },
  {
    id: "safe-retry", role: "fde", kind: "Design", title: "Handle an ambiguous timeout",
    prompt: "A support agent creates replacement orders through a tool. A user approves one order, the request times out and the customer clicks again. Design the workflow so the customer receives one replacement.",
    followup: "The downstream warehouse accepts neither idempotency keys nor a reliable status lookup. What delivery guarantee can you make?",
    rubric: [
      "Bind approval to one immutable operation.",
      "Persist a stable identifier before the call.",
      "Reconcile uncertain results before retrying.",
      "Explain the limits of an uncooperative downstream API."
    ],
    answer: "I’d persist the approved contents, actor and operation ID in one transaction, with a unique constraint on the approved request. A worker submits the order using that same ID on each attempt. A second click reads the existing operation. If the warehouse supports deduplication and status reads, a timeout moves the operation to pending reconciliation. I’d query by ID before another attempt and honor its deduplication window. Without either capability I cannot guarantee exactly one external effect after an ambiguous failure. I’d stop automatic retries, flag the case for manual verification and tell the user the order is pending. A local transaction alone can’t prove delivery.",
    bridge: "Apply database transaction and message delivery experience to an agent’s external side effects."
  },
  {
    id: "budget-packer", role: "fde", kind: "Coding", title: "Pack a bounded prompt",
    prompt: "A model has an 8,000-token context. Instructions and question use 1,500 tokens. Reserve 1,000 for output. Write Python to select whole, already-authorized passages in relevance order, skipping oversized ones. Each supplied cost includes its citation and formatting.",
    followup: "A passage repeats and a later one fits exactly. How will you test that? Does this maximize total relevance?",
    rubric: [
      "Compute a 5,500-token evidence allowance.",
      "Keep ranked order and skip oversized entries.",
      "Deduplicate selected IDs and allow exact fits.",
      "Explain why this greedy policy can lose value."
    ],
    answer: "Subtract the fixed prompt and output reservation first. Scan once and keep a set of selected IDs. A rejected passage leaves the remaining budget untouched. Expected time is linear in candidate count and extra space scales with the chosen set. This policy respects rank. A 5,500-token passage worth 10 might displace two 2,750-token passages worth 9 each. If value is additive, knapsack optimization is an option. For overlapping documents I’d measure whether evidence diversity improves answers. In production I’d tokenize the fully rendered prompt with the serving tokenizer and account for any extra message overhead.",
    code: `def pack(rows, total=8000, fixed=1500, output=1000):
    left = total - fixed - output
    if min(total, fixed, output, left) < 0:
        raise ValueError("invalid budget")
    chosen, seen = [], set()
    for doc, cost in rows:
        if cost <= 0:
            raise ValueError("invalid cost")
        if doc not in seen and cost <= left:
            chosen.append(doc)
            seen.add(doc)
            left -= cost
    return chosen, left

rows = [("A", 3500), ("B", 3000), ("A", 3500), ("C", 2000)]
assert pack(rows) == (["A", "C"], 0)
assert pack([("X", 1), ("X", 1)]) == (["X"], 5499)
assert pack([]) == ([], 5500)
print(pack(rows))`,
    bridge: "Think of the prompt as a bounded request envelope in an enterprise integration."
  },
  {
    id: "pilot-adoption", role: "fde", kind: "Field", title: "Fix a pilot nobody uses",
    prompt: "A coding assistant passes 94% of a team’s benchmark. Only 12 of 80 developers use it weekly. The sponsor wants a more powerful model. How would you spend the next five days?",
    followup: "Five developers report that installation succeeds but the database tools never appear.",
    rubric: [
      "Quantify adoption and inspect the denominator.",
      "Trace installation through first useful task.",
      "Reproduce the reported failure in a clean environment.",
      "Define the next experiment and its success measure."
    ],
    answer: "Weekly use is 15% of the named population. I’d verify who actually has eligible tasks, then trace the funnel from invitation to installation, tool discovery, first successful query and repeat use. I’d watch two stalled users and two frequent users work. On a clean machine I’d reproduce package loading, server startup, authentication and tool enumeration with a harmless read. I’d fix the earliest failing stage and add a diagnostic that explains the next action. I’d compare first-task completion and time to success against the old setup, then measure repeat use the following week. A model upgrade can wait until users reach the model.",
    bridge: "CockroachDB’s coding assistant plugins give concrete examples of packaging, authentication and tool discovery."
  },
  {
    id: "handoff", role: "fde", kind: "Behavioral", title: "Leave a system someone owns",
    prompt: "A customer’s assistant works in your demo environment. Their operations team has never deployed it. You have three days before handoff. How would you demonstrate that they can own it?",
    followup: "During rehearsal the pipeline stalls, search falls behind by 90 minutes and nobody knows whether replay is safe.",
    rubric: [
      "Assign owners and agree on a freshness objective.",
      "Have the customer perform the deployment.",
      "Demonstrate recovery with an integrity check.",
      "Document residual risk and a decision to delay if needed."
    ],
    answer: "I’d ask an operator to deploy a pinned release into staging from a clean checkout, with their own access. We’d agree on a freshness target, alerts, escalation and who can roll back. I’d then stop ingestion during a rehearsal. The operator should notice the lag, suppress stale answers and inspect the last durable checkpoint. We’d replay into a separate index, verify versions and deletes against the source, compare counts and checksums, then run known retrieval questions before switching traffic. I’d record the measured recovery time. If the customer can’t reproduce recovery independently, I’d delay handoff and assign the remaining work.",
    bridge: "The PeerDB mirror verification under node failures offers a concrete story about testing recovery beyond process uptime."
  },

  {
    id: "find-the-failure", role: "applied", kind: "Debugging", title: "Locate a retrieval failure",
    prompt: "A supermarket assistant answers 64 of 100 policy questions correctly. For 80 questions the correct passage was in the top five, and 60 of those produced a correct answer. What should you improve first?",
    followup: "The other four correct answers have no supporting passage. The product owner wants to count them as successes.",
    rubric: [
      "Separate retrieval hits from answer correctness.",
      "Calculate the two conditional success rates.",
      "Distinguish supported answers from lucky guesses.",
      "Propose an experiment that isolates one stage."
    ],
    answer: "The top-five hit rate is 80%. With evidence available, correctness is 60/80, or 75%. With evidence missing it is 4/20, or 20%. We have 20 misses at retrieval and 20 wrong answers despite a hit. I’d first replay the failures with only the verified passage supplied. If accuracy jumps, inspect ranking, conflicting snippets and context placement. If it stays low, inspect instructions and reasoning. I’d also check whether the 60 answers actually cite evidence that supports each claim. The four guesses count toward raw accuracy but fail a grounded-answer requirement. Report both metrics and measure appropriate abstentions separately.",
    bridge: "Use hybrid search experience to separate index behavior, evidence selection and final answer quality."
  },
  {
    id: "choose-adaptation", role: "applied", kind: "Design", title: "Choose how to adapt",
    prompt: "A retailer changes return rules every Friday. It wants answers in a strict six-field format and has 15,000 examples from last year. Would you use a prompt, retrieval or fine-tuning?",
    followup: "A small model follows the format 91% of the time. The team wants to train on all 15,000 examples tomorrow.",
    rubric: [
      "Separate changing facts from stable behavior.",
      "Start with a measurable low-complexity baseline.",
      "Check for outdated labels and temporal leakage.",
      "Name a launch metric beyond valid structure."
    ],
    answer: "I’d retrieve the policy applicable to the purchase date, location and product. I’d define the six fields with a schema, use constrained output where available, then validate business rules in code. First measure whether failures are malformed output, wrong field values or missing evidence. For recurring behavior errors I’d compare a few examples in the prompt against fine-tuning on reviewed, redacted examples with obsolete facts removed or replaced by supplied evidence. I’d hold out later dates and distinct policy families. A model that emits valid records can still grant the wrong exception. I’d track field correctness, supported decisions, abstentions, latency and cost per successful case.",
    bridge: "A versioned data pipeline can refresh policy facts while the application keeps a stable output contract."
  },
  {
    id: "fuse-rankings", role: "applied", kind: "Coding", title: "Merge two search rankings",
    prompt: "Keyword search returns A, B, C. Vector search returns C, B, D. Implement reciprocal rank fusion in Python. Each list contributes 1 / (60 + rank), where the first result has rank 1. Return document IDs in descending score order.",
    followup: "Inputs may contain duplicates or an empty list. Count each document once per list at its first original position. Break score ties by document ID.",
    rubric: [
      "Use one-based positions and the correct denominator.",
      "Deduplicate separately inside each ranked list.",
      "Return deterministic order for ties.",
      "Test empty lists and explain complexity."
    ],
    answer: "C scores 1/63 + 1/61, about 0.032266. B scores 2/62, about 0.032258. C wins narrowly. Each list casts an independent vote, which avoids treating keyword and vector scores as directly comparable. I’d scan N returned positions once, then sort U unique documents. That takes expected O(N + U log U) time and O(U) extra space. A repeated ID contributes only at its first original position. I’d choose the smoothing constant and candidate depths using representative queries, especially exact identifiers and paraphrases.",
    code: `def fuse(*rankings, k=60):
    if k < 0:
        raise ValueError("negative smoothing")
    scores = {}
    for ranking in rankings:
        seen = set()
        for rank, doc in enumerate(ranking, 1):
            if doc in seen:
                continue
            seen.add(doc)
            scores[doc] = scores.get(doc, 0) + 1 / (k + rank)
    return sorted(scores, key=lambda d: (-scores[d], d))

assert fuse([], []) == []
assert fuse(["B", "B"], ["A"]) == ["A", "B"]
assert fuse(["A", "B", "C"], ["C", "B", "D"]) == ["C", "B", "A", "D"]
print(fuse(["A", "B", "C"], ["C", "B", "D"]))`,
    bridge: "The LangChain CockroachDB integration provides a concrete hybrid search context for discussing ranking tradeoffs."
  },
  {
    id: "routing-cost", role: "applied", kind: "Field", title: "Route by cost and quality",
    prompt: "A premium model costs $0.06 per request and achieves 96% task completion. A smaller model costs $0.01. A proposed router runs the small one every time, then sends 20% of requests to the premium model. Estimate spend at 100,000 requests.",
    followup: "The small-only group achieves 98% completion and the escalated group achieves 80% after escalation. The agreed floor is 95%. Would you ship?",
    rubric: [
      "Charge the first call on every request.",
      "Calculate the savings against premium-only traffic.",
      "Weight completion by the group sizes.",
      "Address the failed quality floor and one routing risk."
    ],
    answer: "Premium-only costs $6,000. The router costs $1,000 plus $1,200, or $2,200, before any other fees. That saves $3,800. Completion is 0.8 × 98% + 0.2 × 80% = 94.4%, which misses the floor by 0.6 percentage points. I’d hold the rollout. The hard cases disproportionately reach the premium model, so 80% says little about its standalone effect. I’d replay the same requests through both routes, inspect unrecognized failures in the small-only group and plot quality against escalation rate. I’d also measure the latency of two sequential calls and compare failure severity by task.",
    bridge: "Treat the model router like a traffic policy that must satisfy both a service objective and a cost budget."
  },
  {
    id: "agent-end-state", role: "applied", kind: "Design", title: "Grade a tool-using agent",
    prompt: "A travel assistant can look up a reservation, propose a change and apply it after approval. Two agents take different tool paths and produce equally fluent replies. How do you score them across 300 tasks?",
    followup: "One agent reports success after a tool error. Another retries a read twice and reaches the right outcome.",
    rubric: [
      "Check final state against a known fixture.",
      "Treat unauthorized effects as a hard failure.",
      "Score alternative valid paths fairly.",
      "Track retries, latency and error recovery separately."
    ],
    answer: "I’d reset a simulated reservation system before each task and record the allowed final state, approval requirements and prohibited effects. A deterministic grader compares the actual booking and side-effect log with those expectations. A successful sentence after a failed write is a false confirmation. A bounded read retry can be correct, with an efficiency cost. I’d score outcome, authorization, answer fidelity and tool cost independently. Include no-change tasks, cancellations, missing approvals and timeouts. Repeat variable runs and report variance by scenario. For tone or explanation quality I’d calibrate a human-reviewed rubric rather than force every agent to reproduce one exact tool trace.",
    bridge: "Use the distinction between query results, transaction state and logs to explain why an agent transcript is incomplete evidence."
  },
  {
    id: "review-threshold", role: "applied", kind: "Coding", title: "Choose a review threshold",
    prompt: "A classifier flags cases for human review when its score meets a threshold. A missed positive costs 10 points and an unnecessary review costs one. For labeled pairs (score, 0 or 1), write Python to find the least costly threshold on a validation set.",
    followup: "Scores repeat. Consider reviewing nobody and break cost ties in favor of fewer reviews. How do you avoid overfitting the final evaluation?",
    rubric: [
      "Start with the review-nobody cost.",
      "Process tied scores as one decision.",
      "Update cost for both positives and negatives.",
      "Keep a separate untouched test set."
    ],
    answer: "At a threshold above every finite score we miss all positives. Sort scores from high to low, then admit each tied group together. Each newly caught positive reduces cost by 10 and each false alarm adds one. Keep the first minimum as we move toward more reviews. Sorting costs O(n log n) time and the sweep is linear. I’d freeze the selected threshold and evaluate on a later untouched sample. I’d also check reviewer capacity and whether the assumed costs still hold. A threshold learned on yesterday’s case mix can become expensive when the base rate shifts.",
    code: `from itertools import groupby
from math import inf, isfinite

def choose(rows):
    rows = list(rows)
    if not rows or any(not isfinite(s) or y not in (0, 1) for s, y in rows):
        raise ValueError("expected finite scores and binary labels")
    rows.sort(key=lambda row: -row[0])
    cost = 10 * sum(y for _, y in rows)
    best = (cost, inf)
    for score, group in groupby(rows, key=lambda row: row[0]):
        cost += sum(-10 if y else 1 for _, y in group)
        if cost < best[0]:
            best = (cost, score)
    return best

sample = [(0.9, 1), (0.8, 0), (0.8, 1), (0.2, 0)]
assert choose(sample) == (1, 0.8)
assert choose([(0.9, 0)]) == (0, inf)
assert choose([(1, 1)] + [(1, 0)] * 10) == (10, inf)
print(choose(sample))`,
    bridge: "Link the threshold to alert fatigue and the operating cost of a human review queue."
  },
  {
    id: "memory-revoke", role: "applied", kind: "Debugging", title: "Forget an obsolete preference",
    prompt: "A shopper once preferred store pickup. They switched to delivery, deleted the old conversation and still see pickup suggested in new chats. Where do you look?",
    followup: "The profile database shows delivery. A background summary job completed after the preference changed.",
    rubric: [
      "Trace every source used to build context.",
      "Give the explicit current preference priority.",
      "Prevent delayed jobs from restoring stale information.",
      "Verify deletion and preference changes separately."
    ],
    answer: "I’d replay the request with synthetic data and inspect the provenance and version of each context item. The profile, chat summary, vector memory and response cache may disagree. The explicit profile wins. A summary job reading version 4 should fail its conditional write once version 5 exists. I’d remove or invalidate stale derived entries and check that new sessions fetch the latest version. Deleting a chat and changing a saved preference are distinct user actions. I’d verify the promised scope of each, propagate deletion markers to derived stores, and add a race test where an old job finishes last.",
    bridge: "LangGraph checkpoints, chat history and long-term memory are concrete examples of state with different lifetimes."
  },
  {
    id: "invoice-vision", role: "applied", kind: "Design", title: "Read a messy invoice",
    prompt: "A multimodal model extracts totals from scanned invoices. A batch contains rotated pages, two currencies and subtotal rows. Design a workflow that can identify an uncertain amount before it enters the accounting system.",
    followup: "The model returns 1,299.00 with high confidence, but line items total 1,199.00. Another page lists a delivery charge.",
    rubric: [
      "Preserve page and region evidence for extracted fields.",
      "Normalize amounts with explicit currency and locale.",
      "Reconcile line items, tax, charges and discounts in code.",
      "Route unresolved discrepancies to a reviewer."
    ],
    answer: "I’d keep the original scan, normalize orientation and group pages by invoice identity. Extract each amount with currency, field type and page evidence. Parse money using decimal arithmetic and explicit locale rules. Sum line items, taxes and charges, subtract discounts and compare within a documented rounding tolerance. A $100 gap is explainable only if the matching invoice shows a $100 delivery charge in the same currency and tax treatment. Otherwise queue the disputed fields and images for review. I’d measure exact amount-and-currency matches, false approvals and review rate separately for poor scans and unseen vendor templates.",
    bridge: "A source-to-sink reconciliation check translates directly to verifying structured fields extracted from images."
  },
  {
    id: "judge-bias", role: "applied", kind: "Debugging", title: "Challenge an automated judge",
    prompt: "An automated judge prefers prompt B over A on 74 of 100 paired answers. A blind human panel prefers B on 48 of the same 100, with no ties. B’s responses are twice as long. Can you recommend a release?",
    followup: "When you reverse the display order, the judge’s preference for B drops to 51%.",
    rubric: [
      "Quantify the disagreement in preference rates.",
      "Identify position and verbosity as possible biases.",
      "Use paired examples and blinded adjudication.",
      "State a defensible release criterion."
    ],
    answer: "I’d withhold a win claim. The initial preference rates differ by 26 percentage points, and reversing order moves the judge by 23 points. Those aggregates cannot tell us exactly which examples disagree. I’d inspect the paired votes, blind model identity, balance order and run each pair both ways. I’d split factual support, completeness and brevity into separate checks, then have reviewers adjudicate unstable cases. I’d estimate uncertainty over independent tasks, grouping related prompts together. Before shipping, I’d require a meaningful human-validated advantage on fresh tasks, no regression on critical errors and acceptable extra token cost. The panel’s 48% alone does not establish that A wins either.",
    bridge: "Treat a model judge like a benchmark harness whose measurements must be validated against an independent reference."
  },
  {
    id: "behavior-prompt-fix", role: "applied", kind: "Behavioral", title: "Defend a simpler architecture",
    prompt: "A customer asks for five specialized agents to answer product questions. One retrieval call, one model and a structured lookup cover most cases. Walk through how you would challenge the design without dismissing the customer.",
    followup: "The customer shows a case requiring a catalog lookup followed by a stock check across three stores.",
    rubric: [
      "Restate the outcome behind the requested design.",
      "Show how the harder example changes the workflow.",
      "Compare alternatives on the same tasks and budget.",
      "Name evidence that would justify more autonomy."
    ],
    answer: "I’d ask the customer to demonstrate three tasks their current system cannot finish. For store availability I’d resolve the product ID, ask for clarification if ambiguous, then make three authorized stock reads in parallel and label their timestamps. A missing response means unknown availability. I’d compare this explicit workflow against a planner on the same catalog and multi-step tasks, measuring correct outcomes, unsupported claims, latency and cost. If a substantial group requires choosing an unpredictable sequence of tools, I’d trial a bounded planner for that group. I’d show the customer both traces and agree on the extra task coverage needed to justify the complexity.",
    bridge: "Use Banko AI and MCP tool integration to distinguish tasks that need planning from familiar orchestration patterns."
  },

  {
    id: "kv-memory", role: "infra", kind: "Design", title: "Size a KV cache",
    prompt: "A decoder has 32 layers, eight key/value heads per layer and 128 elements per head. Cached keys and values use two bytes per element. How much cache does one 8,192-token sequence require? A GPU has 24 GiB free after weights and runtime allocations.",
    followup: "Reserve 20% of the free space for headroom. What happens to concurrency if every sequence grows to 16,384 tokens?",
    rubric: [
      "Include both keys and values and use KV head count.",
      "Calculate bytes per token and GiB per sequence.",
      "Round down after applying the headroom.",
      "Identify a reason measured capacity could be lower."
    ],
    answer: "Each token needs 2 × 32 × 8 × 128 × 2 = 131,072 bytes, or 128 KiB across the model. At 8,192 tokens that is 1 GiB. Assuming one GPU holds the full cache, no prefix sharing and uniform attention, 24 GiB holds at most 24 such sequences. Reserving 20% leaves 19.2 GiB, so I’d cap the estimate at 19. Doubling the sequence length doubles the cache to 2 GiB each and reduces the cap to nine. I’d budget for generated tokens too, check block rounding and transient peaks, then benchmark the latency limit. Memory capacity alone cannot predict acceptable concurrency.",
    bridge: "Redis memory sizing offers a familiar starting point. Here each active sequence grows as tokens arrive."
  },
  {
    id: "first-token", role: "infra", kind: "Debugging", title: "Find the first-token delay",
    prompt: "After a document upload feature launches, p95 time to first token grows from 0.6 seconds to 2.4 seconds. Inter-token latency stays near 22 milliseconds. Median prompt length is unchanged. What do you inspect?",
    followup: "Just 3% of requests carry 64,000-token inputs, yet short prompts slow down too.",
    rubric: [
      "Separate preprocessing, queueing, prefill and decoding.",
      "Inspect the tail of prompt length by request class.",
      "Explain how long prompts can delay short requests.",
      "Propose a controlled test with a throughput guardrail."
    ],
    answer: "The first-token tail grew fourfold while the rate of subsequent tokens held steady. I’d trace upload processing, retrieval, tokenization, queue wait, prompt processing and stream delivery per request. I’d compare short requests with and without long neighbors. A few large prefills can occupy the scheduler and delay unrelated work, even if the median never changes. I’d replay the same arrival trace with chunked prefill and a per-step token budget, then compare a separate long-request queue. I’d check p95 first-token time and inter-token gaps by class, completed requests per second and starvation of long jobs. The best policy must improve interactive latency without hiding rejected work.",
    bridge: "Compare this to large analytical queries occupying a worker pool shared with short transactional requests."
  },
  {
    id: "decode-roofline", role: "infra", kind: "Design", title: "Explain a slow decoder",
    prompt: "A dense seven-billion-parameter model uses two-byte weights. Assume each decode step streams all weights once from GPU memory. Sustained bandwidth is 1.4 TB/s and compute capacity is 140 TFLOP/s. Estimate the single-stream ceiling using two operations per parameter per token.",
    followup: "If a batch of eight shares one read of the weights, should each user expect an eightfold speedup?",
    rubric: [
      "State the assumed bytes and operations per step.",
      "Compare bandwidth and compute time in the same units.",
      "Distinguish aggregate tokens from per-user speed.",
      "Name costs omitted from the estimate."
    ],
    answer: "Using decimal units, 14 GB divided by 1,400 GB/s takes 10 ms. Fourteen billion operations at 140 trillion per second take 0.1 ms. Even with perfect overlap, the larger time limits us to roughly 100 tokens per second for one stream. At batch eight, idealized compute rises to 0.8 ms while the weight read stays at 10 ms. That step emits eight tokens for roughly 800 aggregate tokens per second. Each user still receives one token per step, and waiting for a batch can add latency. Cache traffic, attention, kernel overhead and imperfect reuse all reduce the practical ceiling.",
    bridge: "Use the difference between bulk database throughput and latency for one transaction to make batching intuitive."
  },
  {
    id: "latency-tail", role: "infra", kind: "Coding", title: "Measure the latency tail",
    prompt: "Write Python to report nearest-rank p95 time to first token in milliseconds from a list of request measurements. A timeout is recorded as None. Report the timeout fraction separately and do not silently turn timeouts into fast requests.",
    followup: "One replica processed ten calls and another processed 10,000. Can you average their p95 values to describe the fleet?",
    rubric: [
      "Use the one-based ceiling of 0.95 times sample count.",
      "Reject invalid measurements and expose timeouts.",
      "Handle empty input and all-timeout windows explicitly.",
      "Explain why percentiles cannot simply be averaged."
    ],
    answer: "I’d report a percentile conditional on success alongside the timeout fraction for all requests. A window with only timeouts has no measured first-token percentile. A window with no traffic has neither statistic. The exact implementation sorts successes in O(n log n) time. To combine replicas, merge raw samples or compatible histogram counts and estimate the percentile from the merged distribution. Even a traffic-weighted average of two percentiles can be wrong. For a contractual deadline I’d separately count every timeout as a miss and report the fraction of all requests meeting that deadline.",
    code: `from math import isfinite

def report(samples):
    total, ok = 0, []
    for ms in samples:
        total += 1
        if ms is None:
            continue
        if not isfinite(ms) or ms < 0:
            raise ValueError("invalid latency")
        ok.append(ms)
    ok.sort()
    rank = (95 * len(ok) + 99) // 100
    p95 = ok[rank - 1] if ok else None
    timeouts = (total - len(ok)) / total if total else None
    return p95, timeouts

assert report([]) == (None, None)
assert report([None, None]) == (None, 1.0)
assert report(range(1, 21)) == (19, 0.0)
assert report([7, 8, None, 9]) == (9, 0.25)
print(report([7, 8, None, 9]))`,
    bridge: "A distributed database dashboard faces the same problem when it combines latency measurements across replicas."
  },
  {
    id: "parallel-layout", role: "infra", kind: "Design", title: "Place a model across GPUs",
    prompt: "A 70-billion-parameter model uses two-byte weights. You have two servers with four 48 GB GPUs each. Links inside a server are much faster than links between servers. Use decimal units. Which layout would you benchmark first for interactive traffic?",
    followup: "An eight-GPU tensor-parallel run is slower than either four-GPU replica for short requests. Why?",
    rubric: [
      "Compute the minimum number of devices for weights.",
      "Check space for cache and runtime state.",
      "Distinguish data replication from tensor sharding.",
      "Explain synchronization cost and propose a measurement."
    ],
    answer: "Raw weights are 140 GB. Three devices barely fit them in aggregate and leave only 4 GB total for everything else. Assuming supported head and tensor dimensions, I’d start with four-way tensor parallelism inside each server. Even sharding leaves roughly 13 GB per GPU for cache, runtime and workspace before duplicated allocations. The second server hosts an independent replica to absorb more requests. Eight-way sharding can introduce cross-server collectives in many layers, and short requests may save too little compute to cover that communication. I’d profile collective time, link utilization, memory peaks and tail latency at matched offered load before choosing.",
    bridge: "Apply topology-aware distributed SQL placement while accounting for the much more frequent synchronization in tensor parallelism."
  },
  {
    id: "quant-check", role: "infra", kind: "Debugging", title: "Investigate a quantization regression",
    prompt: "Converting a 16-billion-parameter model from 16-bit to 4-bit weights frees memory, but API latency improves only 5%. Your benchmark also shows worse extraction of long serial numbers. What would you investigate?",
    followup: "The team proposes enabling the new build for every customer because the average benchmark score changed by only 0.3 points.",
    rubric: [
      "Estimate ideal weight storage before and after conversion.",
      "Check the actual kernel and end-to-end bottleneck.",
      "Measure task-specific quality on matched inputs.",
      "Define a rollout boundary and rollback trigger."
    ],
    answer: "Ideal weight storage falls from 32 GB to 8 GB, with extra space for quantization metadata. That ratio applies to weights. Queueing, tokenization, KV cache and other work can still dominate. I’d verify the intended low-bit kernel runs on this hardware, profile unpacking and compare prefill with decode at the same batch and sequence lengths. For quality I’d score exact serial-number matches by length and script, with identical tokenizer, prompts and decoding. I’d test another calibration set or keep sensitive layers at higher precision. I’d retain the known-good build for extraction until the agreed error limit is met and roll back if live checks regress.",
    bridge: "The discipline of platform certification applies here. Confirm both correctness and the actual code path on the target hardware."
  },
  {
    id: "reserve-blocks", role: "infra", kind: "Coding", title: "Reserve cache blocks fairly",
    prompt: "An inference server has six free cache blocks of 16 tokens each. Each waiting request supplies (ID, prompt tokens, maximum new tokens). Write Python to admit a strict first-in, first-out prefix that reserves enough blocks per request. Ignore prefix sharing.",
    followup: "The first waiting job needs seven blocks while a later job needs one. Discuss the tradeoff and how to handle a job larger than total device capacity.",
    rubric: [
      "Reserve both prompt and possible output tokens.",
      "Round each request up independently.",
      "Stop at the first request that cannot fit.",
      "Distinguish temporary shortage from a permanently oversized request."
    ],
    answer: "Round each request up before summing because its partial block is private. A strict queue preserves order but can leave capacity idle. Seven needed blocks against six free might mean waiting for a running job. If the device can never supply seven, reject or reroute the job before queueing so it cannot block everyone. For variable traffic I’d compare bounded bypass with aging to protect long jobs. Reserving maximum output is conservative and can lower utilization. Dynamic allocation needs a strategy for growth under pressure. This scan takes linear time in the examined queue prefix.",
    code: `def admit(queue, free=6, block=16):
    if free < 0 or block <= 0:
        raise ValueError("invalid capacity")
    accepted = []
    for name, prompt, output in queue:
        if min(prompt, output) < 0 or prompt + output == 0:
            raise ValueError("invalid token count")
        need = (prompt + output + block - 1) // block
        if need > free:
            break
        free -= need
        accepted.append(name)
    return accepted, free

rows = [("A", 16, 1), ("B", 20, 44), ("C", 3, 1)]
assert admit(rows) == (["A", "B"], 0)
assert admit([("X", 96, 1), ("Y", 1, 1)]) == ([], 6)
assert admit([("P", 2, 1), ("Q", 2, 1)]) == (["P", "Q"], 4)
print(admit(rows))`,
    bridge: "Compare block rounding and waiting jobs with database page allocation and admission control."
  },
  {
    id: "fleet-cost", role: "infra", kind: "Field", title: "Cost a resilient fleet",
    prompt: "A customer needs 180 requests per second at peak. One replica sustains 40 requests per second at the agreed latency on a representative workload. Plan for at most 75% of that rate per healthy replica even after losing one. Each replica costs $4 per hour.",
    followup: "The new workload has twice as many output tokens, and a replay shows just 24 requests per second per replica at the same latency target. Reprice it.",
    rubric: [
      "Apply headroom before calculating replicas.",
      "Allow for one unavailable replica.",
      "Compute both hourly costs.",
      "State the limits of the failure and load assumptions."
    ],
    answer: "Initially each replica contributes 40 × 0.75 = 30 planned requests per second. We need six serving and one extra, so seven replicas cost $28 per hour. The replay changes the planning rate to 24 × 0.75 = 18. Ten surviving replicas plus one spare cost $44 per hour. That is a $16 hourly increase if all run continuously. I’d verify balancing under failure, startup time and burst behavior with the customer’s arrival trace. One spare covers one replica failure. Losing a zone with multiple replicas requires a separate placement and capacity calculation.",
    bridge: "Redis high availability and disaster recovery planning translate directly to defining which failures the capacity budget covers."
  },
  {
    id: "kernel-trace", role: "infra", kind: "Debugging", title: "Read a GPU trace",
    prompt: "A decode step takes 20 ms. A synchronized trace shows 12 ms of GPU work and 8 ms of gaps waiting on the host, with no overlap. A new kernel makes all GPU work twice as fast. Estimate the new step time and propose another improvement.",
    followup: "Someone measured only the CPU time around a GPU launch and reports a 20× speedup. How would you verify it?",
    rubric: [
      "Compute the end-to-end speedup using the unchanged host time.",
      "Describe the limit even with infinitely fast kernels.",
      "Investigate the host gaps with a timeline.",
      "Distinguish launch time from completed device execution."
    ],
    answer: "GPU work falls to 6 ms. With 8 ms of unchanged gaps the new step takes 14 ms, a 20/14 or roughly 1.43× speedup. Even zero GPU time would cap the gain at 2.5× under these assumptions. I’d inspect CPU scheduling, per-token synchronization, sampling and data transfers. If launch overhead dominates a stable operation sequence, I’d test graph replay. For measurement I’d warm up the workload, time the device work with stream events and wait for completion before reading results. I’d separately measure wall time for a completed request. Timing only an asynchronous launch mostly measures enqueue overhead.",
    bridge: "Use the same reasoning as isolating client wait, network time and query execution in a database trace."
  },
  {
    id: "portability-proof", role: "infra", kind: "Behavioral", title: "Prove a hardware port",
    prompt: "A partner wants to announce support for a new accelerator. The model loads and a demo works, but one batch shape produces different tokens on the reference platform. How would you lead the readiness review?",
    followup: "The first differing token has nearly tied logits. Larger batches sometimes produce non-finite values. Which evidence changes your decision?",
    rubric: [
      "Reproduce with pinned versions and controlled inputs.",
      "Distinguish near ties from invalid numerical output.",
      "Narrow the divergence by shape, layer and precision.",
      "Set a clear release boundary and partner communication plan."
    ],
    answer: "I’d freeze the checkpoint, tokenizer, runtime, drivers and decoding settings. I’d compare the same token prefixes on both platforms so a single early difference cannot change every later input. A tiny logit change can flip a near tie. I’d compare error tolerances and held-out task quality. Non-finite values are a release blocker for affected shapes. I’d bisect the first failing layer, test a higher-precision reference and give the partner a minimal reproducer. If an independently validated subset is useful, enforce its supported shapes in code and publish the limits. I’d require numerical, performance and sustained-load tests before widening support.",
    bridge: "IBM Power and LinuxONE validation offers a credible story about architecture-specific assumptions and upstream fixes. Keep accelerator work hypothetical unless you performed it."
  }
];
