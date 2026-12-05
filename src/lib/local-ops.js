// The app's business operations, running entirely in the browser against local storage.
// Payloads and return values match what the screens already send and read.
import { highestInvoiceNumber, mutate, stamp, uid } from "@/lib/local-store";

const DAY = 24 * 60 * 60 * 1000;
const money = (n) => `Rs ${Number(n || 0).toLocaleString("en-IN")}`;
const toDateStr = (d) => new Date(d).toISOString().slice(0, 10);
const dateLabel = (value) =>
  new Date(value).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

function fail(message) {
  throw new Error(message);
}

// Numbers only ever move forward: rejecting or deleting an invoice never frees one up.
function nextInvoiceNumber(state) {
  const stored = Math.max(0, Number(state.lastInvoiceNumber) || 0);
  return Math.max(stored, highestInvoiceNumber(state.invoices)) + 1;
}

function requireInstitute(state) {
  if (!state.institute) fail("Set up your institute first");
  return state.institute;
}

function findLead(state, leadId) {
  const lead = state.leads.find((l) => l.id === leadId);
  if (!lead) fail("Lead not found");
  return lead;
}

function conversationFor(state, leadId) {
  return state.conversations.find((c) => c.lead_id === leadId) || null;
}

function matchCourse(courses, text) {
  const t = String(text || "").toLowerCase();
  let best = null;
  let bestScore = 0;
  for (const course of courses) {
    const tokens = String(course.name || "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 || /\d/.test(w));
    let score = 0;
    for (const tok of tokens) {
      if (/^\d+$/.test(tok)) {
        if (new RegExp(`\\b${tok}(?:th|st|nd|rd)?\\b`).test(t)) score += 1;
      } else if (t.includes(tok)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      best = course;
      bestScore = score;
    }
  }
  return bestScore >= 2 ? best : null;
}

function parseClass(text) {
  const t = String(text || "").toLowerCase();
  const m = t.match(/class\s*(\d{1,2})/);
  if (m) return `Class ${m[1]}`;
  const n = t.match(/(\d{1,2})(?:th|st|nd|rd)\b/);
  if (n) return `Class ${n[1]}`;
  if (/foundation/.test(t)) return "Class 9-10";
  return null;
}

function parseBatch(text) {
  const m = String(text || "")
    .toLowerCase()
    .match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/);
  if (!m) return null;
  return `${m[1]}${m[2] ? `:${m[2]}` : ""} ${m[3].toUpperCase()}`;
}

function parseName(text) {
  const m = String(text || "").match(/(?:my name is|i am|this is|name is|student is)\s+([A-Za-z][A-Za-z ]{1,30})/i);
  if (!m) return null;
  return m[1].trim().replace(/\s+(and|from|,).*$/i, "").slice(0, 40);
}

function priceLine(course) {
  const batches = (course.batch_times || []).join(", ");
  return `${course.name} fees are ${money(course.fees)}${batches ? `, with batches at ${batches}` : ""}.`;
}

function trace(input, intent, retrieved, draft, verifier, action) {
  return [
    { label: "Input", value: input },
    { label: "Intent", value: intent },
    { label: "Retrieved", value: retrieved },
    { label: "Draft", value: draft },
    { label: "Verifier", value: verifier },
    { label: "Action", value: action },
  ];
}

function logRun(state, institute, run) {
  state.agentRuns.push(
    stamp({
      id: uid("run"),
      institute_id: institute.id,
      cost: 0.4,
      latency_ms: 800 + Math.round(Math.random() * 900),
      ...run,
    }),
  );
}

export function createInstitute(data) {
  return mutate((state) => {
    if (state.institute) return { institute_id: state.institute.id, existing: true };

    const institute = stamp({
      id: uid("inst"),
      name: data.name,
      phone: data.phone,
      city: data.city,
      owner_name: data.owner_name,
      hours_start: data.hours_start || "09:00",
      hours_end: data.hours_end || "20:00",
      working_days: data.working_days || ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      faqs: data.faqs || [],
      plan: "Demo",
      onboarding_complete: true,
      notify_new_lead: true,
      notify_approval: true,
      notify_overdue: true,
      auto_reply_faqs: true,
      auto_follow_up: true,
      auto_reminder: false,
      autonomy_level: "auto_faqs",
    });
    state.institute = institute;

    const courses = (data.courses || []).filter((c) => c.name && Number(c.fees) > 0);
    state.courses = courses.map((c) =>
      stamp({
        id: uid("course"),
        institute_id: institute.id,
        name: c.name,
        fees: Number(c.fees),
        batch_times: c.batch_times || [],
        description: c.description || "",
      }),
    );

    return { institute_id: institute.id, existing: false };
  });
}

export function simulateInquiry(data) {
  const name = String(data.name || "").trim();
  const phone = String(data.phone || "").trim();
  const body = String(data.body || "").trim();
  if (!name || !phone || !body) fail("Name, phone and message are required");

  return mutate((state) => {
    const institute = requireInstitute(state);
    const now = new Date();

    const existing = state.leads.find((l) => l.phone === phone);
    if (existing && now.getTime() - new Date(existing.created_date).getTime() < 120000) {
      return { leadId: existing.id, duplicate: true };
    }

    const course = matchCourse(state.courses, body);

    let lead = existing;
    if (!lead) {
      lead = stamp({
        id: uid("lead"),
        institute_id: institute.id,
        name,
        phone,
        class_name: parseClass(body) || "",
        course_interested: course?.name || "",
        status: "New",
        follow_up_at: new Date(now.getTime() + DAY).toISOString(),
        inquiry_at: now.toISOString(),
        source: "WhatsApp",
        notes: "",
      });
      state.leads.push(lead);
    } else {
      Object.assign(lead, {
        course_interested: course?.name || lead.course_interested,
        follow_up_at: new Date(now.getTime() + DAY).toISOString(),
      });
      stamp(lead, false);
    }

    let conversation = conversationFor(state, lead.id);
    if (!conversation) {
      conversation = stamp({
        id: uid("conv"),
        institute_id: institute.id,
        lead_id: lead.id,
        lead_name: lead.name,
        phone: lead.phone,
        last_message: body,
        last_message_at: now.toISOString(),
        unread: false,
        status: lead.status,
      });
      state.conversations.push(conversation);
    }

    state.messages.push(
      stamp({
        id: uid("msg"),
        institute_id: institute.id,
        conversation_id: conversation.id,
        lead_id: lead.id,
        direction: "inbound",
        body,
        is_approved: true,
        status: "sent",
      }),
    );

    const firstName = lead.name.split(" ")[0];
    const retrieved = course ? `Course: ${course.name} - ${money(course.fees)}` : "No matching course record";
    const reply = course
      ? `Hi ${firstName}, thanks for reaching out to ${institute.name}. ${priceLine(course)} Shall I book a free demo class for you?`
      : "Thanks for your message. Let me confirm with the institute and get back by tomorrow.";

    state.messages.push(
      stamp({
        id: uid("msg"),
        institute_id: institute.id,
        conversation_id: conversation.id,
        lead_id: lead.id,
        direction: "outbound",
        body: reply,
        is_approved: true,
        status: "sent",
      }),
    );

    Object.assign(conversation, {
      last_message: reply,
      last_message_at: new Date().toISOString(),
      unread: false,
      status: lead.status,
    });
    stamp(conversation, false);

    logRun(state, institute, {
      lead_id: lead.id,
      lead_name: lead.name,
      input_message: body,
      intent: "Lead",
      retrieved_record: retrieved,
      draft_message: reply,
      outcome: "Sent",
      trace: trace(
        body,
        "Lead",
        retrieved,
        reply,
        course ? "Price matches course record" : "No course match - escalated to institute",
        "Sent",
      ),
    });

    return { leadId: lead.id, duplicate: false };
  });
}

export function simulateParentReply({ leadId, body }) {
  const text = String(body || "").trim();
  if (!text) fail("Message is required");

  return mutate((state) => {
    const institute = requireInstitute(state);
    const lead = findLead(state, leadId);
    const conversation = conversationFor(state, lead.id);
    if (!conversation) fail("No conversation for this lead");

    state.messages.push(
      stamp({
        id: uid("msg"),
        institute_id: institute.id,
        conversation_id: conversation.id,
        lead_id: lead.id,
        direction: "inbound",
        body: text,
        is_approved: true,
        status: "sent",
      }),
    );

    const patch = { last_reply_at: new Date().toISOString() };
    const parsedName = parseName(text);
    const parsedClass = parseClass(text);
    const parsedBatch = parseBatch(text);
    if (parsedName) patch.name = parsedName;
    if (parsedClass) patch.class_name = parsedClass;
    const course =
      matchCourse(state.courses, text) || state.courses.find((c) => c.name === lead.course_interested) || null;
    if (course) patch.course_interested = course.name;

    const nextName = patch.name || lead.name;
    const nextClass = patch.class_name || lead.class_name;
    const batches = (course?.batch_times || []).join(", ");

    let reply;
    if (!parsedName && !lead.class_name && !parsedClass && !parsedBatch) {
      reply = `Thanks! May I have the student's name and the class they are in?`;
    } else if (!nextClass) {
      reply = `Which class is the student in?`;
    } else if (!parsedBatch) {
      reply = `We have batches at ${batches || "times I can confirm shortly"}. Which one works for you?`;
    } else {
      reply = `Perfect, ${nextName}. I can hold a free demo class for ${nextClass} at ${parsedBatch}. Would tomorrow 6 PM work?`;
      patch.status = "Qualified";
    }

    patch.follow_up_at = new Date(Date.now() + DAY).toISOString();
    Object.assign(lead, patch);
    stamp(lead, false);

    state.messages.push(
      stamp({
        id: uid("msg"),
        institute_id: institute.id,
        conversation_id: conversation.id,
        lead_id: lead.id,
        direction: "outbound",
        body: reply,
        is_approved: true,
        status: "sent",
      }),
    );

    Object.assign(conversation, {
      last_message: reply,
      last_message_at: new Date().toISOString(),
      unread: false,
      status: patch.status || lead.status,
      lead_name: nextName,
    });
    stamp(conversation, false);

    const retrieved = course
      ? `Course: ${course.name} - ${money(course.fees)}${batches ? ` - Batches ${batches}` : ""}`
      : "No matching course record";

    logRun(state, institute, {
      lead_id: lead.id,
      lead_name: nextName,
      input_message: text,
      intent: "Lead",
      retrieved_record: retrieved,
      draft_message: reply,
      outcome: "Sent",
      trace: trace(text, "Lead", retrieved, reply, "Qualification fields updated", "Sent"),
    });

    return { ok: true, status: patch.status || lead.status };
  });
}

export function bookDemo({ leadId, date, time }) {
  if (!date || !time) fail("Pick a date and time");

  return mutate((state) => {
    const institute = requireInstitute(state);
    const lead = findLead(state, leadId);

    const existing = state.bookings.find((b) => b.lead_id === lead.id && b.date === date && b.time === time);
    if (existing) return { bookingId: existing.id, duplicate: true };

    const booking = stamp({
      id: uid("book"),
      institute_id: institute.id,
      lead_id: lead.id,
      lead_name: lead.name,
      course: lead.course_interested,
      date,
      time,
      status: "Scheduled",
    });
    state.bookings.push(booking);

    Object.assign(lead, {
      status: "Booked",
      demo_at: `${date}T${time}:00`,
      follow_up_at: new Date(Date.now() + 2 * DAY).toISOString(),
    });
    stamp(lead, false);

    const conversation = conversationFor(state, lead.id);
    if (conversation) {
      const note = `Demo booked for ${dateLabel(`${date}T${time}:00`)} at ${time}.`;
      state.messages.push(
        stamp({
          id: uid("msg"),
          institute_id: institute.id,
          conversation_id: conversation.id,
          lead_id: lead.id,
          direction: "system",
          body: note,
          is_approved: true,
          status: "sent",
        }),
      );
      Object.assign(conversation, { last_message: note, last_message_at: new Date().toISOString(), status: "Booked" });
      stamp(conversation, false);
    }

    logRun(state, institute, {
      lead_id: lead.id,
      lead_name: lead.name,
      input_message: "Book demo requested",
      intent: "Lead",
      retrieved_record: `Lead: ${lead.name} - ${lead.course_interested || "course not set"}`,
      draft_message: `Demo booked for ${date} at ${time}`,
      outcome: "Sent",
      trace: trace("Book demo requested", "Lead", `Lead: ${lead.name}`, `Demo ${date} ${time}`, "No duplicate booking", "Sent"),
    });

    return { bookingId: booking.id, duplicate: false };
  });
}

export function updateBooking({ id, status, date, time }) {
  return mutate((state) => {
    requireInstitute(state);
    const booking = state.bookings.find((b) => b.id === id);
    if (!booking) fail("Booking not found");

    if (status) booking.status = status;
    if (date) booking.date = date;
    if (time) booking.time = time;
    stamp(booking, false);

    if (date && time) {
      const lead = state.leads.find((l) => l.id === booking.lead_id);
      if (lead) {
        Object.assign(lead, { demo_at: `${date}T${time}:00`, status: "Booked" });
        stamp(lead, false);
      }
    }

    return booking;
  });
}

export function createInvoice({ leadId, amount: rawAmount, dueDate, note }) {
  return mutate((state) => {
    const institute = requireInstitute(state);
    const lead = findLead(state, leadId);

    const course = state.courses.find((c) => c.name === lead.course_interested) || state.courses[0] || null;
    const amount = Number(rawAmount) || Number(course?.fees) || 0;
    if (!amount) fail("Amount must be greater than zero");

    const recent = state.invoices.find(
      (inv) => inv.lead_id === lead.id && Number(inv.amount) === amount && Date.now() - new Date(inv.created_date).getTime() < 60000,
    );
    if (recent) return { invoiceId: recent.id, duplicate: true };

    const nextNumber = nextInvoiceNumber(state);
    state.lastInvoiceNumber = nextNumber;
    const invoice_no = `INV-${String(nextNumber).padStart(3, "0")}`;

    // Every invoice waits for the owner: nothing is sent until it is approved.
    const invoice = stamp({
      id: uid("inv"),
      institute_id: institute.id,
      invoice_no,
      lead_id: lead.id,
      lead_name: lead.name,
      course: course?.name || "",
      amount,
      status: "Pending approval",
      due_date: dueDate || toDateStr(Date.now() + 7 * DAY),
      note: note || "",
      items: [{ description: course?.name || "Course fees", amount }],
    });
    state.invoices.push(invoice);

    const preview = `Invoice ${invoice_no} for ${money(amount)} to ${lead.name} for ${course?.name || "course"}.`;

    state.approvals.push(
      stamp({
        id: uid("appr"),
        institute_id: institute.id,
        type: "Invoice",
        lead_id: lead.id,
        to_name: lead.name,
        to_phone: lead.phone,
        message_preview: preview,
        payload: { invoice_id: invoice.id },
        status: "Pending",
      }),
    );

    logRun(state, institute, {
      lead_id: lead.id,
      lead_name: lead.name,
      input_message: "Create invoice",
      intent: "Invoice",
      retrieved_record: `Course: ${course?.name || "n/a"} - ${money(amount)}`,
      draft_message: preview,
      outcome: "Awaiting approval",
      trace: trace(
        "Create invoice",
        "Invoice",
        `Course: ${course?.name}`,
        preview,
        "Money message needs owner approval",
        "Awaiting approval",
      ),
    });

    return { invoiceId: invoice.id, duplicate: false, needsApproval: true, invoice_no };
  });
}

export function markInvoicePaid({ id }) {
  return mutate((state) => {
    requireInstitute(state);
    const invoice = state.invoices.find((i) => i.id === id);
    if (!invoice) fail("Invoice not found");
    if (invoice.status === "Paid") return invoice;
    // Money never moves before the owner approves the invoice in Approvals.
    if (!["Sent", "Overdue"].includes(invoice.status)) {
      fail("Approve this invoice in Approvals before marking it paid");
    }

    Object.assign(invoice, { status: "Paid", paid_at: new Date().toISOString() });
    stamp(invoice, false);

    const lead = state.leads.find((l) => l.id === invoice.lead_id);
    if (lead) {
      lead.status = "Paid";
      stamp(lead, false);
    }
    return invoice;
  });
}

export function sendInvoiceReminder({ id }) {
  return mutate((state) => {
    const institute = requireInstitute(state);
    const invoice = state.invoices.find((i) => i.id === id);
    if (!invoice) fail("Invoice not found");

    const existing = state.approvals.find(
      (a) => a.type === "Payment" && a.status === "Pending" && a.payload?.invoice_id === invoice.id,
    );
    if (existing) return { approvalId: existing.id, duplicate: true };

    const preview = `Hi ${invoice.lead_name}, a gentle reminder: invoice ${invoice.invoice_no} for ${money(invoice.amount)} is due on ${dateLabel(invoice.due_date)}.`;
    const approval = stamp({
      id: uid("appr"),
      institute_id: institute.id,
      type: "Payment",
      lead_id: invoice.lead_id,
      to_name: invoice.lead_name,
      to_phone: "",
      message_preview: preview,
      payload: { invoice_id: invoice.id },
      status: "Pending",
    });
    state.approvals.push(approval);

    return { approvalId: approval.id, duplicate: false };
  });
}

export function sendFollowUp({ leadId }) {
  return mutate((state) => {
    const institute = requireInstitute(state);
    const lead = findLead(state, leadId);
    if (lead.status === "Paid" || lead.status === "Lost") {
      fail("This lead is closed, so follow-ups are off.");
    }

    const pending = state.approvals.find(
      (a) => a.type === "Follow-up" && a.status === "Pending" && a.lead_id === lead.id,
    );
    if (pending) return { approvalId: pending.id, duplicate: true };

    // One follow-up per lead per 24 hours, counted from the last one that was sent.
    const last = lead.last_follow_up_at ? new Date(lead.last_follow_up_at).getTime() : 0;
    if (last && Date.now() - last < DAY) {
      const retry = new Date(last + DAY);
      const when = `${retry.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${retry.toLocaleTimeString(
        "en-US",
        { hour: "numeric", minute: "2-digit", hour12: true },
      )}`;
      fail(`Follow-up already sent in last 24h. Try again after ${when}.`);
    }

    const message = `Hi ${lead.name}, still interested in ${lead.course_interested || "our course"}? We have a demo slot tomorrow.`;
    const approval = stamp({
      id: uid("appr"),
      institute_id: institute.id,
      type: "Follow-up",
      lead_id: lead.id,
      to_name: lead.name,
      to_phone: lead.phone,
      message_preview: message,
      payload: { lead_id: lead.id },
      status: "Pending",
    });
    state.approvals.push(approval);

    return { approvalId: approval.id, duplicate: false };
  });
}

export function decideApproval({ id, decision, reason }) {
  return mutate((state) => {
    const institute = requireInstitute(state);
    const approval = state.approvals.find((a) => a.id === id);
    if (!approval) fail("Approval not found");
    if (approval.status !== "Pending") return approval;

    const approved = decision === "approve";

    if (approved) {
      if (approval.type === "Invoice" && approval.payload?.invoice_id) {
        const invoice = state.invoices.find((i) => i.id === approval.payload.invoice_id);
        if (invoice) {
          invoice.status = "Sent";
          stamp(invoice, false);
        }
      }
      if (approval.type === "Payment" && approval.payload?.invoice_id) {
        const invoice = state.invoices.find((i) => i.id === approval.payload.invoice_id);
        if (invoice) {
          invoice.status = "Overdue";
          stamp(invoice, false);
        }
      }
      if (approval.lead_id) {
        let conversation = conversationFor(state, approval.lead_id);
        if (!conversation && approval.type === "Follow-up") {
          const lead = state.leads.find((l) => l.id === approval.lead_id);
          conversation = stamp({
            id: uid("conv"),
            institute_id: institute.id,
            lead_id: approval.lead_id,
            lead_name: lead?.name || approval.to_name,
            phone: lead?.phone || approval.to_phone || "",
            last_message: approval.message_preview,
            last_message_at: new Date().toISOString(),
            unread: false,
            status: lead?.status || "New",
          });
          state.conversations.push(conversation);
        }
        if (conversation) {
          state.messages.push(
            stamp({
              id: uid("msg"),
              institute_id: institute.id,
              conversation_id: conversation.id,
              lead_id: approval.lead_id,
              direction: "outbound",
              body: approval.message_preview,
              is_approved: true,
              status: "sent",
            }),
          );
          Object.assign(conversation, {
            last_message: approval.message_preview,
            last_message_at: new Date().toISOString(),
          });
          stamp(conversation, false);
        }
        if (approval.type === "Follow-up") {
          const lead = state.leads.find((l) => l.id === approval.lead_id);
          if (lead) {
            const now = new Date();
            const next = new Date(now.getTime() + DAY);
            Object.assign(lead, {
              follow_up_at: next.toISOString(),
              last_follow_up_at: now.toISOString(),
              next_follow_up: next.toISOString(),
            });
            stamp(lead, false);
          }
        }
      }
      logRun(state, institute, {
        lead_id: approval.lead_id,
        lead_name: approval.to_name,
        input_message: `${approval.type} approval`,
        intent: approval.type === "Invoice" ? "Invoice" : "Follow-up",
        retrieved_record: approval.type === "Invoice" ? "Invoice record" : `Lead: ${approval.to_name}`,
        draft_message: approval.message_preview,
        outcome: "Sent",
        trace: trace(`${approval.type} approval`, approval.type, `To: ${approval.to_name}`, approval.message_preview, "Owner approved", "Sent"),
      });
    } else if (approval.type === "Invoice" && approval.payload?.invoice_id) {
      const invoice = state.invoices.find((i) => i.id === approval.payload.invoice_id);
      if (invoice) {
        invoice.status = "Draft";
        stamp(invoice, false);
      }
    }

    Object.assign(approval, {
      status: approved ? "Approved" : "Rejected",
      reason: reason || "",
      decided_at: new Date().toISOString(),
    });
    stamp(approval, false);
    return approval;
  });
}

export function updateLead({ id, patch = {} }) {
  return mutate((state) => {
    requireInstitute(state);
    const lead = findLead(state, id);
    const allowed = ["notes", "status", "class_name", "course_interested", "follow_up_at"];
    for (const key of allowed) {
      if (patch[key] !== undefined) lead[key] = patch[key];
    }
    stamp(lead, false);
    return lead;
  });
}

export function saveCourse(data) {
  return mutate((state) => {
    const institute = requireInstitute(state);
    const payload = {
      name: String(data.name || "").trim(),
      fees: Number(data.fees) || 0,
      batch_times: data.batch_times || [],
      description: data.description || "",
    };
    if (!payload.name || payload.fees <= 0) fail("Course name and fees are required");

    if (data.id) {
      const course = state.courses.find((c) => c.id === data.id);
      if (!course) fail("Course not found");
      Object.assign(course, payload);
      stamp(course, false);
      return course;
    }

    const course = stamp({ id: uid("course"), institute_id: institute.id, ...payload });
    state.courses.push(course);
    return course;
  });
}

export function deleteCourse({ id }) {
  return mutate((state) => {
    requireInstitute(state);
    const index = state.courses.findIndex((c) => c.id === id);
    if (index === -1) fail("Course not found");
    state.courses.splice(index, 1);
    return { ok: true };
  });
}

export function updateInstitute({ patch = {} }) {
  return mutate((state) => {
    const institute = requireInstitute(state);
    const allowed = [
      "name",
      "phone",
      "city",
      "owner_name",
      "hours_start",
      "hours_end",
      "working_days",
      "faqs",
      "notify_new_lead",
      "notify_approval",
      "notify_overdue",
      "auto_reply_faqs",
      "auto_follow_up",
      "auto_reminder",
      "autonomy_level",
    ];
    for (const key of allowed) {
      if (patch[key] !== undefined) institute[key] = patch[key];
    }
    stamp(institute, false);
    return institute;
  });
}

export function sendOwnerMessage({ conversationId, body }) {
  const text = String(body || "").trim();
  if (!text) fail("Write a message first");

  return mutate((state) => {
    const institute = requireInstitute(state);
    const conversation = state.conversations.find((c) => c.id === conversationId);
    if (!conversation) fail("Conversation not found");

    state.messages.push(
      stamp({
        id: uid("msg"),
        institute_id: institute.id,
        conversation_id: conversation.id,
        lead_id: conversation.lead_id,
        direction: "outbound",
        body: text,
        is_approved: true,
        status: "sent",
      }),
    );
    Object.assign(conversation, {
      last_message: text,
      last_message_at: new Date().toISOString(),
      unread: false,
    });
    stamp(conversation, false);

    return { ok: true };
  });
}
