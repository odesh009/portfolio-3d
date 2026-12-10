# Firebase Hosting Deployment

Deployment reference for the portfolio: a Next.js **static export** hosted on
Firebase Hosting and published by GitHub Actions.

| | |
|---|---|
| Live site | [omdeshmukh.com](https://omdeshmukh.com) · [circuits-to-soil-portfolio.web.app](https://circuits-to-soil-portfolio.web.app) |
| Firebase project | `circuits-to-soil-portfolio` |
| Build output | `out/` (from `output: 'export'`) |
| Automatic deploy | GitHub Actions on every push to `main` |
| Local preview | `npm run build && npm run start` |

Steps 1–4 are one-time bootstrap. Day-to-day, deploying is `git push`.

## One-time setup

### 1. Create the Firebase project

1. Go to [Firebase Console](https://console.firebase.google.com)
2. **Add project** → name it `circuits-to-soil-portfolio`
3. Google Analytics is optional (the site already reports through GA4/GTM)
4. Create the project and wait for provisioning

### 2. Enable Hosting

Firebase Console → **Hosting** → **Get started**. The site itself is uploaded by
the CLI or by GitHub Actions, not through this wizard.

### 3. Log in the CLI (manual deploys only)

```bash
firebase login
```

This opens a browser and stores an OAuth token in
`~/.config/configstore/firebase-tools.json`. It is only needed when you deploy
from this machine; GitHub Actions uses a service account instead.

### 4. Link the project

`.firebaserc` is committed and already points at the right project:

```json
{
  "projects": {
    "default": "circuits-to-soil-portfolio"
  }
}
```

To change it, run `firebase use --add` and pick the project.

## Local development vs production preview

```bash
npm run dev      # development server with hot reload, http://localhost:3000
```

The production build is a folder of static files, not a running Next.js server:

```bash
npm run build    # writes out/
npm run start    # serves out/ at http://localhost:3000
```

`npm start` runs `serve out`, which reproduces Firebase's clean URLs
(`/projects` serves `out/projects.html`). **`next start` cannot be used with
`output: 'export'`** — it exits with:

```
Error: "next start" does not work with "output: export" configuration.
Use "npx serve@latest out" instead.
```

That error is expected, not a misconfiguration. Use `npm run dev` while
developing, and `npm run start` to preview a real build.

## Deploying

### Automatic (default)

```bash
git add .
git commit -m "your message"
git push origin main
```

GitHub Actions builds and deploys. Content-only changes (blog markdown,
`content/projects/projects.json`) go through the same path.

### Manual fallback

Use this when Actions is unavailable or you want to publish without a commit:

```bash
npm run build
firebase deploy --only hosting
```

`--only hosting` is deliberate. A bare `firebase deploy` also pushes
`firestore.rules`, and rules should not ride along with a site build.

### Pull requests

Opening a PR against `main` deploys a temporary `pr-<number>` preview channel
and comments its URL on the PR. Nothing reaches the live site until the PR is
merged.

## Automatic deploys with GitHub Actions

[`.github/workflows/firebase-hosting.yml`](.github/workflows/firebase-hosting.yml)
builds the export and deploys it.

| Trigger | What happens |
|---|---|
| Push to `main` | `npm ci` → `npm run build` → deploy to the **live** channel |
| Pull request to `main` | Deploys a `pr-<number>` preview channel (7-day expiry) and comments its URL |
| Manual run | **Actions → Deploy to Firebase Hosting → Run workflow** deploys live |
| Pull request from a fork | Builds only. Fork PRs never receive repository secrets, so nothing is deployed |

A new commit on a PR cancels its previous preview run. A live deploy is never
cancelled half-way through.

### 1. Create a service account key

Firebase Console → Project settings → **Service accounts** → **Generate new
private key**. The downloaded JSON is used once, to create the secret below.
Never commit it.

The account needs the **Firebase Hosting Admin** role, which the default service
account on that page already has.

### 2. Add the repository secrets

**Settings → Secrets and variables → Actions → New repository secret**:

| Secret | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_CIRCUITS_TO_SOIL_PORTFOLIO` | the entire contents of the JSON key |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | same value as `.env.local` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | same value as `.env.local` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | same value as `.env.local` |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | same value as `.env.local` |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | same value as `.env.local` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | same value as `.env.local` |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | same value as `.env.local` |

`.env.local` is gitignored, so these secrets are the only way the CI build sees
the Firebase config. Next.js inlines every `NEXT_PUBLIC_*` value at build time;
a missing one does **not** fail the build — it ships an app that initialises
with `undefined`.

This repository is already configured. The table is here so the setup can be
recreated if the secrets are ever lost.

### 3. Push and verify

```bash
git push origin main
```

Open **Actions → Deploy to Firebase Hosting**. A green run means the site is
live; the job summary lists the deploy URL. The whole job takes about two
minutes.

### Notes

- The workflow deploys **Hosting only**. Firestore rules stay manual:
  `firebase deploy --only firestore:rules`.
- Actions are pinned (`checkout@v7`, `setup-node@v7`,
  `action-hosting-deploy@v0.11.0`); bump them deliberately.
- Rollbacks and release history live in Firebase Console → Hosting → Release
  history.

## Configuration

### firebase.json

```json
{
  "firestore": { "rules": "firestore.rules" },
  "hosting": {
    "public": "out",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "cleanUrls": true,
    "trailingSlash": false,
    "headers": [
      {
        "source": "**/*.@(jpg|jpeg|gif|png|svg|webp|js|css)",
        "headers": [
          { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
        ]
      },
      {
        "source": "**/*.@(html)",
        "headers": [
          { "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" }
        ]
      }
    ]
  }
}
```

`cleanUrls` is why `/projects` works without `.html`; `npx serve out` behaves the
same way, so the local preview matches production. Hashed JS/CSS/images are
cached for a year, HTML is always revalidated.

### next.config.ts

```typescript
const nextConfig: NextConfig = {
  output: 'export',
  reactCompiler: true,
  images: { unoptimized: true }, // required for static export
};
```

`reactCompiler: true` is why `npm run build` is slower than a plain Next build.

### Environment variables

Firebase Hosting serves static files, so there are no runtime variables. Every
`NEXT_PUBLIC_*` value is **inlined at build time**:

| Variable | Used by |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase client (comments, likes, contact form) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase client |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase client |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase client |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase client |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase client |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics |

- **Locally:** put them in `.env.local`; `npm run build` picks it up.
- **In CI:** they live in GitHub repository secrets (table above).
- A missing value does not fail the build. If comments, likes, or analytics are
  dead on the live site, check the browser console first.

**Security note:** `NEXT_PUBLIC_*` values are visible in the bundle by design;
that is fine for the Firebase web config. Never put a private key, a
service-account JSON, or an admin token in them.

## Verifying a deploy

```bash
# Should be 200 and contain the newest content
curl -s -o /dev/null -w "%{http_code}\n" https://circuits-to-soil-portfolio.web.app/projects
```

Then:

1. Open [omdeshmukh.com](https://omdeshmukh.com) and the `.web.app` URL
2. Check the changed pages (home, `/projects`, `/blog`, a blog post, `/contact`)
3. Confirm the GitHub Actions run is green
4. Check Firebase Console → Hosting → Release history for the timestamp
5. Hard-refresh if HTML looks stale — assets are immutable, but HTML is not

## Troubleshooting

### `next start` fails with "does not work with output: export"

Expected. There is no server to start. Use:

```bash
npm run build
npm run start      # serve out
```

### 404 errors on the deployed site

`cleanUrls: true` + `trailingSlash: false` means `out/projects.html` is served
at `/projects`. If a route 404s:

1. Confirm it appears in the `next build` route table
2. Confirm the file exists in `out/`
3. Check **Hosting → Release history** that the deploy actually landed

### Deploy fails with a credentials error

The `FIREBASE_SERVICE_ACCOUNT_CIRCUITS_TO_SOIL_PORTFOLIO` secret must be the
**entire JSON key**, including `"private_key"` and its
`-----BEGIN PRIVATE KEY-----` block. A file path, a truncated paste, or a key
from another project produces `invalid authentication credentials`.

Locally, the same error usually means the CLI token expired — run
`firebase login --reauth`.

### Site deploys but Firebase features are dead

One or more `NEXT_PUBLIC_*` secrets are missing or wrong. The build still
succeeds. Compare the repository secrets with the
[environment variables table](#environment-variables), then re-run the workflow.

### Images not loading

Ensure `images.unoptimized: true` in `next.config.ts` — Next's image optimizer
needs a server, which a static export does not have.

### Google Analytics not working

1. Check `NEXT_PUBLIC_GA_MEASUREMENT_ID` in `.env.local` and in repository secrets
2. Rebuild and redeploy (`git push origin main`)
3. Check the browser console and the GA4 Realtime report

## Useful commands

```bash
# Development with hot reload
npm run dev

# Production build and local preview (http://localhost:3000)
npm run build
npm run start

# Serve an existing out/ without rebuilding
npx serve out

# Firebase CLI login (manual deploys only)
firebase login

# Manual deploy, hosting only
firebase deploy --only hosting

# Deploy Firestore rules when they change
firebase deploy --only firestore:rules

# List preview channels (release history lives in the Hosting console)
firebase hosting:channel:list
```

## Monitoring

### Firebase Console

- **Hosting dashboard** — traffic, bandwidth usage
- **Release history** — every deploy, with rollback
- **Performance** — page load timings

### Google Analytics

- **Realtime** — current visitors
- **Acquisition** — traffic sources
- **Engagement** — page views, bounce rate
- **Demographics** — user locations

## Cost

Firebase Hosting free tier:

- 10 GB storage
- 360 MB/day bandwidth
- Custom domain
- SSL certificate
- CDN

More than enough for a portfolio site. Only Hosting is used; there are no Cloud
Functions or paid services in this app.

## Next steps

1. ✅ Firebase project and Hosting enabled
2. ✅ `.firebaserc` linked to `circuits-to-soil-portfolio`
3. ✅ GitHub Actions deploys on push to `main`
4. ✅ Service account and `NEXT_PUBLIC_*` secrets configured
5. ✅ Custom domain connected
6. ✅ Live at [omdeshmukh.com](https://omdeshmukh.com)

Ongoing workflow: change something, `git push origin main`, check the Actions
run.

## Support

If you hit a problem:

1. [Firebase Hosting docs](https://firebase.google.com/docs/hosting)
2. [Next.js static export docs](https://nextjs.org/docs/app/building-your-application/deploying/static-exports)
3. The failing GitHub Actions log — it names the step and the error
4. Firebase Console → Hosting → Release history
