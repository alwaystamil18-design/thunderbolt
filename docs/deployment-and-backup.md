# Stage 10: Deployment, Hardening, Backup & Restore

## Pre-Production Hardening Checklist
- Set `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=strict` (or `lax` if cross-site redirect is required).
- Generate strong random secrets for `JWT_ACCESS_SECRET` (48+ bytes) and `POSTGRES_PASSWORD`.
- Restrict `CORS_ORIGINS` to your exact HTTPS frontend domain(s).
- Rotate the seeded `SUPER_ADMIN` password immediately after first login.
- Terminate TLS (HTTPS) at your reverse proxy (Nginx / Caddy / Cloudflare / load balancer).
- Enable scheduled automated PostgreSQL backups and test restoration regularly.
- Review DPDP Act 2023 privacy notices, retention periods, and under-18 parental consent verification workflows with legal counsel.

## Deployment Steps
1. Build frontend: `npm.cmd run build:frontend` (serve `frontend/dist` via Nginx/CDN).
2. Deploy backend API with production environment variables.
3. Apply database migrations: `npm.cmd run prisma:migrate:deploy`.
4. Seed initial roles/permissions (first deploy only): `npm.cmd run prisma:seed`.
5. Start backend: `npm.cmd run start:backend` (managed by PM2 / systemd / container orchestrator).
6. Verify liveness (`/api/v1/health`) and readiness (`/api/v1/health/ready`).

## Backup & Restore (Windows PowerShell)
- **Backup:**
  ```powershell
  .\scripts\backup-db.ps1 -DatabaseUrl $env:DATABASE_URL
  ```
- **Restore:**
  ```powershell
  .\scripts\restore-db.ps1 -BackupFile .\backups\college_erp_YYYYMMDD_HHMMSS.sql -DatabaseUrl $env:DATABASE_URL
  ```
