# OpsPilot — Lead to Paid

OpsPilot is an operations cockpit for coaching institutes that turns incoming WhatsApp inquiries into qualified leads, booked demo classes, owner-approved invoices, and tracked admissions — with deterministic course-fee grounding and human-in-the-loop approval for every money message.

- **Live Base44 URL:** `<LIVE_BASE44_URL_PLACEHOLDER>`
- **Demo Video:** `<DEMO_VIDEO_URL_PLACEHOLDER>`

> **Transparency Note:** Built originally on **Base44** (TanStack Start + React + Tailwind + shadcn/Radix). This repository exports the standalone offline-capable browser codebase (`src/`), with Base44 platform-only wiring (`base44/`, `src/api/base44Client.js`, `src/lib/app-params.js`, `src/lib/auth-middleware.js`, `src/lib/error-capture*.js`, `wrangler.jsonc`) removed and all state backed by browser `localStorage` (`opspilot.local.v1`). Note that `package.json` retains the original template dependency list; if your clone does not use Base44's live server, see `SETUP.md` for running locally with `npm install` + `npm run dev`.

---

## The Core Loop in 6 Steps

1. **Onboard Institute & Courses (`/onboarding`):** 4-step setup with pre-filled sample courses (`Class 11 JEE` ₹25,000, `Class 12 NEET` ₹28,000, `Foundation 9-10` ₹15,000).
2. **Simulate WhatsApp Inquiry (`/inbox` or `/`):** Parent asks about a course. The agent matches against saved `courses` (`>= 2` token match), quotes exact fees and batch times, creates `1 lead + 1 conversation + 2 messages + 1 agentRuns log`, or escalates unknown courses without guessing.
3. **Qualify & Book Demo (`/inbox`, `/leads`, `/bookings`):** Parent replies with class/batch preference (lead becomes `Qualified`), owner or drawer books a demo slot (lead becomes `Booked`, system line added to conversation, booking logged in `/bookings`).
4. **Create Invoice (`/leads` or `/invoices`):** Generates sequential `INV-001`, `INV-002`... starting in **`Pending approval`** (collected/overdue totals stay ₹0 until approved).
5. **Owner Approval Gate (`/approvals`):** Every `Invoice`, `Follow-up`, and `Payment` reminder waits in Approvals. Approving an invoice moves it to `Sent`, posts the message to `/inbox`, and logs the run; rejecting returns the invoice to `Draft` with 0 Inbox messages and 0 logs.
6. **Mark Paid & Export Backup (`/invoices`, `/settings`):** Once approved (`Sent` / `Overdue`), `Mark paid` marks both invoice and lead `Paid` (simulated in Demo Mode). Full workspace JSON export/import lives under **Settings → Data**.

---

## Scope

### In Scope
- 4-step institute onboarding (max 1 institute per browser workspace)
- Deterministic inquiry handler, parent reply simulator, and `Agent Logs` decision trace
- Leads CRM with search, status/course/date filters, notes, and 24-hour follow-up rate limiting
- Demo booking & rescheduling with native date/time controls
- Invoices with monotonic `INV-XXX` numbering and mandatory `Approvals` gate
- Browser-local persistence (`localStorage`) + validated JSON backup export/import
- Responsive desktop sidebar + 6-tab mobile bottom bar (`Home`, `Inbox`, `Leads`, `Invoices`, `Approvals`, `More`)

### Out of Scope (Demo Mode)
- Real WhatsApp Business API / Meta webhook delivery
- Real payment gateway / Razorpay / Stripe charge execution (**Demo Mode** only — no real money moves)
- Multi-user authentication, roles, or cloud database sync

---

## Demo Mode

Every screen displays a **`Demo Mode`** pill in the header, the sidebar reads **`Plan: Demo`**, and money-related surfaces (`Invoices`, `Approvals`, `Settings`, and the `Create invoice` modal) show an explicit Demo Mode notice confirming that payments are simulated and no real funds move.

---

## Repository Structure

```text
opspilot-github-ready/
├── README.md
├── ARCHITECTURE.md
├── SCHEMA.md
├── GUARDRAILS.md
├── SETUP.md
├── DEMO.md
├── AUDIT.md
├── .gitignore
├── package.json
├── package-lock.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── jsconfig.json
├── components.json
└── src/
    ├── index.css
    ├── router.jsx
    ├── server.js
    ├── start.js
    ├── routeTree.gen.ts
    ├── components/
    │   ├── DefaultCatchBoundary.jsx
    │   ├── NotFound.jsx
    │   ├── ui/
    │   │   ├── button.jsx
    │   │   └── sonner.jsx
    │   └── ops/
    │       ├── BookDemoModal.jsx
    │       ├── ConfirmDialog.jsx
    │       ├── CourseModal.jsx
    │       ├── DataTransfer.jsx
    │       ├── DemoBanner.jsx
    │       ├── InvoiceModal.jsx
    │       ├── LeadDrawer.jsx
    │       ├── MoreMenu.jsx
    │       ├── Shell.jsx
    │       ├── SimulateInquiryModal.jsx
    │       ├── StatCard.jsx
    │       ├── statusMeta.js
    │       └── ui.jsx
    ├── lib/
    │   ├── local-backup.js
    │   ├── local-ops.js
    │   ├── local-store.js
    │   ├── query-client.js
    │   ├── utils.js
    │   └── workspace.jsx
    └── routes/
        ├── __root.jsx
        ├── _authed.jsx
        └── _authed/
            ├── index.jsx
            ├── inbox.jsx
            ├── leads.jsx
            ├── bookings.jsx
            ├── invoices.jsx
            ├── approvals.jsx
            ├── agent-logs.jsx
            ├── courses.jsx
            ├── settings.jsx
            └── onboarding.jsx
```
