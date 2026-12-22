window.lessons.push(...[
  {
    id: 'hardware', track: 'inference', title: 'What slows a GPU down?',
    question: 'What is a GPU?',
    lead: 'A graphics processing unit (GPU) is a chip built to do many similar calculations at once. AI models need millions of these calculations, so a GPU can do much of the work in parallel.',
    example: 'A cook can fill 60 tacos a minute, but tortillas arrive at 20 a minute. Hiring a second cook changes nothing. A chip can face the same mismatch between arithmetic and the rate at which memory delivers data.',
    steps: [
      ['Find the repeated work', 'Imagine scoring four dishes against three customer preferences. Each score multiplies three pairs of numbers and adds them. With thousands of dishes and customers, the same small calculation fills a table. Neural networks do this kind of matrix multiplication on a huge scale.'],
      ['Pick the right worker', 'A CPU excels at varied tasks like routing requests. A GPU runs many similar calculations together. A TPU is a specialized accelerator built around matrix operations. The software needs an efficient implementation, called a kernel, for the exact chip, number format and matrix shape.'],
      ['Check both ceilings', 'Suppose a chip can do 100 trillion floating-point operations per second and read 1 trillion bytes per second. Divide the two. You need 100 operations per byte to keep the math units busy at peak speed. A kernel doing just 5 operations per byte can reach at most 5 trillion operations per second at that memory bandwidth.'],
      ['Run a fair comparison', 'First check that the weights, working memory and live requests fit. Then replay the same prompt lengths, output lengths and arrival pattern on each device. A profiler can tell you whether memory traffic, math or tiny pieces of work leave the chip waiting.']
    ],
    bridge: 'Porting a database to IBM Power or LinuxONE means checking page sizes, architecture support and real throughput. Apply the same discipline to an accelerator. A working model load proves compatibility. A workload replay tells you whether the kernels are efficient.',
    pitfall: 'A spec sheet may quote a peak rate for low precision or mostly zero weights. Check which rate applies to the format and operation you actually run. The calculation gives an upper bound.',
    terms: [
      ['Accelerator', 'A chip built to do a particular job quickly, like multiplying large tables of numbers for an AI model.'],
      ['GPU', 'A graphics processing unit can do many similar calculations at once. It can work out thousands of pixel colors or score thousands of possible words together.'],
      ['TPU', 'A tensor processing unit is a chip Google designed for AI. It specializes in the repeated calculations that neural networks use to learn and make predictions.'],
      ['Tensor Core', 'A part of an NVIDIA graphics chip that multiplies small grids of numbers and adds the results to another grid in one operation.'],
      ['CUDA', 'Compute Unified Device Architecture is NVIDIA’s system for writing and running programs that share work across the many processing units on a graphics chip.'],
      ['Kernel', 'Here, a function that many workers on a chip run at once. Each worker might calculate one part of the same table.'],
      ['FLOPS', 'A measure of a chip’s math speed in floating-point operations per second. Adding two numbers and multiplying the result by a third counts as two operations.'],
      ['HBM', 'High-bandwidth memory is a stack of memory chips close to a processor. It can feed the processor many numbers at once.'],
      ['Memory bandwidth', 'How much data can move to or from memory in one second. At 100 gigabytes per second, reading 10 gigabytes takes at least a tenth of a second.'],
      ['Arithmetic intensity', 'How much math a program does for each byte it moves. If it does 20 calculations while reading and writing a total of 4 bytes, that’s 5 operations per byte.'],
      ['Roofline model', 'An estimate of the top speed of a calculation. Whichever takes longer, doing the math or moving the data, sets the speed limit.'],
      ['CPU', 'The central processing unit is a computer’s main general-purpose chip. It can handle different tasks in turn, like checking a request and sending work to a graphics chip.'],
      ['Floating point', 'A way to store very large and very small numbers using a few significant digits and a scale, like writing 3,200 as 3.2 × 10³. Some numbers get rounded.'],
      ['TFLOP/s', 'One trillion floating-point operations per second. A chip rated at 80 TFLOP/s can reach 80 trillion of those calculations per second under ideal conditions.'],
      ['Profiler', 'A tool that measures where a program spends time or memory. It might show that a chip spends most of a second waiting for data.'],
      ['Streaming multiprocessor (SM)', 'A group of workers on an NVIDIA GPU. Each group can run many threads and contains several kinds of arithmetic units.'],
      ['CUDA Core', 'An arithmetic unit in an NVIDIA GPU. Many of them can work on individual numbers at once, such as adding a different adjustment to each score.'],
      ['PCIe', 'PCI Express is a connection between parts of a computer. A server can send a question to its GPU over this link.'],
      ['Memory bus', 'The paths that carry data between a processor and its memory. A wider or faster bus can move more bytes per second.'],
      ['L2 cache', 'A fast store on a chip that keeps recently used data nearby. A second worker might find the numbers it needs here and skip a trip to main memory.'],
      ['NVLink', 'An NVIDIA connection that can carry data between GPUs. When several GPUs split a layer, they exchange partial results over a link like this.']
    ],
    quiz: ['A chip delivers 2 TB/s and peaks at 80 TFLOP/s. Your kernel does 10 operations per byte. What is its roofline ceiling?', ['8 TFLOP/s', '20 TFLOP/s', '80 TFLOP/s'], 1, '2 trillion bytes per second × 10 operations per byte gives 20 trillion operations per second. Memory limits this example.'],
    sources: [
      ['Baseten · A guide to LLM inference and performance', 'https://www.baseten.co/blog/llm-transformer-inference-guide/'],
      ['NVIDIA · GPU performance fundamentals', 'https://docs.nvidia.com/deeplearning/performance/dl-performance-gpu-background/index.html'],
      ['Google Cloud · TPU architecture', 'https://docs.cloud.google.com/tpu/docs/system-architecture-tpu-vm']
    ]
  },
  {
    id: 'prefill-decode', track: 'inference', title: 'The first token and the rest',
    question: 'What are prefill and decoding?',
    lead: 'A chatbot handles text in small pieces called tokens. Prefill is the work of processing your message to predict the first piece of a reply. During decoding, the chatbot continues the reply one piece at a time.',
    example: 'Ask a friend to summarize a 40-page menu over the phone. First there is silence while they scan the pages. Then they speak one word at a time. Shortening the menu and asking for a shorter answer fix different delays.',
    steps: [
      ['Start the stopwatch', 'A client sends a request. The service may check access, fetch documents, turn text into tokens and wait for a free worker. All of this can add to the delay before the first visible token.'],
      ['Read the prompt together', 'In prefill, a standard decoder-only transformer processes all prompt positions in parallel within each layer. A mask keeps a position from seeing later text. The model stores reusable attention data and predicts the first output token from the final prompt position. Large prompts can keep the math units busy.'],
      ['Write the reply in order', 'During ordinary decoding, each new token depends on the one just chosen. Each step reads weights and earlier attention data. With only one active reply, those reads often set the pace. Streaming lets the reader see progress while generation continues.'],
      ['Estimate the full wait', 'Suppose the first token appears after 0.8 seconds. The answer has 51 tokens in total, with an average gap of 40 milliseconds. That leaves 50 gaps, so the last token arrives around 0.8 + 50 × 0.04 = 2.8 seconds after the request.']
    ],
    bridge: 'Think of a SQL client waiting for its first row and then draining a cursor. A slow sort delays the first row. A slow consumer stretches the stream. In a language model, each generated token also changes the input for the next step.',
    pitfall: 'A fast first byte may be an empty event. Time the first meaningful output at the client, record how streaming chunks bundle tokens, and measure the server separately.',
    terms: [
      ['Queueing delay', 'Time spent waiting in line before a computer starts work on a request. Even a quick calculation can take a while to reach the front.'],
      ['Prefill', 'The first stage of answering a message. The model reads the input, saves calculations it can reuse and scores possible first pieces of the reply.'],
      ['Decode step', 'One round of extending a reply. The model uses the original message and the reply so far to predict what comes next.'],
      ['TTFT', 'Time to first token measures the wait for the first piece of a reply. On your phone, start the clock when you send a message and stop when that first piece arrives.'],
      ['ITL', 'Inter-token latency is the gap between two consecutive pieces of a model’s reply. One long gap can make a chatbot look stuck.'],
      ['TPOT', 'Time per output token usually means the average wait for each new piece after the first. If 10 more pieces arrive in half a second, that’s 50 milliseconds each on average.'],
      ['Streaming', 'Sending a reply a little at a time as the model writes it, so you can start reading before the answer is complete.'],
      ['End-to-end latency', 'The whole wait from sending a request to receiving the complete result. It includes time in line, travel over the network and any extra lookups.'],
      ['Latency', 'The time between an action and its result. For a chatbot, say whether you’re timing the first word or the complete reply.'],
      ['Tail latency', 'The wait for the slowest group of requests. Looking at the slowest one in a hundred can reveal long delays that an average hides.'],
      ['Deadline', 'The latest time a result is useful. A first word after two seconds misses a one-second deadline, even if the rest arrives immediately.'],
      ['Latency budget', 'The time available for each part of a request. With 1.5 seconds to show a first token and 1 second spent on other work, only half a second remains for waiting in line.'],
      ['Decode speed', 'How fast a reply grows after its first token. One new token every 50 milliseconds works out to 20 tokens per second.']
    ],
    quiz: ['First token at 500 ms. The answer is 11 tokens long. Each gap is 50 ms. When does the last token arrive?', ['1,000 ms', '1,050 ms', '550 ms'], 0, 'The first token is already in the 500 ms. Add ten gaps of 50 ms each.'],
    sources: [
      ['NVIDIA · Inference benchmark metrics', 'https://docs.nvidia.com/nim/benchmarking/llm/metrics'],
      ['Baseten · Prefill and generation time', 'https://www.baseten.co/blog/llm-transformer-inference-guide/']
    ]
  },
  {
    id: 'kv-cache', track: 'inference', title: 'Why long chats eat memory',
    question: 'What is a KV cache?',
    lead: 'A key-value (KV) cache is a model’s temporary store of calculations from earlier pieces of text. Reusing them saves work as the model writes each new piece, but longer conversations take up more space.',
    example: 'You are narrating a mystery and keep an index card for each clue. A heading helps you find a relevant card. Its notes tell you what happened. You can reuse old cards as you tell the next chapter, but a longer story needs a bigger desk.',
    steps: [
      ['Reuse earlier work', 'In causal self-attention each token creates a query, a key and a value. The new query compares with earlier keys and mixes their values. Earlier tokens cannot see future text, so their keys and values stay valid as the sequence grows. Save them at each layer.'],
      ['Count the bytes', 'For a full attention cache, multiply 2 for keys and values × layers × key-value heads × numbers per head × bytes per number. With 32 layers, 8 key-value heads, 128 numbers and 2 bytes, that is 131,072 bytes, or 128 KiB, per token.'],
      ['Size the service', 'For 4,096 cached tokens, this works out to 512 MiB per sequence. Eight independent chats of that size use 4 GiB for the cache alone. Budget for output growth, model weights, temporary calculations and allocation overhead separately.'],
      ['Spend less space', 'Grouped-query attention lets several query heads use the same key-value head. A paged allocator gives a chat new blocks as it grows. If many requests share an identical opening, a serving engine can sometimes reuse that prefix across permitted requests.']
    ],
    bridge: 'A Redis cache might store the complete response to a request. A transformer cache stores intermediate numbers needed to continue a particular sequence. A change early in a prompt can invalidate reuse for everything that follows it.',
    pitfall: 'A long context can still slow decoding because each new query may read the entire history. For capacity planning, check whether layers use sliding windows, cache compression, sharing or sharding before applying the full-cache formula.',
    terms: [
      ['KV cache', 'A key-value cache stores numbers for earlier pieces of text. The keys help the model find useful clues and the values carry the information it can reuse as it writes.'],
      ['Head dimension', 'An attention head is one part of a model that looks for connections. If it describes each piece of text with a list of 128 numbers, its head dimension is 128.'],
      ['GQA', 'Grouped-query attention lets several parts of a model look for different clues using the same saved information. Sharing one set of keys and values per group saves memory.'],
      ['MQA', 'Multi-query attention lets every attention head in a layer use a single shared set of keys and values. Think of many readers looking up different clues in one index.'],
      ['PagedAttention', 'A way to store a chat’s saved calculations in small blocks wherever memory is free. The model can read the blocks in order even when they’re scattered.'],
      ['Prefix caching', 'Saving work on the opening part of a message. A later request can reuse that work if it starts exactly the same way, the model settings match and sharing is allowed.'],
      ['Sliding-window attention', 'A limit on how far back a model can look directly in one layer. For example, a moving window might cover only the most recent 512 pieces of text.'],
      ['OOM', 'Out of memory means the computer couldn’t reserve the space a program requested. Several long chats growing at the same time can cause this error.'],
      ['GiB', 'A gibibyte is 1,024 mebibytes, or 1,073,741,824 bytes. It holds about 7% more than a gigabyte (GB), which is one billion bytes.'],
      ['KV head', 'A key-value head produces two lists of numbers for each piece of text. One helps match the piece to a question and the other carries information from that piece.'],
      ['KiB', 'A kibibyte is 1,024 bytes. A list of 512 numbers stored in two bytes each takes up one kibibyte.'],
      ['MiB', 'A mebibyte is 1,024 kibibytes, or 1,048,576 bytes. A memory budget of 512 MiB is half a gibibyte.'],
      ['Prefix', 'The stretch of text at the beginning of a sequence. “The cat” is a prefix of both “The cat ran” and “The cat slept.”'],
      ['Context length', 'The number of tokens the model has in view. A prompt of 900 tokens plus a reply of 100 tokens reaches a length of 1,000.'],
      ['Offloading', 'Keeping some weights or saved attention data outside GPU memory, for example in host RAM. This frees up room but can add time when data has to move.']
    ],
    quiz: ['Each token uses 128 KiB of cache. How much do two independent 2,048-token sequences need together?', ['128 MiB', '256 MiB', '512 MiB'], 2, 'Two sequences mean 4,096 tokens. Multiplying by 128 KiB and dividing by 1,024 gives 512 MiB.'],
    sources: [
      ['Hugging Face · How caching works', 'https://huggingface.co/docs/transformers/en/cache_explanation'],
      ['Kwon et al. · PagedAttention', 'https://arxiv.org/abs/2309.06180'],
      ['Hugging Face · Cache strategies', 'https://huggingface.co/docs/transformers/en/kv_cache']
    ]
  },
  {
    id: 'batching', track: 'inference', title: 'Serve a crowd without stalling',
    question: 'What is batching?',
    lead: 'Batching means grouping several requests so a computer can work on them together. Sharing the work helps it serve more people, though waiting for a group to fill can slow down the first person in line.',
    example: 'Four people board a sightseeing van. Three finish their tours after two stops, the fourth after ten. With a fixed guest list, three seats travel empty for eight stops. Letting new riders join at each stop keeps more people moving.',
    steps: [
      ['Share a read', 'A model may read a large weight matrix to generate one token. Process several active conversations together and a loaded tile of that matrix can serve multiple inputs. This increases the useful math per byte, until another limit takes over.'],
      ['Refill the batch', 'In a fixed four-slot batch with reply lengths 2, 2, 2 and 10, only 16 of 40 possible token slots do useful work if the engine reserves all slots to the end. Continuous batching retires finished sequences and admits waiting ones between iterations.'],
      ['Protect active readers', 'One huge prompt can delay the next token for every user already reading. Chunked prefill divides that prompt into smaller pieces that can share a scheduling cycle with decoding. Smaller pieces may extend the new user’s initial wait.'],
      ['Measure service under load', 'Replay a realistic mix of short chats and long reports, including bursts. Track completed requests per second, the slow tail of first-token times and gaps in the stream. Count the requests that actually met their deadlines.']
    ],
    bridge: 'Kafka producers batch records to amortize overhead. Inference adds a twist. Each live sequence holds growing state and can release its slot at an unpredictable time. Have the scheduler budget tokens and memory as well as request count.',
    pitfall: 'Maximizing aggregate tokens per second can make one chat painful. If the queue keeps growing, cap admission or route overflow to another replica before latency spirals.',
    terms: [
      ['Batch size', 'How many examples or requests a model handles together in one step. Four chats sharing a step give a batch size of four.'],
      ['Continuous batching', 'A way to refill a group of requests as replies finish. Between steps, a waiting chat can take a free spot while the other chats continue.'],
      ['Chunked prefill', 'Reading a long message in smaller sections. Between sections the model can keep writing replies for people already waiting.'],
      ['Throughput', 'How much work a system finishes in a given time. A service that completes 600 replies in a minute averages 10 replies per second.'],
      ['Goodput', 'How much work meets a target in a given time. If 80 of 100 replies sent in a minute meet the deadline, goodput is 80 replies per minute.'],
      ['Concurrency', 'How many requests are in progress at the same time. Ten chats can be underway even if the chip takes turns working on groups of five.'],
      ['Admission control', 'A check that decides whether to accept a new job, ask it to wait or turn it away. A server might delay a long chat until it has enough free memory.'],
      ['Backpressure', 'A way for a busy part of a system to tell the sender to slow down. For example, a full queue can make an app pause before sending more work.'],
      ['Batching', 'Grouping requests so a model can work on them together. A chip can then read the same model numbers once and use them for several replies.'],
      ['Scheduler', 'The part of a program that decides which jobs get a turn next. It can let a short reply finish while a longer message waits.'],
      ['Little’s law', 'In a stable system, average requests in flight equal the arrival rate times the average time each spends in the system. Six per second for four seconds means 24 in flight on average.'],
      ['Load shedding', 'Turning away some incoming work to keep the service responsive for everyone already using it. An app might save your question and ask you to retry shortly.']
    ],
    quiz: ['Short chats pause whenever a 20,000-token prompt arrives. Which change directly targets that interruption?', ['Increase the maximum response length', 'Test chunked prefill alongside active decoding', 'Wait until all responses finish before admitting work'], 1, 'Splitting the prompt creates scheduling opportunities for the active chats. Check how the change affects both first-token time and streaming gaps.'],
    sources: [
      ['vLLM · Tuning scheduling and memory', 'https://docs.vllm.ai/en/stable/configuration/optimization/'],
      ['NVIDIA · System and per-user throughput', 'https://docs.nvidia.com/nim/benchmarking/llm/metrics']
    ]
  },
  {
    id: 'parallelism', track: 'inference', title: 'Split work across chips',
    question: 'What is parallelism?',
    lead: 'Parallelism means doing several pieces of work at the same time. Multiple chips can answer different questions at once or each handle part of a single large AI model.',
    example: 'A bakery can open a second kitchen, ask two bakers to divide a giant sheet cake, or assign mixing, baking and decorating to separate stations. Each arrangement changes what has to travel between workers.',
    steps: [
      ['Copy the kitchen', 'With ordinary data parallel training, each worker holds a model copy and processes a different group of examples. Workers combine gradients so they can make the same update. At inference time, independent replicas can handle separate users without synchronizing gradients.'],
      ['Split a large layer', 'Tensor parallelism divides a matrix across chips. For instance, split its input dimension, multiply each local slice and sum the partial results. These exchanges happen repeatedly. A slow interconnect can erase the gain from parallel math.'],
      ['Divide the layers', 'Pipeline parallelism puts early layers on one worker and later layers on another. Split a batch into small groups so the first stage can start the next group while the second stage finishes the previous one. Waiting stages are called bubbles.'],
      ['Estimate memory first', 'A dense model with 30 billion parameters at two bytes each needs 60 GB just for weights. Two 40 GB devices can ideally split those weights to 30 GB each, leaving 10 GB per device for everything else. Two full replicas would each need the entire 60 GB.'],
      ['Account for training state', 'Training also needs gradients, intermediate values and optimizer data. Fully sharded data parallel training shares storage for parameters, gradients and optimizer state, gathering parameters as needed for computation. This saves memory in exchange for communication.']
    ],
    bridge: 'A CockroachDB replica holds a copy of a range, while partitioning divides the keyspace. In a distributed model, the cost of crossing a boundary can recur inside every generated token. Measure traffic per step as well as bytes per chip.',
    pitfall: 'More devices can increase latency. Time communication separately from math, inspect idle pipeline stages, and compare against a single-device baseline when the model fits.',
    terms: [
      ['Data parallelism', 'Several chips run the same model on different examples at once. During training, they combine what they learn to keep the model updates in sync.'],
      ['Tensor parallelism', 'Several chips share the work inside one layer of a model. Each chip might calculate part of a large table before they put the results together.'],
      ['Pipeline parallelism', 'Dividing a model into stages like an assembly line. One chip can start the next job while another finishes the previous one.'],
      ['Microbatch', 'A smaller group cut from a larger batch. Splitting 32 examples into four groups of eight lets one group move to the next stage while another starts.'],
      ['All-reduce', 'Workers combine their results into one answer that each receives. If one worker has 3 and another has 5, adding them gives both workers 8.'],
      ['All-gather', 'Workers send each other their pieces so everyone ends up with the full list. If one has 3 and another has 5, both get [3, 5].'],
      ['FSDP', 'In fully sharded data parallelism, chips split up the numbers needed for training to save memory. Each chip borrows the missing pieces when it needs them for a calculation.'],
      ['Interconnect', 'A link that lets chips exchange data. Even fast chips may have to wait for each other if that link is slow.'],
      ['Expert parallelism', 'Some models have smaller networks called experts. A system can put different experts on different chips and send each piece of text to the experts selected for it.'],
      ['Context parallelism', 'Several chips each work on a section of a long input. They exchange information so a word near the end can still draw on clues from the beginning.'],
      ['Parallelism', 'Doing different parts of a job at the same time. Two chips might each score half of a list of possible answers.'],
      ['Replica', 'A working copy of a model. If one copy is busy writing an answer, another copy can handle a new question.'],
      ['Sharding', 'Dividing a large collection of data into parts called shards. Each chip can store one part of a model that would be too large to fit on a single chip.'],
      ['Dense model', 'In this setting, a model that uses most of its learned numbers for each piece of text. Even a short answer can require reading billions of numbers.'],
      ['Scale up', 'Give a worker more resources. Moving to a GPU with more memory can make a long conversation fit.'],
      ['Scale out', 'Add workers. A second copy of a model can start another chat while the first copy stays busy.'],
      ['Autoscaling', 'Adding and removing capacity automatically as demand changes. If startup takes four minutes, start extra copies ahead of a predictable dinner rush.'],
      ['Load balancing', 'Spreading requests across available workers. A router can consider how much work each worker has left.'],
      ['Round robin', 'Taking turns in a fixed order. With three servers, the fourth request goes back to the first server, even if it is still busy.']
    ],
    quiz: ['One model has 60 GB of weights. Each device has 40 GB. Which approach could fit the weights without changing precision?', ['Put a full replica on each of two devices', 'Reduce the number of users to one', 'Shard the model across two devices'], 2, 'A balanced split requires about 30 GB of weights on each device. You still need to check working memory and cache space.'],
    sources: [
      ['NVIDIA Megatron Core · Parallelism strategies', 'https://docs.nvidia.com/megatron/parallelism-guide'],
      ['vLLM · Distributed serving trade-offs', 'https://docs.vllm.ai/en/stable/configuration/optimization/']
    ]
  },
  {
    id: 'quantization', track: 'inference', title: 'Make a model lighter',
    question: 'What is quantization?',
    lead: 'Quantization is a way to fit a model’s numbers into less space by giving them fewer possible values. It’s like rounding measurements to the nearest mark on a ruler. Some detail can get lost.',
    example: 'A recipe calls for 1.13 cups. Your measuring cup has marks every quarter cup, so you use 1.25. That small rounding error may be fine for soup. A delicate pastry needs a taste test.',
    steps: [
      ['Make a number grid', 'With a scale of 0.1, a weight of 0.37 becomes the integer 4 after rounding. Multiplying by 0.1 gives 0.4. The error is 0.03. A wider grid can hold larger values but may lose detail near zero. Different groups of weights can use different scales.'],
      ['Estimate the savings', 'Eight billion weights use 16 GB at 16 bits each or 4 GB at 4 bits each before metadata. Scales, uncompressed layers, cache and temporary buffers add to the total. A fourfold reduction in raw weight bytes rarely translates to a fourfold speedup.'],
      ['Choose the right optimization', 'When memory traffic dominates, smaller weights can help if the chip supports efficient kernels. When attention uses too much temporary memory, FlashAttention computes in tiles to reduce memory transfers. It retains the attention calculation, subject to numerical rounding.'],
      ['Try a faster draft', 'Speculative decoding asks a cheap model to propose several tokens. The target model checks the proposed sequence in one pass. A correct acceptance and correction rule can preserve the target distribution. If proposals rarely match, the extra work can slow things down.'],
      ['Run a taste test', 'Compare the original and optimized versions on the same workload. Record memory, first-token delay, throughput and quality for challenging cases such as product codes, multilingual names and exact totals. Keep the original available for rollback.']
    ],
    bridge: 'Choosing a compact database type saves space but limits which numbers survive a round trip. With neural networks, a tiny change early in generation can alter an entire answer. Test the final task as well as the numeric error.',
    pitfall: 'Some runtimes unpack small integers into larger formats or use slower fallback kernels. Inspect the executed operations and actual memory use on the target chip.',
    terms: [
      ['Quantization', 'Rounding a model’s numbers to a smaller set of choices so they take up less space. If the choices are tenths, 0.37 becomes 0.4.'],
      ['FP16', 'A 16-bit floating-point format stores a number in two bytes. It can keep about three significant decimal digits, enough for many AI calculations.'],
      ['BF16', 'Brain floating point stores a number in 16 bits. It can handle nearly the same range of tiny and huge numbers as the 32-bit format, but keeps fewer digits.'],
      ['INT4', 'A 4-bit integer can hold one of 16 codes. If each step is worth 0.1, a model can use the code 4 to stand for 0.4.'],
      ['Weight-only quantization', 'Storing a model’s learned numbers in a smaller format while keeping more detail in the temporary results it calculates along the way.'],
      ['PTQ', 'Post-training quantization means rounding a model’s numbers after it finishes learning. A sample of typical inputs can help choose how to round.'],
      ['QAT', 'Quantization-aware training lets a model practice with the rounding it will face later. It can adjust its learned numbers to reduce mistakes caused by that rounding.'],
      ['FlashAttention', 'A way to calculate how strongly pieces of text relate to each other in small blocks. It saves memory by avoiding a full table of every pair’s score.'],
      ['Speculative decoding', 'A fast draft model suggests several pieces of a reply and the main model checks them together. If enough guesses work, the reply takes fewer rounds.'],
      ['FP32', 'A 32-bit floating-point format stores a number in four bytes. It keeps about seven significant decimal digits, useful when small differences matter.'],
      ['Numerical precision', 'How much detail a computer keeps when it stores a number. Keeping 3.142 instead of 3.14 preserves one more digit.'],
      ['INT8', 'An eight-bit integer takes one byte and has 256 possible codes. A scale tells the model how much each step is worth.'],
      ['FP8', 'An eight-bit floating-point format. A weight takes one byte, half as much space as FP16. Test whether the extra rounding affects the answers.']
    ],
    quiz: ['A model has 12 billion weights. Ignoring metadata, how much storage do its 4-bit weights require?', ['6 GB', '12 GB', '48 GB'], 0, '12 billion × 4 bits ÷ 8 bits per byte = 6 billion bytes. That is 6 decimal GB before any other allocations.'],
    sources: [
      ['Hugging Face · Quantization overview', 'https://huggingface.co/docs/transformers/en/quantization/overview'],
      ['Dao et al. · FlashAttention', 'https://arxiv.org/abs/2205.14135'],
      ['Leviathan et al. · Speculative decoding', 'https://arxiv.org/abs/2211.17192']
    ]
  }
]);
