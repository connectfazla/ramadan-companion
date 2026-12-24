# Hosting reminders

Run **one always-on instance** with HTTPS and a persistent disk. The Node process checks SQLite every five seconds, even when nobody visits. Sleeping or scaling to zero stops that check. Multiple senders can deliver duplicates.

## Host comparison

Official prices checked 24 December 2026, in USD. The Render example uses 2 GB of disk and the others 1 GB. They exclude traffic, tax and extra backup charges.

| Host and pricing | Monthly cost | Always on | Persistent disk | HTTPS |
| --- | --- | --- | --- | --- |
| [Render](https://render.com/pricing) | $7.50 on a Hobby workspace ($7 for 512 MB + $0.50 for a 2 GB disk) | Yes on paid web services. [Free sleeps after 15 minutes](https://render.com/docs/free). | [Disk](https://render.com/docs/disks) at $0.25/GB per month | [Managed on the service URL](https://render.com/docs/web-services) |
| [Railway Hobby](https://railway.com/pricing) | $5 minimum includes $5 of usage. Pay for any excess. | Yes, leave [Serverless](https://docs.railway.com/deployments/serverless) off | [Volume](https://docs.railway.com/volumes) usage counts toward the minimum at [$0.15/GB per month](https://docs.railway.com/pricing/plans) | [Automatic certificates](https://docs.railway.com/networking/public-networking) |
| [Fly.io](https://docs.fly.io/about/pricing) | $3.84 for 30 days in Ashburn ($3.69 shared-cpu-1x, 512 MB + $0.15 disk), before credits | Yes, set [`auto_stop_machines = "off"`](https://docs.fly.io/launch/autostop-autostart) | Fly Volume at $0.15/GB per month | [Managed on the fly.dev URL](https://docs.fly.io/networking/custom-domain) |

Fly.io lists a $5 monthly credit for eligible personal Free organizations with a card. Exceeding it automatically moves the organization to Developer. Machine rates vary by region.

## Recommended setup

**Render** has predictable compute and disk costs and keeps its paid web service running without a separate sleep setting.

1. Create a Docker web service from the repository root. Select the paid 512 MB instance and keep one replica.
2. Before first start, attach a 2 GB persistent disk (about 10,000 people with every reminder on; watch its use and grow it) at `/data`. The image sets `DATA_DIR=/data` and runs as `node` (UID 1000). Ensure the mounted directory is writable by that user. A mount replaces the directory permissions in the image. [Railway documents a permissions caveat](https://docs.railway.com/volumes#permissions) for its volumes.
3. Set `CONTACT_URL` to your own working `mailto:` or `https:` contact. Leave the host's `PORT` in place. Set `TRUST_PROXY=1` only if a single trusted proxy sets or appends the client IP in `X-Forwarded-For` and clients cannot bypass it.
4. Use `/api/config` as a health check. Visit the HTTPS URL, enable reminders and send a test. Restart the instance and verify that the public key at `/api/config` stays the same and another test arrives.

## Running the image on your own host

From the repository root, with `CONTACT_URL` set in your shell, run

```sh
docker build -t ramadan-companion .
docker run -d --name ramadan-companion --restart unless-stopped \
  -p 127.0.0.1:3000:3000 -v ramadan-data:/data \
  -e CONTACT_URL ramadan-companion
```

Terminate HTTPS in a reverse proxy on the host and forward to `127.0.0.1:3000`. Allow outbound HTTPS to browser push services.

## Recovery

Back up the entire disk while the service is stopped, including `vapid.json`, `reminders.db` and any SQLite sidecar files. Keep backups private. If you supply both VAPID keys as secrets, preserve those separately. Losing the keys requires everyone to subscribe again.

Temporary failures retry after at least 30 seconds, subject to the provider's Retry-After header. Reminders expire ten minutes after their scheduled time. A crash or timeout after the provider accepts a message but before the server records success can cause a duplicate. Restoring an old backup can also replay recent reminders.
