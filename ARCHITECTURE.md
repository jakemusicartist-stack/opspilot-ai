# Architecture

## Overview

OpsPilot is a client-first **TanStack Start + React 19** application where all workspace data lives in the browser (`localStorage` under `opspilot.local.v1`) and all business operations execute synchronously through a deterministic operations layer (`src/lib/local-ops.js`).

---

## Request & Data Flow Path

```text
UI Event (Screen / Modal / Drawer)
  │
  ▼
useAction(op)  [src/lib/workspace.jsx]
  │  sets pending=true, invokes operation, refreshes React context
  ▼
Deterministic Business Rules  [src/lib/local-ops.js]
  │  validates inputs, checks guardrails, runs verifier logic, builds trace
  ▼
Atomic State Mutator  [src/lib/local-store.js :: mutate()]
  │  structuredClone(readState()) -> apply change -> writeState() -> localStorage
  │  notifies all subscribers via subscribe()
  ▼
WorkspaceProvider  [src/lib/workspace.jsx]
  │  loadWorkspace() sorts collections and updates all subscribed screens
```

### Routing & SSR Shell
- **`src/routes/__root.jsx`:** HTML shell (`HeadContent`, `Scripts`), global `Toaster` (`sonner`), `DefaultCatchBoundary`, `NotFound`.
- **`src/routes/_authed.jsx`:** Sets `ssr: false` for the interactive workspace, wraps routes in `WorkspaceProvider` + `Shell`, and redirects to `/onboarding` whenever `data.institute === null`.
- **`src/router.jsx` / `src/start.js` / `src/server.js`:** TanStack Start router + SSR streaming handler without external auth or Base44 middleware.

---

## Core Engineering Principles

1. **Zero Hallucinated Prices:** Course quotes are never free-generated. `matchCourse` (`src/lib/local-ops.js`) requires at least 2 matching tokens against saved `courses`; otherwise the agent escalates instead of guessing.
2. **Human-in-the-Loop Money Gate:** Every `Invoice`, `Payment` reminder, and `Follow-up` message enters `approvals` (`status: "Pending"`) before any outbound message or invoice status transition occurs.
3. **Immutable Audit Trace:** Every automated or approved action appends a 6-step `trace` (`Input`, `Intent`, `Retrieved`, `Draft`, `Verifier`, `Action`) to `agentRuns`, visible in `/agent-logs`.
4. **Monotonic Sequence Safety:** `lastInvoiceNumber` is stored separately from `invoices.length` and only increments forward (`Math.max(stored, highestInvoiceNumber(invoices)) + 1`), preventing reuse after rejection or deletion.
5. **Clean Portability:** `src/lib/local-backup.js` exports a versioned JSON envelope (`app: "opspilot"`, `version: 1`) and validates/normalizes imports before calling `replaceState()`.

---

## Deterministic Orchestrator & Verifier Flow

Each inbound message or action passes through deterministic parsing + record lookup + verifier checks before writing outbound messages or logs:

1. **Input Ingestion:** `simulateInquiry`, `simulateParentReply`, `bookDemo`, `createInvoice`, `sendFollowUp`, `sendInvoiceReminder`.
2. **Structured Extraction:** Regex/token extractors (`matchCourse`, `parseClass`, `parseBatch`, `parseName`).
3. **Record Retrieval:** Looks up `state.courses`, `state.leads`, `state.bookings`, `state.invoices`.
4. **Verifier Layer (Between Agent & Side-Effect):**
   - Course match threshold (`>= 2` tokens)
   - Duplicate/idempotency windows (120s inquiry, duplicate booking, 60s invoice, pending approval dedupe)
   - Approval gate on money messages (`Pending approval` -> `Sent` only via `decideApproval`)
   - 24-hour follow-up cooldown & closed-lead block (`Paid` / `Lost`)
5. **Tool Execution & Trace:** Persists entities + writes `agentRuns` entry.

---

## UI Design Tokens

Defined in `src/index.css` and `tailwind.config.js`:

- **Canvas Background:** `#F5F5F7` (`--background: 240 11% 96%`)
- **Card Surface:** `#FFFFFF` with 1px hairline border `#E8E8ED`
- **Primary Ink:** `#1D1D1F`
- **Secondary Ink:** `#86868B` (`#AEAEB2` tertiary)
- **Primary Action (Blue):** `#0071E3`
- **Success (Green):** `#34C759` (`#1B7F3B` text on `#E6F9EA`)
- **Destructive / Error (Red):** `#FF3B30` (`#D70015` text on `#FFE9E7`)
- **Warning / Demo (Amber):** `#9A6700` on `#FFF4D6` / `#FFF9E5`
- **Radii:** `10px` (`rounded-[10px]`) on inputs/buttons/segmented controls, `12px` (`rounded-xl`) on cards
- **Typography:** `Inter` with system UI fallback (`-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif`)
- **Constraint:** Solid surfaces only — **no gradients, no purple, no neon**.

---

## Tech Stack & Security

- **Framework:** React 19, TanStack Start, TanStack Router, TanStack Query
- **Styling & UI:** Tailwind CSS v3, Radix UI Primitives (`@radix-ui/react-dialog`), `lucide-react`, `sonner`
- **Build:** Vite 8
- **Security Posture:**
  - Zero backend secrets, API keys, or tokens stored or shipped in the client bundle.
  - All data remains strictly in the user's browser `localStorage` unless explicitly exported as a `.json` file by the user.
  - No live payment gateway or external messaging webhooks execute in Demo Mode.
