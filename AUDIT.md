# V5 Spec Audit (`AUDIT.md`)

## Phase 1 Verification Table (All 18 Checks PASS)

| # | Spec Item | Result | File & Line Evidence |
|---|---|---|---|
| 1 | **NO LOGIN** | **PASS** | `src/routes/_authed.jsx:20-24`, `src/routeTree.gen.ts:79-90`, `src/components/ops/Shell.jsx:127-165` |
| 2 | **ONBOARDING** | **PASS** | `src/routes/_authed/onboarding.jsx:19-40,97-101`, `src/lib/local-ops.js:113-153` |
| 3 | **DASHBOARD** | **PASS** | `src/routes/_authed/index.jsx:30-75` |
| 4 | **INBOX** | **PASS** | `src/lib/local-ops.js:79-82,155-265`, `src/routes/_authed/inbox.jsx` |
| 5 | **UNKNOWN COURSE** | **PASS** | `src/lib/local-ops.js:35-56,226-229,257` |
| 6 | **LEADS** | **PASS** | `src/routes/_authed/leads.jsx:24-58,89-124`, `src/components/ops/LeadDrawer.jsx:27-41` |
| 7 | **NOTES** | **PASS** | `src/components/ops/LeadDrawer.jsx:43-50,180`, `src/lib/local-ops.js:722-732` |
| 8 | **BOOKINGS** | **PASS** | `src/components/ops/BookDemoModal.jsx`, `src/routes/_authed/bookings.jsx`, `src/lib/local-ops.js:338-452` |
| 9 | **INVOICES** | **PASS** | `src/lib/local-ops.js:454-547,630-703`, `src/routes/_authed/invoices.jsx:42-43,139,172`, `src/components/ops/InvoiceModal.jsx:99` |
| 10 | **INVOICE NUMBERS** | **PASS** | `src/lib/local-store.js:11,106-127`, `src/lib/local-ops.js:15-18,468-470` |
| 11 | **APPROVALS** | **PASS** | `src/routes/_authed/approvals.jsx:95-130`, `src/lib/local-ops.js:620-720` |
| 12 | **FOLLOW-UP 24H** | **PASS** | `src/components/ops/LeadDrawer.jsx:25-27,52-60,71,76`, `src/lib/local-ops.js:578-618,680-692`, `src/routes/_authed/leads.jsx:150` |
| 13 | **MOBILE NAV** | **PASS** | `src/components/ops/Shell.jsx:170-203`, `src/components/ops/MoreMenu.jsx:5-10`, `src/routes/_authed/leads.jsx:90-123`, `src/routes/_authed/invoices.jsx:74-87` (verified `scrollWidth === 375` across all 10 routes at `375x812`) |
| 14 | **DEMO MODE** | **PASS** | `src/components/ops/Shell.jsx:120,137-139`, `src/components/ops/DemoBanner.jsx`, `src/routes/_authed/invoices.jsx:62`, `approvals.jsx:45`, `settings.jsx:71`, `src/components/ops/InvoiceModal.jsx:103-105` |
| 15 | **DATA** | **PASS** | `src/lib/local-store.js`, `src/lib/local-backup.js`, `src/components/ops/DataTransfer.jsx`, `src/routes/_authed/settings.jsx:233` |
| 16 | **EMPTY STATES** | **PASS** | `src/routes/_authed/leads.jsx:129-135`, `bookings.jsx:70-71`, `invoices.jsx:97-98`, `approvals.jsx:64-65` |
| 17 | **UI TOKENS** | **PASS** | `src/index.css:1-85`, `tailwind.config.js`, `src/components/ops/StatCard.jsx:92-97` (0 gradient/purple/neon matches in `src/`) |
| 18 | **BROKEN CHECK** | **PASS** | 0 `TODO`/`FIXME`, 0 `console.log`, 0 `"Pro plan"`, 0 broken imports, `npm run build` clean |

---

## Fixes History

1. **Removed All Gradients (`StatCard.jsx` & `index.css`):**
   - `src/components/ops/StatCard.jsx:92-97`: Removed `radial-gradient(...)` overlay and replaced with solid `#FFFFFF`, `1px` `#E8E8ED` border, and solid left accent bar (`opacity: 0.12`).
   - `src/index.css:71-85`: Replaced `.shimmer` `linear-gradient(...)` with solid `#F0F0F3` background and opacity pulse animation (`1` → `0.6` → `1`).
   - Verified `0` occurrences of `gradient`, `purple`, or `neon` across `src/`.

2. **Eliminated 375px Mobile Overflow (`leads.jsx` & `invoices.jsx`):**
   - `src/routes/_authed/leads.jsx:90-123`: Updated filter grid to `grid-cols-1 sm:grid-cols-3` with `min-w-0` on the grid and `w-full min-w-0` on each `<Select>` wrapper and `<Select>`.
   - `src/routes/_authed/invoices.jsx:74-87`: Updated summary KPI grid to `grid-cols-1 sm:grid-cols-3`, added `w-full min-w-0` on cards, and adjusted currency scale to `text-[18px] sm:text-[22px]`.
   - Verified via headless Edge at `375x812`: `scrollWidth === 375` (`0px` horizontal overflow) across all 10 routes.

3. **Drawer & Search Polish + Local Vite Setup:**
   - `src/components/ops/LeadDrawer.jsx:25-27`: Added `useEffect` to clear `followUpError` when switching `lead?.id`.
   - `src/routes/_authed/leads.jsx:27-29`: Added `useEffect` to sync `query` when `search.q` updates from the header search bar.
   - `vite.config.js`: Added `@` → `./src` resolve alias and removed Base44/Cloudflare platform plugins so `npm run dev` and `npm run build` run standalone offline.
