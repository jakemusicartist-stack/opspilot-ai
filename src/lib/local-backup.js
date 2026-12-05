// Moves the whole workspace in and out as one readable JSON file.
// Export writes an envelope with a format tag and counts; import accepts that
// envelope (or a bare copy of it), checks it, and only then replaces storage.

import { COLLECTIONS, readState, replaceState, uid } from "@/lib/local-store";

const APP_ID = "opspilot";
const FORMAT_VERSION = 1;

const LABELS = {
  courses: "Courses",
  leads: "Leads",
  bookings: "Bookings",
  invoices: "Invoices",
  approvals: "Approvals",
  agentRuns: "Agent runs",
  conversations: "Conversations",
  messages: "Messages",
};

function nowIso() {
  return new Date().toISOString();
}

// Per-collection counts, for the export header and the import preview.
export function countRecords(data) {
  const counts = { institute: data?.institute ? 1 : 0, total: 0, collections: [] };
  for (const key of COLLECTIONS) {
    const count = Array.isArray(data?.[key]) ? data[key].length : 0;
    counts[key] = count;
    counts.total += count;
    counts.collections.push({ key, label: LABELS[key], count });
  }
  return counts;
}

export function buildBackup() {
  const state = readState();
  const data = { institute: state.institute || null, lastInvoiceNumber: Number(state.lastInvoiceNumber) || 0 };
  for (const key of COLLECTIONS) data[key] = Array.isArray(state[key]) ? state[key] : [];
  return {
    app: APP_ID,
    version: FORMAT_VERSION,
    exported_at: nowIso(),
    counts: countRecords(data),
    data,
  };
}

export function backupFileName() {
  return `opspilot-backup-${nowIso().slice(0, 10)}.json`;
}

// Hands the file to the browser. Only ever called from a click handler.
export function downloadBackup() {
  const blob = new Blob([JSON.stringify(buildBackup(), null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = backupFileName();
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function normalizeInstitute(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return { ...value, id: typeof value.id === "string" && value.id ? value.id : uid("ins") };
}

// Keeps records usable: plain objects, a unique id, and a date to sort by.
function normalizeList(value, key, skipped) {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    skipped.push(LABELS[key] || key);
    return [];
  }
  const seen = new Set();
  const records = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      skipped.push(`${LABELS[key] || key} (not a record)`);
      continue;
    }
    const id = typeof raw.id === "string" && raw.id ? raw.id : uid(key.slice(0, 3));
    if (seen.has(id)) {
      skipped.push(`${LABELS[key] || key} (duplicate ${id})`);
      continue;
    }
    seen.add(id);
    records.push({ ...raw, id, created_date: raw.created_date || nowIso() });
  }
  return records;
}

// Reads a backup's text. Throws a plain sentence when the file is not usable,
// and changes nothing — the caller decides whether to apply the result.
export function parseBackup(text) {
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("That file is not a JSON backup. Pick the .json file you exported from OpsPilot.");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("That file does not contain a workspace.");
  }
  if (payload.app && payload.app !== APP_ID) {
    throw new Error("That backup was made by a different app.");
  }
  if (Number(payload.version) > FORMAT_VERSION) {
    throw new Error("That backup was made by a newer version of OpsPilot. Update the app and try again.");
  }

  const source = payload.data && typeof payload.data === "object" && !Array.isArray(payload.data) ? payload.data : payload;
  const looksLikeWorkspace = "institute" in source || COLLECTIONS.some((key) => key in source);
  if (!looksLikeWorkspace) {
    throw new Error("That file does not look like an OpsPilot backup.");
  }

  const skipped = [];
  const data = {
    institute: normalizeInstitute(source.institute),
    lastInvoiceNumber: Math.max(0, Math.floor(Number(source.lastInvoiceNumber) || 0)),
  };
  for (const key of COLLECTIONS) data[key] = normalizeList(source[key], key, skipped);

  return {
    data,
    counts: countRecords(data),
    exportedAt: typeof payload.exported_at === "string" ? payload.exported_at : null,
    skipped,
  };
}

// Replaces the workspace with a parsed backup and reports what was written.
export function applyBackup(data) {
  const counts = countRecords(data);
  replaceState(data);
  return counts;
}
