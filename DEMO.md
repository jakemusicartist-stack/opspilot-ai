# 2-Minute Demo Script

- **0:00 – 0:15 | Hook & Setup (`/onboarding` → `/`)**
  - Show OpsPilot opening directly with zero login friction into 4-step institute onboarding (or populated Dashboard).
  - Point out the **`Demo Mode`** header pill, **`Plan: Demo`** sidebar badge, and live zero-hardcoding KPIs.

- **0:15 – 0:45 | Grounded WhatsApp Inquiry & Guardrail (`/inbox` & `/agent-logs`)**
  - Click **New inquiry** in `/inbox` and submit `"Hi, what are the fees for Class 11 JEE?"` for parent `Neha Agarwal`.
  - Highlight the instant reply quoting `Rs 25,000` and exact batch times (`4:00 PM, 6:00 PM`) directly from `Courses`.
  - Show a second inquiry for an unlisted topic (e.g., `"Do you teach French?"`) -> agent refuses to hallucinate and replies `"Thanks for your message. Let me confirm with the institute and get back by tomorrow."`
  - Expand the trace in `/agent-logs` (`Input → Intent → Retrieved → Draft → Verifier → Action`).

- **0:45 – 1:10 | Qualification & Demo Booking (`/inbox` → `/bookings`)**
  - Click **Simulate parent reply** in Neha's thread -> lead automatically qualifies (`Qualified`).
  - Click **Book demo** -> confirm date & `6:00 PM` -> point out the `system` confirmation message in `/inbox`, `Booked` status, and new entry in `/bookings`.

- **1:10 – 1:40 | Owner Approval Gate on Money (`/invoices` → `/approvals` → `/invoices`)**
  - Create invoice `INV-001` for Neha (`₹25,000`). Point out that it starts in **`Pending approval`**, **`Collected this month` stays ₹0**, and **Mark paid** is locked.
  - Switch to `/approvals` -> show the `Demo Mode` banner -> click **Approve & send**.
  - Return to `/invoices` -> `INV-001` is now `Sent` -> click **Mark paid** -> both invoice and lead transition to **`Paid`**, and Dashboard `Collected this month` updates live.

- **1:40 – 2:00 | Rejection Safety, 24h Cooldown & Portability (`/leads` & `/settings`)**
  - Briefly mention/demonstrate: rejecting an invoice returns it to `Draft` without leaking to Inbox/Logs (`INV-002` is never reused), and clicking **Send follow-up** twice within 24h triggers the cooldown guardrail.
  - Open **Settings → Data** (`/settings`) -> click **Export data** to show full single-file browser portability (`opspilot-backup-YYYY-MM-DD.json`).
