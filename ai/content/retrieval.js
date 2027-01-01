// The store, product codes and policies in these examples are fictional.
window.lessons.push(
  {
    id: 'supermarket-rag', track: 'retrieval', title: 'Ask the supermarket',
    question: 'What is RAG?',
    lead: 'Retrieval-augmented generation (RAG) is a way for AI to answer questions using information it looks up first. It works like an open-book test. The software finds relevant pages and the model uses them to write an answer.',
    example: '“Where is the paneer, and is there enough for six people?” A store directory puts paneer in cooler 4. A recipe calls for 100 g per person. The inventory system shows two 250 g packs. The shopper needs 600 g and the store has 500 g. You can explain the 100 g shortfall without teaching a model the contents of every cooler.',
    steps: [
      ['Split the question', 'A location, a recipe and a stock count have different owners. Search the store guide and recipe book for the first two. Ask the inventory service for the current count at this branch. If all you need is a stock count, an ordinary lookup may be enough.'],
      ['Give the model a small reading list', 'Put the question beside three labeled facts. S1 says “Paneer, cooler 4.” S2 says “100 g per serving.” S3 says “Two 250 g packs available at 4 pm.” Calculate 6 × 100 and 2 × 250 in code. Ask for one sentence with sources and a clear statement of any gap.'],
      ['Check every claim', 'An acceptable answer is “Paneer is in cooler 4 [S1]. At 4 pm, the store was 100 g short of the amount for six servings [S2, S3].” Check that each label maps to a real passage or receipt and that its text supports the claim. A model can invent a convincing citation.'],
      ['Take away the stock count', 'Remove S3 and try the same question. A useful answer still gives the location and amount needed, then says that stock is unknown. Check the retrieved records first. A missing receipt is a retrieval issue. Ignoring a receipt in the prompt is a generation issue.']
    ],
    bridge: 'Think of a support dashboard backed by CockroachDB. A query fetches rows, a function computes totals and a view presents them. RAG adds a writer who can paraphrase and combine results. The writer can also introduce errors that a fixed template would never produce.',
    pitfall: 'Fine-tuning a model on Monday’s stock list leaves Tuesday’s delivery out. Look up changing facts at request time. Consider fine-tuning for a recurring behavior such as writing answers in the store’s house style.',
    terms: [
      ['RAG', 'Retrieval-augmented generation is a way to answer a question in two steps. Software looks up useful facts, then an AI model uses those facts to write a reply.'],
      ['Corpus', 'The whole collection of material a search can draw from. A store might include every recipe and policy in its collection.'],
      ['Retriever', 'The part of an app that picks out information that might answer your question. Ask about paneer and it might return a shelf location and a stock count.'],
      ['Top-k', 'The first k items on a list ordered from best match to worst. If k is 3, the search stops at the third result even when the fourth would help.'],
      ['Grounding', 'Basing an answer on facts you can check. A reply of “Two packs are left” should trace back to a count from the store’s inventory system.'],
      ['Citation', 'A reference that tells you where to check a claim, such as a link to page 4 of the store handbook.'],
      ['Faithfulness', 'How closely an answer follows the sources the model received. Saying “three packs” when the record says “two” fails this check.'],
      ['Abstention', 'Choosing to leave a question or part of it unanswered when the facts are missing. “It’s in cooler 4, but I can’t confirm how much is left” is one example.'],
      ['Retrieval', 'Finding and bringing back information for a task, like looking up the shelf number for a product.'],
      ['Generation', 'Creating new content from what the model has learned and the information you give it. A chatbot does this when it writes a reply.']
    ],
    quiz: ['The directory and recipe are available, but inventory timed out. What can you safely say?', ['Six people require two packs.', 'Go to cooler 4 for paneer. You need 600 g. Stock is unknown.', 'The branch is sold out.'], 1, 'The first two facts have sources. An unavailable count tells us nothing about how many packs are left.'],
    sources: [['Lewis et al. · The original RAG paper', 'https://arxiv.org/abs/2005.11401'], ['Anthropic · Contextual retrieval', 'https://www.anthropic.com/research/contextual-retrieval']]
  },
  {
    id: 'chunking', track: 'retrieval', title: 'Keep the exception attached',
    question: 'What is chunking?',
    lead: 'Chunking means splitting a long document into smaller passages so a search can find just the part you need. Each passage, or chunk, should keep enough context to make sense on its own.',
    example: 'The returns sign reads “Unopened items may be returned within 30 days. Chilled goods must be returned within 24 hours.” A search for “Can I return unopened paneer after two days?” finds only the first sentence. The model can quote it perfectly and still give the wrong advice.',
    steps: [
      ['Read what your parser read', 'A two-column PDF might pair “Chilled” with the next row’s deadline. Compare extracted text with the page. For a scan, run optical character recognition. Carry the column labels into each table row so that “24” has a unit and a meaning.'],
      ['Cut at a meaningful boundary', 'Keep the returns rule with its exceptions. Prefix the passage with the store, policy title and section. If a section is too large, split by paragraphs under a token limit. Record the original page, policy version and offsets so readers can verify the exact words.'],
      ['Price the overlap', 'Imagine 1,000 tokens split into windows of 200. Five separate windows cover them. Keeping 50 tokens from the last window makes the stride 150. Starts at 0, 150, 300, 450, 600, 750 and 900 produce seven windows and 1,300 stored tokens, counting the shorter final window.'],
      ['Retrieve small, read wider', 'Index the sentence about chilled goods as a child. When it matches, fetch its enclosing returns section as the parent, checking permissions on the wider text. Compare this with fixed windows using questions whose answers need both a rule and its exception.']
    ],
    bridge: 'A Debezium event is easier to interpret when the key, schema and source travel with the payload. Give each passage a similar envelope. A document heading can supply missing context, but a generated heading can be wrong, so keep the original text for citations.',
    pitfall: 'Overlapping windows can fill the top five results with copies of one paragraph. Inspect the source spans, merge duplicates and measure how often all required evidence reaches the answer.',
    terms: [
      ['Ingestion', 'Bringing material into a system and preparing it for use. A store might import a policy file, extract its text and make it searchable.'],
      ['Document parser', 'A program that reads a file and identifies its parts, such as headings, paragraphs and rows in a table.'],
      ['Chunking', 'Splitting a long document into smaller pieces so a search can return just the part a reader needs.'],
      ['Overlap', 'The text shared by two neighboring pieces of a document. Repeating one sentence can keep an important clue on both sides of a cut.'],
      ['Stride', 'The distance from the start of one piece to the start of the next. A 200-word piece that shares 50 words with the next one has a stride of 150 words.'],
      ['Metadata', 'Details stored alongside the content, like a policy’s date, store location and list of allowed readers.'],
      ['Provenance', 'The record of where information came from. A file name, revision and page number can lead you back to the original sentence.'],
      ['Parent-child retrieval', 'A search finds a small passage (the child), then returns the larger section containing it (the parent). That keeps a rule and its exceptions together.'],
      ['Contextual retrieval', 'Adding a short explanation to each passage before making it searchable. A note like “Returns for chilled food” gives meaning to a line that only says “within 24 hours.”'],
      ['Chunk', 'One piece of a larger document that a search can return on its own, such as the paragraph about chilled food.'],
      ['Index', 'A guide a computer builds to find information quickly, much like the list at the back of a book that points you to the right pages.']
    ],
    quiz: ['A retrieved line says “within 24 hours” without naming the product. What is the most direct repair?', ['Embed the same line twice.', 'Ask the model to pick a product.', 'Include its row label and section heading.'], 2, 'The missing information is in the document structure. Preserving the label tells the reader exactly what the deadline covers.'],
    sources: [['Microsoft · Chunk documents for search', 'https://learn.microsoft.com/en-us/azure/search/vector-search-how-to-chunk-documents'], ['Anthropic · Contextual retrieval', 'https://www.anthropic.com/research/contextual-retrieval']]
  },
  {
    id: 'vector-search', track: 'retrieval', title: 'Find neighbors by meaning',
    question: 'What is vector search?',
    lead: 'Vector search compares lists of numbers called vectors. An AI model can turn questions and passages into vectors so that similar ideas land close together, even when they use different words.',
    example: 'A shopper asks for “something creamy for coffee without dairy.” The carton says “oat drink, barista blend.” A search for shared words might miss it. A model trained to match questions to products may place those two phrases close together.',
    steps: [
      ['Draw a tiny map', 'An embedding model turns each phrase into a list of numbers. For a hand-drawn example only, give the question coordinates (1, 0), oat drink (4, 3) and an apple (0, 2). Real models learn many coordinates, and a single coordinate rarely has an obvious label.'],
      ['Compare directions', 'Cosine similarity divides the dot product by the product of the two lengths. The oat drink scores (1 × 4 + 0 × 3) ÷ (1 × 5) = 0.8. The apple scores 0 ÷ 2 = 0. Larger cosine similarity means closer direction. If an API returns cosine distance, 1 − similarity, the smaller value wins.'],
      ['Avoid scanning every aisle', 'Exact search compares the query with every eligible vector. An approximate index can skip work. HNSW follows links between nearby vectors across layers. CockroachDB’s C-SPANN uses a tree of partitions. Exploring more branches can recover missed neighbors at the cost of extra reads.'],
      ['Run two different tests', 'Suppose exact search gives A, B, C, D, E and the approximate index gives A, B, C, D, F. Its recall against the exact top five is 4 ÷ 5 = 80%. Ask shoppers to label useful products separately. Even perfect agreement with exact search cannot fix an embedding that ranks dairy milk first.']
    ],
    bridge: 'Bring the same discipline you use for an SQL query plan. Hold the dataset, distance function and filters fixed, then compare the index with a scan under realistic load. An approximate plan can change the result set, so report recall beside latency.',
    pitfall: 'A score of 0.8 is not an 80% chance of suitability. Treat dietary requirements as explicit product filters backed by verified attributes. Use compatible query and document encoders, and rebuild or migrate the index when the embedding space changes.',
    terms: [
      ['Dense vector', 'A list of numbers that represents an item, with most entries different from zero. An AI model might use hundreds of numbers to describe a short phrase.'],
      ['Semantic search', 'Looking for matches by meaning. A search for “plant milk” can find “oat drink” even though the two phrases share no words.'],
      ['Bi-encoder', 'An AI system that turns the question and each passage into separate lists of numbers for comparison. You can prepare all the passages before anyone asks a question.'],
      ['Sparse vector', 'A list of numbers in which most entries are zero. Count each word in a dictionary for a short sentence and almost every count will be zero.'],
      ['Cosine distance', 'A measure of how much two directions differ, calculated as 1 minus their cosine similarity. Arrows pointing the same way score 0 and arrows at a right angle score 1.'],
      ['L2 distance', 'The straight-line distance between two points, also called Euclidean distance. Moving 3 steps east and 4 north puts you 5 steps from the start.'],
      ['k-NN', 'A search for the k nearest neighbors, meaning the k items closest to a starting point. With k set to 3, a map might return the three closest stores.'],
      ['ANN search', 'Approximate nearest neighbor search uses shortcuts to find close matches quickly. It can miss some of the very closest ones.'],
      ['HNSW', 'Hierarchical Navigable Small World is a way to link similar items in layers. A search follows long jumps to the right area, then short hops to nearby matches.'],
      ['C-SPANN', 'CockroachDB’s version of a search method called SPANN groups similar items into a branching tree. A search explores the branches most likely to hold close matches.'],
      ['Search beam size', 'A setting that controls how many promising paths a search keeps open at each stage. Following more paths can find missed matches but takes more work.'],
      ['Vector search', 'Looking up items by comparing lists of numbers called vectors. A search can find “oat drink” if its numbers are close to those for “plant milk.”'],
      ['Embedding model', 'An AI model that turns text, images or other items into lists of numbers so a computer can compare them. Related items often land close together.'],
      ['Nearest neighbor', 'The item closest to your starting point under the rule you chose for measuring distance. On a map, that might be the store nearest your home.'],
      ['Exact search', 'A search that guarantees the closest matches according to a chosen scoring rule. One way is to score every item and keep the best results.'],
      ['Vector index', 'A structure that organizes lists of numbers so a search can find nearby matches efficiently. It might group similar products together or link close neighbors.']
    ],
    quiz: ['An index returns four of the exact top five. What has the test established?', ['80% agreement by neighbor recall for this query.', '80% of the products meet the shopper’s needs.', 'The embedding model is 80% accurate on all questions.'], 0, 'Four shared neighbors divided by five gives 0.8. Product usefulness requires separate relevance labels and more questions.'],
    sources: [['Cockroach Labs · Vector indexes and tuning', 'https://www.cockroachlabs.com/docs/stable/vector-indexes'], ['Cockroach Labs · C-SPANN', 'https://www.cockroachlabs.com/blog/distributed-sql-plus-vectors/'], ['pgvector · Exact and approximate search', 'https://github.com/pgvector/pgvector'], ['Sentence Transformers · Retrieve and rerank', 'https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html']]
  },
  {
    id: 'hybrid-search', track: 'retrieval', title: 'Combine words and meaning',
    question: 'What is hybrid search?',
    lead: 'Hybrid search combines results from different ways of searching. One can look for exact words or codes while another looks for passages with a similar meaning.',
    example: '“Why did checkout retry with 40001?” A keyword search finds an error table containing the exact number. A vector search finds a guide about transactions colliding when two shoppers buy the last carton. The best answer needs the table and the explanation.',
    steps: [
      ['Search two ways', 'Send the original question to a word index and a vector index under the same permissions. A word ranking method called BM25 rewards relatively rare terms and limits the benefit of repeating them. Preserve important codes in a searchable field. A dense model may treat nearby-looking codes as similar.'],
      ['Combine positions', 'Imagine guide A is first for words and absent from the vector shortlist. Guide B is second for words and third for vectors. Reciprocal rank fusion gives one vote of 1 ÷ (constant + position) per list. With constant 60, A scores 1/61 ≈ 0.0164. B scores 1/62 + 1/63 ≈ 0.0320 and wins.'],
      ['Read the finalists closely', 'A cross-encoder reads the question and a candidate together, allowing the words on both sides to interact. Use it on a shortlist, perhaps 20 passages, then keep the best few. Timing 20 pairs tells you whether the extra ranking step fits a checkout support conversation.'],
      ['Measure the change', 'Compare keywords, vectors, fusion and fusion with reranking on the same questions. Split exact-code questions from paraphrases. If two of three returned pages are relevant and four relevant pages exist, precision at three is 2/3 and recall at three is 2/4.']
    ],
    bridge: 'Think of merging two ranked query results by document ID. BM25 and cosine scores use different scales, so a raw sum can favor one index. Combining positions avoids that scale problem but discards the size of the gap between first and second.',
    pitfall: 'No reranker can recover a page that never entered its candidate list. Inspect the union of the two shortlists before spending time on a better reranker.',
    terms: [
      ['Lexical search', 'A search that matches the words or codes you typed against the text in documents. It can find an error guide that mentions “40001.”'],
      ['Inverted index', 'A lookup table that lists which documents contain each word. The entry for “paneer” might point to recipes 2, 7 and 13.'],
      ['BM25', 'Best Matching 25 is a formula for sorting search results by the words they share with a question. It favors rare words, accounts for document length and gives each extra repetition less credit.'],
      ['Hybrid search', 'Combining results from different ways of searching. One search might find the exact error code and another might find a guide that describes the problem in everyday language.'],
      ['RRF', 'Reciprocal rank fusion combines ordered lists by awarding points based on position. A page near the top of several lists can beat a page that leads just one.'],
      ['Candidate set', 'The shortlist of results still in the running after the first search. A page outside this list misses the next round.'],
      ['Reranker', 'A program that takes a second look at a shortlist of search results and sorts them by how well they answer the question.'],
      ['Cross-encoder', 'A model that reads a question and a possible answer together to judge how well they match. It can give each pair a score.'],
      ['Precision@k', 'Of the first k results, what fraction was useful? If two of the first three help, precision at 3 is 2/3.'],
      ['Recall@k', 'Of all the useful results available, what fraction appeared in the first k? If two of four useful pages appeared in the top three, recall at 3 is 2/4.'],
      ['Ranking', 'Putting search results in order so the items likely to help most appear first.'],
      ['Relevance score', 'A number that estimates how well a result fits a question. Different search methods can use different scales.'],
      ['Semantic similarity', 'How close two ideas are in meaning. “No milk” and “dairy-free” are closely related even though they share no words.'],
      ['Weighted sum', 'A total that gives some numbers more influence. To count meaning twice as much as matching words, multiply the meaning score by two before adding the word score.']
    ],
    quiz: ['The right guide ranks 31st. The reranker sees only the first 20. Which experiment could put that guide in the answer?', ['Change only the final answer style.', 'Expand the candidate set to 40 and measure recall and latency.', 'Use a larger reranker on the same 20.'], 1, 'A larger input pool gives the guide a chance. The latency cost and final relevance still need measurement.'],
    sources: [['Elastic · Reciprocal rank fusion', 'https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion'], ['Sentence Transformers · Retrieve and rerank', 'https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html'], ['Anthropic · Combining BM25 and embeddings', 'https://www.anthropic.com/research/contextual-retrieval']]
  },
  {
    id: 'advanced-rag', track: 'retrieval', title: 'Follow more than one clue',
    question: 'What is multi-step retrieval?',
    lead: 'Retrieval means looking up information. In multi-step retrieval, what the system finds in one search helps it decide what to look for next. That lets it connect clues scattered across several sources.',
    example: 'A store switches its breakfast supplier. “Which weekend specials need a new shopping list?” The supplier catalog identifies oat drink and granola. Recipe cards link them to a smoothie and a parfait. The special menu lists only dish names. No single page contains all three links.',
    steps: [
      ['Use joins for known relationships', 'Imagine three tables listing supplier products, recipe ingredients and weekend dishes. Join them on product and dish IDs, then remove duplicates. If both ingredients appear in the parfait, count it once. Use search to find recipe notes that explain the changes.'],
      ['Recover missing vocabulary', 'If “oat drink” misses “barista blend,” try several query variants while retaining the original identifiers. Another technique, HyDE, drafts an imaginary answer and searches with its embedding. That draft is only a search hint. Cite the real matching pages.'],
      ['Follow evidence in stages', 'When there are no clean tables, retrieve a catalog, extract its product IDs, then look up the corresponding recipe cards and menu. Save a source for each link. A model can choose the next lookup in an agentic search, but cap the number of searches and stop when no new IDs appear.'],
      ['Think about the entire collection', 'For “What themes recur across all our menu changes?” a few similar pages may hide a widespread pattern. GraphRAG can extract entities and relationships, group related entities into communities and summarize them. Compare the summary against original documents and a simpler section-by-section summary.']
    ],
    bridge: 'A service dependency map works the same way. Start from a failed database, traverse the known dependent services, then fetch the runbooks for those services. A graph inferred from free text needs stronger verification than a maintained foreign key.',
    pitfall: 'Two products named “Original” can be merged into one by mistake. Verify identifiers and source versions at each hop. Enforce permissions on derived summaries as well as on the original pages.',
    terms: [
      ['Query rewriting', 'Changing the wording of a question to make it easier to search. “Can I return it?” becomes “Can I return unopened paneer?” when the conversation identifies the product.'],
      ['Multi-query retrieval', 'Searching several versions of the same question and combining their results. Trying both “oat drink” and “oat milk” may uncover more recipes.'],
      ['HyDE', 'Hypothetical document embeddings use a made-up sample answer to find real passages with similar meaning. Check the actual sources before using any facts from the draft.'],
      ['Multi-hop retrieval', 'A series of searches where each result tells you what to look up next. Start with a supplier, find its products, then find recipes that use them.'],
      ['Knowledge graph', 'A map of things and the relationships between them. A link labeled “contains” might connect a parfait to granola.'],
      ['Entity resolution', 'Figuring out whether two names or records refer to the same thing. An identical product code can show that two labels describe the same carton.'],
      ['GraphRAG', 'Graph-based retrieval-augmented generation uses a map of relationships to help answer questions. Some versions summarize groups of connected items to reveal patterns across many documents.'],
      ['Hierarchical retrieval', 'Searching material at different levels of detail. A search can start with chapter summaries, pick a chapter and then find a specific paragraph.'],
      ['Agentic RAG', 'A form of retrieval-augmented generation where an AI model decides when and what to look up as it works on an answer. Finding a recipe might lead it to check stock next.'],
      ['Entity', 'A distinct person, place or thing that a system can identify and connect to other things. A supplier, a product and a recipe are three examples.']
    ],
    quiz: ['You already have complete, current product and recipe tables. What is the best first step for identifying affected dishes?', ['Ask for a plausible list from memory.', 'Build a new graph from recipe photos.', 'Join the tables on verified identifiers.'], 2, 'The relationship already exists in a precise form. Search can supply the explanations afterward.'],
    sources: [['Gao et al. · Hypothetical document embeddings', 'https://arxiv.org/abs/2212.10496'], ['Edge et al. · GraphRAG and global questions', 'https://arxiv.org/abs/2404.16130'], ['Anthropic · Retrieval in agent workflows', 'https://www.anthropic.com/research/building-effective-agents']]
  },
  {
    id: 'fresh-retrieval', track: 'retrieval', title: 'Keep evidence current and private',
    question: 'What are freshness and access control?',
    lead: 'When an AI assistant looks something up, freshness tells you how up to date the result is. Access control decides whether the person asking is allowed to see it. Both checks matter before the assistant writes a reply.',
    example: 'Two branches share document ID 7. Branch A backs up daily. Branch B backs up hourly. At noon, A changes to twice daily. An answer at 12:02 can be wrong in two ways. It may quote the old A policy, or it may reveal B’s policy.',
    steps: [
      ['Scope the request', 'Derive the organization and user from the signed-in session. Apply those permissions to every retrieval path. For a simple branch query, bind the branch and document ID as parameters. Check the current access rules before exposing any text to a model or outside reranker.'],
      ['Propagate edits safely', 'A changefeed emits revisions. Address each passage by organization, document, revision and position. Prepare all chunks of revision 8, then atomically switch the active revision from 7 to 8. Ignore a late repeat of 7. A deletion needs a durable record of its version so an old retry cannot resurrect it.'],
      ['Measure the searchable delay', 'If the source committed at 12:00 and search first served the new version at 12:03, the lag was 180 seconds. For a 60-second freshness target, detect the stale revision against the source and use a current lookup or clearly decline the time-sensitive part. Permission revocations need immediate enforcement.'],
      ['Test a replay', 'Fetch document 7 as A and B, then revoke A’s access and repeat the exact same query. Check the response, citations and cache hits. Replay the older update after a delete. The test passes only if deleted and disallowed passages stay absent.']
    ],
    bridge: 'The same lessons from Redis Connect and Debezium apply to a vector index. Treat it as a derived view that can lag, replay and rebuild. A successful Kafka delivery says little about when the new embeddings became searchable.',
    pitfall: 'A cache keyed only by question can serve a correct answer to the wrong reader. Separate results by access scope, policy version and data revision. Recheck permissions at read time, and invalidate stale entries.',
    terms: [
      ['Tenant', 'A customer or organization with its own private area in a shared service. Two stores can each have a document numbered 7 and see only their own copy.'],
      ['ACL', 'An access control list says which people or groups can do what with a particular item. Staff might be allowed to read a policy while only managers can change it.'],
      ['Metadata filter', 'A rule that narrows a search using details stored alongside the text. A store filter can limit results to policies for branch A.'],
      ['CDC', 'Change data capture records additions, edits and deletions in a database so other systems can update their copies.'],
      ['At-least-once delivery', 'A promise to deliver each message one or more times. If a receipt arrives twice, the app needs a way to recognize the repeat.'],
      ['Idempotent consumer', 'A program that can receive the same message repeatedly and still produce the same effect as receiving it once. Two copies of one sale reduce stock just once.'],
      ['Tombstone', 'A record that says an item was deleted. Keeping the deletion’s version number lets a system reject an older update that arrives late.'],
      ['Index lag', 'How long it takes a change to show up in search. An edit saved at noon and first found at 12:03 has a three-minute lag.'],
      ['Cache invalidation', 'Marking a saved result as unusable or removing it, for example when a price changes or someone loses access.'],
      ['Backfill', 'Loading older records into a new or repaired system. When a store adds recipe search, it needs to include the recipes already on file.'],
      ['Freshness', 'How up to date the information is. A store’s count from a minute ago may be more useful than yesterday’s count.'],
      ['Access control', 'The rules and checks that decide who can see or change information. A branch manager might be able to open only their own store’s records.'],
      ['Cache', 'A place to keep data or the result of earlier work so the next request can reuse it quickly.'],
      ['Changefeed', 'A stream of messages about changes to data. When a manager edits a policy, the search service can receive a message telling it which page changed.'],
      ['System of record (SOR)', 'The place trusted to settle a particular fact. A search result may show an old address. The customer profile service owns the current one.'],
      ['Online transaction processing (OLTP)', 'Handling many short requests, such as saving an order or checking one receipt, while people use the app.'],
      ['Online analytical processing (OLAP)', 'Exploring many records together to answer questions such as which stores grew fastest last year.'],
      ['Write-ahead log (WAL)', 'A record of changes that a database writes before flushing the changed data pages to disk. PostgreSQL can use it to recover and to feed a change stream.'],
      ['Replication lag', 'The gap between a change at the source and its appearance in a copy. A receipt may be available while a sales report still excludes that order.'],
      ['Primary key', 'One column or a set of columns that uniquely identifies each row. For example, two orders cannot share the same primary key.'],
      ['Write skew', 'Two transactions each read the same state and make changes to different rows. Together they can break a rule, such as keeping one reviewer on duty.']
    ],
    quiz: ['After revision 9 deletes a page, a delayed copy of revision 8 arrives. What should the consumer do?', ['Keep the deletion marker and reject the older write.', 'Restore revision 8 because it arrived last.', 'Keep both versions searchable until tomorrow.'], 0, 'In this versioned design the deletion is newer. Arrival time alone cannot establish which state should win.'],
    sources: [['Cockroach Labs · Changefeed delivery guarantees', 'https://www.cockroachlabs.com/docs/stable/changefeed-messages'], ['Microsoft · Document-level access control', 'https://learn.microsoft.com/en-us/azure/search/search-document-level-access-overview']]
  }
);
