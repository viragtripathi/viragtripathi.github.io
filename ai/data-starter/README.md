# An order that survives a retry

A customer taps **Buy** once. The database commits, but the network drops the reply. Can the client try again without recording another sale? Run this lab with synthetic orders and watch the status codes.

```text
Trusted caller → POST /orders → Python API → PostgreSQL public.orders
                    same ID      201 created · 200 replay · 409 conflict
```

This starter implements the transactional part of the Fieldbook diagram. It stops at PostgreSQL. The warehouse, dashboards, migration and AI layer are separate design exercises. There are no payments or personal data. This is a single-tenant teaching service. Every authorized caller can read every order. A real checkout needs per-customer authorization, a trusted price source and payment reconciliation.

## Run locally

Use Docker Compose v2.20+ and a Bash shell in the extracted directory. Keep the three hidden ignore files. Generate two **local-only** passwords once. Compose reads them from `.env`.

```bash
if [ ! -e .env ]; then
  (umask 077
   printf 'ORDERS_ADMIN_PASSWORD=%s\nORDERS_LOCAL_PASSWORD=%s\n' \
     "$(openssl rand -hex 32)" "$(openssl rand -hex 32)" > .env)
fi
docker compose up --build --wait
curl -fsS http://127.0.0.1:8080/healthz
```

Only the API port is published, on localhost. The database image runs `schema.sql` on the first start of a new volume. The bootstrap administrator owns the table. The application role can select and insert rows.

```bash
BASE=http://127.0.0.1:8080
for cents in 1299 1299 999; do
  curl -sS -w 'HTTP %{http_code}\n' "$BASE/orders" \
    -H 'Content-Type: application/json' \
    -d "{\"order_id\":\"ord-1042\",\"sku\":\"tea\",\"amount_cents\":$cents}"
done
curl -fsS "$BASE/orders/ord-1042"
docker compose exec -T db psql -U postgres -d orders \
  -c "SELECT count(*), sum(amount_cents) FROM public.orders WHERE order_id = 'ord-1042'"
python3 test_api.py
```

On a fresh database the first two responses share the exact creation time. The third returns **409** because the amount changed. SQL shows one row and 1,299 cents. Repeating this exercise with the same stored order starts at **200**. The tests use new IDs, including eight concurrent attempts to create one order.

The primary key makes the decision inside PostgreSQL. After `INSERT ... ON CONFLICT DO NOTHING`, a second statement at the default **Read Committed** isolation level sees the winning row. A timeout may hide a successful commit. Retry a transient failure with the **same** ID and payload, bounded backoff and jitter. Resolve a 409 with the caller.

`/healthz` checks process liveness. A real order lookup tests the database path. Stop with `docker compose down`. For a fresh start, `docker compose down --volumes` **deletes the local lab data**. Changing the passwords in `.env` alone leaves the database volume and credentials intact.

## Optional Google Cloud deployment

**This creates billable resources.** A regional database costs money even with no API traffic. Use a fresh, disposable, billing-enabled project you control. Review [Cloud SQL pricing](https://cloud.google.com/sql/pricing) and set a budget alert first. An alert does not cap spending. Use the project only for this exercise and see the cleanup steps below.

Run the blocks in order in one Bash session on macOS or Linux. Stop on any error. Install the Google Cloud CLI, [Cloud SQL Auth Proxy v2](https://cloud.google.com/sql/docs/postgres/connect-auth-proxy) as `cloud-sql-proxy`, and PostgreSQL 16+ `psql`. Authenticate the CLI and proxy using your own account. You need permission to enable APIs, create the lab resources, grant the listed roles and act as both service accounts. Avoid key files.

### 1. Separate build and runtime permissions

```bash
export CLOUDSDK_CORE_PROJECT='REPLACE_WITH_YOUR_DISPOSABLE_PROJECT_ID'
REGION=us-central1
PROJECT="$CLOUDSDK_CORE_PROJECT"
DB=orders-pg
SERVICE=orders-api
RUNTIME="orders-runtime@$PROJECT.iam.gserviceaccount.com"
BUILDER="orders-build@$PROJECT.iam.gserviceaccount.com"

gcloud auth login
gcloud auth application-default login
gcloud projects describe "$PROJECT" --format='value(projectId)'
gcloud services enable run.googleapis.com sqladmin.googleapis.com \
  secretmanager.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com iam.googleapis.com compute.googleapis.com
gcloud iam service-accounts create orders-runtime
gcloud iam service-accounts create orders-build
gcloud projects add-iam-policy-binding "$PROJECT" \
  --member="serviceAccount:$BUILDER" --role=roles/run.builder
gcloud projects add-iam-policy-binding "$PROJECT" \
  --member="serviceAccount:$RUNTIME" --role=roles/cloudsql.client
```

### 2. Create the database and one restricted login

```bash
gcloud sql instances create "$DB" --database-version=POSTGRES_16 \
  --edition=ENTERPRISE --tier=db-custom-2-7680 --region="$REGION" \
  --availability-type=REGIONAL --assign-ip --backup-start-time=03:00 \
  --enable-point-in-time-recovery --deletion-protection
gcloud sql users set-password postgres --instance="$DB" --prompt-for-password
gcloud sql databases create orders --instance="$DB"
CONN=$(gcloud sql instances describe "$DB" --format='value(connectionName)')
SOCKET_DIR=$(mktemp -d /tmp/orders.XXXXXXXX)
cloud-sql-proxy --unix-socket "$SOCKET_DIR" "$CONN" &
PROXY_PID=$!
```

Keep the default authorized network list empty. Public IP gives the proxy a route. The proxy uses IAM and an encrypted tunnel, and PostgreSQL still authenticates the database role. For a private-IP-only design, configure VPC connectivity for both the service and the bootstrap host first. The regional standby covers a zonal outage. Test point-in-time recovery and plan cross-region recovery separately.

Wait for the proxy to report that it is ready. Enter the administrator password at the first prompt. When `schema.sql` asks for **orders_app**, generate a different password with a password manager and enter it twice. Then provide that same application password to Secret Manager. Keep shell tracing disabled.

```bash
unset ORDERS_LOCAL_PASSWORD
psql -X -W -h "$SOCKET_DIR/$CONN" -U postgres -d orders -f schema.sql
kill "$PROXY_PID"
read -rs -p 'orders_app password for Secret Manager: ' APP_PASSWORD
printf '\n'
printf '%s' "$APP_PASSWORD" | gcloud secrets create orders-password \
  --replication-policy=automatic --data-file=-
unset APP_PASSWORD
gcloud secrets add-iam-policy-binding orders-password \
  --member="serviceAccount:$RUNTIME" --role=roles/secretmanager.secretAccessor
```

### 3. Deploy and verify an authenticated request

Run from this directory. Check `gcloud meta list-files-for-upload` first. Only build files belong in the upload. Stop if you see `.env` or credentials. Approve creation of the source deployment artifact repository if prompted.

```bash
gcloud meta list-files-for-upload
deploy_orders_api() {
  gcloud run deploy "$SERVICE" --source=. --region="$REGION" \
    --build-service-account="projects/$PROJECT/serviceAccounts/$BUILDER" \
    --service-account="$RUNTIME" --no-allow-unauthenticated \
    --execution-environment=gen2 --concurrency=4 --max-instances=5 \
    --set-cloudsql-instances="$CONN" --set-env-vars="PGHOST=/cloudsql/$CONN" \
    --set-secrets=PGPASSWORD=orders-password:1 "$@"
}
deploy_orders_api
URL=$(gcloud run services describe "$SERVICE" --region="$REGION" --format='value(status.url)')
curl -fsS -H "Authorization: Bearer $(gcloud auth print-identity-token)" \
  -H 'Content-Type: application/json' -d '{"order_id":"ord-1042","sku":"tea","amount_cents":1299}' \
  "$URL/orders"
```

The HTTPS endpoint is reachable over the internet. Cloud Run checks caller IAM permissions. The testing identity needs Cloud Run Invoker or equivalent on this service. An anonymous request must fail. Keep the invoker check enabled. A 403 suggests an identity or access problem. For 503, check the database login, runtime secret grant, Cloud SQL attachment and database connection count.

One worker with four threads opens up to four concurrent database connections per instance. Budget about 20 at the configured maximum **per revision**, plus rollout overlap, temporary overshoot and operational access. This demo opens a fresh connection per request. For sustained load, measure connection latency and use a bounded pool. Rotate credentials with a second restricted login and secret version so that the prior revision can still connect during rollback.

### 4. Test the next revision and practice rollback

Use a backwards-compatible change. Retain the old schema until both revisions can read and write. This example starts with one revision serving all traffic.

```bash
OLD=$(gcloud run services describe "$SERVICE" --region="$REGION" --format='value(status.latestReadyRevisionName)')
deploy_orders_api --no-traffic --tag=candidate
NEW=$(gcloud run services describe "$SERVICE" --region="$REGION" --format='value(status.latestReadyRevisionName)')
CANDIDATE=$(gcloud run services describe "$SERVICE" --region="$REGION" --format=json | \
  python3 -c 'import json,sys; print(next(t["url"] for t in json.load(sys.stdin)["status"]["traffic"] if t.get("tag")=="candidate"))')
curl -fsS -H "Authorization: Bearer $(gcloud auth print-identity-token)" "$CANDIDATE/orders/ord-1042"
```

Only proceed if the candidate returns the original order, the revisions differ and the prior revision is healthy.

```bash
gcloud run services update-traffic "$SERVICE" --region="$REGION" --to-revisions="$OLD=95,$NEW=5"
```

Compare request latency, 5xx responses, database connections and duplicate order counts against the previous revision under test traffic. A quiet canary provides little evidence. If results regress, route all traffic to the prior revision with the command below. To promote a healthy candidate, replace `$OLD` with `$NEW`. Moving traffic does not undo database writes.

```bash
gcloud run services update-traffic "$SERVICE" --region="$REGION" --to-revisions="$OLD=100"
```

### 5. Clean up the disposable lab

Review the project ID and resource names before deleting anything. These commands remove the lab API, secret, database and service accounts. They **destroy the orders**. Keep any needed exports first.

```bash
gcloud projects describe "$PROJECT" --format='value(projectId)'
gcloud run services delete "$SERVICE" --region="$REGION" --project="$PROJECT"
gcloud sql instances patch "$DB" --no-deletion-protection --project="$PROJECT"
gcloud sql instances delete "$DB" --project="$PROJECT"
gcloud secrets delete orders-password --project="$PROJECT"
gcloud iam service-accounts delete "$RUNTIME" --project="$PROJECT"
gcloud iam service-accounts delete "$BUILDER" --project="$PROJECT"
```

Check for retained backups, source buckets, container images, logs and IAM bindings. Remove only lab artifacts, or retire the dedicated project after confirming it contains nothing else. Check billing again after usage reports settle.

## Extend the interview

Suppose [Datastream in merge mode](https://cloud.google.com/datastream/docs/destination-bigquery) materializes **one current row per order** in BigQuery at `analytics.public_orders`. This query groups the last 168 hours of order value by UTC calendar day. The first and last days may be partial. The sample records neither payments nor refunds. Check replication freshness and reconcile to a fixed source cutoff before using the result.

```sql
SELECT DATE(created_at, 'UTC') AS day, COUNT(*) AS orders,
       SUM(CAST(amount_cents AS NUMERIC)) / 100 AS order_value
FROM `analytics.public_orders`
WHERE created_at >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
GROUP BY day
ORDER BY day;
```

If the stream is append-only, first deduplicate by key and source change order and account for deletes. An AI assistant should read approved, access-controlled aggregates with a freshness timestamp. Keep order confirmation on the transactional path.

## Implementation references

- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/16/transaction-iso.html) and [INSERT](https://www.postgresql.org/docs/16/sql-insert.html)
- [Cloud SQL high availability](https://cloud.google.com/sql/docs/postgres/high-availability) and [instance options](https://cloud.google.com/sdk/gcloud/reference/sql/instances/create)
- [Cloud Run source builds](https://cloud.google.com/run/docs/deploying-source-code) and [custom build identity](https://cloud.google.com/run/docs/configuring/services/build-service-account)
- [Cloud SQL sockets](https://cloud.google.com/sql/docs/postgres/connect-run) and [Secret Manager](https://cloud.google.com/run/docs/configuring/services/secrets)
- [Authenticated testing](https://cloud.google.com/run/docs/authenticating/developers) and [rollouts and rollbacks](https://cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration)
