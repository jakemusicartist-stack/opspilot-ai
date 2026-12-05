# Setup & Testing Guide

## Prerequisites
- **Node.js:** v20+ recommended (verified on **Node v24.21.0** and **npm 11.19.0**)
- Modern browser (Chrome, Edge, Firefox, or Safari)

> **Offline / Inter Font Note:** `src/routes/__root.jsx` loads `Inter` from Google Fonts and falls back to system fonts (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif`) if offline.

---

## 1. Install & Run Locally

```bash
npm install
npm run dev
```

Open **`http://localhost:5173/`** in your browser.

> **Troubleshooting notes:**
> - **Windows PowerShell (`npm.ps1` execution policy disabled):** Use `npm.cmd install` and `npm.cmd run dev`.
> - **If `npm install` fails with `ERESOLVE` (when installing without a lockfile):** Run `npm install --legacy-peer-deps`.
> - **If a custom npm mirror is missing `@tanstack/query-core`:** Pass `--registry=https://registry.npmjs.org`.

To verify a production build:

```bash
npm run build
```

---

## 2. Test the Full Lead-to-Paid Loop (2 Minutes)

1. **Onboarding (`/onboarding`):**
   - Step 1: Enter Institute name (e.g., `Shikhar Classes`), Phone (`9876543210`), City (`Kota`), Owner name (`Raghav`), click **Continue**.
   - Step 2: Keep or edit the 3 default courses (`Class 11 JEE` ₹25,000, `Class 12 NEET` ₹28,000, `Foundation 9-10` ₹15,000), click **Continue**.
   - Step 3–4: Click **Continue** → **Start using OpsPilot**.
2. **Simulate WhatsApp Inquiry (`/inbox`):**
   - Click **New inquiry**.
   - Enter Name `Neha Agarwal`, Phone `9876543210`, Message `Hi, what are the fees for Class 11 JEE?`, click **Start conversation**.
   - Verify the agent replies quoting exact fees (`Rs 25,000`) and batches (`4:00 PM, 6:00 PM`).
3. **Simulate Unknown Course Inquiry (`/inbox`):**
   - Click **New inquiry**, send `Do you have Spanish language classes?`.
   - Verify fallback reply: `"Thanks for your message. Let me confirm with the institute and get back by tomorrow."` and check `/agent-logs` for `No matching course record`.
4. **Qualify & Book Demo (`/inbox` → `/bookings`):**
   - Open Neha's thread and click **Simulate parent reply** → lead moves to `Qualified`.
   - Click **Book demo** → **Confirm demo** → lead becomes `Booked`, system line appears in chat, and booking appears in `/bookings`.
5. **Create & Approve Invoice (`/leads` → `/approvals` → `/invoices`):**
   - Open `/invoices`, click **Create invoice** for Neha → `INV-001` starts as `Pending approval` (with `Mark paid` disabled).
   - Open `/approvals`, click **Approve & send** on `INV-001` → status becomes `Sent`, outbound message posts in `/inbox`, and log records in `/agent-logs`.
   - Return to `/invoices` and click **Mark paid** → invoice and lead become `Paid`, and Dashboard `Collected this month` updates.

---

## 3. Test Guardrails (Notes, Reject, Follow-Up 24h)

- **Notes (`/leads` → open Lead Drawer):**
  - Verify **Save notes** is disabled when empty. Type a note, click **Save notes** → toast `"Note saved"`, refresh the page, and confirm the note persists.
- **Reject Invoice (`/approvals`):**
  - Create a second invoice (`INV-002`), go to `/approvals`, click **Reject**, optionally enter a reason, confirm.
  - Verify `INV-002` returns to `Draft` in `/invoices`, 0 new messages appear in `/inbox`, 0 new logs appear in `/agent-logs`, and the **next** invoice created is `INV-003` (never reusing `INV-002`).
- **24-Hour Follow-Up (`/leads` → open Lead Drawer on an active non-Paid/non-Lost lead):**
  - Click **Send follow-up** → approve it in `/approvals`.
  - Re-open the same lead's drawer and click **Send follow-up** again → red error appears: `"Follow-up already sent in last 24h. Try again after ..."` and no new approval is queued.

---

## 4. Export / Import Backup JSON & Reset Workspace

- **Export:** Go to **Settings → Data** (`/settings`), click **Export data** to download `opspilot-backup-YYYY-MM-DD.json`.
- **Import:** Click **Import data**, select a `.json` backup, inspect the record-count preview modal, and click **Import and replace**.
- **Reset Workspace:** Open browser DevTools Console and run:
  ```js
  localStorage.removeItem("opspilot.local.v1");
  location.reload();
  ```
  The app immediately returns to `/onboarding`.
