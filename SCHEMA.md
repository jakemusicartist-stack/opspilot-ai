# Data Schema (`opspilot.local.v1`)

All collections live inside a single JSON document in `window.localStorage` under key `opspilot.local.v1` (`src/lib/local-store.js`). Every record is stamped with `id`, `created_date`, and `updated_date` via `stamp()`.

---

## Root Document

```json
{
  "institute": null,
  "lastInvoiceNumber": 0,
  "courses": [],
  "leads": [],
  "bookings": [],
  "invoices": [],
  "approvals": [],
  "agentRuns": [],
  "conversations": [],
  "messages": []
}
```

---

## Tables & Rules

### 1. `institute` (institutes)
- **Fields:** `id`, `name`, `phone`, `city`, `owner_name`, `hours_start`, `hours_end`, `working_days[]`, `faqs[]`, `plan` (`"Demo"`), `onboarding_complete`, `notify_new_lead`, `notify_approval`, `notify_overdue`, `auto_reply_faqs`, `auto_follow_up`, `auto_reminder`, `autonomy_level` (`"draft_only" | "auto_faqs" | "auto_book"`).
- **Rules:** Maximum **1** institute per workspace (`createInstitute` returns `{ existing: true }` if already present). All operations call `requireInstitute(state)`.

### 2. `courses`
- **Fields:** `id`, `institute_id`, `name`, `fees` (number > 0), `batch_times[]`, `description`.
- **Rules:**
  - `name` must be non-empty and `fees > 0`.
  - Deleting a course removes it from `courses`, while existing leads and invoices preserve their historical `course_interested` / `course` string.
  - Default onboarding seeds: `Class 11 JEE` (25000), `Class 12 NEET` (28000), `Foundation 9-10` (15000).

### 3. `leads`
- **Fields:** `id`, `institute_id`, `name`, `phone`, `class_name`, `course_interested`, `status`, `follow_up_at`, `last_follow_up_at`, `next_follow_up`, `demo_at`, `inquiry_at`, `last_reply_at`, `source` (`"WhatsApp"`), `notes`.
- **Allowed `status` values:** `"New"`, `"Qualified"`, `"Booked"`, `"Paid"`, `"Lost"`.
- **Rules:**
  - Created via `simulateInquiry` with a 120-second duplicate phone guard.
  - Editable fields via `updateLead`: `notes`, `status`, `class_name`, `course_interested`, `follow_up_at`.
  - Transitions to `"Paid"` automatically when a linked invoice is marked paid; `"Booked"` when a demo is booked/rescheduled.

### 4. `conversations`
- **Fields:** `id`, `institute_id`, `lead_id`, `lead_name`, `phone`, `last_message`, `last_message_at`, `unread`, `status`.
- **Rules:** One conversation per `lead_id` (`conversationFor(state, leadId)`). Sorted newest `last_message_at` first in `loadWorkspace()`.

### 5. `messages`
- **Fields:** `id`, `institute_id`, `conversation_id`, `lead_id`, `direction` (`"inbound" | "outbound" | "system"`), `body`, `is_approved`, `status`.
- **Rules:**
  - Sorted oldest `created_date` first (`loadWorkspace()`), with `inbound` prioritized on tie-break timestamps in UI threads.
  - Money/follow-up outbound messages are appended **only** after approval (`decideApproval` with `decision === "approve"`).

### 6. `bookings`
- **Fields:** `id`, `institute_id`, `lead_id`, `lead_name`, `course`, `date` (`YYYY-MM-DD`), `time` (`HH:mm`), `status` (`"Scheduled" | "Done" | "Missed"`).
- **Rules:**
  - Duplicate guard prevents booking the exact same `lead_id + date + time`.
  - Creating a booking sets `lead.status = "Booked"`, `lead.demo_at`, and appends a `"system"` message to the conversation.
  - Rescheduling (`updateBooking` with `date` + `time`) updates `lead.demo_at` and resets `lead.status = "Booked"`.

### 7. `invoices`
- **Fields:** `id`, `institute_id`, `invoice_no` (`INV-001`, ...), `lead_id`, `lead_name`, `course`, `amount`, `status`, `due_date`, `paid_at`, `note`, `items[]`.
- **Allowed `status` values:** `"Pending approval"`, `"Sent"`, `"Overdue"`, `"Paid"`, `"Draft"`.
- **Rules:**
  - Always created with `status: "Pending approval"` and a matching `Invoice` approval item.
  - 60-second duplicate guard on same `lead_id + amount`.
  - Cannot be marked `"Paid"` while `"Pending approval"` or `"Draft"` (`markInvoicePaid` allows only `"Sent"` or `"Overdue"`).
  - Rejection returns invoice to `"Draft"`.

### 8. `approvals`
- **Fields:** `id`, `institute_id`, `type` (`"Invoice" | "Follow-up" | "Payment"`), `lead_id`, `to_name`, `to_phone`, `message_preview`, `payload` (`{ invoice_id }` or `{ lead_id }`), `status` (`"Pending" | "Approved" | "Rejected"`), `reason`, `decided_at`.
- **Rules:**
  - Pending deduplication: only 1 pending `Follow-up` per `lead_id` and 1 pending `Payment` reminder per `invoice_id`.
  - Only `"Pending"` approvals can be decided (`decideApproval` is idempotent if already decided).

### 9. `agentRuns` (`agent_runs`)
- **Fields:** `id`, `institute_id`, `lead_id`, `lead_name`, `input_message`, `intent` (`"Lead" | "Invoice" | "Follow-up"`), `retrieved_record`, `draft_message`, `cost`, `latency_ms`, `outcome` (`"Sent" | "Awaiting approval"`), `trace` (`[{ label, value }]`).
- **Rules:** Written on inquiry, parent reply, booking, invoice creation (awaiting approval), and approval execution (sent). Never written when an approval is rejected.

### 10. `lastInvoiceNumber`
- **Type:** Non-negative integer stored at the root of the workspace document.
- **Rules:** Computed as `Math.max(stored, highestInvoiceNumber(state.invoices)) + 1` on invoice creation and persisted in backups (`local-backup.js` + `replaceState`). Never decrements or reuses numbers even if invoices are rejected or deleted.
