# Backup & Rollback Runbook — LovelyCrafts (`#26` & `#31`)

Last updated: 30 Dec 2026.

## 1. Automated Daily Firestore Backups (`#26`)

> [!IMPORTANT]
> Complete this once in the **Google Cloud / Firebase Console** — repo code cannot enable managed backups.

1. Open **Google Cloud Console** → **Firestore** → **Backups** (same project as `lovelycrafts.in`).
2. Confirm **Blaze** billing is active.
3. Click **Schedule Backup**:
   - Database: `(default)`
   - Recurrence: **Daily**
   - Retention: **14 days** (or 30 days for extra safety)
4. Also consider enabling **Point-in-Time Recovery (PITR)** (7-day window) under **Firestore** → **Databases** → `(default)` → **Point-in-time recovery**.

### Mandatory One-Time Restore Test
A backup you have never restored is not a backup:
1. Pick one recent daily backup in **Firestore → Backups**.
2. Restore it to a **new temporary database ID** (e.g. `restore-drill-2026-12`), **never** overwriting `(default)`.
3. Verify the restored database contains recent `notes`, `coupons`, `creators`, and `settings/pricing` documents.
4. Record the drill date below and delete the temporary database to avoid storage charges.

| Drill Date | Verified By | Backup Timestamp | Collections Spot-Checked | Status |
|---|---|---|---|---|
| _pending_ | Chandan | — | `notes`, `coupons`, `settings/pricing` | Pending |

---

## 2. Vercel Instant Rollback (`#31`)

1. Open **Vercel Dashboard** → select `lovelycrafts.in` (or `admin.lovelycrafts.in`).
2. Click **Deployments**.
3. Locate the previous **Ready** production deployment.
4. Click `⋯` → **Instant Rollback** → confirm.
5. Verify `/templates`, `/create`, and a live `/p/[slug]` link within 60 seconds.

---

## 3. Structured Log Search (`#27`)

In **Vercel → Logs**, filter by JSON `event` field:
- `order_created` / `order_reused` — Razorpay order creation & idempotency reuse
- `quote_generated` / `coupon_invalid` — checkout quote & coupon checks
- `payment_verified` / `payment_already_settled` — Razorpay verification
- `webhook_settled` / `webhook_idempotent_skip` — Razorpay webhook replay safety
- `rate_limited` — blocked brute-force/spam requests (HTTP `429`)

All sensitive keys (`secret`, `signature`, `token`, `email`, `phone`, `message`) are automatically redacted by `lib/logger.js`.
