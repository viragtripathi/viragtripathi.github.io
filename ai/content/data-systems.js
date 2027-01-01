// Each question stands alone, so a practice round can shuffle the order.
window.dataSystems = [
  {
    id: 'load-data', group: 'systems', title: 'Choose a loading method',
    question: 'How would you load a large dataset while new records keep arriving?',
    answer: 'Ask how much data there is, how fresh it must be and whether writes can pause. Use a bulk loader for history, a stream of committed changes for continuous updates and short transactions for individual requests that need immediate confirmation.',
    example: 'For 20 million old orders, bulk load a consistent snapshot into staging with PostgreSQL COPY. Capture changes from the matching log position, replay them and compare counts and totals at the same point in time.',
    pitfall: 'A copy followed by starting a stream can miss every write made during the copy. Coordinate the snapshot and log position before starting.',
    follow: 'What if the import fails on the last file?',
    deeper: 'Keep a manifest of file checksums and mark each batch complete in the same transaction as its writes. Retry incomplete batches safely using stable row keys, then refresh planner statistics with ANALYZE.',
    source: ['PostgreSQL · Populating a database', 'https://www.postgresql.org/docs/current/populate.html']
  },
  {
    id: 'oltp-olap', group: 'systems', title: 'Transactions and analytics',
    question: 'How do OLTP and OLAP differ, and what would each query look like in SQL?',
    answer: 'Online transaction processing (OLTP) serves many short operations such as reading or placing one order. Online analytical processing (OLAP) scans and combines many records to explain trends. The first cares about response time under concurrency, the second about processing a lot of data efficiently.',
    example: 'A shopper asks an assistant where order 42 is. A regional manager asks how much paid revenue each region generated last quarter. The same orders feed both answers.',
    code: `-- One customer request
SELECT status FROM orders
WHERE customer_id = 7 AND order_id = 42;

-- A full quarter of paid orders
SELECT region, SUM(amount) AS paid_revenue
FROM orders
WHERE paid_at >= DATE '2025-01-01'
  AND paid_at <  DATE '2025-04-01'
GROUP BY region;`,
    pitfall: 'A read can be transactional. Workload shape, freshness and latency matter more than whether the query starts with SELECT.',
    follow: 'When can they share a database?',
    deeper: 'Measure checkout latency with the report running. If a scan consumes scarce disk or CPU, isolate it on a read replica or warehouse and agree on how stale the result can be.',
    source: ['AWS · OLAP and OLTP', 'https://aws.amazon.com/compare/the-difference-between-olap-and-oltp/']
  },
  {
    id: 'system-of-record', group: 'systems', title: 'System of record',
    question: 'What makes a system the system of record (SOR)?',
    answer: 'It owns the authoritative version of a particular fact. Name the fact, the system allowed to change it and the rule for settling a disagreement between copies.',
    example: 'The order service owns shipment status. The payments ledger owns the refund amount. A support assistant can show both, but its chat history cannot establish that a refund cleared.',
    pitfall: 'The most recently updated cache entry can still contain an older version of the source record.',
    follow: 'The payment service is down. What should the assistant say?',
    deeper: 'Say that the refund status could not be verified and offer a retry. If policy permits showing a cached result, label when it was last confirmed and avoid initiating a second refund.',
    source: ['IBM · System of record', 'https://www.ibm.com/think/topics/system-of-record']
  },
  {
    id: 'soa', group: 'systems', title: 'Two meanings of SOA',
    question: 'What does SOA mean in a discussion about moving data out of a system of record?',
    answer: 'Clarify the acronym. In a reporting discussion, the speaker may mean a system of analytics, a destination for combining and querying historical data. In software design, SOA commonly means service-oriented architecture, where capabilities are exposed through reusable service interfaces.',
    example: 'A warehouse joins shipments and purchases to measure late deliveries by region. A shipping service exposes a tracking operation that both the app and an AI assistant can call.',
    pitfall: 'An interface for checking a shipment and a table for measuring delivery trends have different freshness, access and load requirements.',
    follow: 'How would you resolve the ambiguity in an interview?',
    deeper: 'Ask whether the consumer needs to act on one current record or analyze many past records. Then draw either a service call or a pipeline into a warehouse.',
    source: ['IBM · Service-oriented architecture', 'https://www.ibm.com/think/topics/soa']
  },
  {
    id: 'acid', group: 'systems', title: 'ACID in one transaction',
    question: 'What do the four ACID guarantees mean for a transfer?',
    answer: 'Atomicity commits all changes together or none. Consistency preserves the rules enforced by constraints and correct application logic. Isolation defines what concurrent transactions can observe, and durability protects acknowledged commits against the failures covered by the storage configuration.',
    example: 'Move $10 between accounts holding $60 and $40. Both end at $50, the total stays $100, a concurrent reader must not see an uncommitted debit, and the committed transfer should survive a process restart.',
    pitfall: 'A database can commit a perfectly atomic transfer to the wrong recipient if the application allowed that account number.',
    follow: 'What if the service loses the connection just as it commits?',
    deeper: 'The outcome is uncertain. Give the transfer a unique request ID, persist it with the balance changes and look up the recorded result before retrying with the same ID.',
    source: ['IBM · Transaction properties', 'https://www.ibm.com/docs/en/txseries/10.1.0?topic=processing-properties-transactions']
  },
  {
    id: 'cap', group: 'systems', title: 'A network partition',
    question: 'What choice does the CAP theorem force when two replicas lose contact?',
    answer: 'During a network partition, a replicated service cannot guarantee both linearizability and availability. Linearizability makes each operation appear to take effect at one instant between request and response. Availability requires every request to a working node to eventually complete successfully.',
    example: 'Two regions lose contact. The east region confirms that the last ticket sold. A later read in the west cannot know that. It can wait for coordination or return potentially stale inventory.',
    pitfall: '“Pick any two” hides when the trade-off arises. CAP consistency concerns the order of operations, while ACID consistency concerns valid data.',
    follow: 'Would you treat browsing and checkout the same way?',
    deeper: 'Allow a labeled estimate for browsing. Require an authoritative reservation before confirming checkout. If that operation cannot coordinate, return a retryable error and count it as unavailable.',
    source: ['Gilbert and Lynch · Perspectives on the CAP theorem', 'https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer2.pdf']
  },
  {
    id: 'serializable', group: 'systems', title: 'Serializable transactions',
    question: 'What does serializable isolation guarantee if transactions run concurrently?',
    answer: 'Committed transactions must have the same observable effect as some ordering in which they ran one at a time. The database can execute work in parallel, then block or abort a transaction if it cannot preserve that guarantee.',
    example: 'Two workers each count four bookings in a room that holds five. Both try to insert a different fifth booking. If each check and insert runs in a single serializable transaction, both cannot commit based on the count of four.',
    pitfall: 'A capacity check outside the transaction leaves a race. Serializability also does not by itself require real-time ordering, which strict serializability adds.',
    follow: 'How should a PostgreSQL client handle SQLSTATE 40001?',
    deeper: 'Roll back and retry the whole transaction with fresh reads, a retry limit and backoff. On the next attempt the room may be full. Defer external effects, such as confirmation emails, until commit and deduplicate delivery.',
    source: ['PostgreSQL · Serialization failures', 'https://www.postgresql.org/docs/current/mvcc-serialization-failure-handling.html']
  },
  {
    id: 'isolation-levels', group: 'systems', title: 'Snapshots and write skew',
    question: 'How do Read Committed, snapshot isolation (SI) and Serializable differ?',
    answer: 'In PostgreSQL, an ordinary Read Committed query sees a snapshot taken at the start of that statement. Repeatable Read implements snapshot isolation, so later reads share a stable view plus the transaction’s own writes. Serializable also rules out outcomes that no serial execution could produce.',
    example: 'At least one reviewer must stay on duty. Two reviewers each see two people on duty and each updates only their own row to leave. Under snapshot isolation both can commit, leaving nobody on duty. This is write skew.',
    pitfall: 'Detecting writes to the same row misses this case. The two updates target different rows, yet together they break a rule.',
    follow: 'How would you enforce the rule?',
    deeper: 'Run every check and update under Serializable and retry conflicts. Another design uses a shared roster row that every writer locks before checking the count in a fresh Read Committed statement.',
    source: ['PostgreSQL · Transaction isolation', 'https://www.postgresql.org/docs/current/transaction-iso.html']
  },
  {
    id: 'distributed-sql', group: 'systems', title: 'Distributed SQL',
    question: 'How can a SQL database spread work over many machines and still commit a transaction?',
    answer: 'A distributed SQL database presents one logical database while splitting data across nodes. In systems such as CockroachDB, each key range has replicas that agree on writes by consensus. Transactions touching several ranges also need coordination so they commit together.',
    example: 'An order row and its inventory row may be on different ranges. With three voting replicas per range, two votes form a majority for that range. Completing checkout requires every participating range to make progress.',
    pitfall: 'Adding regions can raise write latency if a commit needs distant votes. More nodes will not spread writes to one highly contended row.',
    follow: 'How would you evaluate CockroachDB or Spanner for a global service?',
    deeper: 'Map which rows are accessed together, where users live and what outages the service must survive. Measure local reads, cross-region commits and failover with representative transactions and realistic data placement.',
    source: ['CockroachDB · Architecture overview', 'https://www.cockroachlabs.com/docs/stable/architecture/overview']
  },
  {
    id: 'shared-storage', group: 'systems', title: 'What the nodes share',
    question: 'What changes between shared-nothing, shared-disk and shared-everything designs?',
    answer: 'In shared-nothing systems each node owns its memory and storage and exchanges data over a network. Shared-disk nodes have private memory but reach the same storage. In a shared-everything design, processors can access common memory and storage.',
    example: 'If orders are split by region, independent workers can each calculate a local subtotal and send one number to a coordinator. Joining those orders by customer may require shuffling rows across machines.',
    pitfall: 'Independent disks do not guarantee survival of a node failure. You still need replicas or a recovery plan. Shared storage also needs coordination between writers.',
    follow: 'Where does a cloud warehouse with separate compute and object storage fit?',
    deeper: 'Describe each layer separately. Compute workers may use private memory and local caches while reading the same durable objects. Test shuffle traffic, storage bandwidth and what happens when a worker disappears.',
    source: ['IBM Redbooks · Parallel database architectures, p. 21', 'https://www.redbooks.ibm.com/redbooks/pdfs/sg246437.pdf#page=43']
  },
  {
    id: 'cdc-pipeline', group: 'systems', title: 'From records to reports',
    question: 'How do you move data from a system of record into analytics without losing updates?',
    answer: 'First agree on acceptable delay, data ownership and which fields may leave the source. Pair a consistent snapshot with a change log position. Use change data capture (CDC) to apply later inserts, updates and deletes, saving progress only after the destination writes are durable.',
    example: 'An order arrives as paid at version 7, then refunded at version 8. Apply a change only if its version is newer for that order. A replay of version 7 cannot turn it back into a paid order.',
    pitfall: 'A wall-clock timestamp can tie or arrive out of order. Use a trustworthy source sequence per key and retain a delete marker long enough to reject stale replays.',
    follow: 'How do you prove the data is ready for a dashboard or AI search index?',
    deeper: 'Compare key counts and business totals at a common source position, track lag and test replay, schema changes and deletes. Check that a deleted document disappears from search as well as the warehouse.',
    source: ['Debezium · PostgreSQL snapshots and streaming', 'https://debezium.io/documentation/reference/stable/connectors/postgresql.html']
  },
  {
    id: 'etl-elt', group: 'systems', title: 'ETL, ELT and warehousing',
    question: 'How does a data warehouse fit into ETL and ELT?',
    answer: 'A data warehouse stores integrated history for analysis. Extract, transform, load (ETL) cleans and reshapes records before they land in the destination. Extract, load, transform (ELT) puts permitted inputs into a restricted landing area and uses the warehouse to transform them.',
    example: 'Remove private notes before uploading orders. In BigQuery, standardize currency, join product categories and publish one row per order line. A separate daily summary can serve dashboards.',
    pitfall: 'Define what one row represents before summing. Joining a $60 order to three items and summing the order total would report $180.',
    follow: 'What happens if a correction arrives three days late?',
    deeper: 'Recompute the affected business dates from the corrected records and replace those summaries. Test that rerunning the same input produces the same totals and report when each partition last refreshed.',
    source: ['Google Cloud · ETL and ELT', 'https://cloud.google.com/learn/what-is-etl']
  },
  {
    id: 'business-intelligence', group: 'systems', title: 'Business intelligence',
    question: 'What does business intelligence (BI) add after data reaches a warehouse?',
    answer: 'BI helps people make decisions through metrics, reports and dashboards. Start by agreeing on what each metric means and who can see it. Tools such as Looker, Tableau and Power BI can present the results and let people explore what changed.',
    example: 'An AI support dashboard shows 80 resolved cases out of 100 eligible cases. If 10 of those 80 reopen within the agreed seven days, the final resolution rate is 70%. Label recent cases whose seven-day window is still open.',
    pitfall: 'A chart can look precise even if two teams count different populations or use different time zones.',
    follow: 'How do you keep a dashboard and a chat assistant from giving different figures?',
    deeper: 'Have both query the same governed metric definition with the same access rules and filters. Show the date range, denominator and refresh time, then compare answers against known cases.',
    source: ['Looker · Modeling shared metrics with LookML', 'https://docs.cloud.google.com/looker/docs/what-is-lookml']
  },
  {
    id: 'join-algorithms', group: 'systems', title: 'Three ways to execute a join',
    question: 'When would a planner choose a nested loop, hash join or merge join?',
    answer: 'A nested loop probes the inner input once per outer row, often cheap for a few indexed lookups. A hash join builds a lookup table on one input and probes it for equal keys, but may spill to disk. A merge join walks two ordered inputs together, so the cost of sorting matters.',
    example: 'For five shoppers, probe an index on orders.customer_id five times. For every order this year, hashing a small customer table may win. If both inputs arrive sorted by customer ID, a merge join can avoid extra sorts.',
    code: `EXPLAIN (ANALYZE, BUFFERS)
SELECT c.id, o.order_id
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id
WHERE c.id IN (7, 11, 23, 41, 52);`,
    pitfall: 'INNER and LEFT JOIN describe which rows to return. Nested loop, hash and merge describe how the engine finds them. EXPLAIN ANALYZE actually runs the query.',
    follow: 'Why would a nested loop suddenly become slow?',
    deeper: 'Compare estimated and actual outer rows and inspect the inner loop count. A plan expecting five probes may issue 50,000. Check filter selectivity, statistics and the inner index before forcing a plan.',
    source: ['PostgreSQL · Reading execution plans', 'https://www.postgresql.org/docs/current/using-explain.html']
  },
  {
    id: 'keys-and-lookups', group: 'systems', title: 'Keys, joins and lookups',
    question: 'What do primary and foreign keys enforce? Do they dictate joins or disk order?',
    answer: 'A primary key (PK) uniquely identifies each row and cannot contain nulls. A foreign key (FK) can ensure that each order refers to a real customer. Joins work without a declared FK, and a PostgreSQL primary key index does not keep table rows physically sorted.',
    example: 'For a customer’s latest five orders, an index starting with customer_id can locate that customer and then read the newest rows first. The order ID breaks ties between identical times.',
    code: `CREATE TABLE customers (id bigint PRIMARY KEY);
CREATE TABLE orders (
  order_id bigint PRIMARY KEY,
  customer_id bigint NOT NULL REFERENCES customers(id),
  placed_at timestamptz NOT NULL
);
CREATE INDEX orders_recent
  ON orders (customer_id, placed_at DESC, order_id DESC);

SELECT order_id, placed_at FROM orders
WHERE customer_id = 7
ORDER BY placed_at DESC, order_id DESC
LIMIT 5;`,
    pitfall: 'PostgreSQL creates a unique index for the primary key. Declaring a foreign key does not automatically index the referencing column. Only ORDER BY guarantees result order.',
    follow: 'Is an index lookup always the best plan?',
    deeper: 'A scan may cost less on a tiny table or when most rows qualify. Compare execution plans and buffer reads on a representative dataset, and weigh read savings against extra work on every write.',
    source: ['PostgreSQL · Primary keys and foreign keys', 'https://www.postgresql.org/docs/current/ddl-constraints.html']
  },
  {
    id: 'distributed-keys', group: 'systems', title: 'Keys that spread writes',
    question: 'What can go wrong with auto-increment IDs in a distributed database?',
    answer: 'Separate ID allocation from data placement. A shared sequence may require coordination. In a database partitioned by sorted key ranges, increasing leading keys also direct new writes to the same range, creating a hotspot.',
    example: 'Orders numbered 9001, 9002 and 9003 all land at the growing end of an index. A random UUIDv4 spreads inserts across an already split key space, at the cost of wider keys and weaker locality for range reads.',
    pitfall: 'Time-ordered identifiers can still concentrate writes. PostgreSQL sequences can skip values after rollback, so a gap alone cannot establish that a record was lost.',
    follow: 'What if customers need time-ordered reads too?',
    deeper: 'Consider putting a well-distributed customer key before the timestamp. If a single customer dominates, add a shard prefix and merge the ordered results from several shards. Inspect secondary indexes for the same hotspot.',
    source: ['Spanner · Schema design and hotspots', 'https://docs.cloud.google.com/spanner/docs/schema-design']
  },
  {
    id: 'containers', group: 'systems', title: 'Containers in production',
    question: 'What is a container, and how would you describe deploying one?',
    answer: 'An image packages an application and its runtime dependencies. A container runs that image as isolated processes, typically sharing a host kernel. In an interview, explain a service you actually deployed, what ran outside it and how you knew it was healthy.',
    example: 'Package a retrieval API in a versioned image. Supply credentials at runtime, keep documents in durable storage and send traffic only after the API has loaded its search index. Start with a small share of requests and compare errors and latency.',
    pitfall: 'An image alone does not provide persistence, scaling or failover. A replacement container can start with an empty writable layer.',
    follow: 'Why can a slow model load cause a restart loop?',
    deeper: 'An early liveness check can restart a healthy process while it is warming up. In Kubernetes, a startup probe gives it time to initialize, readiness controls traffic and liveness detects a process that needs restarting.',
    source: ['Docker · What is a container?', 'https://docs.docker.com/learn/content/what-is-a-container/']
  },
  {
    id: 'system-tools', group: 'systems', title: 'Diagnose a slow service',
    question: 'A database-backed assistant slows down. Which system tools would you use and why?',
    answer: 'First use a request trace to separate the wait for a connection, database execution and model generation. On a Linux host, check CPU by process with top, runnable tasks and swapping with vmstat, storage latency with iostat and socket queues with ss.',
    example: 'A two-second response spends 1.6 seconds waiting for a connection and 40 ms running SQL. Inspect pool occupancy and long transactions before tuning the query. Compare the same metrics after the fix.',
    code: `# Linux host diagnostics
top -b -n 1
vmstat 1 5
iostat -xz 1 5
ss -s
ss -tn`,
    pitfall: 'One busy chart is a clue. Compare a time window against a healthy baseline and check container limits. On a managed database, use provider metrics and database wait statistics when host access is unavailable.',
    follow: 'What if the machine looks idle but requests still queue?',
    deeper: 'Look at pool waiters, blocked sessions and downstream timeouts. PostgreSQL exposes wait events through pg_stat_activity. For an authorized test process, a short strace can localize a blocking call, but adds overhead and may expose data.',
    source: ['PostgreSQL · Monitoring database activity', 'https://www.postgresql.org/docs/current/monitoring.html']
  }
];
