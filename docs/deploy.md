# Deploying kabirgrewal.dev

The site runs as one container on Google Cloud Run. GitHub Actions builds and
deploys it on every push to `main` (see `.github/workflows/deploy.yml`). There
are no stored secrets: GitHub signs in to Google with OIDC (workload identity
federation), and every value below is a repository **variable**.

Replace `<project>` with your Google Cloud project ID and `<owner>/<repo>`
with the GitHub repository.

## 1. One-time Google Cloud setup

```sh
export PROJECT=<project> REGION=northamerica-northeast2   # Toronto
gcloud config set project $PROJECT
gcloud services enable run.googleapis.com artifactregistry.googleapis.com iamcredentials.googleapis.com

# Image repository, keeping the latest 10 images
gcloud artifacts repositories create homepage --repository-format=docker --location=$REGION
cat > /tmp/cleanup.json <<'EOF'
[{ "name": "keep-latest-10", "action": { "type": "Keep" }, "mostRecentVersions": { "keepCount": 10 } },
 { "name": "delete-rest", "action": { "type": "Delete" }, "condition": { "tagState": "ANY" } }]
EOF
gcloud artifacts repositories set-cleanup-policies homepage --location=$REGION --policy=/tmp/cleanup.json --dry-run
# Check the dry run, then run it again without --dry-run.

# Two service accounts: one for CI, one Cloud Run runs as
gcloud iam service-accounts create homepage-deployer
gcloud iam service-accounts create homepage-runtime
DEPLOYER=homepage-deployer@$PROJECT.iam.gserviceaccount.com
RUNTIME=homepage-runtime@$PROJECT.iam.gserviceaccount.com
for role in roles/run.admin roles/artifactregistry.writer; do
  gcloud projects add-iam-policy-binding $PROJECT --member=serviceAccount:$DEPLOYER --role=$role
done
gcloud iam service-accounts add-iam-policy-binding $RUNTIME \
  --member=serviceAccount:$DEPLOYER --role=roles/iam.serviceAccountUser

# Let GitHub Actions in this repo act as the deployer
gcloud iam workload-identity-pools create github --location=global
gcloud iam workload-identity-pools providers create-oidc github \
  --location=global --workload-identity-pool=github \
  --issuer-uri=https://token.actions.githubusercontent.com \
  --attribute-mapping=google.subject=assertion.sub,attribute.repository=assertion.repository \
  --attribute-condition="assertion.repository == '<owner>/<repo>'"
POOL=$(gcloud iam workload-identity-pools describe github --location=global --format='value(name)')
gcloud iam service-accounts add-iam-policy-binding $DEPLOYER \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$POOL/attribute.repository/<owner>/<repo>"
echo "$POOL/providers/github"   # GCP_WORKLOAD_IDENTITY_PROVIDER
```

## 2. GitHub repository variables

Settings → Secrets and variables → Actions → **Variables**:

| Variable | Value |
|---|---|
| `GCP_PROJECT_ID` | `<project>` |
| `GCP_REGION` | `northamerica-northeast2` |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | the last line printed above |
| `GCP_DEPLOYER_SA` | `homepage-deployer@<project>.iam.gserviceaccount.com` |
| `GCP_RUNTIME_SA` | `homepage-runtime@<project>.iam.gserviceaccount.com` |
| `FLAGS` | optional, e.g. `newHero` (see `src/helpers/flags.ts`) |

Push to `main`. The `check` job runs lint, tests, build and the accessibility
scan; `deploy` runs only if they pass.

## 3. Point kabirgrewal.dev at the service

Cloud Run domain mappings are available in some regions only. If
`gcloud beta run domain-mappings create --service homepage --domain kabirgrewal.dev --region $REGION`
is refused for your region, put a global external Application Load Balancer
with a serverless network endpoint group in front of the service, or deploy to
a region that supports mappings (for example `us-central1`).

Add the DNS records the command prints at your registrar. `.dev` domains
require HTTPS; Google issues the certificate once DNS resolves.

## Reading the logs

Browser error reports (`POST /api/log`) are written as `ERROR` lines:

```sh
gcloud logging read 'resource.type="cloud_run_revision" AND jsonPayload.message:"client "' --limit 50
```

## Visits and link clicks

The site counts page views and outbound/email link clicks itself (no
third-party service, no cookies, no IP addresses). Each event is one `INFO`
line from `POST /api/visit`; see `src/helpers/visits.ts` and
`server/visitLog.ts`.

Tag links you share with `?ref=<label>`, for example
`https://kabirgrewal.dev/?ref=linkedin` or `?ref=affirm`. Labels are
lower-cased and limited to letters, digits, `-` and `_`. The tag is passed on
to the Beethoven link (falling back to `?ref=portfolio`), then removed from
the address bar.

```sh
# Page views in the last 7 days, by ref tag
gcloud logging read 'resource.type="cloud_run_revision" AND jsonPayload.event="view"' \
  --freshness=7d --format='value(jsonPayload.ref)' | sort | uniq -c | sort -rn

# Link clicks in the last 7 days, by target
gcloud logging read 'resource.type="cloud_run_revision" AND jsonPayload.event="click"' \
  --freshness=7d --format='value(jsonPayload.target)' | sort | uniq -c | sort -rn

# Everything for one tag (views and the clicks in those visits share a "visit" id)
gcloud logging read 'resource.type="cloud_run_revision" AND jsonPayload.ref="linkedin"' --freshness=30d
```

Blank lines in the first count are visits with no tag. Cloud Logging keeps
these lines for 30 days by default.
