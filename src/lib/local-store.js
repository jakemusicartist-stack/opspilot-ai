// Every record lives in this browser's localStorage — there is no server and no account.
// One JSON document holds the whole workspace, written on each change and read on load.

const KEY = "opspilot.local.v1";
const listeners = new Set();
let cache = null;

function emptyState() {
  return {
    institute: null,
    lastInvoiceNumber: 0,
    courses: [],
    leads: [],
    bookings: [],
    invoices: [],
    approvals: [],
    agentRuns: [],
    conversations: [],
    messages: [],
  };
}

export function readState() {
  if (cache) return cache;
  if (typeof window === "undefined") return emptyState();
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? { ...emptyState(), ...JSON.parse(raw) } : emptyState();
  } catch {
    cache = emptyState();
  }
  return cache;
}

function writeState(next) {
  cache = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: the in-memory copy still works for this session.
    }
  }
  listeners.forEach((listener) => listener(next));
  return next;
}

// Applies a change to a copy of the saved state, persists it, and returns the operation's value.
export function mutate(change) {
  const draft = structuredClone(readState());
  const result = change(draft);
  writeState(draft);
  return result;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

// Stamps a record the way stored records are shaped: created once, updated every time.
export function stamp(record, isNew = true) {
  const now = new Date().toISOString();
  if (isNew && !record.created_date) record.created_date = now;
  record.updated_date = now;
  return record;
}

const newestFirst = (key) => (a, b) => String(b[key] || "").localeCompare(String(a[key] || ""));
const oldestFirst = (key) => (a, b) => String(a[key] || "").localeCompare(String(b[key] || ""));

// The shape every screen already expects from the workspace provider.
export function loadWorkspace() {
  const state = readState();
  return {
    institute: state.institute,
    courses: [...state.courses].sort(oldestFirst("created_date")),
    leads: [...state.leads].sort(newestFirst("created_date")),
    bookings: [...state.bookings].sort(oldestFirst("date")),
    invoices: [...state.invoices].sort(newestFirst("created_date")),
    approvals: [...state.approvals].sort(newestFirst("created_date")),
    agentRuns: [...state.agentRuns].sort(newestFirst("created_date")),
    conversations: [...state.conversations].sort(newestFirst("last_message_at")),
    messages: [...state.messages].sort(oldestFirst("created_date")),
  };
}

export function resetLocalData() {
  writeState(emptyState());
}

// Every list the workspace holds. Shared with the backup format so the two never drift.
export const COLLECTIONS = [
  "courses",
  "leads",
  "bookings",
  "invoices",
  "approvals",
  "agentRuns",
  "conversations",
  "messages",
];

// The highest invoice number already used, so numbers never restart from 1.
export function highestInvoiceNumber(invoices) {
  return (Array.isArray(invoices) ? invoices : []).reduce((max, invoice) => {
    const match = String(invoice?.invoice_no || "").match(/(\d+)/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
}

// Replaces the whole workspace with already-validated data (used by import).
export function replaceState(data) {
  const next = emptyState();
  next.institute = data?.institute && typeof data.institute === "object" ? data.institute : null;
  for (const key of COLLECTIONS) {
    next[key] = Array.isArray(data?.[key]) ? data[key] : [];
  }
  // Keep counting from whatever the file already used, even if it left invoices out.
  const stored = Math.max(0, Math.floor(Number(data?.lastInvoiceNumber) || 0));
  next.lastInvoiceNumber = Math.max(stored, highestInvoiceNumber(next.invoices));
  return writeState(next);
}
