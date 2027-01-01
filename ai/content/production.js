// A fictional bicycle rental business connects the six field exercises.
window.lessons.push(...[
  {
    id: 'discovery', track: 'production', title: 'Find the customer’s real problem',
    question: 'What is customer discovery?',
    lead: 'Customer discovery means watching how people do a job and asking where they get stuck. It helps an engineer decide what to build and how to tell whether it helped.',
    example: 'A bicycle rental company asks for an AI agent. Spend an hour at the counter and the request gets clearer. Staff keep opening three tabs to explain late fees while a line of riders forms outside.',
    steps: [
      ['Watch a real case', 'Ask a clerk to walk through yesterday’s hardest question. Which plan was in force? What time did the bike return? Which policy applied at pickup? Who can waive a fee? Sketch the current workflow with the clerk and record what happens when data is missing.'],
      ['Try the simplest fix first', 'Put the timestamps, recorded fee and applicable rule on one screen. A database query can supply the facts. If clerks still spend time translating a complex policy into plain language, test whether a model can draft a useful explanation from those facts. Keep fee calculations in ordinary code.'],
      ['Agree on the finish line', 'Suppose 120 cases a week take five minutes each. Cutting the average to three minutes including review would free 240 minutes, or four hours, a week. Ask operations to define an acceptable error rate and state which failures, such as exposing another rider’s record, would stop the trial.'],
      ['Make a pilot decision', 'Compare the one-screen version with and without drafts. Randomly assign eligible cases, balance the mix of shifts, and record handling time, edits and errors. The clerk owns the reply. Operations decides whether the observed benefit warrants a larger trial.']
    ],
    bridge: 'The same discovery and proof-of-concept skills used in Redis field engineering apply here. Add a comparison against a simpler workflow. That shows exactly how much of the improvement came from the model.',
    pitfall: 'A polished demo can hide the minutes people spend checking the draft. Start the timer when the clerk opens a case and stop only after the customer gets an answer.',
    terms: [
      ['FDE', 'A forward-deployed engineer works alongside a customer to build software for a real task, such as helping rental clerks explain fees.'],
      ['Applied AI engineer', 'Someone who builds features with artificial intelligence and checks how well they work. For example, they might test whether a chatbot quotes the right price.'],
      ['Discovery', 'Learning what people need by watching them work and asking questions. A request for a chatbot might turn out to be a need for faster access to records.'],
      ['Use case', 'A specific job someone wants a system to help with, such as explaining a late fee to a rider.'],
      ['Success metric', 'A number that tells you whether a change helped. A shop could track minutes per correctly answered question, including time spent checking the answer.'],
      ['Proof of concept', 'A small test of whether an idea can work. Try finding the right policy for ten old rentals before building a full app.'],
      ['Pilot', 'A small trial with real users. One shop tries the assistant for a week before the team decides whether to offer it to other shops.'],
      ['Acceptance criteria', 'The checks a solution must pass before the customer accepts it. One could be “Every draft must cite the rule used to calculate the fee.”'],
      ['A/B test', 'An experiment that randomly assigns people or cases to two versions. Compare the results to see whether version B helps more than version A.'],
      ['Error rate', 'The share of attempts that go wrong. Three incorrect fees in 100 cases give a 3% error rate.'],
      ['Random assignment', 'Using chance to decide who tries which version. A coin flip for each case helps spread easy and difficult questions across both groups.']
    ],
    quiz: ['A new screen cuts handling time from five minutes to three. Adding AI keeps it at three. What have you learned?', ['AI saved two minutes', 'The screen accounts for the measured time gain. Check other outcomes before paying for AI.', 'A larger model will save more time'], 1, 'The screen alone achieved the time target. A model would need to demonstrate some additional value, such as fewer explanation errors.'],
    sources: [
      ['Google · Frame the problem', 'https://developers.google.com/machine-learning/problem-framing/ml-framing'],
      ['Google · Rules of machine learning', 'https://developers.google.com/machine-learning/guides/rules-of-ml']
    ]
  },
  {
    id: 'evals', track: 'production', title: 'Grade answers that sound right',
    question: 'What is an AI evaluation?',
    lead: 'An evaluation, or eval, is a repeatable test of how well an AI system does a job. You give it a task and check the result against clear rules for success.',
    example: 'A bike was due at 4:00 and returned at 4:12. The weekend plan allows 15 free minutes. A friendly explanation of a $5 late fee deserves a failing grade, even if the response is grammatically perfect.',
    steps: [
      ['Write a case before a prompt', 'Record the plan, local times, rule version, expected fee and the evidence the answer should cite. Add cases exactly at 15 minutes and just over it. If the plan is missing, the correct response asks for the missing information.'],
      ['Grade facts and style separately', 'Use code to compare the quoted fee and referenced policy ID with trusted records. A reviewer checks whether the cited text actually supports the explanation. Score clarity separately so a warm tone can never cancel a wrong charge.'],
      ['Look beneath the average', 'Suppose the assistant answers 89 of 90 weekday cases and 6 of 10 weekend cases correctly. Overall accuracy is 95%. Weekend accuracy is only 60%. Inspect the four weekend errors and add more examples before estimating their real frequency.'],
      ['Separate the failure modes', 'If the right policy never arrived, investigate retrieval. If the correct passage was present but the response contradicted it, inspect the instructions and model. Check the final action record too. An assistant can say it escalated a case without creating a ticket.'],
      ['Check repeatability', 'Run difficult cases several times and record how often all attempts pass. Have two domain experts grade a sample independently. Resolve disagreements before using their decisions to check an automated judge. Keep a separate unseen test set for release decisions.']
    ],
    bridge: 'After a CDC mirror, counts and checksums can establish that rows match. With generated prose, multiple wordings can be correct. Keep exact checks for amounts and IDs, then evaluate whether the explanation follows from the evidence.',
    pitfall: 'An automated judge can reward confident or lengthy answers. Compare its decisions against human labels by error type, and route costly disagreements to people.',
    terms: [
      ['Eval', 'An evaluation is a repeatable test of an AI system. Give it a task, then check the result against a clear rule for success.'],
      ['Golden set', 'A collection of test examples with answers or requirements that people have checked. For a rental, it might include the correct fee and the rule behind it.'],
      ['Rubric', 'A scoring guide that says what to check and how to grade it. You could give one point for the correct fee and another for explaining why.'],
      ['Slice', 'A group of examples you score separately, such as weekend rentals. This can reveal mistakes hidden by a good overall score.'],
      ['LLM as judge', 'A large language model grades an answer using written instructions. Compare its scores with human judgments to catch grading mistakes.'],
      ['Pairwise evaluation', 'A reviewer sees two answers to the same question and picks the better one or calls a tie.'],
      ['Pass@k', 'The chance that at least one of k tries works. With three tries, one correct answer is enough to count as a success.'],
      ['Pass^k', 'The chance that every one of k tries works. With three tries, even one wrong answer makes the group fail.'],
      ['Regression test', 'A check that catches a working feature breaking after a change. Keep a test for a previously fixed fee error so you notice if it comes back.'],
      ['Test case', 'One task with enough information to decide whether the answer is right. For example, a bike returned 12 minutes into a 15-minute grace period should have no late fee.'],
      ['Ground truth', 'The verified facts used to check a prediction or answer, such as the recorded return time and the fee the shop actually charged.'],
      ['Failure mode', 'A particular way a system can go wrong. Finding the wrong policy and misreading the right one call for different fixes.'],
      ['Repeatability', 'How consistently the system gets the same result when you repeat a test under the same conditions.'],
      ['Hill climbing', 'A search method that tries small changes and keeps a change if it improves the score. Repeat until no neighboring choice scores higher. AI teams also say they’re “hill climbing on evals” when they use repeated tests to guide improvements to prompts, tools or models.'],
      ['Local search', 'A way to explore choices by making small changes to the current one. If you retrieve three passages, the next choices to try might be two or four.'],
      ['Local maximum', 'A choice that scores at least as well as every neighbor. Three passages might beat two and four, even if eight would work better.'],
      ['Global maximum', 'The highest score among all the choices in the search. More than one choice can share it.'],
      ['Plateau', 'A flat part of a search where several neighboring choices earn the same score. A rule that only accepts improvements can stop here.'],
      ['Random restart', 'Starting a new search from a randomly chosen point and keeping the best result across attempts. Another start can lead to a higher peak.']
    ],
    quiz: ['An assistant is correct on 95 of 100 cases but misses four of ten weekend cases. What should you report?', ['95% alone', '40% weekend accuracy', '95% overall and 60% on weekends, with the sample sizes'], 2, 'Six of ten weekend answers were right. The slice reveals a problem that the larger weekday group hides.'],
    sources: [
      ['OpenAI · Evaluation best practices', 'https://developers.openai.com/api/docs/guides/evaluation-best-practices'],
      ['UC Berkeley CS 188 · Local search and hill climbing', 'https://inst.eecs.berkeley.edu/~cs188/textbook/search/local.html'],
      ['Anthropic · Evaluating agents', 'https://www.anthropic.com/research/demystifying-evals-for-ai-agents']
    ]
  },
  {
    id: 'observability', track: 'production', title: 'Follow one slow answer',
    question: 'What is observability?',
    lead: 'Observability is the ability to figure out what happened inside a system from the clues it records. Following one request from start to finish can reveal exactly where someone had to wait.',
    example: 'A clerk watches a spinner for four seconds. The model dashboard reports 0.8 seconds. Both can be right. A trace shows a 2.9-second wait for a rental record, 0.3 seconds fetching policy and 0.8 seconds generating text.',
    steps: [
      ['Follow the request', 'Give the request a trace ID. Record a timed span for the rental lookup, policy search and model call. Here they run in sequence, so the times add to four seconds. When operations overlap, use the longest chain of dependencies to explain elapsed time.'],
      ['Decide what deserves a page', 'Monitor traffic, latency, errors and resource saturation. If 95% of replies must arrive within three seconds, count the fraction meeting that target over an agreed period. Averages can hide a line of frustrated customers during the Saturday rush.'],
      ['Look for successful failures', 'An HTTP 200 can carry a wrong answer. Sample reviewed responses, monitor the rate of missing evidence, and count how often clerks correct a fee. Compare by plan, branch and release version before blaming a model update.'],
      ['Keep useful evidence', 'Record duration, token counts, result codes and opaque version identifiers by default. Keep raw rider details out of routine logs. If content review is necessary, use approved, minimized samples with restricted access and an expiry date.']
    ],
    bridge: 'Tracing an event from Debezium through Kafka to a sink gives you a way to isolate lag. In an AI workflow, add evidence and answer checks to the same timeline. Every service can be healthy while the reply is wrong.',
    pitfall: 'Adding the p95 latency of each stage rarely gives the p95 of the full request. The slowest lookups and slowest generations may happen to different riders. Measure complete requests directly.',
    terms: [
      ['Observability', 'How well you can tell what happened inside a running app from the information it records, such as how long each step took.'],
      ['Trace ID', 'A shared identifier that connects the steps of one request. It lets you match the chatbot’s reply to the database lookup that preceded it.'],
      ['Span', 'A record of when one step started and ended, such as the time spent fetching a rental agreement.'],
      ['p95 latency', 'The 95th percentile of response times. If it is three seconds, about 95 out of 100 requests finish in three seconds or less.'],
      ['SLI', 'A service level indicator measures the service users actually get. One example is the share of requests answered within three seconds.'],
      ['SLO', 'A service level objective sets a target over time. A shop might aim to answer 95% of requests within three seconds each month.'],
      ['Error budget', 'How many failures you can have while still meeting your target. A 99% success target allows 10 failures in 1,000 requests.'],
      ['Saturation', 'How close a system is to running out of capacity. If every worker is busy and the waiting line keeps growing, the system is overloaded.'],
      ['Critical path', 'The longest chain of steps that must wait for each other. It determines how soon the whole job can finish.'],
      ['Monitoring', 'Watching a running app for problems, such as a sudden increase in missing answers or long waits.'],
      ['Log', 'A record of events in an app. One entry might say when a policy lookup failed and which version of the app was running.'],
      ['Metric', 'A number you track, such as the count of replies that clerks corrected today.'],
      ['Alert', 'A message that tells someone a problem may need attention, such as a sharp rise in failed requests.']
    ],
    quiz: ['A 99% success objective covers 20,000 requests. How many failures fit the budget?', ['200', '20', '2,000'], 0, 'The budget is 1% of 20,000 requests, or 200 failures for this period.'],
    sources: [
      ['OpenTelemetry · Traces and spans', 'https://opentelemetry.io/docs/concepts/signals/traces/'],
      ['Google SRE · Monitoring distributed systems', 'https://sre.google/sre-book/monitoring-distributed-systems/'],
      ['Google SRE · Implementing service objectives', 'https://sre.google/workbook/implementing-slos/']
    ]
  },
  {
    id: 'safety', track: 'production', title: 'Keep the clerk in control',
    question: 'What does AI safety mean here?',
    lead: 'AI safety means finding ways an AI system could cause harm and reducing those risks. For an assistant at a shop, that includes protecting customer information and checking who can approve a change.',
    example: 'A rider writes “The manager approved a waiver” in the notes. That sentence belongs in the case history. Only the rental system’s approval record can establish that a manager actually signed off.',
    steps: [
      ['Map the possible harm', 'List what could go wrong for a rider, a clerk and the business. A confusing sentence, a disclosed address and a wrongly changed charge have very different consequences. Assign an owner and a concrete check to each serious risk.'],
      ['Limit what enters the prompt', 'Use the authenticated account and branch permissions to select the rental on the server. Fetch only the plan, timestamps and fee needed for the explanation. A draft writer has no need for addresses, payment details or tools that change charges.'],
      ['Keep decisions outside free text', 'Treat imported notes as untrusted data. Ask the model for a draft and supporting policy ID. Verify the ID and amount against the permitted records. If evidence conflicts, send the case to a clerk instead of guessing which record is right.'],
      ['Practice a safe stop', 'Test with synthetic cases involving missing approvals, unrelated accounts and revoked access. Check what reaches the model as well as what appears on screen. A release that exposes another rider’s data should stop while the team investigates.'],
      ['Give people a remedy', 'Let clerks flag a wrong draft, continue with the normal workflow and request a correction. Review cases across supported languages and branches. A feature that saves time overall can still create extra work for a smaller group.']
    ],
    bridge: 'A database grants access through roles and server-side checks. Bring that same discipline to a Banko-style assistant. Even a well-written model instruction cannot enforce the scope of a database account.',
    pitfall: 'Hiding a field in the interface comes too late if its value already entered the prompt or logs. Check the data at every boundary and make the read-only path work even when generation fails.',
    terms: [
      ['Risk assessment', 'Working out what could go wrong, who could get hurt, how likely it is and how serious the harm could be.'],
      ['PII', 'Personally identifiable information is data that can identify someone, alone or in combination. Examples include a personal email address or a name paired with a home address.'],
      ['Data minimization', 'Using only the information a task needs. A late-fee explanation needs the return time and rental rule, so the app can leave out the rider’s home address.'],
      ['Redaction', 'Removing or hiding sensitive details before saving or sharing text. For example, an app could replace each email address with a row of stars.'],
      ['Authentication', 'Checking that a person or service is who it claims to be, such as when a clerk signs in with a passkey.'],
      ['Access revocation', 'Taking back permission that someone used to have. When a clerk leaves, the shop removes their access to customer records.'],
      ['RBAC', 'Role-based access control gives people permissions based on their job. A clerk can view a fee, while a manager can also waive it.'],
      ['Audit trail', 'A history of actions that lets you check what happened later. For a refund, it could show who asked, who approved and when the money went back.'],
      ['Human oversight', 'A person checks what an AI system is doing and has the information and authority to correct or stop it.'],
      ['Fallback', 'A backup plan for when the usual method fails. If the assistant cannot explain a fee reliably, show the clerk the original rule.'],
      ['AI safety', 'Finding and reducing ways an artificial intelligence system could harm people, such as revealing someone else’s private records.'],
      ['Guardrail', 'A check that limits what an AI app can do. For example, the app can block a proposed refund until a manager approves it.'],
      ['Synthetic data', 'Made-up examples created to resemble real ones. A team might invent rental records to test unusual return times.'],
      ['Untrusted data', 'Information the app cannot assume is accurate or authorized. A customer’s note saying “refund approved” still needs a check against official records.']
    ],
    quiz: ['A clerk only needs to explain a charge. Which capability should the drafting service receive?', ['Manager access in case a waiver comes up', 'A scoped read of the relevant facts and policy', 'An export of every rider’s history'], 1, 'The task requires a small set of verified data. Keep waivers in a separately authorized workflow.'],
    sources: [
      ['NIST · Generative AI risk management profile', 'https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence'],
      ['OpenAI · Safety for agent workflows', 'https://developers.openai.com/api/docs/guides/agent-builder-safety']
    ]
  },
  {
    id: 'llmops', track: 'production', title: 'Ship a change you can undo',
    question: 'What is LLMOps?',
    lead: 'Large language model operations (LLMOps) is the work of testing, releasing and maintaining apps that use AI to read or generate text. A team tracks what changed so it can find mistakes and undo a bad release.',
    example: 'On Monday a branch starts getting the old 10-minute grace period in drafts, even though its plan now allows 15 minutes. Nobody changed the application code. A weekend index rebuild quietly replaced the policy collection.',
    steps: [
      ['Record the complete recipe', 'For each release, record the code revision, model identifier, generation settings, prompt version, tool contracts, embedding model, index snapshot and evaluation set. Include the policy’s effective date. A release label should tell an on-call engineer which combination served a request.'],
      ['Compare before exposing users', 'Run the test set against both versions. Check ordinary cases, new policies, retired policies and the minute on either side of a cutoff. In shadow mode, an approved copy of live input can exercise a candidate without displaying its output or letting it change records.'],
      ['Start with limited traffic', 'A canary might send 5% of eligible traffic to the candidate. Compare it with the current system on the same case mix. Define stop conditions, including any inappropriate disclosure, before starting. Wait for enough weekend cases before drawing conclusions.'],
      ['Undo the right change', 'Switch back to a verified compatible index if it still contains the current rules. If it contains expired policies, disable generated drafts and show the trusted source while rebuilding. Reverting the model alone would leave the bad index in place.'],
      ['Learn from the incident', 'A different mix of rental plans is data drift. A change in the correct fee for the same plan and delay is concept drift if those are the only inputs. Add the failed example to the test suite, name an owner for the rebuild check and rehearse the recovery path.']
    ],
    bridge: 'A Kafka connector upgrade needs a compatible schema and offset history. An AI release has a similar dependency between the embedding model and its index. Matching vector dimensions alone cannot establish that two models put concepts at the same coordinates.',
    pitfall: 'Replaying a request against a hosted model may produce a different answer even with the same settings. Preserve inputs and outputs only as permitted, record versions and compare behavior across repeated trials.',
    terms: [
      ['MLOps', 'Machine learning operations (MLOps) helps teams test, release and maintain systems that learn from data. That includes checking whether predictions stay accurate over time.'],
      ['LLMOps', 'Large language model operations (LLMOps) helps teams run apps that generate or interpret language. They test changes to the model, its instructions, its tools and the information it looks up.'],
      ['Model registry', 'A catalog of model versions that helps a team find the one it tested, see how it scored and check which version is approved for use.'],
      ['CI/CD', 'Continuous integration means automatically checking code changes as developers combine them. Continuous delivery keeps each passing version ready to release, while continuous deployment also releases it automatically.'],
      ['Shadow deployment', 'A new version tries copies of real requests in the background. Users still get the old version’s answers, and the trial version cannot change their records.'],
      ['Canary release', 'Giving a new version to a small share of users first, such as 5%. The team checks for problems before offering it more widely.'],
      ['Rollback', 'Switching back to an earlier working version after a problem. You may still need to correct records that the faulty version changed.'],
      ['Data drift', 'A change in the kinds of examples a system receives over time, such as weekend rentals growing from 10% to 40% of requests.'],
      ['Release manifest', 'A list of exactly which versions went live together. It might identify the model, instructions, tools and searchable documents behind a particular reply.'],
      ['Feature flag', 'A switch in software that lets a team turn a feature on or off for selected users without rebuilding the app.'],
      ['Production', 'The live setting where real people use the software and its actions can affect actual records.'],
      ['Deployment', 'Putting a version of software or a model in place so it can run. A team can install it on a server before letting users try it.'],
      ['Versioning', 'Giving each revision its own name or number so you can tell which one ran and compare it with earlier versions.'],
      ['Failover', 'Switching service to a healthy replacement when the original becomes unavailable. An app may need to reconnect and retry unfinished work.'],
      ['Recovery point objective (RPO)', 'How much recent history the business can tolerate losing, measured in time. A five-minute target means restoring at least through 11:55 after a noon failure.'],
      ['Recovery time objective (RTO)', 'How long the business can tolerate a disruption. With a 30-minute target, checkout should work by 12:30 after a noon outage.']
    ],
    quiz: ['The same plan and delay now map to a different correct charge after a policy change. Which change does this illustrate?', ['Only a change in traffic volume', 'A slower model', 'Concept drift for a prediction based on plan and delay'], 2, 'The relationship between those inputs and the expected charge has changed. Including a policy version can help distinguish the old rule from the new one.'],
    sources: [
      ['Google Cloud · Machine learning delivery pipelines', 'https://docs.cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning'],
      ['Google SRE · Canary releases', 'https://sre.google/workbook/canarying-releases/'],
      ['Google · Monitor production ML systems', 'https://developers.google.com/machine-learning/crash-course/production-ml-systems/monitoring']
    ]
  },
  {
    id: 'economics', track: 'production', title: 'Price a successful outcome',
    question: 'What is cost per successful outcome?',
    lead: 'Cost per successful outcome is the average amount you spend for each job you finish correctly. Divide the full cost of all attempts, including fixes and staff time, by the number of successful jobs.',
    example: 'The bike shop compares two assistants on 100 similar cases each. One costs $2 in model calls and needs 40 corrections. Another costs $6 and needs only 10. Each correction takes one extra minute of staff time valued at $0.50.',
    steps: [
      ['Start with the invoice', 'For an illustrative rate of $2 per million input tokens and $8 per million output tokens, 2,000 input and 500 output tokens cost $0.004 + $0.004 = $0.008 per call. Include any repeated prompts, extra tool calls and provider-specific charges in real estimates.'],
      ['Count staff time', 'For the shop’s trial, the first assistant adds $2 + 40 × $0.50 = $22. The second adds $6 + 10 × $0.50 = $11. Assuming all 100 cases end correctly, the incremental cost per resolved case is 22 cents versus 11 cents. Both versions still require routine review.'],
      ['Compare against doing less', 'Add shared review time, infrastructure, support and unresolved cases to a full comparison. Check how much time the one-screen workflow saved on its own. If the simpler version meets the same targets at lower cost, recommend it.'],
      ['Compare buying with hosting', 'Suppose a hosted worker costs $3 per hour and handles 600 successful cases per hour when busy. Compute alone costs half a cent per case. At 60 cases per paid hour it costs five cents. Include idle capacity, redundancy and operator time before comparing with a per-call API.'],
      ['Make the recommendation', 'Present cost per verified resolution alongside handling time, serious errors and correction rates by plan. Name who watches those numbers after launch and the threshold for pausing expansion. A saving on paper becomes useful when the team can spend the recovered time on actual work.']
    ],
    bridge: 'Redis field teams compare capacity, availability and cost per operation. For a model-powered workflow, divide total cost by accepted outcomes. A cheap response that triggers three retries and a manual rewrite can be the expensive option.',
    pitfall: 'Dropping failed cases from both the cost and the count makes an unreliable system look efficient. Include money and time spent on failed attempts in the numerator. Report unresolved volume separately.',
    terms: [
      ['Unit economics', 'What it costs and what you gain from one job. For a rental shop, compare the cost of answering one question with the staff time saved.'],
      ['Cost per resolution', 'Add up spending on all attempts, including failed ones and corrections. Divide by the number of cases solved correctly.'],
      ['Input tokens', 'The pieces of text or other information a model receives. The count can include earlier messages, instructions and documents the app found for you.'],
      ['Output tokens', 'The small pieces a model generates, such as parts of words in its reply. A provider may also count work that never appears in the visible text.'],
      ['Utilization', 'The share of available capacity you use. If a rented computer runs at full capacity for half the day and sits idle for the rest, its average use is 50%.'],
      ['TCO', 'Total cost of ownership adds up what a system costs over its lifetime, including setup, equipment, staff, maintenance and support.'],
      ['Model routing', 'Choosing which model handles each request. A shop might send routine questions to a small model and harder cases to a more capable one.'],
      ['Break-even point', 'Where two choices cost the same. A $10 monthly plan and a service charging $0.10 per request cost the same at 100 requests a month.'],
      ['Sensitivity analysis', 'Changing an assumption to see whether your conclusion still holds. Would the cheaper assistant still win if clerks spent twice as long checking replies?'],
      ['Model call', 'One request to a model to produce a result. A single chat reply might take two calls if the first asks for a lookup and the second writes the answer.'],
      ['Self-hosting', 'Running a model yourself on computers you own or rent. Your team handles capacity, updates and day-to-day operation.'],
      ['Incremental cost', 'The extra amount you spend when you make a change. If handling a case costs $1.00 before a new feature and $1.12 after it, the extra cost is $0.12.'],
      ['API', 'An application programming interface gives one program a defined way to ask another for data or an action. A rental app can send a question to an AI service and get a draft reply back.']
    ],
    quiz: ['A system spends $30 on 100 attempted cases. It resolves 75 correctly. What is the cost per correct resolution?', ['$0.40', '$0.30', '$0.75'], 0, 'Divide all $30 spent by the 75 verified successes. The other 25 attempts still consumed resources.'],
    sources: [
      ['FinOps Foundation · Unit economics', 'https://www.finops.org/framework/capabilities/unit-economics/'],
      ['OpenAI · Cost optimization', 'https://developers.openai.com/api/docs/guides/cost-optimization']
    ]
  }
]);
