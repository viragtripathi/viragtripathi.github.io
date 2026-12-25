// Small numbers are illustrative. No provider-specific vocabulary or logits are assumed.
window.lessons.push(
  {
    id: "tokens-and-embeddings", track: "models", title: "Turning words into numbers",
    question: "What are tokens and embeddings?",
    lead: "A token is a piece of text, like a word, part of a word or a punctuation mark. An embedding is a list of numbers that captures patterns a model has learned about a piece of information.",
    example: "A shopper types “ripe mangoes.” Imagine a tiny vocabulary where “ripe” has ID 7, “ mango” has ID 31 and “es” has ID 9. The model receives [7, 31, 9]. Notice the space before mango.",
    steps: [
      ["Split the string", "A token may be a word, part of a word, punctuation or even part of a character encoded as bytes. In byte pair encoding, training repeatedly merges frequent neighboring units. The resulting vocabulary lets common sequences use fewer pieces. Our shopper’s three-piece split is invented. A real tokenizer might split it differently."],
      ["Look up a row", "ID 31 names a row in the embedding table. Suppose that row is [3, 4]. The two numbers are coordinates in a toy space. ID 32 could live far away. During training, the coordinates change as the model learns which representations help it make predictions."],
      ["Compare directions", "Suppose a separate search model represents a query as [3, 4] and a product as [4, 3]. Their dot product is 3 × 4 + 4 × 3 = 24. Each vector has length 5. Cosine similarity divides by both lengths and gives 24 ÷ 25 = 0.96. A perpendicular vector [4, −3] scores 0."],
      ["Choose the right representation", "A token starts with the same lookup row each time that ID occurs. Later layers mix information from nearby words, so “bank” in “river bank” can acquire a different representation from “bank account.” A search encoder can summarize an entire review into one vector for matching. Averaging arbitrary token rows rarely gives the same behavior."],
      ["Budget the input", "In a hypothetical 8,000-token shared window, instructions and conversation use 1,500 and documents use 5,500. At most 1,000 remain for the answer, before any additional formatting or internal token charges. Measure with the actual model’s tokenizer and check its output limit too."]
    ],
    bridge: "In langchain-cockroachdb, think of a search embedding as a derived column with a model version. If the encoder changes, rebuild and compare a second index before switching. Two encoders can both output 768 numbers and still use incompatible coordinates.",
    pitfall: "A cosine score of 0.96 does not mean a 96% chance the product is correct. Test near-misses such as “ripe” and “unripe,” and apply exact filters for required attributes.",
    terms: [
      ["Token", "A piece of text a model treats as one unit. A word like “playing” might be one piece or two, “play” and “ing.”"],
      ["Tokenizer", "Software that splits text into pieces and assigns each piece a number. Different models can split the same sentence differently."],
      ["Vocabulary", "The list of pieces a model can use, including word parts, punctuation and special signals like “end of reply.”"],
      ["Byte pair encoding (BPE)", "A way to build a vocabulary by repeatedly joining pieces that often sit side by side. For example, “t” and “h” might become “th.”"],
      ["Vector", "A list of numbers in a specific order. In [3, 4], the first number is 3 and the second is 4."],
      ["Embedding", "A list of numbers that captures patterns a model has learned about an item. In a product search, “sofa” and “couch” might get similar lists."],
      ["Dimension", "One slot in a list of numbers. The vector [3, 4] has two dimensions."],
      ["Dot product", "A way to compare two lists of numbers. Multiply matching entries and add the results, so [3, 4] and [4, 3] give 3 × 4 + 4 × 3 = 24."],
      ["Cosine similarity", "A score for how closely two nonzero vectors point in the same direction. It is 1 for the same direction, 0 for a right angle and −1 for opposite directions."],
      ["Context window", "The amount of text a model can work with at once, measured in pieces called tokens. In many models the question and reply share this space."],
      ["Contextual representation", "A list of numbers for a word or piece of text that reflects the words around it. “Bat” can get different numbers in a baseball story and a wildlife story."],
      ["Language model", "An AI model that learns patterns in language and estimates which pieces of text are likely to appear together. It can suggest what comes after “peanut butter and.”"],
      ["Context", "Information available to a model that helps it interpret a request. In “river bank,” the word “river” gives a clue about the meaning of “bank.”"],
      ["Token ID", "A number that identifies a piece of text in a particular vocabulary. If “mango” has ID 31, the model can look up row 31 to find its numbers."],
      ["Embedding table", "A table with one row of learned numbers for each item. A model can use a word piece’s ID to find its row."],
      ["Matrix", "A rectangular table of numbers. A table with 3 rows and 4 columns is a 3 × 4 matrix."]
    ],
    quiz: ["Two different encoders emit vectors with 768 dimensions. Can you safely mix them in the same similarity search?", ["Yes, equal length guarantees alignment", "Yes, just sort by token ID", "Only if you establish that their spaces are compatible"], 2, "Equal length makes the arithmetic possible. The coordinates must have compatible meaning for the score to be useful."],
    sources: [["Hugging Face · Tokenization algorithms", "https://huggingface.co/docs/transformers/tokenizer_summary"], ["Google · Embedding space", "https://developers.google.com/machine-learning/crash-course/embeddings/embedding-space"]]
  },
  {
    id: "attention", track: "models", title: "How attention mixes clues",
    question: "What does attention mean in AI?",
    lead: "Attention is a way for an AI model to weigh clues from different parts of its input. When a word like “it” could refer to two things, some words give stronger clues than others.",
    example: "Read “The suitcase would not fit in the locker because it was too big.” Now change “big” to “small.” Which object do you picture? A language model needs context to connect the description to the right object.",
    steps: [
      ["Give each position three jobs", "A learned transformation produces a query, a key and a value from each input vector. The query describes what the current position seeks. Keys describe what other positions can match. Values carry the information those positions contribute. Think of a librarian comparing a request with catalog entries and returning parts of the books."],
      ["Calculate match scores", "For a toy attention head, keep only suitcase and locker as candidates. At the description, use query [1, 1] and keys [2, 0] and [0, 0]. Dot products are 2 and 0. Divide each by the square root of the key size, √2, to get about 1.414 and 0. Scaling helps keep scores manageable with long vectors."],
      ["Turn scores into shares", "Softmax exponentiates the scores and divides each result by their sum. Here exp(1.414) is about 4.11 and exp(0) is 1. Suitcase receives 4.11 ÷ 5.11 ≈ 0.804, locker about 0.196. The shares sum to 1. These numbers are illustrative, independent of any actual model."],
      ["Mix the values", "Give suitcase the value [10, 0] and locker [0, 5]. The weighted combination is approximately 0.804 × [10, 0] + 0.196 × [0, 5] = [8.04, 0.98]. This vector flows to later computations. Another head can learn a different way of comparing the same sentence."],
      ["Respect the reading direction", "A causal model predicting the next token at “it” cannot yet see “big” or “small.” Once the complete sentence is present, a later question can use that adjective. The mask prevents positions from looking ahead during training, even when the whole sequence is processed together."]
    ],
    bridge: "A SQL join can select rows whose keys match exactly. Attention computes a weighted mixture from allowed positions, with learned scores that can vary by head and layer. A matching account number should still be resolved with an exact lookup.",
    pitfall: "A large attention weight alone cannot prove why the model answered as it did. Swap the adjective, paraphrase the sentence and test the resulting answers across many examples.",
    terms: [
      ["Self-attention", "A way for each piece of an input to gather clues from the same input. In “Maya waved as she left,” “Maya” can help explain “she.”"],
      ["Query (Q)", "A list of numbers that describes what clues a piece of text is looking for. Think of a request you give a librarian."],
      ["Key (K)", "A list of numbers that describes what clues a piece of text can offer. The model compares it with a request, like a librarian checking a catalog entry."],
      ["Value (V)", "The information carried by a piece of text, like the contents of a book. How much of it gets used depends on how well it matches the request."],
      ["Scaled dot-product attention", "A way to mix clues using dot products, scores made by multiplying matching numbers and adding the results. It adjusts for list size before giving stronger matches more weight."],
      ["Softmax", "A calculation that turns scores into shares that add up to 100%. Higher scores get larger shares, and two equal scores split the total 50–50."],
      ["Attention head", "One part of a model that learns how to compare and combine clues. It might pick up on links between a verb and the person doing the action."],
      ["Multi-head attention", "A way to run several sets of clue comparisons at once and combine their results. Different sets can pick up different relationships in the same sentence."],
      ["Causal mask", "A rule that hides future pieces of text while a model predicts what comes next. At “I like” in “I like apples,” the model cannot peek at “apples.”"],
      ["Cross-attention", "A way to use clues from one input to process a different input. A model writing a caption can check parts of a photo as it chooses each word."],
      ["Attention", "A way for a model to give some clues more influence than others when combining information. For “river bank,” the word “river” is a useful clue."],
      ["Attention weight", "The share of a mixture that comes from one clue. With weights of 0.8 and 0.2, the first clue contributes 80% of its value and the second contributes 20% of its value."]
    ],
    quiz: ["Two allowed positions have identical match scores and their values are 10 and 4. What does a single softmax-weighted mixture return?", ["7", "10", "14"], 0, "Equal scores give each position half the weight. Half of 10 plus half of 4 is 7."],
    sources: [["Vaswani et al. · Attention Is All You Need", "https://arxiv.org/abs/1706.03762"], ["Jain & Wallace · Interpreting attention weights", "https://arxiv.org/abs/1902.10186"]]
  },
  {
    id: "transformers", track: "models", title: "Inside a transformer",
    question: "What is a transformer?",
    lead: "A transformer is a type of AI model that uses context to make sense of information. When it reads a sentence, it weighs the clues each word gives about the others. That process is called attention.",
    wordSwap: ["The dog chased the cat.", "The cat chased the dog."],
    example: "Who did the chasing? The same five words tell a different story when you change their order. A transformer uses each word’s position to help tell who did what.",
    steps: [
      ["Mark the order", "First, the model splits the sentence into pieces called tokens. A token might be a whole word or just part of one. Each token gets a list of numbers called a vector. To keep track of order, some transformers add a second vector that tells the model where the token appears."],
      ["Share and process", "In a transformer that writes text one piece at a time, each token can gather clues from itself and earlier tokens. This is called masked self-attention. A small network called a feed-forward network then processes each token separately, using the same rules for every position. Repeating these two steps lets later layers build on earlier clues."],
      ["A closer look at position", "In attention, a query describes the clues a token is looking for and a key describes what a token can offer. Some models use rotary position embeddings (RoPE). They rotate parts of the query and key vectors according to position, so the match score between them can reflect how far apart the tokens are."],
      ["Keep a path through the stack", "Each group of layers, or block, can add an update to the numbers it received. This shortcut is called a residual connection. If one number starts at 2 and the update is −0.3, the result is 1.7. A step called normalization helps keep the numbers on a manageable scale. Its exact placement varies across designs."],
      ["Read the output", "A decoder is the part of a model that writes a reply. It turns the final list of numbers at the current position into a score for each possible next token. After “The dog chased the,” possible choices include “ cat” and “ ball.” Once a token is chosen, the model can use it to predict the next one."],
      ["Know the variants", "An encoder can read both directions to represent a full sentence. A decoder can generate one token at a time. An encoder-decoder model can read a source text and generate a translation. In a mixture-of-experts block, a router sends each token to selected feed-forward experts, so a token may use only a fraction of the model’s parameters."]
    ],
    bridge: "Think of a distributed query plan with a stage that exchanges data and another that transforms rows locally. Attention exchanges information across positions. The feed-forward step processes each position independently. The actual device-to-device traffic depends on how tensors are partitioned across hardware.",
    pitfall: "Counting parameters alone is a poor latency forecast. With full causal attention, 4 tokens have 1 + 2 + 3 + 4 = 10 allowed query-key pairs. At 8 tokens there are 36. Benchmark realistic prompt lengths, output lengths and concurrency.",
    terms: [
      ["Transformer", "An AI model that learns which parts of its input matter to each other. It uses a process called attention to combine those clues, for example when translating a sentence."],
      ["Positional encoding", "Information added to help a model keep track of order. It helps distinguish “Dogs chase cats” from “Cats chase dogs.”"],
      ["Rotary position embedding (RoPE)", "A way to record order by rotating pairs of numbers as if they were points on a wheel. The angle depends on position, so a comparison can reflect how far apart two words are."],
      ["Feed-forward network (FFN)", "A part of a transformer that updates the numbers for each piece of text separately. It applies the same learned rules at every position."],
      ["Residual connection", "A shortcut that adds an update to the original numbers. If a number starts at 2 and a step adds −0.3, the next step gets 1.7."],
      ["Normalization", "A way to adjust a group of numbers to a consistent scale. This helps keep values manageable as they pass through many steps in a model."],
      ["Encoder", "The part of a model that turns an input into numbers other parts can use. In translation, it can process the whole original sentence."],
      ["Decoder", "The part of a model that uses numbers to produce output. In translation, it can write the new sentence one piece at a time."],
      ["Autoregressive generation", "Building a reply one piece at a time, using the pieces already written to predict the next one. “Once” might grow into “Once upon a time.”"],
      ["Mixture of experts (MoE)", "A design that divides some work among smaller networks called experts. A selector can choose just a few of them to process each piece of text."],
      ["Tensor", "A container for numbers, from a single value to a list, a table or a stack of tables. A color photo might use one table each for red, green and blue."],
      ["Position", "The place a piece of text occupies in a sequence. In “dogs chase cats,” “dogs” comes first and “cats” comes third."],
      ["Transformer block", "A group of steps that a transformer repeats. A typical block first combines clues across pieces and then updates each piece separately."]
    ],
    quiz: ["Which part of a standard transformer block directly mixes information from different token positions?", ["The position-wise feed-forward network", "Self-attention", "Adding a residual update at the same position"], 1, "Self-attention combines values from allowed positions. A position-wise feed-forward network transforms each position independently."],
    sources: [["Baseten · Transformer inference", "https://www.baseten.co/blog/llm-transformer-inference-guide/"], ["Vaswani et al. · Transformer architecture", "https://arxiv.org/abs/1706.03762"], ["Su et al. · RoFormer", "https://arxiv.org/abs/2104.09864"], ["Fedus et al. · Switch Transformers", "https://arxiv.org/abs/2101.03961"]]
  },
  {
    id: "model-training", track: "models", title: "Training and adapting a model",
    question: "What does it mean to train a model?",
    lead: "Training is how an AI model learns from examples. It makes predictions, measures its mistakes and adjusts the numbers inside it. Fine-tuning gives a trained model extra practice on a particular task.",
    example: "An airline assistant writes a friendly reply but invents a departure gate and forgets to include the booking reference. A live gate lookup solves one problem. A validated response format can solve the other.",
    steps: [
      ["Start with pretraining", "During next-token pretraining, a sequence supplies its own targets. Given “Meet at gate,” the model may assign the observed next token probability 0.25. Its loss for that token is −ln(0.25) ≈ 1.39. A probability of 0.8 gives a smaller loss, about 0.22. Repeat across many contexts and update the weights."],
      ["Try context first", "Put instructions and a few correct examples in the prompt. Retrieve the current gate from an authorized source, include a timestamp and require a booking-reference field. Check that the value matches the booking system. These changes can be tested without retraining."],
      ["Teach repeatable behavior", "If failures persist across many examples, supervised fine-tuning (SFT) trains on curated input and ideal output pairs. Hold back entire routes or customer scenarios for evaluation. Check that the new behavior generalizes and that other useful abilities survive."],
      ["Reduce the trainable weights", "LoRA freezes a base weight matrix and learns an update using two smaller matrices. For a 1,024 × 1,024 layer, a rank-8 update learns 1,024 × 8 + 8 × 1,024 = 16,384 numbers. That is 1/64 of the original matrix size. The base matrix is still needed."],
      ["Learn from comparisons", "Reviewers may find it easier to choose the better of two replies than write one from scratch. A common RLHF recipe trains a reward model from these preferences, then optimizes the assistant against it while limiting drift. Direct preference optimization (DPO) uses preferred and rejected pairs directly in its training objective. Both depend on the quality of the comparisons."]
    ],
    bridge: "A CockroachDB changefeed can refresh the information served to an assistant when a gate changes. A model update is closer to a versioned software release. Record training inputs, model and adapter versions, compare against a baseline, deploy gradually and keep a rollback path.",
    pitfall: "A preference for confident, polished replies can reward invented facts. Grade factual accuracy, required fields and the ability to say “unknown” separately from tone.",
    terms: [
      ["Pretraining", "The first round of training, where a model learns broad patterns from many examples. A language model might practice predicting the next word across millions of sentences."],
      ["Self-supervised learning", "Learning from examples that supply their own answers. In “The sky is blue,” the model can practice predicting the last word and then check it against “blue.”"],
      ["Cross-entropy loss", "A penalty based on how much chance the model gave the correct answer. Giving the right word a 1% chance costs much more than giving it a 90% chance."],
      ["Perplexity", "A measure of how surprised a model is by the text it reads. If it gives each actual next token a 25% chance, the score is 4."],
      ["In-context learning", "Using instructions or examples in the current request to handle a task. The model’s stored settings stay the same."],
      ["Few-shot prompting", "Showing the model a few worked examples before giving it a new task. You might show “cat → cats” and “dog → dogs” before asking for the plural of “bird.”"],
      ["Supervised fine-tuning (SFT)", "Giving an already trained model more practice using questions paired with ideal answers. An airline might train it on examples of clear replies to passengers."],
      ["Low-rank adaptation (LoRA)", "A way to adapt a model by training two small tables of numbers. Multiplying them gives an adjustment to a larger table that stays fixed."],
      ["Parameter-efficient fine-tuning (PEFT)", "A family of ways to adapt a model by training only a small number of settings. This can save memory during training."],
      ["Reward model", "A model that gives an answer a score. It can learn what people prefer by seeing which reply they pick from a pair."],
      ["Reinforcement learning from human feedback (RLHF)", "A way to improve a model using people’s judgments of its replies. A common approach learns to score replies and then trains the model to earn higher scores."],
      ["Direct preference optimization (DPO)", "A way to learn directly from pairs of replies people ranked. It trains the model to favor the preferred reply more strongly than a reference model does."],
      ["Fine-tuning", "Training a model further to help it handle a particular task or style. For example, a support team could give it extra practice writing short replies."],
      ["Base model", "A model after its initial training. A text model at this stage can continue a flight schedule when you wanted it to answer a question."],
      ["Post-training", "Further training that shapes how a base model behaves. It can learn from example conversations or from which answer a reviewer prefers."],
      ["Scaling law", "A measured pattern relating model size, training data or computation to performance. It can help estimate average prediction error across similar training runs. A single answer can still be wrong."]
    ],
    quiz: ["Departure gates can change every few minutes. Which change most directly improves freshness?", ["Train a higher-rank adapter monthly", "Add more examples of polite answers", "Read the latest authorized gate record at answer time"], 2, "The airline’s live system has the new value. A trained model only has access to updates it receives through inputs, tools or new training."],
    sources: [["Brown et al. · Few-shot learning", "https://arxiv.org/abs/2005.14165"], ["Hu et al. · LoRA", "https://arxiv.org/abs/2106.09685"], ["Ouyang et al. · Human feedback", "https://arxiv.org/abs/2203.02155"], ["Rafailov et al. · DPO", "https://arxiv.org/abs/2305.18290"]]
  },
  {
    id: "decoding", track: "models", title: "Choosing the next token",
    question: "What is decoding?",
    lead: "Decoding is how a language model’s scores become a reply. At each step, the software uses those scores to choose the next token, a small piece of text such as a word or part of one.",
    example: "After “Please bring a,” a tiny model gives umbrella 60%, jacket 25% and hat 15%. If you generate five replies, must umbrella appear exactly three times? No. Those percentages describe repeated chances for the same first draw.",
    steps: [
      ["From scores to chances", "A language model outputs raw scores called logits. At temperature 1, softmax turns those scores into probabilities. Greedy decoding always picks the largest score, so our first choice is umbrella. Sampling draws from the distribution, so any of the three can win."],
      ["Adjust temperature", "A positive temperature divides the logits before softmax. Below 1 the distribution gets sharper. Above 1 it gets flatter. At 0.5 you can square the original probabilities and normalize. Umbrella now gets 0.36 ÷ (0.36 + 0.0625 + 0.0225) ≈ 81%. Systems that accept zero typically handle it as a special case."],
      ["Limit the candidates", "Top-k with k = 2 keeps umbrella and jacket. Top-p with p = 0.80 also keeps those two here, because 0.60 + 0.25 reaches 0.85. After renormalization, umbrella gets 0.60 ÷ 0.85 ≈ 71%. At p = 0.50, the first candidate alone is enough. Apply these examples separately at temperature 1."],
      ["Watch the sequence branch", "The best first token can lead to a weaker whole phrase. Suppose the best continuation after umbrella has probability 0.20, and after jacket it has 0.80. The two-token scores are 0.60 × 0.20 = 0.12 and 0.25 × 0.80 = 0.20. Beam search keeps several partial sequences alive to explore alternatives."],
      ["Decide when to end", "Generation can stop on an end token, a configured stop string or a token budget. If you expect a structured record, inspect the reason generation ended and validate the complete record. A truncated response might look plausible until the last required field."]
    ],
    bridge: "A SQL client may demand a predictable row shape. Constrained decoding can restrict valid next tokens to those permitted by a grammar. The generated JSON might parse perfectly while naming the wrong account. Check identifiers, permissions and business rules in ordinary code.",
    pitfall: "A 60% next-token probability measures a likely continuation under this model. It tells you little about whether it is raining. Check a weather source before turning the sentence into advice.",
    terms: [
      ["Logit", "A raw score a model gives a possible next piece of text. The software can turn these scores into chances of being chosen."],
      ["Decoding", "The process of turning a model’s scores into a reply by choosing one piece of text at a time."],
      ["Greedy decoding", "Picking the highest-scoring choice at every step. The best first word can still lead to a weak sentence."],
      ["Sampling", "Making a random choice using the chances assigned to each option. A word with a 60% chance can still lose on any given draw."],
      ["Temperature", "A setting that controls how predictable a random choice is. Lower values favor the highest scores, while higher values spread the chances more evenly."],
      ["Top-k sampling", "Drawing a random choice from the k highest-scoring options, giving more likely options better odds. With k = 2, only the top two can win."],
      ["Top-p sampling", "Drawing from the smallest group of top choices whose chances add up to at least p. With chances of 60%, 25% and 15%, setting p to 80% keeps the first two."],
      ["Beam search", "Keeping several promising beginnings of a reply and extending each one. This lets a strong second word make up for a less likely first word."],
      ["End-of-sequence token (EOS)", "A special signal the model can choose to mark the end of a reply. The software can stop generating text when it sees this signal."],
      ["Constrained decoding", "Limiting what the model can write next to follow a rule. For example, a form might allow only digits in a five-digit ZIP code."],
      ["Seed", "A starting number for a program that makes random choices. Using it again can help repeat a result if the model, software and settings also stay the same."],
      ["Probability distribution", "A way to describe the chances of all possible outcomes. In a two-word example, the model might give “cat” a 70% chance and “dog” a 30% chance."]
    ],
    quiz: ["With probabilities 0.60, 0.25 and 0.15, how many choices does standard top-p keep at p = 0.90?", ["Three", "Two", "One"], 0, "The first two reach only 0.85. Including the third brings the total to 1.00, clearing 0.90."],
    sources: [["Hugging Face · Generation strategies", "https://huggingface.co/docs/transformers/en/generation_strategies"], ["Hugging Face · Generation controls", "https://huggingface.co/docs/transformers/en/main_classes/text_generation"]]
  },
  {
    id: "multimodal-ai", track: "models", title: "Images, sound and diffusion",
    question: "What is multimodal AI?",
    lead: "Multimodal AI can work with more than one kind of information, such as pictures, speech and text. It can use clues from one kind to answer a question about another.",
    example: "You photograph a café menu and ask aloud, “Which vegetarian sandwich costs less than eight dollars?” The photo shows a $7.50 veggie melt and an $8.25 tomato panini. A useful answer names the melt and points to the price it read.",
    steps: [
      ["Represent the image", "One vision transformer design cuts a picture into patches. A 224 × 224 image divided into 16 × 16 patches yields 14 × 14 = 196 patches. A learned projection turns each patch into a vector, with position information preserving the layout. Resizing a whole menu can make the decimal point disappear."],
      ["Represent the question", "A speech recognizer might transcribe your recording into text. Another design sends short windows of audio through a learned encoder. With either path, test whether “eight” was captured correctly. The menu could be read perfectly while the budget was misheard."],
      ["Connect the modalities", "One approach learns a shared space by pulling paired images and captions closer and separating mismatched pairs. A generative assistant can instead feed visual representations into a language model alongside the question. In a menu application, extract dish names, prices and dietary labels first, then compare prices as integer cents."],
      ["Generate a picture", "Reading a menu and illustrating one require different capabilities. To learn diffusion, training gradually adds noise to examples and teaches a network to estimate a denoising signal at different noise levels. Generation starts from noise and takes repeated steps guided by a prompt. In latent diffusion, these steps operate in a compressed representation that a decoder turns into pixels."],
      ["Test each handoff", "Build small cases where the expected price and matching row are known. Test quiet and noisy audio, bright and dim photos, and glare over a price. Score transcription, row matching and the final budget comparison separately. If a digit is unreadable, ask for a clearer photo."]
    ],
    bridge: "A TIBCO-style integration can carry audio, images and text under one request ID. Preserve the original media reference, timestamps, extracted fields and model versions. A successful message delivery says nothing about whether $7.50 was attached to the correct row.",
    pitfall: "A generated illustration of a menu can invent letters and prices. Keep prices in validated records and render them as text. Use source-photo crops when the reader needs evidence.",
    terms: [
      ["Modality", "A kind of information a model can use or produce, such as text, sound or images."],
      ["Multimodal model", "A model that works with more than one kind of information. It might answer a spoken question about a photo."],
      ["Vision transformer (ViT)", "An AI model that looks for relationships between parts of a picture. It often splits the picture into small tiles and compares them to one another."],
      ["Optical character recognition (OCR)", "Turning writing in an image into text a program can use. It can read “$7.50” from a photo of a menu."],
      ["Automatic speech recognition (ASR)", "Turning recorded speech into written words. For example, a phone can turn a spoken shopping list into a note."],
      ["Contrastive learning", "Teaching a model which things go together by comparing matches and mismatches. A photo of a dog should score higher with “a dog” than with “a bicycle.”"],
      ["Vision-language model (VLM)", "A model that connects pictures with words. It might write a caption or find the price of a sandwich in a menu photo."],
      ["Diffusion model", "A model that learns to remove noise a little at a time. It can start with random speckles and gradually turn them into a picture."],
      ["Latent space", "A map that a model learns to make, with numbers marking each item’s location. Pictures with similar features can end up close together."],
      ["Latent diffusion", "A way to create an image by removing noise from a compact description of a picture. A final step turns that description into individual pixels."],
      ["Conditioning", "Guiding what a model creates by giving it a clue, such as a description or a sample picture. Asking for “a red bike” guides the subject and color."],
      ["Pixel", "A single point of color in a digital picture. A 10 × 10 picture has 100 pixels."],
      ["Image patch", "A small tile cut from an image so a model can work with one region at a time. A 16 × 16 patch contains 256 pixels."],
      ["Noise", "Random changes that hide detail in data, like static over a picture. Some image models learn to remove this static a little at a time."]
    ],
    quiz: ["The transcript says “eight,” both prices are correct, but the $7.50 price was paired with the panini. Which check pinpoints this?", ["Token count", "Dish-to-price row matching", "Audio volume"], 1, "The system found the right values but joined them to the wrong items. Evaluate the association between each dish and its price."],
    sources: [["Dosovitskiy et al. · Vision transformers", "https://arxiv.org/abs/2010.11929"], ["Radford et al. · Learning from images and text", "https://arxiv.org/abs/2103.00020"], ["Rombach et al. · Latent diffusion", "https://arxiv.org/abs/2112.10752"]]
  }
);
