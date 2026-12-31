# Stage 1 Foundation — API & RBAC Reference

Base URL: `/api/v1`

All responses follow a consistent JSON envelope:

```json
// Success
{ "success": true, "data": {}, "meta": {} }

// Error
{ "success": false, "error": { "code": "ERROR_CODE", "message": "...", "details": [] }, "requestId": "..." }
```

## Authentication Model

- **Access token**: Short-lived JWT (`15m` default) passed via `Authorization: Bearer <token>`.
- **Refresh token**: Random 48-byte opaque token stored as a SHA-256 hash in PostgreSQL `sessions`. Sent via `HttpOnly` cookie `college_erp_rt` (scoped to `/api/v1/auth`) and optionally accepted in the JSON request body for non-browser clients.
- **Rotation & reuse detection**: Calling `/auth/refresh` revokes the previous session and issues a new pair. Presenting a previously revoked refresh token revokes **all** active sessions for that user and logs `AUTH_REFRESH_REUSE_DETECTED`.
- **Password change invalidation**: Tokens issued before `passwordChangedAt` are rejected by the `authenticate` middleware.
- **Account lockout**: `MAX_FAILED_LOGIN_ATTEMPTS` (default `5`) consecutive failed logins lock the account for `LOCKOUT_DURATION_MINUTES` (default `15`).

## Endpoints

### Health
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | Public | Liveness probe |
| GET | `/health/ready` | Public | Readiness probe (`SELECT 1` on PostgreSQL) |

### Auth (`/auth`)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | Public (rate limited) | Public sign-up; always assigns `APPLICANT`; requires DPDP consent |
| POST | `/auth/login` | Public (rate limited) | Sign in with email/password |
| POST | `/auth/refresh` | Refresh cookie/body (rate limited) | Rotate refresh token & issue new access token |
| POST | `/auth/logout` | Optional | Revoke current session & clear refresh cookie |
| POST | `/auth/logout-all` | Bearer | Revoke all active sessions for current user |
| GET | `/auth/me` | Bearer | Get current user profile, role & permissions |
| POST | `/auth/change-password` | Bearer | Change own password & revoke all sessions |
| GET | `/auth/consents` | Bearer | View own DPDP consent history |
| POST | `/auth/consents` | Bearer | Record a consent grant or withdrawal |

### Users (`/users`)
| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/users` | `users:read` | List users (paginated, search, role, isActive, sort) |
| GET | `/users/:id` | `users:read` | Get user detail with active session count |
| POST | `/users` | `users:create` | Create staff/faculty/admin account |
| PATCH | `/users/:id` | `users:update` | Update profile, status, or role (self-lockout guarded) |
| DELETE | `/users/:id` | `users:delete` | Soft-delete user & revoke sessions |
| POST | `/users/:id/reset-password` | `users:reset_password` | Admin password reset & revoke sessions |
| POST | `/users/:id/revoke-sessions` | `users:revoke_sessions` | Force-logout user |

> Only `SUPER_ADMIN` can create, modify, reset passwords, revoke sessions for, or assign the `SUPER_ADMIN` role.

### Roles & Permissions (`/roles`, `/permissions`)
| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/roles` | `roles:read` | List roles with permission keys & user counts |
| GET | `/roles/:id` | `roles:read` | Get single role |
| POST | `/roles` | `roles:manage` | Create custom role |
| PATCH | `/roles/:id` | `roles:manage` | Update description or permissions (`SUPER_ADMIN` permissions protected) |
| DELETE | `/roles/:id` | `roles:manage` | Delete custom unused role (`isSystem` roles protected) |
| GET | `/permissions` | `roles:read` | List permission catalog (optional `?module=`) |

### Audit Logs (`/audit-logs`)
| Method | Path | Permission | Description |
|--------|------|------------|-------------|
| GET | `/audit-logs` | `audit:read` | List audit logs (filter by `actorId`, `action`, `entityType`, `entityId`, `statusCode`, `from`, `to`, `search`) |
| GET | `/audit-logs/:id` | `audit:read` | Get single audit log entry |

Sensitive keys (`password`, `passwordHash`, `refreshToken`, `token`, `authorization`, `cookie`, `secret`, etc.) are automatically redacted to `[REDACTED]` before persisting to `audit_logs`.

## DPDP Act 2023 Notes (Stage 1)
- Public sign-up requires explicit `consentAccepted: true` and writes an immutable `ConsentLog` row (`ACCOUNT_AND_ADMISSIONS_PROCESSING`).
- Only minimal fields (`email`, `fullName`, optional `phone`, password hash) are collected in Stage 1.
- Verifiable parental consent for applicants under 18 will be implemented in Stage 3 (Admissions).
- Legal review of consent notices, retention schedules, and grievance redressal workflows is required before production launch.
