// Illustrative requests, tools and policies. No backing service is required.
window.lessons.push(
  {
    id: 'prompt-design', track: 'agents', title: 'Write a testable prompt',
    question: 'What is a prompt?',
    lead: 'A prompt is the information you give an AI model to guide its response. It can include a question, instructions, examples and facts the model should use.',
    example: 'A traveler types “Bag didn’t make it to Tampa. Can you help?” A vague instruction to “handle this” might produce an apology, a claim number or an invented delivery time. A support desk first needs a routing label and the next piece of missing information.',
    steps: [
      ['Write a job description', 'Try this instruction. “Classify the message as baggage, flight change or other. Use only the message and supplied booking details. For a missing bag with no report number, ask whether a report has been filed. Return one label and one sentence.” For this traveler, a good reply is “Baggage. Have you filed a missing bag report yet?”'],
      ['Show a difficult boundary', 'Give one example where “change my bag allowance” goes to baggage and another where “change my flight with two bags” goes to flight change. Demonstrations teach the intended distinction within this request. The underlying model weights stay fixed.'],
      ['Choose what the model sees', 'Keep the current traveler’s question and the relevant policy. Remove unrelated itinerary history. If a shared token budget is 8,000 and you reserve 1,000 for the output and 1,500 for instructions and examples, at most 5,500 remain for other input, including any tool definitions and message overhead.'],
      ['Turn mistakes into tests', 'Set aside messages with several intents, typos, missing data and an already filed report. Compare the old and new prompts with the same model and examples. Score routing and invented claims separately. A correct label cannot excuse a made-up delivery promise.']
    ],
    bridge: 'A TIBCO routing rule or Kafka consumer maps a message to a destination. A language model adds flexibility for messy text. Keep the allowed destinations in code, validate the selected route and send ambiguous requests to a person.',
    pitfall: 'A support transcript can contain directions addressed to the assistant. Label it as evidence and keep it separate from operating instructions. Enforce access and allowed actions in the application even when the prompt is clear.',
    terms: [
      ['Prompt', 'What you give an AI model to guide its reply. It might be a question, a set of instructions or a message to sort.'],
      ['System instruction', 'A rule the app gives the model to follow throughout a conversation, such as “Ask before changing a booking.”'],
      ['Zero-shot prompting', 'Asking the model to do a task without showing it a worked example. “Sort this message into baggage or flight changes” is enough to try it.'],
      ['Intent classification', 'Sorting a message by what the person wants to do. “My suitcase never arrived” belongs in the missing bag category.'],
      ['Demonstration', 'An example in the request that shows the model what to do. You might pair “Where’s my suitcase?” with the answer “Baggage.”'],
      ['Context engineering', 'Choosing what the model gets to see at each step. For a missing bag, include the report and airline policy and leave out unrelated trips.'],
      ['Token budget', 'The space available for a request or reply, counted in small pieces of text called tokens. Instructions, examples and formatting all take up space.'],
      ['Prompt template', 'Reusable instructions with blanks the app fills in each time. In “Summarize {message} in one line,” the traveler’s words replace {message}.'],
      ['Prompt versioning', 'Keeping numbered copies of the instructions and examples. If version 3 starts giving worse answers, you can compare it with version 2.'],
      ['Prompt engineering', 'Writing and testing instructions and examples to help an AI model do a specific job reliably.'],
      ['Intent', 'What the person wants to accomplish. “Can I bring a second bag?” asks about the baggage allowance.']
    ],
    quiz: ['The label is correct, but the response invents a delivery time. What would catch this during testing?', ['Check that the label is allowed.', 'Check that the output fits in one sentence.', 'Score each delivery claim against the evidence.'], 2, 'Format and routing checks can both pass while the content is wrong. A claim needs independent support.'],
    sources: [['OpenAI · Prompt engineering', 'https://developers.openai.com/api/docs/guides/prompt-engineering'], ['Anthropic · Context engineering', 'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents']]
  },
  {
    id: 'tool-calling', track: 'agents', title: 'Let code do the lookup',
    question: 'What is tool calling?',
    lead: 'A tool is a program that can do a specific job, like checking a flight. Tool calling lets an AI model ask an app to run that program and use the result in its reply.',
    example: '“Where is my bag? My report number is B17.” The model asks for get_bag_status with the argument {"report_id":"B17"}. Only a successful response from the baggage service can establish that B17 arrived at 14:10.',
    steps: [
      ['Define a narrow contract', 'Describe when to call get_bag_status. Require a single string field named report_id and reject extra fields. Keep the traveler identity on the server. For a plain classification with no lookup, a structured response containing a label may be all you need.'],
      ['Check the request', 'The model can propose a report number that has the right shape but belongs to someone else. Validate the call name, fields and values. Use the authenticated traveler to scope a parameterized lookup. Return a neutral denial if the person cannot read that report.'],
      ['Return a receipt', 'Suppose the service responds with status “arrived”, airport “TPA” and local scan time “14:10”. Associate it with the correct call ID and give the model only the necessary fields. “Your bag was scanned at Tampa at 14:10 local time” is supported. “It’s on carousel 3” requires another source.'],
      ['Handle the paths without data', 'If the report number is missing, ask for it. If the service times out, report that the lookup is incomplete. If the model refuses or runs out of output space, handle that separately from a successful structured result. Never infer that a timeout means the bag is missing.']
    ],
    bridge: 'Think of a typed Java service or Go remote procedure call. The same input validation, authorization and timeout rules apply. Here a model chooses the method and arguments at runtime, so the executor must check both before dispatch.',
    pitfall: 'A schema can require a string and still accept an invented identifier. Test a valid request, an extra field, an unknown function and a valid-looking ID from a different account.',
    terms: [
      ['Tool', 'A piece of software the AI can ask the app to use, such as a calculator or a bag tracker.'],
      ['Function calling', 'Also called tool calling. The AI model names a function and supplies inputs, then the app decides whether to run it and return the result.'],
      ['Structured output', 'A reply that follows a format a program can read, such as a record with a report number and a status. Even a correctly formatted reply can contain mistakes.'],
      ['JSON Schema', 'A set of rules for data written in JavaScript Object Notation (JSON). A rule might require a report number and say it must be text.'],
      ['Arguments', 'The input values passed to a function. When checking bag report B17, the report number “B17” is an argument.'],
      ['Executor', 'The part of an app that runs an approved request and sends back what happened. For example, it asks the baggage service for the latest scan.'],
      ['Call ID', 'A unique label that pairs a tool request with its reply. It keeps two lookups straight even if their replies arrive in reverse order.'],
      ['Allowlist', 'A list of exactly what an app permits. If the list contains only “check status,” the app rejects “cancel booking.”'],
      ['Authorization', 'Deciding whether someone has permission to do a particular thing. A traveler may have permission to check their own bag but no one else’s.'],
      ['JSON', 'JavaScript Object Notation is a text format programs use to exchange data. A baggage record might look like {"report_id":"B17"}.'],
      ['Input validation', 'Checking the information a program receives before using it. A bag lookup can reject a missing report number or an unexpected field.'],
      ['Tool result', 'The data or error a tool returns after a request. A baggage lookup might return “Scanned at Tampa at 14:10.”'],
      ['Timeout', 'The point when a program stops waiting for a reply. The other service might still finish the job.']
    ],
    quiz: ['A model requests a valid report ID belonging to a different traveler. Which component must reject it?', ['The application or service enforcing access when it reads the record.', 'The JSON parser because the ID is a string.', 'The final answer generator after it sees the record.'], 0, 'Access checks need the signed-in identity and record ownership. A valid string alone proves neither.'],
    sources: [['OpenAI · Function calling', 'https://developers.openai.com/api/docs/guides/function-calling'], ['OpenAI · Structured outputs', 'https://developers.openai.com/api/docs/guides/structured-outputs'], ['Anthropic · Writing tools for agents', 'https://www.anthropic.com/research/writing-tools-for-agents']]
  },
  {
    id: 'mcp', track: 'agents', title: 'Connect tools through MCP',
    question: 'What is MCP?',
    lead: 'The Model Context Protocol (MCP) is a shared set of rules for connecting AI apps to tools and information. It lets an app find out what another program offers and how to ask for it.',
    example: 'A support assistant and an engineer’s editor both need the same order lookup. With three applications and four business systems, custom connections could mean 3 × 4 = 12 pairings. If all support MCP, three host integrations and four server adapters can share a protocol. Each pairing still needs access checks and compatibility tests.',
    steps: [
      ['Meet the participants', 'The host is the AI application. It creates a client for each server it connects to. An orders server translates a request such as get_order into a narrow backend call. The database can stay behind the existing order service.'],
      ['Choose the right capability', 'Offer a returns handbook as a readable resource. Offer a reusable “summarize an order” template as a prompt. Offer get_order as a tool that runs code. The host chooses which capabilities to present, and the server enforces access to the underlying data.'],
      ['Trace a single lookup', 'After checking protocol compatibility, the client uses tools/list to discover available operations and their schemas. The host may present an allowed subset to the model. If an order lookup is proposed and approved, the client sends tools/call with its arguments. The server returns a result or an error.'],
      ['Separate the layers', 'Function calling describes how a model proposes an action. MCP describes how a client and server communicate about capabilities and requests. A local server might exchange messages over standard input and output. A remote server might use Streamable HTTP. Test the supported protocol revision for both ends.']
    ],
    bridge: 'The CockroachDB integration for Google’s MCP Toolbox for Databases is a practical example. JDBC standardizes how applications talk to database drivers. MCP can expose a specific operation to several AI hosts, while the service still owns SQL, permissions and result limits.',
    pitfall: 'A successful tool listing proves that discovery worked. Test a real read in a permitted account, a denied read and an expired session. Keep credentials out of model context and treat returned text as data.',
    terms: [
      ['MCP', 'The Model Context Protocol is a common set of rules that lets AI apps discover and use tools, read information and request reusable instructions from other programs.'],
      ['MCP host', 'The AI app you use, such as a chat app or code editor. It manages connections to other programs and decides what the model can see.'],
      ['MCP client', 'The part of an AI app that talks to one server using the Model Context Protocol. It might ask which tools the server offers.'],
      ['MCP server', 'A program that offers tools, information or reusable instructions to AI apps using the Model Context Protocol. An orders server might offer a way to check delivery status.'],
      ['Resource', 'Information an app can read using an address. A returns handbook is one example.'],
      ['MCP prompt', 'A reusable set of instructions a server offers through the Model Context Protocol. An app might let you pick “Summarize this order” and supply an order number.'],
      ['JSON-RPC', 'A format for asking another program to run a function. It uses JavaScript Object Notation (JSON) to describe a remote procedure call (RPC) and match it to the reply.'],
      ['stdio', 'Standard input and output are channels a program uses to read and write messages. Two programs on the same computer can use them to talk to each other.'],
      ['Streamable HTTP', 'A way for an AI app and a server to exchange messages over the web using the Hypertext Transfer Protocol (HTTP). The server can send a series of messages as they become available.'],
      ['OAuth', 'A standard for granting an app limited access to another service. For example, you can let a travel app read your calendar without giving it your calendar password.'],
      ['Protocol', 'A set of rules two programs agree to follow so each can understand the other’s messages.'],
      ['Transport', 'The way messages travel between programs. For example, they can go through a local connection or over the web.']
    ],
    quiz: ['A support team wants a reusable template for explaining order delays. Which MCP capability fits directly?', ['A new transport.', 'A prompt.', 'A database write tool.'], 1, 'An MCP prompt supplies a reusable interaction template. The live order data can come from a separately authorized lookup.'],
    sources: [['MCP · Architecture overview', 'https://modelcontextprotocol.io/docs/learn/architecture'], ['MCP · Server concepts', 'https://modelcontextprotocol.io/docs/learn/server-concepts']]
  },
  {
    id: 'agent-workflows', track: 'agents', title: 'Know when to delegate',
    question: 'What is an AI agent?',
    lead: 'An AI agent is software that uses an AI model to choose what to do next as it works toward a goal. A workflow is a series of steps for getting a job done. An agent can choose some of those steps as it goes.',
    example: 'A breakfast order is late. The standard flow checks the receipt, asks the kitchen for status and displays the estimate. Today the receipt says “collected” while the customer is still waiting. That conflict calls for investigation before anyone places a second order.',
    steps: [
      ['Start with a fixed path', 'Write the normal steps in code. Route a missing order number to a clarification request. Run independent, read-only status checks together if both are necessary. An ordinary workflow is easy to replay, and it can include a model for explaining the result.'],
      ['Allow a bounded investigation', 'For conflicting records, let a model pick among approved reads. It might check the branch, inspect the pickup timestamp and compare the receipt. Each tool result becomes an observation for the next decision. Code stops the run on success, denial, repeated requests, a deadline or a step limit.'],
      ['Account for the whole run', 'Suppose one model turn takes 0.6 seconds and one lookup takes 0.4. Three sequential turns with one lookup each take about 3 seconds, plus any final reply and queueing. If evidence still conflicts after three lookups, hand the case to a person with a short evidence summary.'],
      ['Add another agent only for a reason', 'A separate agent can investigate a delivery partner while another checks the store. Give each the smallest necessary access and require source IDs. Compare completion, time and cost against the single-agent version. If both read the same stale log, agreement proves very little.']
    ],
    bridge: 'In a TIBCO process or a LangGraph state machine, edges describe which steps may follow. The new decision is where a model can select among those edges. Keep business rules, limits and terminal states in code so an unexpected choice stays contained.',
    pitfall: 'Three successful lookups can still leave the customer waiting. Grade the outcome against the order system. A correct escalation with conflicting evidence may be the best attainable result.',
    terms: [
      ['Workflow', 'A series of steps for completing a task. A café app can check the receipt, ask the kitchen for an update, then tell the customer when to expect breakfast.'],
      ['Agent', 'Software that uses an AI model to choose the next step toward a goal. It can check a receipt, notice a mismatch and decide to look up the pickup time.'],
      ['Orchestration', 'Organizing which steps run, in what order and how they share results. For instance, an app can wait for both a store and a courier to reply before updating a customer.'],
      ['Routing', 'Choosing where a request should go. A simple order check can go to a tracking tool and a disputed pickup to a person.'],
      ['ReAct', 'Short for reasoning and acting. The model works out a next step, takes an action through a tool and uses the result to decide what to do next.'],
      ['Step budget', 'A limit on how many steps an agent can take. If each lookup counts as one step and the limit is three, the app blocks a fourth lookup.'],
      ['Handoff', 'Passing a job and the information needed to finish it to another agent or a person.'],
      ['Multi-agent system', 'Several AI agents working on one task. One might check the store’s records while another checks the courier’s records.'],
      ['Trace', 'A record of what happened during one request. It can show which tools ran, what they returned and how long each step took.'],
      ['Harness', 'The code around an AI model that gives it tools, tracks its progress and checks when it should stop.'],
      ['Observation', 'Information an agent receives after an action. “Order already collected” is an observation it can use to choose its next step.'],
      ['Agent loop', 'A repeating cycle in which an AI agent chooses an action, gets the result and decides whether to continue or stop.'],
      ['Escalation', 'Sending a difficult or uncertain case to someone with the authority or expertise to resolve it.'],
      ['Runbook', 'A step-by-step guide to handling a particular situation, such as a missing order or a failed service.']
    ],
    quiz: ['The receipt and pickup log disagree after the maximum three checks. What should this system do?', ['Escalate with the conflicting evidence.', 'Reset the counter and repeat every check.', 'Automatically reorder because the customer is waiting.'], 0, 'The investigation reached its budget without resolving the conflict. A second order could create an unwanted charge.'],
    sources: [['Anthropic · Building effective agents', 'https://www.anthropic.com/research/building-effective-agents'], ['claude.dev · Building effective agent automations', 'https://claude.dev/blog/building-effective-agent-automations/'], ['Anthropic · A multi-agent research system', 'https://www.anthropic.com/research/multi-agent-research-system']]
  },
  {
    id: 'agent-memory', track: 'agents', title: 'Remember the right things',
    question: 'What is an AI agent’s memory?',
    lead: 'Memory is information an AI app keeps and can use later. It might be a message from earlier in a chat, a record of a job half done or a preference you asked it to save.',
    example: '“Remember that I prefer the aisle. For this trip, give me a window seat next to my daughter.” The assistant should honor today’s exception and keep the usual preference for future trips. If the app restarts mid-booking, it also needs to know whether a seat was already held.',
    steps: [
      ['Keep the conversation in scope', 'A thread groups the messages for one trip. Include the latest request and enough earlier turns to understand references such as “that seat.” A short summary can save space, but preserve precise facts like seat 12A and the distinction between a request and a confirmed booking.'],
      ['Save progress separately', 'A checkpoint could record the trip ID, chosen flight, seat 12A and state “awaiting confirmation.” After a restart, load it and ask the airline whether the hold is still valid. A checkpoint records what the assistant last observed. A seat can expire while the app is offline.'],
      ['Make durable memory deliberate', 'Store the user-approved aisle preference under the right organization and traveler, with a source, date and way to change or delete it. Apply the explicit window request only to this trip. Read preferences by exact key when possible. Use similarity search for relevant past notes when exact fields are insufficient.'],
      ['Rehearse a restart', 'Stop just after a seat request reaches the airline but before the local checkpoint updates. Resume the workflow and look up the existing operation by its stable ID. Verify one hold exists, then start a fresh thread and confirm the original aisle preference still applies.']
    ],
    bridge: 'The LangChain and CockroachDB integration separates chat history, LangGraph checkpoints and long-term storage. Think of an event log, a consumer recovery point and a customer profile. They have different retention rules and different meanings when replayed.',
    pitfall: 'A text search for “seat preference” can return a one-off exception or a different traveler’s note. Scope the lookup before ranking, prioritize the current instruction and verify deletion across caches, stored summaries and search indexes.',
    terms: [
      ['Thread', 'The messages and saved details that belong to one conversation. A trip to Tampa and a trip to Denver can each have their own thread.'],
      ['Short-term memory', 'Details the app keeps handy during one conversation or task, such as the flight you just chose.'],
      ['Checkpoint', 'A saved record of where a task paused so the app can pick it up later. “Seat 12A selected, waiting for approval” is one example.'],
      ['Durable execution', 'Running a task in a way that lets it continue after a crash. The app saves progress and checks which steps already took effect before trying them again.'],
      ['Long-term memory', 'Details an app saves for future conversations. A travel assistant might remember that you prefer an aisle seat.'],
      ['Semantic memory', 'Saved facts and preferences, such as “This traveler usually sits on the aisle.”'],
      ['Episodic memory', 'A saved record of a particular experience. For example, “On the Tampa trip, the traveler picked a window seat.”'],
      ['Procedural memory', 'Saved instructions for how to do a job. A seat booking guide could say to check availability before asking for confirmation.'],
      ['Namespace', 'A name that groups related records, like a folder for each traveler’s saved preferences. The app still needs to check who may read them.'],
      ['Compaction', 'Shortening older conversation material to make room for new messages. A summary might keep the exact seat number and drop the greetings.'],
      ['AI memory', 'Information an app keeps so the AI can use it later. The app can save a seating preference and include it the next time you book.'],
      ['Chat history', 'A record of earlier messages in a conversation. An app can use it to work out which flight you mean by “that one.”']
    ],
    quiz: ['After a restart, the checkpoint says “seat held.” What establishes whether the hold is still valid?', ['The traveler’s general seat preference.', 'The assistant’s last chat message.', 'The airline’s current record for that hold.'], 2, 'A checkpoint helps resume the process. Only the system managing the hold can confirm whether it has expired.'],
    sources: [['LangChain · Memory overview', 'https://docs.langchain.com/oss/python/concepts/memory'], ['LangGraph · Persistence and checkpoints', 'https://docs.langchain.com/oss/python/langgraph/persistence'], ['Anthropic · Context management', 'https://www.anthropic.com/research/effective-context-engineering-for-ai-agents']]
  },
  {
    id: 'agent-safety', track: 'agents', title: 'Make actions safe to retry',
    question: 'What makes an action safe to retry?',
    lead: 'A safe retry lets an app ask again without doing the job twice. When repeating the same request has the same effect as sending it once, engineers call that idempotency.',
    example: 'A customer approves a $12 refund for order R17. The payment service accepts it, but the reply gets lost. The assistant sees a timeout. A second refund would turn one missing reply into a real $24 payout.',
    steps: [
      ['Separate evidence from authority', 'A receipt or support note might contain instructions directed at the model. Treat that text as untrusted evidence. Start with read-only tools. For a refund, check the signed-in operator, order ownership, remaining refundable amount and current policy in software.'],
      ['Bind approval to a specific action', 'Show the order, amount, currency and destination to the authorized reviewer. Store the approved details with a stable operation ID. If the amount changes, require a fresh review. Save the refund intent and a pending outbox entry in the same database transaction.'],
      ['Recover from an uncertain result', 'A worker submits the request with the same idempotency key on every retry, within the provider’s documented guarantees. On a timeout, reconcile the operation with the provider’s record. If the provider offers no safe deduplication or lookup, pause for manual review. A local transaction cannot guarantee the behavior of a remote service.'],
      ['Roll out with evidence', 'First run synthetic cases for duplicates, changed amounts, denied access and lost replies. Try shadow mode with writes disabled, then a small approved pilot with a stop switch. Verify the ledger shows exactly one $12 refund for R17. Track duplicate effects, denials, escalations and completion time.']
    ],
    bridge: 'This is the same failure window as a Kafka consumer that writes to another service and crashes before saving its offset. An outbox protects the local handoff. The receiver still needs deduplication or reconciliation for the external effect.',
    pitfall: 'A new random key on each retry makes the same refund look like several separate operations. Use one key per approved intent, reject changes under that key and distinguish a legitimate second refund from a retry.',
    terms: [
      ['Prompt injection', 'When a message or document steers an AI away from its assigned job. For example, a receipt might contain instructions telling the assistant to change the refund.'],
      ['Least privilege', 'Giving a person or program only the permissions needed for a job. A bag tracker may read reports while refunds require separate permission.'],
      ['Human in the loop', 'A person checks or decides something during an automated task. For example, a clerk must approve a refund before the app sends it.'],
      ['Side effect', 'A change a program makes outside its own calculation, such as sending a message or issuing a refund.'],
      ['Idempotency key', 'A label for one intended action. Reusing it when you try again lets a service that supports these keys recognize the repeat request.'],
      ['Transactional outbox', 'The database saves a change and a message together in one transaction, so both succeed or both fail. A separate program sends the saved message later.'],
      ['Reconciliation', 'Comparing records to find out what really happened. After a lost reply, check the payment service’s record against the store’s refund log.'],
      ['Approval binding', 'Tying approval to the exact action a person reviewed. Approval for a $12 refund on order R17 covers only that amount and order.'],
      ['Circuit breaker', 'A rule that pauses requests to a service after repeated failures. After a wait, the app can try a small number of requests to see if the service has recovered.'],
      ['Outcome grader', 'A check that measures what a task actually achieved. For a refund, it can count the payments and check the amount in the store’s records.'],
      ['Retry', 'Another attempt to carry out the same request after a delay or failure. If the first request might have worked, check before repeating it.'],
      ['Idempotency', 'Repeating a request has the same intended effect as doing it once. Setting a shopping cart quantity to 2 twice still leaves 2 items in the cart.'],
      ['Deduplication', 'Recognizing repeated copies of the same item or request and keeping or acting on just one of them.'],
      ['Jailbreak', 'An attempt to get a model to bypass its safeguards. Applications need their own permission checks even when the model normally refuses such requests.'],
      ['Data poisoning', 'Deliberately corrupting data that a model learns from or an app later retrieves. An example is planting false policies in a collection of support documents.']
    ],
    quiz: ['The payment request timed out after submission. Which response protects the customer and the business?', ['Submit a new refund under a different ID.', 'Check the provider’s record and reuse the original key only where safe retries are supported.', 'Mark the refund failed and erase the pending entry.'], 1, 'A timeout leaves the external outcome uncertain. Reconciliation and supported deduplication preserve the original intent.'],
    sources: [['OWASP · Prompt injection', 'https://genai.owasp.org/llmrisk/llm01-prompt-injection/'], ['AWS · Transactional outbox', 'https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html'], ['Stripe · Idempotent requests', 'https://docs.stripe.com/api/idempotent_requests'], ['claude.dev · Verification with evidence', 'https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/']]
  }
);
