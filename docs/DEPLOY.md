# Deployment guide

## Cloudflare Worker secrets

The following secrets must be set as Cloudflare Worker secrets before the
site will work. They are **never** committed to the repository.

### SUPABASE_SERVICE_ROLE_KEY

Required for all server functions that read or write data (trial bookings,
shop products, orders, admin dashboard). Without it every form returns
"Service temporarily unavailable".

Run once from the project root:

```sh
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY \
  --name apexdigiwebservices-nextgencricketacademy
```

Paste the key when prompted. Find it in Supabase → Settings → API →
Project API keys → `service_role` (secret).

### SUPABASE_URL

If not already set:

```sh
npx wrangler secret put SUPABASE_URL \
  --name apexdigiwebservices-nextgencricketacademy
```

---

## Deploy steps

After all quality gates pass (`npx tsc --noEmit`, `npm test`, `npm run build`):

```sh
node scripts/patch-wrangler.mjs
rm -f .wrangler/deploy/config.json
cd .output/server && npx wrangler deploy
```

Then push to `main` (no force-push).
