// A single fictional order ties the production questions to the architecture lab.
window.dataCloud = [
  {
    id:'cutover', group:'cloud', title:'A migration with live writes',
    question:'A retailer can pause checkout for two minutes. How would you move its orders into a new PostgreSQL database?',
    answer:'Measure write rate, data size, schema differences and the customer’s tolerance for loss. Rehearse a consistent snapshot plus change capture into the target while the old store stays authoritative. Budget the pause for fencing writes, draining changes, checking parity and switching traffic.',
    example:'At 500 incoming changes per second and 800 applied, a backlog of 90,000 needs five minutes to drain while traffic continues. Catch up before the pause. Compare counts, money totals and keyed samples at the same commit boundary. Check sequences and privileges separately.',
    pitfall:'A green dashboard can hide a stopped stream. Watch the source position, destination position and a known test write. Use a migration tool that supports the actual source and target. The analytics stream in this diagram feeds BigQuery.',
    follow:'What if the new database starts rejecting orders after cutover?',
    deeper:'Stop new writes and preserve the log. Before any new commits, routing back may be enough. After new commits, reconcile or reverse-replicate them first, or fix forward. Name the person who decides and rehearse the procedure.',
    source:['Google Cloud · Promote a migration job','https://docs.cloud.google.com/database-migration/docs/postgres/promote-migration']
  },
  {
    id:'regional-recovery', group:'cloud', title:'A zone, a region or a bad write',
    question:'Does a regional high-availability database satisfy a five-minute data-loss limit and a 30-minute recovery target?',
    answer:'Ask which failure the targets cover. Recovery point objective (RPO) limits lost history. Recovery time objective (RTO) limits time out of service. A standby in another zone helps with a zone failure. Region loss and a mistaken deletion require separate plans.',
    example:'If a region fails at 14:00 and the last change known to be durable in the recovery region is from 13:57, up to three minutes of writes may be missing. If users can check out again at 14:36, the recovery-time target was missed.',
    pitfall:'A replica may faithfully copy a DELETE. Keep tested backups and point-in-time recovery, restore to a separate instance and reconcile valid later writes before switching.',
    follow:'What do you test before declaring the recovery region ready?',
    deeper:'Fence the old writer, check replication lag, promote the recovery replica and redirect the service. Verify secrets, network access, a real read and write, duplicate prevention and downstream capture. Measure recovery from the user’s perspective and plan failback.',
    source:['Google Cloud · Disaster recovery for Cloud SQL','https://cloud.google.com/sql/docs/postgres/intro-to-cloud-sql-disaster-recovery']
  },
  {
    id:'connection-budget', group:'cloud', title:'When autoscaling hurts',
    question:'Traffic doubled and Cloud Run added instances. Why are requests still timing out?',
    answer:'Trace one slow request. Separate time waiting for a connection from time executing SQL. Multiply the maximum instances by processes per instance and connections per process, then include other clients and overlapping revisions. A new instance can increase contention.',
    example:'A limit of 100 connections with 20 reserved for other work leaves 80. Twelve instances with two processes and four connections each could ask for 96. Queues can grow even when app CPU looks low.',
    pitfall:'Max instances is a planning input, not a hard connection guarantee. A rolling update can leave two versions alive. Bound application pools and queue waits, and watch the actual database sessions.',
    follow:'Would you increase the database connection limit?',
    deeper:'First inspect CPU, memory, lock waits, slow plans and time spent holding idle transactions. Shorten transactions, shed excess work with bounded retries and test smaller pools. Scale the database only when the measured bottleneck justifies it.',
    source:['Google Cloud · Managing PostgreSQL connections','https://cloud.google.com/sql/docs/postgres/manage-connections']
  },
  {
    id:'fresh-answer', group:'cloud', title:'Can the assistant trust this total?',
    question:'The order API says a sale succeeded, but an AI assistant quotes yesterday’s total. How do you investigate?',
    answer:'Check the question’s time window, currency and scope. Trace the order ID through the primary, change stream, warehouse and reporting view. Compare the source commit time with the last verified change applied. Check caches before changing the prompt.',
    example:'A seller asks for current sales. A fixed query returns $129.90 through 10:03, but it is now 10:15 and the freshness limit is five minutes. Show the timestamp and say the current total is unavailable. Offer an authorized order lookup for an individual receipt.',
    pitfall:'The latest order timestamp alone cannot distinguish a quiet shop from a broken pipeline. Use a heartbeat and end-to-end reconciliation. A fluent answer is no evidence that data is current.',
    follow:'How do you prevent one store from seeing another store’s orders?',
    deeper:'Derive scope from the signed-in caller, enforce it at the tool and database layers, and bind parameters to an approved query. Give the model only the scoped result and timestamp. Test cross-store denial, missing data and stale results in the evaluation set.',
    source:['BigQuery · Authorized views','https://cloud.google.com/bigquery/docs/authorized-views']
  }
];
