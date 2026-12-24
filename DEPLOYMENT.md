# Deployment contract

This repository now builds the production images. This file describes what those images expect.

Local development keeps using `docker-compose.yml`. Nothing here changes it.

## Images

Build from the repository root (BuildKit is required; Docker 23+ uses it by default):

```bash
docker build -f _docker/php/Dockerfile --target prod     -t <registry>/uptime-backend:<tag> .
docker build -f _docker/php/Dockerfile --target prod-cli -t <registry>/uptime-backend-cli:<tag> .
docker build -f _docker/nginx/Dockerfile                 -t <registry>/uptime-backend-nginx:<tag> .
docker build -f _docker/frontend/Dockerfile --build-arg VITE_REVERB_APP_KEY=<reverb app key> -t <registry>/uptime-frontend:<tag> .
```

| Image                  | Contents                                                      | User    | Stop signal |
| ---------------------- | ------------------------------------------------------------- | ------- | ----------- |
| `uptime-backend`       | Laravel code + production vendor, php-fpm on `127.0.0.1:9000` | uid 33  | SIGQUIT     |
| `uptime-backend-cli`   | Same image, for long-running Artisan commands                 | uid 33  | SIGTERM     |
| `uptime-backend-nginx` | nginx for the backend pod (`public/` only)                    | uid 101 | SIGQUIT     |
| `uptime-frontend`      | Built React app served by nginx                               | uid 101 | SIGQUIT     |

- `uptime-backend` and `uptime-backend-cli` differ only in the stop signal. php-fpm shuts down gracefully on SIGQUIT; Horizon and Reverb only on SIGTERM.
- The frontend's only build arg is `VITE_REVERB_APP_KEY`, the public Reverb key (browsers receive it anyway). It must equal the backend's `REVERB_APP_KEY`. API and WebSocket calls go to the page's own domain. For a split-domain setup, also pass `VITE_API_BASE_URL`, `VITE_REVERB_HOST`, `VITE_REVERB_PORT` and `VITE_REVERB_SCHEME`.

## Workloads

| Workload   | Image(s)                                  | Command                                               | Port | Health check                 |
| ---------- | ----------------------------------------- | ----------------------------------------------------- | ---- | ---------------------------- |
| backend    | `uptime-backend` + `uptime-backend-nginx` | default (php-fpm) / default (nginx)                   | 8080 | `GET /up` on 8080            |
| horizon    | `uptime-backend-cli`                      | default (`php artisan horizon`)                       | none | none, see below              |
| scheduler  | `uptime-backend-cli`                      | `php artisan schedule:work`                           | none | none                         |
| reverb     | `uptime-backend-cli`                      | `php artisan reverb:start --host=0.0.0.0 --port=8080` | 8080 | `GET /up` on 8080            |
| migrations | `uptime-backend`                          | `php artisan migrate --force`                         | none | Job, run before each rollout |
| frontend   | `uptime-frontend`                         | default                                               | 8080 | `GET /` on 8080              |

- **backend:** php-fpm accepts connections only from `127.0.0.1`, so nginx must run as a sidecar in the same pod. Never expose port 9000 in a Service. Each pod handles up to 5 concurrent PHP requests (php-fpm default); scale with replicas.
- **horizon:** set `terminationGracePeriodSeconds` to at least 100. Check jobs may run up to 90s and finish before Horizon exits. Horizon exits if it fails, so no probe is needed. `php artisan horizon:status` reports on all Horizon instances, not this pod, so it's no use as a liveness probe.
- **scheduler:** exactly one replica, or scheduled checks are dispatched twice.
- **reverb:** with more than one replica, set `REVERB_SCALING_ENABLED=true` (uses Redis pub/sub).
- **Startup:** every PHP container runs `php artisan optimize` when it starts. Config is cached from the pod's environment, so changes to env or Secrets need a restart.

## Container security

All images work with:

```yaml
securityContext:
    runAsNonRoot: true
    readOnlyRootFilesystem: true
    allowPrivilegeEscalation: false
    capabilities:
        drop: [ALL]
```

With a read-only root filesystem, mount `emptyDir` volumes at:

| Containers      | Writable paths                                                         |
| --------------- | ---------------------------------------------------------------------- |
| PHP (all roles) | `/var/www/backend/storage`, `/var/www/backend/bootstrap/cache`, `/tmp` |
| nginx, frontend | `/tmp`                                                                 |

The app stores no files (no uploads), so these hold only caches. No persistent volumes are needed.

## Gateway routing

One domain serves everything:

| Path prefix                   | Backend                               |
| ----------------------------- | ------------------------------------- |
| `/api`, `/sanctum`, `/stripe` | backend Service, port 8080            |
| `/app`                        | reverb Service, port 8080 (WebSocket) |
| `/`                           | frontend Service, port 8080           |

Don't route `/horizon`, `/telescope`, `/up`, or Reverb's `/apps`.

## Client IPs and the trusted proxy

The backend trusts exactly one proxy: whatever connects to its nginx, i.e. the Gateway. The client IP is the last address in `X-Forwarded-For`, and the scheme comes from `X-Forwarded-Proto`. `X-Forwarded-Host` is ignored. Rate limits count per client IP (login 6/min, register and billing 10/min, public status pages 120/min).

This requires:

- **Only the Gateway can reach the backend Service.** Otherwise a client could send its own `X-Forwarded-For` and pick its IP.
- **The Gateway appends the client address to `X-Forwarded-For`.** Envoy-based and NGINX-based gateways do this by default.
- **A load balancer in front of the Gateway must preserve the client address** (for example `externalTrafficPolicy: Local` or PROXY protocol). Otherwise every user shares one rate-limit counter.

## Environment variables

Set these in a ConfigMap:

| Variable                                                                                        | Production value                         | Notes                                                                                         |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------------------------- |
| `APP_ENV`                                                                                       | `production`                             | Also the default when unset                                                                   |
| `APP_DEBUG`                                                                                     | `false`                                  | Also the default when unset                                                                   |
| `APP_URL`                                                                                       | `https://uptime.example.com`             | An `https` URL also makes session cookies Secure by default                                   |
| `FRONTEND_URL`                                                                                  | same as `APP_URL`                        | CORS, Stripe return URLs, links in emails                                                     |
| `LOG_CHANNEL`                                                                                   | `stderr`                                 | Otherwise logs go to a file inside the pod                                                    |
| `LOG_LEVEL`                                                                                     | `info`                                   | Optional                                                                                      |
| `LOG_STDERR_FORMATTER`                                                                          | `Monolog\Formatter\JsonFormatter`        | Optional, one JSON object per line                                                            |
| `TELESCOPE_ENABLED`                                                                             | `false`                                  | Also the default outside `APP_ENV=local`                                                      |
| `SESSION_SECURE_COOKIE`                                                                         | `true`                                   | Optional when `APP_URL` is `https`                                                            |
| `SANCTUM_STATEFUL_DOMAINS`                                                                      | `uptime.example.com`                     | Host of the app (add `:port` if not 443)                                                      |
| `SESSION_DOMAIN`                                                                                | leave unset                              | Host-only cookie                                                                              |
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`                             | `pgsql`, …                               | PostgreSQL                                                                                    |
| `REDIS_HOST`, `REDIS_PORT`                                                                      |                                          |                                                                                               |
| `QUEUE_CONNECTION`, `CACHE_STORE`, `SESSION_DRIVER`                                             | `redis`                                  |                                                                                               |
| `BROADCAST_CONNECTION`                                                                          | `reverb`                                 |                                                                                               |
| `REVERB_APP_ID`, `REVERB_APP_KEY`                                                               |                                          | The key is public and must match the frontend build arg                                       |
| `REVERB_HOST`, `REVERB_PORT`, `REVERB_SCHEME`                                                   | reverb Service name, `8080`, `http`      | Internal address the backend and Horizon publish events to                                    |
| `REVERB_ALLOWED_ORIGINS`                                                                        | `uptime.example.com`                     | Hostnames allowed to open WebSockets; comma-separated, `*` wildcards allowed. Defaults to `*` |
| `REVERB_SCALING_ENABLED`                                                                        | `true` with more than one Reverb replica |                                                                                               |
| `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` |                                          | Incident emails                                                                               |
| `STRIPE_KEY`                                                                                    | `pk_…`                                   | Publishable key                                                                               |
| `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`                                           | `price_…`                                |                                                                                               |
| `CASHIER_CURRENCY`, `CASHIER_CURRENCY_LOCALE`                                                   |                                          |                                                                                               |
| `HORIZON_NOTIFY_EMAIL`                                                                          |                                          | Optional, long-wait alerts                                                                    |

Set these in a Secret:

| Variable                | Notes                                                                                                  |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| `APP_KEY`               | Generate once with `php artisan key:generate --show` and keep it stable                                |
| `DB_PASSWORD`           |                                                                                                        |
| `REDIS_PASSWORD`        | If Redis requires auth                                                                                 |
| `MAIL_PASSWORD`         |                                                                                                        |
| `STRIPE_SECRET`         |                                                                                                        |
| `STRIPE_WEBHOOK_SECRET` | Required. Without it, `/stripe/webhook` returns 404 in production instead of accepting unsigned events |
| `REVERB_APP_SECRET`     |                                                                                                        |

If a variable is forgotten, the defaults stay safe: production mode, debug off, Telescope off, the Stripe webhook route disabled, and Secure cookies whenever `APP_URL` is `https`.

## Suggested NetworkPolicies

- **backend:** ingress only from the Gateway, port 8080.
- **reverb:** ingress from the Gateway and from the backend and Horizon pods (publishing), port 8080.
- **horizon:** its workers fetch user-supplied URLs. The app already refuses private, loopback and link-local targets (`app/Support/HostGuard.php`). As a second layer, allow egress to DNS, PostgreSQL, Redis, Reverb, SMTP and the internet, and deny the cluster's internal ranges and `169.254.169.254`.
- **PostgreSQL and Redis:** ingress only from the PHP workloads.

## Secrets and the images

No image contains a secret:

- `.dockerignore` keeps every `.env*` file, `auth.json`, keys and certificates, `storage/` and `.git` out of the build context.
- The Dockerfiles copy named folders only.
- The only build arg is the public Reverb key.

Pass all secrets at runtime through Kubernetes Secrets, never as build args.
