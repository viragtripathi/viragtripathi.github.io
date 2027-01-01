// PostgreSQL answers. Each runnable example gets a fresh database and tiny, synthetic inputs.
// Where the browser engine differs, sqlite holds the equivalent single query for that dataset.
window.dataSql = [
  {
    id: 'combine-rows', group: 'sql', title: 'Stack rows or match keys',
    question: 'A has IDs 1–4 and B has IDs 3–6. How do UNION, UNION ALL, INNER JOIN and FULL OUTER JOIN differ? Show every ID on both sides.',
    answer: 'UNION ALL stacks compatible rows and keeps every copy. UNION removes identical result rows. A join pairs rows using a condition. An inner join keeps matching pairs. A full outer join also keeps unmatched rows, filling in the missing side with NULL.',
    example: 'Stacking yields eight rows or six after deduplication. Joining on ID produces two matches. The full join adds four unpaired IDs for a total of six rows with two columns.',
    pitfall: 'UNION compares the entire selected row. Selecting a source label as well as the ID can stop a duplicate ID from collapsing.',
    follow: 'What if ID 3 appears twice in A and three times in B?',
    deeper: 'An equality join emits six pairings for that ID alone. UNION ALL gives five copies of the ID. UNION on the ID alone gives one.',
    code: `SELECT a.id AS left_id, b.id AS right_id
FROM a FULL OUTER JOIN b ON a.id = b.id
ORDER BY COALESCE(a.id, b.id);`,
    extraCode: `SELECT id FROM a UNION ALL SELECT id FROM b ORDER BY id;
SELECT id FROM a UNION SELECT id FROM b ORDER BY id;
SELECT a.id FROM a JOIN b ON a.id = b.id ORDER BY a.id;`,
    source: ['PostgreSQL · Combining queries', 'https://www.postgresql.org/docs/current/queries-union.html'],
    setup: `CREATE TABLE a (id INTEGER);
CREATE TABLE b (id INTEGER);
INSERT INTO a VALUES (1),(2),(3),(4);
INSERT INTO b VALUES (3),(4),(5),(6);`,
    columns: ['left_id','right_id'], rows: [[1,null],[2,null],[3,3],[4,4],[null,5],[null,6]]
  },
  {
    id: 'missing-pairs', group: 'sql', title: 'Find missing pairs',
    question: 'Which rows in A have no matching (abc_id, val) in B? Treat two missing values for the same ID as a match.',
    answer: 'Use NOT EXISTS and compare both fields inside the subquery. Here each ID is required. IS NOT DISTINCT FROM treats two NULL values as equal for the optional value.',
    example: 'Blue belongs to ID 2 in B. That does nothing for ID 1, so (1, blue) survives. The two NULL values for ID 2 match and disappear.',
    pitfall: 'A single NULL in a NOT IN list can make a nonmatching comparison unknown. A WHERE clause drops unknown results.',
    follow: 'What changes if missing values should never match?',
    deeper: 'Replace the null-safe comparison with b.val = a.val. Each A row with NULL then survives. Decide separately whether repeated A rows should be kept or reported once.',
    code: `SELECT a.abc_id, a.val
FROM a
WHERE NOT EXISTS (
  SELECT 1 FROM b
  WHERE b.abc_id = a.abc_id
    AND b.val IS NOT DISTINCT FROM a.val
)
ORDER BY a.abc_id, a.val NULLS LAST;`,
    source: ['PostgreSQL · Subquery expressions', 'https://www.postgresql.org/docs/current/functions-subquery.html'],
    setup: `CREATE TABLE a (abc_id INTEGER NOT NULL, val TEXT);
CREATE TABLE b (abc_id INTEGER NOT NULL, val TEXT);
INSERT INTO a VALUES (1,'red'),(1,'blue'),(2,NULL),(3,'green');
INSERT INTO b VALUES (1,'red'),(1,NULL),(2,'blue'),(2,NULL);`,
    columns: ['abc_id','val'], rows: [[1,'blue'],[3,'green']]
  },
  {
    id: 'country-counts', group: 'sql', title: 'Count customers by country',
    question: 'Each row in customers represents one customer. Count customers per country, largest group first. Keep customers with an unknown country.',
    answer: 'Group by country and count all rows. Break ties by country so the output is predictable. A NULL country forms its own group.',
    example: 'Two customers live in Canada. India, Japan and the unknown group each have one. COUNT(country) would report zero for the unknown group.',
    pitfall: 'Joining orders first could count a frequent buyer many times. State whether a row represents a customer or an order before aggregating.',
    follow: 'How would you include countries with no customers?',
    deeper: 'Start with a list of countries, left join customers, then count a non-null customer ID. COUNT(*) would count the empty placeholder row. Handle unknown countries separately.',
    code: `SELECT country, COUNT(*) AS customer_count
FROM customers
GROUP BY country
ORDER BY customer_count DESC, country NULLS LAST;`,
    source: ['PostgreSQL · Aggregate functions', 'https://www.postgresql.org/docs/current/functions-aggregate.html'],
    setup: `CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, country TEXT);
INSERT INTO customers VALUES
  (1,'Canada'),(2,'Japan'),(3,NULL),(4,'Canada'),(5,'India');`,
    columns: ['country','customer_count'], rows: [['Canada',2],['India',1],['Japan',1],[null,1]]
  },
  {
    id: 'duplicate-keys', group: 'sql', title: 'Detect duplicate users',
    question: 'Which (username, email) pairs occur more than once? Return each duplicated pair and its count.',
    answer: 'Group by both columns to define the business key. HAVING filters the groups after counting. WHERE filters individual input rows before grouping.',
    example: 'Two rows have the same name and email. A third row has the same name but a different email, so it forms a separate group.',
    pitfall: 'If you group by a unique row ID as well, each group has one record. Decide how to treat capitalization, whitespace and missing emails before enforcing uniqueness.',
    follow: 'How would you show the extra rows themselves?',
    deeper: 'Number the rows within each pair, using a stable tie-breaker. Keep positions above one. Ordering by the name alone leaves every row in that group tied.',
    code: `SELECT username, email, COUNT(*) AS copies
FROM users
GROUP BY username, email
HAVING COUNT(*) > 1
ORDER BY copies DESC, username, email;`,
    extraCode: `WITH ranked AS (
  SELECT id, username, email,
         ROW_NUMBER() OVER (
           PARTITION BY username, email ORDER BY id
         ) AS position_in_pair
  FROM users
)
SELECT * FROM ranked
WHERE position_in_pair > 1 ORDER BY id;`,
    source: ['PostgreSQL · Grouping and HAVING', 'https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-GROUP'],
    setup: `CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, email TEXT);
INSERT INTO users VALUES
  (1,'ada','a@example.org'),(2,'ada','a@example.org'),
  (3,'ada','b@example.org'),(4,'kai','a@example.org');`,
    columns: ['username','email','copies'], rows: [['ada','a@example.org',2]]
  },
  {
    id: 'category-tree', group: 'sql', title: 'Follow a product hierarchy',
    question: 'A category stores its parent ID. Show every path under Electronics in up to four columns, keeping short branches.',
    answer: 'Give the same table a different alias for each level. Join a child’s parent to the current category ID. LEFT JOIN keeps a branch even when the next level is missing.',
    example: 'Electronics → Portable → MP3 players → Flash fills four columns. Electronics → TVs → LCD ends at level three, leaving the last cell empty.',
    pitfall: 'Every extra level needs another join. A fifth level would be invisible here. A filter on the child in WHERE can also discard short branches.',
    follow: 'How do you handle a catalog whose depth changes?',
    deeper: 'Use a recursive common table expression. Start at the root and expand children until none remain. Return one row per node with a depth and path. Guard against cycles when the input can contain them.',
    code: `SELECT a.name AS root, b.name AS family,
       c.name AS product, d.name AS variant
FROM category a
LEFT JOIN category b ON b.parent = a.category_id
LEFT JOIN category c ON c.parent = b.category_id
LEFT JOIN category d ON d.parent = c.category_id
WHERE a.category_id = 1
ORDER BY b.category_id, c.category_id, d.category_id;`,
    source: ['PostgreSQL · Joins and table aliases', 'https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN'],
    setup: `CREATE TABLE category (
  category_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  parent INTEGER REFERENCES category(category_id)
);
INSERT INTO category VALUES
  (1,'Electronics',NULL),(2,'TVs',1),(3,'Tube',2),
  (4,'LCD',2),(5,'Plasma',2),(6,'Portable',1),
  (7,'MP3 players',6),(8,'Flash',7),
  (9,'CD players',6),(10,'Radios',6);`,
    columns: ['root','family','product','variant'],
    rows: [
      ['Electronics','TVs','Tube',null],['Electronics','TVs','LCD',null],
      ['Electronics','TVs','Plasma',null],['Electronics','Portable','MP3 players','Flash'],
      ['Electronics','Portable','CD players',null],['Electronics','Portable','Radios',null]
    ]
  },
  {
    id: 'group-or-window', group: 'sql', title: 'Keep detail with a window',
    question: 'Show headcount in departments 20 and 30 beside each employee. How does the result differ from GROUP BY?',
    answer: 'COUNT(*) OVER (PARTITION BY deptno) counts each department while preserving its employees. GROUP BY deptno produces one row per department instead.',
    example: 'Five people work in department 20 and six in 30. The window query returns eleven rows. The grouped query returns two.',
    pitfall: 'Putting ORDER BY inside this window can turn headcount into a running count. Sort the final result outside the window.',
    follow: 'What if you want just one employee and still need the full headcount?',
    deeper: 'Compute the window over the team in a subquery, then filter by employee in the outer query. A filter before the window would hide the coworkers.',
    code: `SELECT empno, deptno,
       COUNT(*) OVER (PARTITION BY deptno) AS headcount
FROM emp
WHERE deptno IN (20, 30)
ORDER BY deptno, empno;`,
    extraCode: `SELECT deptno, COUNT(*) AS headcount
FROM emp
WHERE deptno IN (20, 30)
GROUP BY deptno
ORDER BY deptno;`,
    source: ['PostgreSQL · Window functions', 'https://www.postgresql.org/docs/current/tutorial-window.html'],
    setup: `CREATE TABLE emp (empno INTEGER PRIMARY KEY, deptno INTEGER);
INSERT INTO emp VALUES
  (1,20),(2,20),(3,20),(4,20),(5,20),
  (6,30),(7,30),(8,30),(9,30),(10,30),(11,30),(12,40);`,
    columns: ['empno','deptno','headcount'],
    rows: [[1,20,5],[2,20,5],[3,20,5],[4,20,5],[5,20,5],[6,30,6],[7,30,6],[8,30,6],[9,30,6],[10,30,6],[11,30,6]]
  },
  {
    id: 'top-orders', group: 'postgres', title: 'Top three orders per customer',
    question: 'Return up to three largest orders per customer. Ignore missing amounts and break ties by the smaller order ID.',
    answer: 'Rank orders separately for each customer with ROW_NUMBER. Sort by amount descending and use the unique order ID as the second key. Filter the positions in the outer query.',
    example: 'Customer 4 has orders for 90, 70, 50 and 50. The two 50s tie for third. Order 12 wins over 13, keeping the result to three rows.',
    pitfall: 'LIMIT 3 at the end caps the entire result. Leaving out the tie-breaker can give a different third order on the next run.',
    follow: 'What if all orders tied for third place must appear?',
    deeper: 'Use RANK ordered only by amount and keep ranks up to three. DENSE_RANK instead returns the top three distinct amounts. Both can return more than three rows.',
    code: `WITH ranked AS (
  SELECT customer_id, order_id, amount,
         ROW_NUMBER() OVER (
           PARTITION BY customer_id
           ORDER BY amount DESC, order_id
         ) AS pos
  FROM orders
  WHERE amount IS NOT NULL
)
SELECT customer_id, order_id, amount
FROM ranked
WHERE pos <= 3
ORDER BY customer_id, pos;`,
    source: ['PostgreSQL · Ranking functions', 'https://www.postgresql.org/docs/current/functions-window.html'],
    setup: `CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER, amount INTEGER);
INSERT INTO orders VALUES
  (10,4,70),(11,4,90),(12,4,50),(13,4,50),(14,5,40),(15,5,NULL);`,
    columns: ['customer_id','order_id','amount'], rows: [[4,11,90],[4,10,70],[4,12,50],[5,14,40]]
  },
  {
    id: 'missing-ids', group: 'postgres', title: 'Spot gaps in order IDs',
    question: 'Which integer IDs are missing between the smallest and largest observed order IDs?',
    answer: 'Generate all IDs in the closed interval and subtract the ones already present using EXCEPT. With an empty table there are no bounds, so return no rows.',
    example: 'For 1, 2, 3, 5 and 6 the only missing ID is 4. A rolled-back transaction can consume that number without creating an order.',
    pitfall: 'Generating every integer is expensive for sparse keys. A gap alone does not prove data loss. Sequence allocation can leave gaps by design.',
    follow: 'What if the two observed IDs are a billion apart?',
    deeper: 'Sort the IDs and compare each to its successor with LEAD. Return the start and end of each gap. Expand individual IDs only for a bounded range.',
    code: `SELECT generate_series(MIN(order_id), MAX(order_id)) AS missing_id
FROM orders
EXCEPT
SELECT order_id FROM orders
ORDER BY missing_id;`,
    sqlite: `WITH RECURSIVE span(id, last_id) AS (
  SELECT MIN(order_id), MAX(order_id) FROM orders
  HAVING COUNT(*) > 0
  UNION ALL
  SELECT id + 1, last_id FROM span WHERE id < last_id
)
SELECT id AS missing_id FROM span
EXCEPT
SELECT order_id FROM orders
ORDER BY missing_id;`,
    extraCode: `WITH pairs AS (
  SELECT order_id, LEAD(order_id) OVER (ORDER BY order_id) AS next_id
  FROM orders
)
SELECT order_id + 1 AS first_missing, next_id - 1 AS last_missing
FROM pairs WHERE next_id - order_id > 1 ORDER BY order_id;`,
    source: ['PostgreSQL · Generating a series', 'https://www.postgresql.org/docs/current/functions-srf.html'],
    setup: `CREATE TABLE orders (order_id INTEGER PRIMARY KEY);
INSERT INTO orders VALUES (1),(2),(3),(5),(6);`,
    columns: ['missing_id'], rows: [[4]]
  },
  {
    id: 'running-revenue', group: 'postgres', title: 'Running revenue by day',
    question: 'Several sales can share a date. For each day with sales, return one row showing daily revenue and the cumulative total.',
    answer: 'Sum the transactions per day first. Then use a window to add each day to the revenue from all earlier days. Specify the frame explicitly.',
    example: 'Two sales of 8 and 12 on January 1 give one daily row for 20. A sale of 5 on January 3 lifts the running total to 25.',
    pitfall: 'Applying a ROWS frame directly to the raw sales produces several rows per day. Their order within a day is undefined without another sort key.',
    follow: 'How would you show January 2 even though it had no sales?',
    deeper: 'Generate a calendar over the reporting interval. Left join the daily sums and replace missing amounts with zero before the running sum. January 2 then carries forward 20.',
    code: `WITH daily AS (
  SELECT sale_date, SUM(amount) AS revenue
  FROM sales GROUP BY sale_date
)
SELECT sale_date, revenue,
       SUM(revenue) OVER (
         ORDER BY sale_date
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_total
FROM daily
ORDER BY sale_date;`,
    source: ['PostgreSQL · Window frames', 'https://www.postgresql.org/docs/current/functions-window.html'],
    setup: `CREATE TABLE sales (sale_date DATE NOT NULL, amount INTEGER NOT NULL);
INSERT INTO sales VALUES ('2024-01-01',8),('2024-01-01',12),('2024-01-03',5);`,
    columns: ['sale_date','revenue','running_total'], rows: [['2024-01-01',20,20],['2024-01-03',5,25]]
  },
  {
    id: 'login-streaks', group: 'postgres', title: 'Find a three-day login streak',
    question: 'Which users logged in on at least three consecutive calendar days? Return each qualifying user once.',
    answer: 'Keep one row per user per day. Subtract each day’s position from its date. The difference stays constant across consecutive days, giving each streak a group key.',
    example: 'User 7 logged in twice on day 1, then on days 2 and 3. That is a three-day streak. User 8 logged in on days 1, 2 and 4 and falls short.',
    pitfall: 'Three events can all occur on the same date. For timestamps, convert to the agreed reporting time zone before extracting and deduplicating dates.',
    follow: 'Why use DISTINCT again in the outer query?',
    deeper: 'One user can have multiple qualifying streaks. For a streak report instead, include the group key, MIN(login_date), MAX(login_date) and COUNT(*) for each streak.',
    code: `WITH days AS (
  SELECT DISTINCT user_id, login_date FROM logins
), streaks AS (
  SELECT user_id, login_date,
         login_date - (ROW_NUMBER() OVER (
           PARTITION BY user_id ORDER BY login_date
         ))::int AS anchor
  FROM days
)
SELECT DISTINCT user_id FROM streaks
GROUP BY user_id, anchor
HAVING COUNT(*) >= 3
ORDER BY user_id;`,
    sqlite: `WITH days AS (
  SELECT DISTINCT user_id, login_date FROM logins
), streaks AS (
  SELECT user_id, login_date,
         julianday(login_date) - ROW_NUMBER() OVER (
           PARTITION BY user_id ORDER BY login_date
         ) AS anchor
  FROM days
)
SELECT DISTINCT user_id FROM streaks
GROUP BY user_id, anchor
HAVING COUNT(*) >= 3
ORDER BY user_id;`,
    source: ['PostgreSQL · Date arithmetic', 'https://www.postgresql.org/docs/current/functions-datetime.html'],
    setup: `CREATE TABLE logins (user_id INTEGER NOT NULL, login_date DATE NOT NULL);
INSERT INTO logins VALUES
  (7,'2024-03-01'),(7,'2024-03-01'),(7,'2024-03-02'),(7,'2024-03-03'),
  (8,'2024-03-01'),(8,'2024-03-02'),(8,'2024-03-04');`,
    columns: ['user_id'], rows: [[7]]
  },
  {
    id: 'oldest-user', group: 'postgres', title: 'Keep the oldest account',
    question: 'How would you remove duplicate users by exact email, keeping the oldest account? Preview the candidate IDs first.',
    answer: 'Number accounts within each non-null email by creation time, then by ID. Preview every position above one. Review ownership and dependent records before any deletion. The PostgreSQL rehearsal rolls back.',
    example: 'IDs 5 and 6 share a creation date. ID 5 wins the tie and ID 6 is a candidate. Two unknown emails stay separate.',
    pitfall: 'An email can be shared. Confirm the business rule, back up, reconcile child records and coordinate writes so the reviewed set stays valid. A blind delete can cascade to customer data.',
    follow: 'How do you stop the duplicates from coming back?',
    deeper: 'After cleanup, enforce the agreed email key with a unique constraint. PostgreSQL allows multiple NULLs by default. If the key is normalized, apply the same normalization to the uniqueness rule and the preview.',
    code: `WITH ranked AS (
  SELECT id, email,
         ROW_NUMBER() OVER (
           PARTITION BY email ORDER BY created_at, id
         ) AS pos
  FROM users WHERE email IS NOT NULL
)
SELECT id, email FROM ranked
WHERE pos > 1 ORDER BY id;`,
    extraCode: `-- Rehearse on a disposable copy after reviewing references.
BEGIN;
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (
    PARTITION BY email ORDER BY created_at, id
  ) AS pos
  FROM users WHERE email IS NOT NULL
)
DELETE FROM users u USING ranked r
WHERE u.id = r.id AND r.pos > 1
RETURNING u.id, u.email;
ROLLBACK;`,
    source: ['PostgreSQL · DELETE and RETURNING', 'https://www.postgresql.org/docs/current/sql-delete.html'],
    setup: `CREATE TABLE users (id INTEGER PRIMARY KEY, email TEXT, created_at TIMESTAMP NOT NULL);
INSERT INTO users VALUES
  (5,'lee@example.org','2024-01-01'),(6,'lee@example.org','2024-01-01'),
  (7,NULL,'2024-01-01'),(8,NULL,'2024-01-02');`,
    columns: ['id','email'], rows: [[6,'lee@example.org']]
  },
  {
    id: 'customer-index', group: 'postgres', title: 'Index a customer’s order history',
    question: 'A frequent lookup filters on customer_id = 101 and order_date from January 1, 2024 onward. Which index would you test?',
    answer: 'Try a B-tree on (customer_id, order_date). The equality filter narrows the search to one customer, then the date range selects a stretch of that customer’s orders. Compare plans and buffer reads on representative data.',
    example: 'Order 2 belongs to customer 101 on January 1, so it qualifies. Order 1 is too early and order 3 belongs to someone else. The small sample checks the filter only.',
    pitfall: 'An index costs space and write time. If this customer owns most rows or the table is tiny, scanning may cost less.',
    follow: 'Would this be the first choice for a date-only dashboard?',
    deeper: 'A date-leading index is often a better starting point for that workload. Compare real selectivity and existing indexes before adding a second one.',
    code: `SELECT order_id, order_date
FROM orders
WHERE customer_id = 101
  AND order_date >= '2024-01-01'
ORDER BY order_date, order_id;`,
    extraCode: `CREATE INDEX orders_customer_date
ON orders (customer_id, order_date);

EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id, order_date FROM orders
WHERE customer_id = 101
  AND order_date >= '2024-01-01'
ORDER BY order_date, order_id;`,
    source: ['PostgreSQL · Multicolumn indexes', 'https://www.postgresql.org/docs/current/indexes-multicolumn.html'],
    setup: `CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER, order_date DATE);
INSERT INTO orders VALUES
  (1,101,'2023-12-31'),(2,101,'2024-01-01'),(3,102,'2024-01-02'),(4,101,'2024-02-01');`,
    columns: ['order_id','order_date'], rows: [[2,'2024-01-01'],[4,'2024-02-01']]
  },
  {
    id: 'json-purchases', group: 'postgres', title: 'Read purchase amounts from JSON',
    question: 'In events(id, data), data is a JSONB object. Which purchase events have a numeric amount strictly above 100?',
    answer: 'Extract the action as text. For the amount, check the JSON type before casting inside CASE. Accept decimals and exclude missing fields, strings and other JSON types.',
    example: 'A purchase for 100.50 qualifies. Exactly 100 fails the strict comparison. The text “199” fails the numeric type rule and a refund for 250 fails the action filter.',
    pitfall: 'A direct cast to integer can fail on decimals or malformed text. Separate WHERE conditions can run in a different order than you expect.',
    follow: 'What if the feed contains numeric strings too?',
    deeper: 'Agree on one representation at ingestion. Validate and convert accepted strings, record rejected values, and store money with explicit units and precision. The browser sample uses SQLite numbers for illustration.',
    code: `SELECT id FROM events
WHERE data ->> 'action' = 'purchase'
  AND CASE WHEN jsonb_typeof(data -> 'amount') = 'number'
           THEN (data ->> 'amount')::numeric
      END > 100
ORDER BY id;`,
    sqlite: `SELECT id FROM events
WHERE json_extract(data, '$.action') = 'purchase'
  AND json_type(data, '$.amount') IN ('integer', 'real')
  AND json_extract(data, '$.amount') > 100
ORDER BY id;`,
    source: ['PostgreSQL · JSON functions', 'https://www.postgresql.org/docs/current/functions-json.html'],
    setup: `CREATE TABLE events (id INTEGER PRIMARY KEY, data JSONB);
INSERT INTO events VALUES
  (1,'{"action":"purchase","amount":100.50}'),
  (2,'{"action":"purchase","amount":100}'),
  (3,'{"action":"purchase","amount":"199"}'),
  (4,'{"action":"refund","amount":250}'),
  (5,'{"action":"purchase"}');`,
    columns: ['id'], rows: [[1]]
  },
  {
    id: 'slow-statements', group: 'postgres', title: 'Decide which queries to tune',
    question: 'How do you find five slow query patterns in PostgreSQL? What does “slow” mean for your customer?',
    answer: 'For repeated latency, rank by mean execution time and show call counts. For overall database load, rank by total execution time. This example uses a ten-call minimum and restricts the scope to the current database.',
    example: 'A report runs ten times at 2,000 ms each. A lookup runs 10,000 times at 8 ms each. The report has the higher mean, but the lookup accumulates 80 seconds against the report’s 20.',
    pitfall: 'pg_stat_statements requires server configuration and the extension in the database. Its counters accumulate over time. Capture deltas for a specific interval. Access to other users’ query text requires appropriate privileges.',
    follow: 'Can the mean tell you the 95th percentile?',
    deeper: 'No. Use request traces or a latency histogram. Include queueing and network delay when diagnosing user-visible latency. For rare timeouts, also inspect low-call queries omitted here.',
    code: `SELECT queryid, calls, mean_exec_time, total_exec_time,
       LEFT(query, 120) AS sample
FROM pg_stat_statements
WHERE dbid = (
  SELECT oid FROM pg_database
  WHERE datname = current_database()
)
  AND calls >= 10
ORDER BY mean_exec_time DESC, queryid
LIMIT 5;`,
    source: ['PostgreSQL · pg_stat_statements', 'https://www.postgresql.org/docs/current/pgstatstatements.html']
  },
  {
    id: 'deadlocks', group: 'postgres', title: 'Prevent a transfer deadlock',
    question: 'Two transactions transfer money in opposite directions. One locks account 1 first and the other locks account 2 first. What can happen?',
    answer: 'A deadlock is possible if each transaction holds a row the other needs and both wait. PostgreSQL detects the cycle and aborts one transaction. Have both paths lock the accounts in ascending ID order before updating.',
    example: 'A locks 1, B locks 2, A waits for 2, then B waits for 1. If A acquires both rows first, B can simply wait. The sample rehearses the ordered lock pattern on two existing rows.',
    pitfall: 'Opposite order alone does not guarantee a deadlock. A real transfer must verify both accounts, sufficient funds and the final update counts. This rehearsal intentionally rolls back.',
    follow: 'What should the client do after SQLSTATE 40P01?',
    deeper: 'Roll back and retry the entire transaction with a bounded delay and jitter. Guard external side effects with an idempotency key. Investigate repeated deadlocks by comparing lock order across code paths.',
    code: `-- Rehearse on a disposable copy with accounts 1 and 2.
BEGIN;
SELECT id, balance FROM accounts
WHERE id IN (1, 2)
ORDER BY id FOR UPDATE;
-- After checking both rows and sufficient funds:
UPDATE accounts SET balance = balance - 10 WHERE id = 1;
UPDATE accounts SET balance = balance + 10 WHERE id = 2;
ROLLBACK;`,
    source: ['PostgreSQL · Deadlocks', 'https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-DEADLOCKS']
  },
  {
    id: 'org-tree', group: 'postgres', title: 'Walk the reporting tree',
    question: 'Given employees(id, manager_id, name), return everyone reachable from a top-level manager. Show depth and reporting path.',
    answer: 'A recursive common table expression starts with employees who have no manager. Each step joins the current managers to their reports and extends the path until no children remain.',
    example: 'Ada is at depth zero. Bo and Cy report to Ada. Di reports to Bo and appears two steps below Ada. Path ordering places Di under Bo.',
    pitfall: 'Starting at roots misses disconnected cycles and orphans. A foreign key can prevent dangling manager IDs but still allow cycles. Compare the visited IDs with the full table.',
    follow: 'How would you start at an arbitrary employee in a malformed graph?',
    deeper: 'Seed the query with that employee’s ID. Track visited IDs on each branch and stop at a repeat. PostgreSQL also supports CYCLE for recursive queries. Names can repeat, so use IDs for cycle detection.',
    code: `WITH RECURSIVE org(id, depth, path) AS (
  SELECT id, 0, name FROM employees
  WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, o.depth + 1, o.path || ' / ' || e.name
  FROM employees e JOIN org o ON e.manager_id = o.id
)
SELECT id, depth, path FROM org
ORDER BY path, id;`,
    source: ['PostgreSQL · Recursive queries', 'https://www.postgresql.org/docs/current/queries-with.html#QUERIES-WITH-RECURSIVE'],
    setup: `CREATE TABLE employees (
  id INTEGER PRIMARY KEY, manager_id INTEGER REFERENCES employees(id),
  name TEXT NOT NULL
);
INSERT INTO employees VALUES (1,NULL,'Ada'),(2,1,'Bo'),(3,1,'Cy'),(4,2,'Di');`,
    columns: ['id','depth','path'], rows: [[1,0,'Ada'],[2,1,'Ada / Bo'],[4,2,'Ada / Bo / Di'],[3,1,'Ada / Cy']]
  },
  {
    id: 'date-filter', group: 'postgres', title: 'Filter a timestamp by day',
    question: "Rewrite DATE(order_date) = '2024-01-01' for an indexed timestamp with time zone. The report uses UTC days.",
    answer: 'Use an inclusive start and an exclusive end at the next midnight. This leaves the indexed column bare so the planner can consider an ordinary range scan.',
    example: 'Midnight at the start of January 1 qualifies. A sale at 23:59:59.999 also qualifies. January 2 at midnight belongs to the following report.',
    pitfall: 'BETWEEN includes both endpoints. Wrapping the column in a function can block a plain index from serving that predicate, although a suitable expression index may help.',
    follow: 'What if customers report by local day?',
    deeper: 'Convert each local midnight to an instant in the named time zone. Daylight saving can make the interval 23 or 25 hours. The browser fixture uses uniformly formatted UTC text.',
    code: `SELECT order_id FROM orders
WHERE order_date >= TIMESTAMPTZ '2024-01-01 00:00:00+00'
  AND order_date <  TIMESTAMPTZ '2024-01-02 00:00:00+00'
ORDER BY order_id;`,
    sqlite: `SELECT order_id FROM orders
WHERE order_date >= '2024-01-01T00:00:00.000Z'
  AND order_date <  '2024-01-02T00:00:00.000Z'
ORDER BY order_id;`,
    source: ['PostgreSQL · Indexes on expressions', 'https://www.postgresql.org/docs/current/indexes-expressional.html'],
    setup: `CREATE TABLE orders (order_id INTEGER PRIMARY KEY, order_date TIMESTAMPTZ);
CREATE INDEX orders_by_time ON orders(order_date);
INSERT INTO orders VALUES
  (1,'2024-01-01T00:00:00.000Z'),(2,'2024-01-01T23:59:59.999Z'),
  (3,'2024-01-02T00:00:00.000Z');`,
    columns: ['order_id'], rows: [[1],[2]]
  },
  {
    id: 'partitions', group: 'postgres', title: 'Partition a growing event log',
    question: 'Events arrive continuously. Reports use recent weeks and retention expires by month. How would you partition events(id, created_at, payload)?',
    answer: 'Start with monthly range partitions on created_at. Align the boundaries to UTC. Pre-create future partitions and alert on missing coverage. A time predicate can let PostgreSQL skip unrelated partitions.',
    example: 'An event at exactly February 1 at midnight lands in February. A January report can skip February. Detach an expired month for verification and archival before dropping it.',
    pitfall: 'Declaring a partitioned parent creates no storage for incoming rows. Without a matching child or default partition, the insert fails. Too many small partitions increase planning and maintenance work.',
    follow: 'Can the parent enforce a unique ID by itself?',
    deeper: 'A primary or unique key on this partitioned parent must include created_at. The sample enforces uniqueness of the pair. If global ID uniqueness needs database enforcement, consider a separate ID registry or a different partition key.',
    code: `CREATE TABLE events (
  id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  payload JSONB,
  PRIMARY KEY (created_at, id)
) PARTITION BY RANGE (created_at);

CREATE TABLE events_jan PARTITION OF events
  FOR VALUES FROM ('2024-01-01 00:00+00')
               TO ('2024-02-01 00:00+00');
CREATE TABLE events_feb PARTITION OF events
  FOR VALUES FROM ('2024-02-01 00:00+00')
               TO ('2024-03-01 00:00+00');`,
    source: ['PostgreSQL · Table partitioning', 'https://www.postgresql.org/docs/current/ddl-partitioning.html']
  },
  {
    id: 'top-decile', group: 'postgres', title: 'Define the top ten percent',
    question: 'Find the highest-revenue tenth of customers with known revenue. Round the number of customers up and break ties by customer ID.',
    answer: 'NTILE(10) puts the ordered rows into ten buckets as evenly as possible. The first bucket gets the rounded-up count. Sort by revenue descending, then use a stable ID to split ties.',
    example: 'With 11 customers the first bucket holds two. IDs 2 and 3 both earned 90. ID 2 wins the second spot because the request has a fixed count.',
    pitfall: 'This rule can split equal revenue and includes one customer even in a group of three. A percentile threshold answers a different question.',
    follow: 'How would you include everyone tied at the 90th percentile?',
    deeper: 'Compute a revenue cutoff with percentile_disc(0.9) in ascending order and keep all revenues at or above it. For these rows the cutoff is 90, so three customers qualify.',
    code: `WITH buckets AS (
  SELECT customer_id, revenue,
         NTILE(10) OVER (
           ORDER BY revenue DESC, customer_id
         ) AS bucket
  FROM customers WHERE revenue IS NOT NULL
)
SELECT customer_id, revenue FROM buckets
WHERE bucket = 1
ORDER BY revenue DESC, customer_id;`,
    extraCode: `SELECT customer_id, revenue FROM customers
WHERE revenue >= (
  SELECT percentile_disc(0.9) WITHIN GROUP (ORDER BY revenue)
  FROM customers WHERE revenue IS NOT NULL
)
ORDER BY revenue DESC, customer_id;`,
    source: ['PostgreSQL · NTILE and ranking', 'https://www.postgresql.org/docs/current/functions-window.html'],
    setup: `CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, revenue INTEGER);
INSERT INTO customers VALUES
  (1,100),(2,90),(3,90),(4,80),(5,70),(6,60),
  (7,50),(8,40),(9,30),(10,20),(11,10),(12,NULL);`,
    columns: ['customer_id','revenue'], rows: [[1,100],[2,90]]
  },
  {
    id: 'no-returns', group: 'postgres', title: 'Buyers who never returned an item',
    question: 'Find customers who placed at least one order and have never returned an item on any order. Each return references an order.',
    answer: 'Check two facts about each customer. At least one order must exist. No order belonging to that customer may join to a return. Use EXISTS and NOT EXISTS at the customer level.',
    example: 'Ada placed two orders and returned one. Bo placed two and returned neither. Cy placed none. Only Bo qualifies.',
    pitfall: 'Filtering a left join with WHERE r.order_id IS NULL keeps Ada’s other order and wrongly includes her. DISTINCT cannot fix a test applied to the wrong unit.',
    follow: 'What would you index on a large workload?',
    deeper: 'Test orders(customer_id, order_id) to find a buyer’s orders and returns(order_id) to probe for a return. Check the plan on realistic data. Decide if pending or canceled returns count.',
    code: `SELECT c.customer_id, c.name
FROM customers c
WHERE EXISTS (
  SELECT 1 FROM orders o
  WHERE o.customer_id = c.customer_id
)
AND NOT EXISTS (
  SELECT 1 FROM orders o
  JOIN returns r ON r.order_id = o.order_id
  WHERE o.customer_id = c.customer_id
)
ORDER BY c.customer_id;`,
    source: ['PostgreSQL · EXISTS', 'https://www.postgresql.org/docs/current/functions-subquery.html#FUNCTIONS-SUBQUERY-EXISTS'],
    setup: `CREATE TABLE customers (customer_id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE orders (order_id INTEGER PRIMARY KEY, customer_id INTEGER);
CREATE TABLE returns (order_id INTEGER);
INSERT INTO customers VALUES (1,'Ada'),(2,'Bo'),(3,'Cy');
INSERT INTO orders VALUES (10,1),(11,1),(12,2),(13,2);
INSERT INTO returns VALUES (10);`,
    columns: ['customer_id','name'], rows: [[2,'Bo']]
  },
  {
    id: 'scan-plan', group: 'postgres', title: 'Read a sequential scan',
    question: 'A plan says “Seq Scan on orders”. What does it tell you, and what would you check before adding an index?',
    answer: 'The executor reads the table directly and applies any filter as it goes. Compare estimated and actual rows, loops, rows removed by the filter and buffer activity. A small table or a broad report can make this a good choice.',
    example: 'Returning nine million of ten million orders favors reading pages once. Finding three orders after filtering out millions suggests checking the predicate, statistics and available indexes.',
    pitfall: 'EXPLAIN ANALYZE runs the statement. Use plain EXPLAIN first. Measure on a safe workload and watch for side effects and production load. A parent LIMIT can stop a scan early.',
    follow: 'What if the estimate says ten rows but the query returns a million?',
    deeper: 'Check stale statistics, skew and correlations between columns. Refresh statistics when warranted, try extended statistics for related filters, and compare plans for common and rare input values.',
    code: `-- Inspect the estimate first.
EXPLAIN
SELECT order_id FROM orders WHERE customer_id = 101;

-- Only when executing this read is safe.
EXPLAIN (ANALYZE, BUFFERS)
SELECT order_id FROM orders WHERE customer_id = 101;`,
    source: ['PostgreSQL · Using EXPLAIN', 'https://www.postgresql.org/docs/current/using-explain.html']
  }
];
