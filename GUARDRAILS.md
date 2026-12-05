# Verifier & Safety Guardrails

All 7 verifier guardrails are enforced directly in `src/lib/local-ops.js` and `src/lib/local-store.js`.

---

## Rule 1 — Course Grounding & Unknown Course Escalation
- **Enforcement:** `matchCourse(courses, text)` scores course name tokens against the inquiry and requires **`bestScore >= 2`** (`src/lib/local-ops.js`).
- **When Matched:** Quotes exact `course.name`, `course.fees` (`Rs {fee}`), and `course.batch_times`:
  > `"Hi {firstName}, thanks for reaching out to {institute.name}. {course.name} fees are Rs {fee}, with batches at {batches}. Shall I book a free demo class for you?"`
- **Fallback (Unknown Course):** Never invents a price. Logs `retrieved_record: "No matching course record"` and replies:
  > `"Thanks for your message. Let me confirm with the institute and get back by tomorrow."`

## Rule 2 — Owner Approval Gate on All Invoices
- **Enforcement:** `createInvoice` always creates the invoice in `status: "Pending approval"` and pushes an `Invoice` item to `approvals`.
- **Payment Guard (`markInvoicePaid`):** Rejects any attempt to mark a non-approved invoice (`Pending approval` or `Draft`) as paid:
  > `"Approve this invoice in Approvals before marking it paid"`
- **Dashboard & Totals Guard:** `Pending approval` invoices contribute `Rs 0` to `Sent`, `Paid`, and `Overdue` totals until approved.

## Rule 3 — 24-Hour Follow-Up Cooldown & Closed-Lead Block
- **Enforcement (`sendFollowUp`):**
  1. Blocks closed leads (`status === "Paid" || status === "Lost"`):
     > `"This lead is closed, so follow-ups are off."`
  2. Prevents duplicate pending follow-ups for the same lead (returns `{ duplicate: true }`).
  3. Blocks sending a new follow-up within 24 hours (`DAY = 86400000` ms) of `lead.last_follow_up_at`:
     > `"Follow-up already sent in last 24h. Try again after {Month Day}, {h:mm AM/PM}."`
- **Message Template:**
  > `"Hi {lead.name}, still interested in {lead.course_interested || \"our course\"}? We have a demo slot tomorrow."`

## Rule 4 — Clean Rollback on Approval Rejection
- **Enforcement (`decideApproval` with `decision === "reject"`):**
  - Appends **0 messages** to `conversations`/`messages`.
  - Appends **0 entries** to `agentRuns`.
  - If `type === "Invoice"`, sets the linked invoice's `status` back to `"Draft"`.
  - If `type === "Payment"` (reminder), leaves the linked invoice's status unchanged (e.g., stays `"Sent"`).
  - Records `status: "Rejected"`, optional `reason`, and `decided_at`.

## Rule 5 — Monotonic Invoice Numbering
- **Enforcement (`nextInvoiceNumber` & `highestInvoiceNumber`):**
  - Uses persistent root counter `state.lastInvoiceNumber` (`INV-001`, `INV-002`, ...).
  - Never derives the next number from `state.invoices.length`.
  - Rejecting or deleting an invoice never frees or reuses its number.

## Rule 6 — Duplicate & Double-Click Prevention
- **Enforcement:**
  - **Inquiry:** Same phone within `120000` ms (2 min) returns existing lead (`duplicate: true`).
  - **Booking:** Same `lead_id + date + time` returns existing booking (`duplicate: true`).
  - **Invoice:** Same `lead_id + amount` within `60000` ms (60 sec) returns existing invoice (`duplicate: true`), paired with disabled submit button while `pending`.
  - **Pending Approvals:** Pending `Follow-up` per `lead_id` and pending `Payment` reminder per `invoice_id` deduplicate cleanly.

## Rule 7 — Validation & Demo Mode Isolation
- **Enforcement:**
  - Required-field checks throw descriptive errors (`"Name, phone and message are required"`, `"Pick a date and time"`, `"Amount must be greater than zero"`, `"Course name and fees are required"`, `"Write a message first"`).
  - Backup import (`parseBackup` in `src/lib/local-backup.js`) validates JSON structure, `app === "opspilot"`, `version <= 1`, and previews counts before touching `localStorage`:
    > `"That file is not a JSON backup. Pick the .json file you exported from OpsPilot."`
    > `"That backup was made by a different app."`
  - **Demo Mode** runs 100% locally in the browser with no real payment gateway or external messaging calls.
