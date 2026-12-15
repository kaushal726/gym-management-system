// End-to-end API check against `wrangler dev` with a fresh local D1 (DEV_AUTH=1).
// Usage: node scripts/smoke.mjs [baseUrl]   — exits non-zero on the first failed check.
const BASE = process.argv[2] ?? "http://localhost:8787";
const RUN = Date.now().toString(36);
let checks = 0;

function ok(condition, label, detail) {
  checks += 1;
  if (!condition) {
    console.error(`FAIL ${label}`, detail ?? "");
    process.exit(1);
  }
  console.log(`ok   ${label}`);
}

class Client {
  constructor(name) {
    this.name = name;
    this.cookie = "";
  }
  async call(method, path, body) {
    const res = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json", Origin: BASE, ...(this.cookie ? { Cookie: this.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) this.cookie = set.split(";")[0];
    const type = res.headers.get("content-type") ?? "";
    return { status: res.status, body: type.includes("json") ? await res.json() : await res.text() };
  }
  get(path) {
    return this.call("GET", path);
  }
  post(path, body = {}) {
    return this.call("POST", path, body);
  }
  patch(path, body) {
    return this.call("PATCH", path, body);
  }
  async login(email) {
    const r = await this.post("/api/auth/dev", { email, name: this.name });
    ok(r.status === 200, `${this.name} signs in`, r.body);
    return this;
  }
}

const today = new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const phone = (n) => `9${RUN.replace(/\D/g, "").padEnd(5, "1").slice(0, 5)}${String(n).padStart(4, "0")}`.slice(0, 10);

const admin = await new Client("Platform Admin").login("admin@gymdesk.test");
const owner = await new Client("Owner Singh").login(`owner-${RUN}@gymdesk.test`);
const manager = await new Client("Manager Kumar").login(`manager-${RUN}@gymdesk.test`);
const ravi = await new Client("Ravi Sharma").login(`ravi-${RUN}@gymdesk.test`);
const copycat = await new Client("Copy Cat").login(`copy-${RUN}@gymdesk.test`);
const asha = await new Client("Asha Verma").login(`asha-${RUN}@gymdesk.test`);
const trainer = await new Client("Trainer Vikram").login(`trainer-${RUN}@gymdesk.test`);

// Onboarding
const slug = `iron-${RUN}`;
let r = await owner.post("/api/platform/gyms", { name: "Iron Paradise", slug, ownerEmail: `owner-${RUN}@gymdesk.test` });
ok(r.status === 403, "a gym owner cannot use the platform admin route", r);
r = await admin.post("/api/platform/gyms", { name: "Iron Paradise", slug, ownerEmail: `owner-${RUN}@gymdesk.test`, phone: "9876500000", address: "MG Road" });
ok(r.status === 201, "platform admin creates a gym", r.body);
const gymId = r.body.id;
r = await owner.get("/api/auth/session");
ok(r.body.staffOf.some((s) => s.gymId === gymId && s.role === "OWNER"), "owner sees the gym on their session", r.body);
const G = `/api/gyms/${gymId}`;

r = await owner.patch(`${G}/settings`, {
  name: "Iron Paradise",
  phone: "9876500000",
  address: "MG Road",
  timezone: "Asia/Kolkata",
  upiId: "ironparadise@okaxis",
  graceDays: 3,
  joiningFeePaise: 50000,
  checkinEnabled: true,
  checkinLat: null,
  checkinLng: null,
  checkinRadiusM: null,
  reminderHour: 9,
});
ok(r.status === 200, "owner saves settings", r.body);

const plan = async (body) => (await owner.post(`${G}/plans`, body)).body.id;
const monthly = await plan({ kind: "MEMBERSHIP", name: "Monthly", durationMonths: 1, durationDays: null, pricePaise: 150000, maxFreezeDays: 15, trainerCommissionPct: 0 });
const quarterly = await plan({ kind: "MEMBERSHIP", name: "Quarterly", durationMonths: 3, durationDays: null, pricePaise: 400000, maxFreezeDays: 30, trainerCommissionPct: 0 });
const pt = await plan({ kind: "PT", name: "PT 12 sessions", durationMonths: 1, durationDays: null, pricePaise: 300000, maxFreezeDays: 0, trainerCommissionPct: 40 });
ok(monthly && quarterly && pt, "owner creates membership and PT plans");

r = await owner.post(`${G}/staff`, { email: `partner-${RUN}@gymdesk.test`, role: "OWNER" });
ok(r.status === 400, "a gym owner cannot add a second owner", r.body);
r = await owner.post(`${G}/staff`, { email: `manager-${RUN}@gymdesk.test`, role: "MANAGER" });
ok(r.status === 201, "owner invites a manager", r.body);
r = await manager.get("/api/auth/session");
ok(r.body.staffOf.some((s) => s.gymId === gymId && s.role === "MANAGER"), "invite is accepted by the existing account", r.body);

// Run independently against local D1 with npm run smoke -- http://localhost:8787 --dues.
if (process.argv.includes("--dues")) {
  const added = await manager.post(`${G}/members`, { email: `dues-${RUN}@gymdesk.test`, name: "Pay Later", phone: phone(925) });
  ok(added.status === 201, "desk adds a new member", added.body);
  const memberId = added.body.id;
  const outstanding = async (query = "") => {
    const list = await manager.get(`${G}/members?filter=dues&q=${encodeURIComponent(query)}`);
    ok(list.status === 200, "the desk can open Dues");
    return list.body.items.find((item) => item.id === memberId);
  };
  const unpaid = { planId: monthly, finalPricePaise: 150000, payment: null };
  const path = `${G}/members/${memberId}`;
  const first = await manager.post(`${path}/subscriptions`, { ...unpaid, startDate: today, joiningFeePaise: 50000 });
  ok(first.status === 201 && first.body.paymentId === null, "unpaid joining creates no receipt", first.body);
  ok((await outstanding())?.duePaise === 200000, "Dues includes the first plan and joining fee");
  const detail = await manager.get(path);
  const renewal = await manager.post(`${path}/subscriptions`, { ...unpaid, startDate: detail.body.nextStartDate, joiningFeePaise: 0 });
  ok(renewal.status === 201 && renewal.body.paymentId === null, "unpaid renewal creates no receipt", renewal.body);
  ok((await outstanding())?.duePaise === 350000, "a future renewal adds to existing dues immediately");
  const partial = await manager.post(`${G}/subscriptions/${first.body.subscriptionId}/payments`, { amountPaise: 50000, mode: "UPI", note: null });
  ok(partial.status === 201 && (await outstanding("Pay Later"))?.duePaise === 300000, "a partial payment reduces the balance in Dues search");
  for (const [sub, amountPaise] of [[first, 150000], [renewal, 150000]]) {
    const paid = await manager.post(`${G}/subscriptions/${sub.body.subscriptionId}/payments`, { amountPaise, mode: "CASH", note: null });
    ok(paid.status === 201, "the desk can collect payment later", paid.body);
    if (sub === first) ok((await outstanding())?.duePaise === 150000, "only the renewal remains due");
  }
  ok(!(await outstanding()), "settling the balance removes the member from Dues");
  ok(!(await outstanding("Pay Later")), "a settled member also disappears from Dues search");
  process.exit(0);
}

// Self-registration from the QR
r = await ravi.get(`/api/public/gyms/${slug}`);
ok(r.status === 200 && r.body.member === null, "member opens the gym QR page");
const raviPhone = phone(1);
const reg = { name: "Ravi Sharma", phone: `+91 ${raviPhone}`, dob: "1995-04-12", gender: "MALE", emergencyName: "Sunita", emergencyPhone: phone(2), guardianName: null, guardianPhone: null, consent: true };
r = await ravi.post(`/api/public/gyms/${slug}/register`, { ...reg, consent: false });
ok(r.status === 400 && r.body.field === "consent", "registration needs consent", r.body);
r = await ravi.post(`/api/public/gyms/${slug}/register`, reg);
ok(r.status === 201, "member registers", r.body);
const raviId = r.body.memberId;
r = await ravi.post(`/api/public/gyms/${slug}/register`, reg);
ok(r.status === 200 && r.body.memberId === raviId, "registering twice returns the same request");
r = await copycat.post(`/api/public/gyms/${slug}/register`, { ...reg, name: "Copy Cat" });
ok(r.status === 201 && r.body.memberId !== raviId, "someone else can register with the same phone: only the Gmail has to be unique", r.body);
const copycatId = r.body.memberId;
r = await owner.post(`${G}/members/${copycatId}/reject`, { reason: "Duplicate sign-up (smoke test)" });
ok(r.status === 200, "the desk rejects the extra sign-up so later counts stay as they were", r.body);
r = await owner.get(`${G}/members/${raviId}`);
ok(r.body.member.inviteEmail === `ravi-${RUN}@gymdesk.test` && r.body.member.linkedEmail === `ravi-${RUN}@gymdesk.test`, "a QR sign-up saves their Gmail on the member record", r.body.member);
r = await ravi.get(`/api/public/gyms/${slug}`);
ok(r.body.member?.status === "PENDING" && r.body.member.requestNo === 1, "member sees the pending screen with request number 1", r.body);

// Isolation
r = await ravi.get(`${G}/members`);
ok(r.status === 404, "a member cannot open the admin API", r);
r = await ravi.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 200 && r.body.membership.state === "NO_PLAN", "pending member sees no plan yet", r.body);

// Desk activation with a partial payment
r = await manager.get(`${G}/members?filter=pending`);
ok(r.body.items.some((i) => i.id === raviId) && r.body.counts.pending === 1, "manager sees the pending request", r.body.counts);
r = await manager.get(`${G}/members/${raviId}`);
ok(r.body.isFirstSubscription && r.body.nextStartDate === today, "detail says first plan starts today", r.body.nextStartDate);
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: monthly, startDate: addDays(today, -3), finalPricePaise: 150000, discountReason: null, joiningFeePaise: 50000, backdateReason: "Joined last week", trainerName: null, payment: null });
ok(r.status === 403, "manager cannot backdate a plan", r.body);
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 120000, discountReason: null, joiningFeePaise: 50000, backdateReason: null, trainerName: null, payment: null });
ok(r.status === 400 && r.body.field === "discountReason", "a discount needs a reason", r.body);
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 150000, discountReason: null, joiningFeePaise: 50000, backdateReason: null, trainerName: null, payment: { amountPaise: 300000, mode: "CASH", note: null } });
ok(r.status === 400 && r.body.field === "amountPaise", "cannot take more than the total", r.body);
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 150000, discountReason: null, joiningFeePaise: 50000, backdateReason: null, trainerName: null, payment: { amountPaise: 100000, mode: "UPI", note: null } });
ok(r.status === 201, "manager activates with plan + partial payment in one step", r.body);
const sub1 = r.body.subscriptionId;

r = await ravi.get(`/api/public/me/gyms/${gymId}`);
ok(r.body.membership.state === "ACTIVE" && r.body.duesTotalPaise === 100000, "member sees ACTIVE with ₹1,000 due", { state: r.body.membership.state, due: r.body.duesTotalPaise });
ok(r.body.payments.length === 1 && r.body.payments[0].receiptNo === 1, "member sees receipt 1");
const firstPaymentId = r.body.payments[0].id;

// Manager limits
r = await manager.post(`${G}/payments/${firstPaymentId}/void`, { reason: "oops" });
ok(r.status === 403, "manager cannot void a payment");
r = await manager.get(`${G}/audit`);
ok(r.status === 403, "manager cannot read the audit log");
r = await manager.get(`${G}/reports/collections`);
ok(r.status === 403, "manager cannot see revenue reports");
r = await manager.get(`${G}/dashboard`);
ok(r.status === 200 && r.body.collectionToday === null && r.body.collectionMonthPaise === null, "manager dashboard hides revenue", r.body.collectionToday);

// Owner voids, audit shows it
r = await owner.post(`${G}/payments/${firstPaymentId}/void`, { reason: "Entered twice by mistake" });
ok(r.status === 200, "owner voids the payment", r.body);
r = await owner.post(`${G}/payments/${firstPaymentId}/void`, { reason: "again" });
ok(r.status === 409, "a voided payment cannot be voided again");
r = await ravi.get(`/api/public/me/gyms/${gymId}`);
ok(r.body.duesTotalPaise === 200000, "dues go back to ₹2,000 after the void", r.body.duesTotalPaise);
r = await owner.get(`${G}/audit`);
ok(r.body.items.some((a) => a.action === "PAYMENT_VOID" && a.reason === "Entered twice by mistake"), "audit log shows the void with its reason");

// Pay the rest
r = await manager.post(`${G}/subscriptions/${sub1}/payments`, { amountPaise: 250000, mode: "CASH", note: null });
ok(r.status === 400, "cannot pay more than due");
r = await manager.post(`${G}/subscriptions/${sub1}/payments`, { amountPaise: 200000, mode: "CASH", note: null });
ok(r.status === 201, "manager records the remaining dues");
r = await owner.get(`${G}/dashboard`);
ok(r.body.collectionToday.totalPaise === 200000 && r.body.counts.active === 1 && r.body.counts.withDues === 0, "owner dashboard: today's collection ₹2,000, 1 active, no dues", r.body);
ok(r.body.collectionToday.byStaff[0]?.name === "Manager Kumar", "collection is attributed to the manager");

// Renew early, then freeze the running plan
r = await manager.get(`${G}/members/${raviId}`);
const sub1End = r.body.subscriptions.find((s) => s.id === sub1).endDate;
ok(r.body.nextStartDate === addDays(sub1End, 1), "renewal starts the day after the current plan ends");
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: quarterly, startDate: today, finalPricePaise: 400000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: null });
ok(r.status === 409, "a renewal cannot overlap the running plan", r.body);
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: quarterly, startDate: addDays(sub1End, 1), finalPricePaise: 400000, discountReason: null, joiningFeePaise: 50000, backdateReason: null, trainerName: null, payment: { amountPaise: 400000, mode: "UPI", note: null } });
ok(r.status === 400 && r.body.field === "joiningFeePaise", "joining fee only on the first membership", r.body);
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: quarterly, startDate: addDays(sub1End, 1), finalPricePaise: 400000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: { amountPaise: 400000, mode: "UPI", note: null } });
ok(r.status === 201, "manager renews early");
const sub2 = r.body.subscriptionId;
r = await manager.post(`${G}/subscriptions/${sub1}/freezes`, { fromDate: addDays(today, 2), days: 20, reason: "Travel" });
ok(r.status === 400 && r.body.field === "days", "manager cannot freeze beyond the plan's limit", r.body);
r = await manager.post(`${G}/subscriptions/${sub1}/freezes`, { fromDate: addDays(today, 2), days: 5, reason: "Knee injury" });
ok(r.status === 201, "manager freezes the running plan for 5 days");
r = await manager.get(`${G}/members/${raviId}`);
const s1 = r.body.subscriptions.find((s) => s.id === sub1);
const s2 = r.body.subscriptions.find((s) => s.id === sub2);
ok(s1.endDate === addDays(sub1End, 5) && s2.startDate === addDays(s1.endDate, 1), "freeze moves the end date and shifts the renewal", { s1: s1.endDate, s2: s2.startDate });

// PT package with a trainer, then cancel with refund
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: pt, startDate: today, finalPricePaise: 300000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: null });
ok(r.status === 400 && r.body.field === "trainerName", "a PT package needs a trainer");
r = await manager.post(`${G}/members/${raviId}/subscriptions`, { planId: pt, startDate: today, finalPricePaise: 300000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: "Vikram", payment: { amountPaise: 300000, mode: "CASH", note: null } });
ok(r.status === 201, "PT runs alongside the membership");
const ptSub = r.body.subscriptionId;
r = await owner.get(`${G}/reports/collections`);
ok(r.body.trainers.find((t) => t.trainerName === "Vikram")?.commissionPaise === 120000, "trainer commission is 40% of PT collection", r.body.trainers);
r = await manager.post(`${G}/subscriptions/${ptSub}/cancel`, { reason: "Changed mind", refund: null });
ok(r.status === 403, "manager cannot cancel a plan");
r = await owner.post(`${G}/subscriptions/${ptSub}/cancel`, { reason: "Trainer left", refund: { amountPaise: 400000, mode: "CASH" } });
ok(r.status === 400, "refund cannot exceed what was paid");
r = await owner.post(`${G}/subscriptions/${ptSub}/cancel`, { reason: "Trainer left", refund: { amountPaise: 150000, mode: "CASH" } });
ok(r.status === 200, "owner cancels PT with a partial refund");
r = await owner.get(`${G}/members/${raviId}`);
ok(r.body.payments.some((p) => p.amountPaise === -150000) && r.body.duesTotalPaise === 0, "refund is a negative entry and dues stay 0", r.body.duesTotalPaise);
const refundRow = r.body.payments.find((p) => p.amountPaise === -150000);
const ptPayment = r.body.payments.find((p) => p.subscriptionId === ptSub && p.amountPaise === 300000);
r = await owner.post(`${G}/payments/${refundRow.id}/void`, { reason: "x" });
ok(r.status === 409, "a refund entry cannot be voided");
r = await owner.post(`${G}/payments/${ptPayment.id}/void`, { reason: "x" });
ok(r.status === 409, "a payment whose money was refunded cannot be voided");

// Bill photo on a payment: staff attach one, once; it is served back to staff only
const tinyWebp = (size) => Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(size)]).toString("base64");
r = await manager.post(`${G}/payments/${ptPayment.id}/bill`, { data: "not an image" });
ok(r.status === 400, "a bill that is not a picture is refused", r.status);
r = await manager.post(`${G}/payments/${ptPayment.id}/bill`, { data: tinyWebp(31 * 1024) });
ok(r.status === 400, "a bill over 30 KB is refused", r.status);
r = await manager.post(`${G}/payments/${ptPayment.id}/bill`, { data: tinyWebp(2000) });
ok(r.status === 201, "staff attach a small bill picture", r.body);
r = await manager.post(`${G}/payments/${ptPayment.id}/bill`, { data: tinyWebp(2000) });
ok(r.status === 409, "a second bill is not accepted", r.status);
r = await owner.get(`${G}/members/${raviId}`);
ok(r.body.payments.find((p) => p.id === ptPayment.id)?.hasBill === true && r.body.payments.find((p) => p.id === firstPaymentId)?.hasBill === false, "the payment shows whether it has a bill");
r = await manager.get(`${G}/payments/${ptPayment.id}/bill`);
ok(r.status === 200, "staff can open the bill", r.status);
r = await ravi.get(`${G}/payments/${ptPayment.id}/bill`);
ok(r.status === 403 || r.status === 404, "a member cannot open a bill", r.status);

// Check-in
r = await ravi.post(`/api/public/gyms/${slug}/checkin`, {});
ok(r.status === 200 && r.body.result === "ACTIVE" && !r.body.alreadyToday, "member checks in and sees ACTIVE", r.body);
r = await ravi.post(`/api/public/gyms/${slug}/checkin`, {});
ok(r.body.alreadyToday, "second scan the same day does not add a visit");
r = await copycat.post(`/api/public/gyms/${slug}/checkin`, {});
ok(r.status === 403, "a non-member cannot check in");

// Desk-added member and the claim link
r = await manager.post(`${G}/members`, { email: `auto1-${RUN}@gymdesk.test`, name: "Asha Verma", phone: phone(3), dob: null, gender: "FEMALE", emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null });
ok(r.status === 201, "manager adds a walk-in at the desk");
const ashaId = r.body.id;
// Members added before the Gmail became required have none; the claim link is how they get an app login.
r = await manager.patch(`${G}/members/${ashaId}`, { name: "Asha Verma", phone: phone(3), email: null });
ok(r.status === 200, "an older member with no Gmail on record");
r = await manager.post(`${G}/members/${ashaId}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 150000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: { amountPaise: 150000, mode: "CASH", note: null } });
ok(r.status === 201, "walk-in is activated");
r = await manager.post(`${G}/members/${ashaId}/claim-link`, {});
ok(r.status === 200 && r.body.url.includes("/claim/"), "manager creates a WhatsApp claim link", r.body.url);
const token = r.body.url.split("/claim/")[1];
r = await asha.post(`/api/public/claim/${token}`, {});
ok(r.status === 200, "member links her Google account with the link");
r = await asha.post(`/api/public/claim/${token}`, {});
ok(r.status === 410, "the link works only once");
r = await asha.get(`/api/public/me/gyms/${gymId}`);
ok(r.body.membership.state === "ACTIVE" && r.body.member.name === "Asha Verma", "linked member sees her plan");

// Cron: reminders exactly once, on the end of the renewal chain
r = await owner.get(`${G}/members/${raviId}`);
const chainEnd = r.body.subscriptions.find((s) => s.id === sub2).endDate;
const day = addDays(chainEnd, -5);
r = await admin.post(`/api/dev/cron?date=${day}`);
ok(r.status === 200, "cron runs for a chosen date", r.body);
const evening = r.body.evening.find((e) => e.gymId === gymId);
ok(evening && !evening.skipped && evening.expiring >= 1 && evening.queued >= 1, "the evening push is queued for the owner and managers while a plan ends this week", r.body.evening);
r = await owner.get(`${G}/followups`);
const ex = r.body.items.filter((f) => f.member.id === raviId && f.type === "EXPIRY_M5");
ok(ex.length === 1 && ex[0].message.includes("5 days") && ex[0].message.includes("*Quarterly* plan") && ex[0].message.includes("Team "), "follow-up list has the 5-day expiry reminder with the friendly renewal message", r.body.items);
r = await admin.post(`/api/dev/cron?date=${day}`);
ok(r.body.daily.find((d) => d.gymId === gymId)?.skipped === true, "second run the same day is skipped");
ok(r.body.evening.find((e) => e.gymId === gymId)?.skipped === true, "the evening push is not repeated the same day");
r = await owner.get(`${G}/followups`);
ok(r.body.items.filter((f) => f.member.id === raviId && f.type === "EXPIRY_M5").length === 1, "no duplicate reminder after the rerun");
const fu = r.body.items.find((f) => f.member.id === raviId);
r = await owner.get(`${G}/followups/count`);
const openBefore = r.body.open;
ok(r.status === 200 && Number.isInteger(openBefore) && openBefore >= 1, "the Follow-ups tab count shows the open follow-ups", r.body);
r = await manager.post(`${G}/followups/${fu.id}/contacted`, { note: "Will renew Sunday" });
ok(r.status === 200, "manager marks a follow-up as contacted");
r = await manager.get(`${G}/followups/count`);
ok(r.status === 200 && r.body.open === openBefore - 1, "the count drops by one once it is contacted", r.body);
r = await owner.get(`${G}/members?filter=expiring`);
ok(r.status === 200 && r.body.items.every((m, i, all) => i === 0 || (all[i - 1].daysLeft ?? 0) <= (m.daysLeft ?? 0)), "the expiring list puts the plan that ends first on top", r.body.items.map((m) => m.daysLeft));

// Exports
r = await owner.get(`${G}/export/members.csv`);
ok(r.status === 200 && r.body.includes("Ravi Sharma"), "owner exports members as CSV");
r = await manager.get(`${G}/export/payments.csv`);
ok(r.status === 403, "manager cannot export");

// Trainer: runs the desk like a manager (members, plans, payments) but never sees sales or owner pages
r = await owner.post(`${G}/staff`, { email: `trainer-${RUN}@gymdesk.test`, role: "TRAINER" });
ok(r.status === 201, "owner invites a trainer", r.body);
r = await trainer.get(`${G}/members/${raviId}`);
ok(r.status === 200 && Array.isArray(r.body.payments) && typeof r.body.duesTotalPaise === "number", "trainer sees a member's fees and payments");
r = await trainer.get(`${G}/dashboard`);
ok(r.status === 200 && r.body.collectionToday === null && r.body.collectionMonthPaise === null, "trainer dashboard has no sales");
r = await trainer.post(`${G}/members`, { email: `auto2-${RUN}@gymdesk.test`, name: "Trainer Walkin", phone: phone(4), dob: null, gender: null, emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null });
ok(r.status === 201, "trainer adds a new member");
const walkinId = r.body.id;
r = await trainer.post(`${G}/members/${walkinId}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 150000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: { amountPaise: 50000, mode: "CASH", note: null } });
ok(r.status === 201, "trainer starts a plan with a part payment");
r = await trainer.post(`${G}/subscriptions/${r.body.subscriptionId}/payments`, { amountPaise: 100000, mode: "UPI", note: null });
ok(r.status === 201, "trainer takes the remaining payment");
r = await trainer.post(`${G}/payments/${firstPaymentId}/void`, { reason: "x" });
ok(r.status === 403, "trainer cannot void a payment");
for (const path of ["/reports/collections", "/audit", "/staff", "/export/members.csv"]) {
  r = await trainer.get(`${G}${path}`);
  ok(r.status === 403, `trainer cannot open ${path}`);
}
r = await owner.get(`${G}/settings`);
r = await trainer.patch(`${G}/settings`, { ...r.body, upiId: "newupi@okhdfc" });
ok(r.status === 200, "trainer can change gym settings, UPI ID included");
r = await owner.get(`${G}/audit`);
ok(r.body.items.some((a) => a.action === "SETTINGS_EDIT" && a.actorName === "Trainer Vikram"), "the settings change is in the owner's audit log with who made it");
r = await trainer.post(`${G}/members/${raviId}/checkin`, {});
ok(r.status === 200, "trainer checks a member in at the desk");

r = await owner.patch(`${G}/staff/${encodeURIComponent(`owner-${RUN}@gymdesk.test`)}`, { active: false, role: "MANAGER" });
ok(r.status === 409, "the gym owner's own access cannot be changed from the staff page");

// Staff removal takes effect at once
r = await owner.patch(`${G}/staff/${encodeURIComponent(`manager-${RUN}@gymdesk.test`)}`, { active: false, role: "MANAGER" });
ok(r.status === 200, "owner removes the manager");
r = await manager.get(`${G}/dashboard`);
ok(r.status === 404, "removed manager loses access immediately");

// Platform console: one owner per gym, never the admin; pause, expiry, archive and owner change
r = await admin.post("/api/platform/gyms", { name: "Admin Gym", slug: `admin-${RUN}`, ownerEmail: "admin@gymdesk.test" });
ok(r.status === 400 && r.body.field === "ownerEmail", "the platform admin email cannot own a gym", r.body);
r = await owner.get(`/api/platform/gyms/${gymId}`);
ok(r.status === 403, "a gym owner cannot open the platform console");
r = await admin.get(`/api/platform/gyms/${gymId}`);
ok(r.status === 200 && r.body.gym.members >= 2 && r.body.gym.activeMembers >= 1 && r.body.gym.ownerEmail === `owner-${RUN}@gymdesk.test`, "platform sees the gym's health", r.body.gym);
ok(!JSON.stringify(r.body.gym).match(/due|collect|revenue/i), "platform gym summary carries no member money");
const P = `/api/platform/gyms/${gymId}`;
// The platform admin opens any gym as its owner would see it: every page reads, nothing changes
r = await admin.get(`${G}/dashboard`);
ok(r.status === 200, "platform admin opens the gym's Today page as its owner", r.status);
r = await admin.get(`${G}/members`);
ok(r.status === 200 && r.body.items.some((m) => m.name === "Ravi Sharma"), "platform admin sees the gym's member list", r.body.counts);
r = await admin.get(`${G}/members/${raviId}`);
ok(r.status === 200 && r.body.member.name === "Ravi Sharma", "platform admin opens a member's page", r.status);
for (const path of ["/settings", "/plans", "/followups", "/staff", "/audit", "/reports/collections"]) {
  r = await admin.get(`${G}${path}`);
  ok(r.status === 200, `platform admin can read ${path} like the owner`, r.status);
}
r = await admin.post(`${G}/members`, { name: "Nope", phone: phone(990), email: `nope-${RUN}@gymdesk.test` });
ok(r.status === 403 && r.body.code === "VIEW_ONLY", "platform admin cannot add a member from the owner's view", r.body);
r = await admin.patch(`${G}/settings`, { name: "Hacked" });
ok(r.status === 403 && r.body.code === "VIEW_ONLY", "platform admin cannot change the gym's settings from the owner's view", r.body);
r = await admin.get(`/api/gyms/no-such-gym/dashboard`);
ok(r.status === 404, "the owner's view of an unknown gym is 404");
r = await admin.post(`${P}/pause`, { reason: "Payment pending" });
ok(r.status === 200, "platform pauses the gym");
r = await owner.get(`${G}/dashboard`);
ok(r.status === 403 && r.body.code === "GYM_PAUSED", "paused gym locks staff out", r.body);
r = await admin.get(`${G}/dashboard`);
ok(r.status === 200, "platform admin can still look at a paused gym", r.status);
r = await owner.get("/api/auth/session");
ok(r.body.staffOf.find((s) => s.gymId === gymId)?.access === "PAUSED", "session tells the app the gym is paused");
r = await ravi.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 200, "members still see their own page while paused");
r = await ravi.post(`/api/public/gyms/${slug}/checkin`, {});
ok(r.status === 403 && r.body.code === "GYM_PAUSED", "no check-ins while paused");
r = await (await new Client("Late Joiner").login(`late-${RUN}@gymdesk.test`)).post(`/api/public/gyms/${slug}/register`, { ...reg, name: "Late Joiner", phone: phone(5) });
ok(r.status === 403 && r.body.code === "GYM_PAUSED", "no new sign-ups while paused");
r = await admin.post(`${P}/pause`, { reason: "again" });
ok(r.status === 409, "an already paused gym cannot be paused again");
r = await admin.post(`${P}/resume`, { reason: "Paid" });
ok(r.status === 200, "platform resumes the gym");
r = await owner.get(`${G}/dashboard`);
ok(r.status === 200, "staff are back in after resume");

r = await admin.post(`${P}/billing`, { planName: "Monthly", amountPaise: 99900, mode: "UPI", paidOn: today, validTill: addDays(today, -10), note: null });
ok(r.status === 201, "platform records a payment with an old valid-till");
r = await owner.get(`${G}/dashboard`);
ok(r.status === 403, "a gym past its valid-till and grace pauses itself");
r = await admin.post(`${P}/billing`, { planName: "Yearly", amountPaise: 999900, mode: "BANK", paidOn: today, validTill: addDays(today, 365), note: "Annual" });
ok(r.status === 201, "platform records the renewal");
r = await owner.get(`${G}/dashboard`);
ok(r.status === 200, "renewal reopens the gym at once");
r = await admin.get(P);
ok(r.body.billing.length === 2 && r.body.gym.saasPlanName === "Yearly", "billing history and plan are kept");

r = await admin.post(`${P}/archive`, { reason: "Gym closed" });
ok(r.status === 200, "platform archives the gym");
r = await owner.get(`${G}/dashboard`);
ok(r.status === 403, "archived gym locks staff out");
r = await admin.post(`${P}/restore`, { reason: "Reopened" });
ok(r.status === 200, "platform restores the gym");

r = await admin.patch(P, { name: "Iron Paradise Gym", slug: `${slug}-new`, phone: null, address: "MG Road" });
ok(r.status === 200, "platform edits the gym's details");
r = await ravi.get(`/api/public/gyms/${slug}-new`);
ok(r.status === 200 && r.body.gym.name === "Iron Paradise Gym", "the new web address works");
const validBefore = (await admin.get(P)).body.gym.validTill;
r = await admin.patch(P, { name: "Iron Paradise Gym", slug: `${slug}-new`, phone: null, address: "MG Road", validTill: "2031-01-15" });
ok(r.status === 200, "platform sets the gym's valid-till date directly", r.body);
r = await admin.get(P);
ok(r.body.gym.validTill === "2031-01-15", "the new valid-till date is saved", r.body.gym.validTill);
r = await admin.patch(P, { name: "Iron Paradise Gym", slug: `${slug}-new`, phone: null, address: "MG Road" });
ok(r.status === 200 && (await admin.get(P)).body.gym.validTill === "2031-01-15", "an edit that does not name the date keeps it");
r = await admin.patch(P, { name: "Iron Paradise Gym", slug: `${slug}-new`, phone: null, address: "MG Road", validTill: "not-a-date" });
ok(r.status === 400 && r.body.field === "validTill", "a bad date is refused", r.body);
r = await owner.patch(P, { name: "x", slug: "x-y-z", phone: null, address: null, validTill: "2099-01-01" });
ok(r.status === 403, "a gym owner cannot move its own valid-till date");
r = await admin.patch(P, { name: "Iron Paradise Gym", slug: `${slug}-new`, phone: null, address: "MG Road", validTill: validBefore });
ok(r.status === 200, "the date is put back for the checks that follow");

r = await admin.post(`${P}/owner`, { email: "admin@gymdesk.test", reason: "x" });
ok(r.status === 400, "ownership cannot go to the platform admin");
const newOwner = await new Client("New Owner").login(`newowner-${RUN}@gymdesk.test`);
r = await admin.post(`${P}/owner`, { email: `newowner-${RUN}@gymdesk.test`, reason: "Gym sold" });
ok(r.status === 200, "platform changes the gym owner");
r = await owner.get(`${G}/dashboard`);
ok(r.status === 404, "the old owner loses access at once");
r = await newOwner.get(`${G}/reports/collections`);
ok(r.status === 200, "the new owner has full owner access");

// Access matrix: nobody outside a gym can read or change anything in it, through any API.
const anon = new Client("Anonymous");
const outsider = await new Client("Random Gmail").login(`random-${RUN}@gymdesk.test`);
const ownerB = await new Client("Other Gym Owner").login(`ownerb-${RUN}@gymdesk.test`);
r = await admin.post("/api/platform/gyms", { name: "Other Gym", slug: `other-${RUN}`, ownerEmail: `ownerb-${RUN}@gymdesk.test` });
ok(r.status === 201, "a second gym exists for cross-gym checks");
const memberSub = (await newOwner.get(`${G}/members/${raviId}`)).body.subscriptions[0].id;
const auditBefore = (await newOwner.get(`${G}/audit`)).body.items.length;
const gymCalls = [
  ["GET", "/dashboard"], ["GET", "/followups/count"], ["GET", "/members"], ["GET", `/members/${raviId}`], ["GET", "/followups"], ["GET", "/settings"], ["GET", "/plans"],
  ["GET", "/staff"], ["GET", "/audit"], ["GET", "/reports/collections"], ["GET", "/export/members.csv"], ["GET", "/export/payments.csv"], ["GET", "/checkins"],
  ["POST", "/members"], ["POST", `/members/${raviId}/subscriptions`], ["POST", `/subscriptions/${memberSub}/payments`], ["POST", `/payments/${firstPaymentId}/void`],
  ["POST", `/subscriptions/${memberSub}/cancel`], ["POST", `/subscriptions/${memberSub}/freezes`], ["POST", `/members/${raviId}/reject`], ["POST", `/members/${raviId}/archive`],
  ["POST", `/members/${raviId}/unarchive`], ["POST", `/members/${raviId}/anonymise`], ["POST", `/members/${raviId}/claim-link`], ["POST", `/members/${raviId}/unlink`], ["POST", `/members/${raviId}/checkin`],
  ["POST", `/followups/${fu.id}/contacted`], ["POST", "/plans"], ["POST", "/staff"],
  ["PATCH", `/members/${raviId}`], ["PATCH", `/subscriptions/${memberSub}`], ["PATCH", "/settings"], ["PATCH", `/plans/${monthly}`], ["PATCH", `/staff/${encodeURIComponent(`newowner-${RUN}@gymdesk.test`)}`],
];
const platformCalls = [
  ["GET", "/gyms"], ["GET", `/gyms/${gymId}`], ["POST", "/gyms"], ["PATCH", `/gyms/${gymId}`], ["POST", `/gyms/${gymId}/pause`], ["POST", `/gyms/${gymId}/resume`],
  ["POST", `/gyms/${gymId}/archive`], ["POST", `/gyms/${gymId}/restore`], ["POST", `/gyms/${gymId}/owner`], ["POST", `/gyms/${gymId}/billing`], ["POST", "/signup-gym"],
];
const call = (client, method, path) => client.call(method, path, method === "GET" ? undefined : { reason: "x", email: `random-${RUN}@gymdesk.test`, name: "x" });
const failures = [];
for (const [method, path] of gymCalls) {
  const [a, o, b, m] = await Promise.all([call(anon, method, G + path), call(outsider, method, G + path), call(ownerB, method, G + path), call(ravi, method, G + path)]);
  if (a.status !== 401) failures.push(`anon ${method} ${path} -> ${a.status}`);
  if (o.status !== 404) failures.push(`outsider ${method} ${path} -> ${o.status}`);
  if (b.status !== 404) failures.push(`other gym owner ${method} ${path} -> ${b.status}`);
  if (m.status !== 404) failures.push(`member ${method} ${path} -> ${m.status}`);
}
ok(failures.length === 0, `every one of ${gymCalls.length} gym APIs refuses anonymous (401), random Gmail, another gym's owner and a member (404)`, failures);
const platformFailures = [];
for (const [method, path] of platformCalls) {
  const [a, o, b] = await Promise.all([call(anon, method, `/api/platform${path}`), call(outsider, method, `/api/platform${path}`), call(newOwner, method, `/api/platform${path}`)]);
  if (a.status !== 401) platformFailures.push(`anon ${method} ${path} -> ${a.status}`);
  if (o.status !== 403) platformFailures.push(`outsider ${method} ${path} -> ${o.status}`);
  if (b.status !== 403) platformFailures.push(`gym owner ${method} ${path} -> ${b.status}`);
}
ok(platformFailures.length === 0, `every one of ${platformCalls.length} platform APIs refuses anonymous, random Gmail and gym owners`, platformFailures);
r = await outsider.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 404, "a random Gmail cannot read a gym's member page");
r = await anon.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 401, "anonymous cannot read a member page");
r = await asha.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 200 && r.body.member.name === "Asha Verma", "a member reads only her own record");
r = await anon.post(`/api/public/gyms/${slug}-new/register`, reg);
ok(r.status === 401, "registration needs a Google sign-in");
r = await outsider.post("/api/public/claim/not-a-real-token", {});
ok(r.status === 410, "a guessed claim link does nothing");
r = await outsider.call("POST", "/api/auth/dev", { email: "kausraj11@gmail.com", name: "x" });
ok(r.status === 400, "dev sign-in refuses real Gmail addresses");
r = await outsider.call("POST", "/api/auth/push/subscribe", { endpoint: "https://evil.example/x", keys: { p256dh: "a", auth: "b" } });
ok(r.status === 400, "a push address that isn't a browser push service is refused");
r = await outsider.call("POST", "/api/auth/push/subscribe", { endpoint: "https://fcm.googleapis.com/fcm/send/smoke", keys: { p256dh: "a", auth: "b" } });
ok(r.status === 200, "a browser push service address is accepted");
r = await newOwner.get(`${G}/audit`);
ok(r.body.items.length === auditBefore, "none of those attempts changed anything in the gym");
for (const path of ["/api/auth/config", "/", "/no-such-page"]) {
  const res = await fetch(`${BASE}${path}`);
  ok(res.headers.get("x-frame-options") === "DENY" && /frame-ancestors 'none'/.test(res.headers.get("content-security-policy") ?? "") && res.headers.get("x-content-type-options") === "nosniff", `${path} cannot be put in a frame and is not type-sniffed`);
}
// Request limits: a flood gets 429, and nobody else is affected. Locally there is no network header, so only these calls carry one.
const floodIp = `198.51.100.${Math.floor(Math.random() * 250) + 1}`;
const floodFrom = async (client, ip, path, count) => {
  const statuses = [];
  for (let i = 0; i < count; i++) {
    const res = await fetch(`${BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: client.cookie, "CF-Connecting-IP": ip }, body: "{}" });
    statuses.push(res.status);
  }
  return statuses;
};
let flood = await floodFrom(outsider, floodIp, "/api/public/claim/not-a-real-token", 31);
ok(flood.slice(0, 30).every((s) => s === 410) && flood[30] === 429, "the 31st claim attempt from one network in ten minutes is refused", flood.slice(28));
flood = await floodFrom(outsider, `${floodIp}.x`, "/api/public/claim/not-a-real-token", 3);
ok(flood.every((s) => s === 410), "another network is not affected by that flood", flood);
const floodUser = await new Client("Flooder").login(`flood-${RUN}@gymdesk.test`);
flood = await floodFrom(floodUser, "198.51.100.251", `/api/public/gyms/${slug}-new/register`, 21);
ok(flood.slice(0, 20).every((s) => s === 400) && flood[20] === 429, "the 21st sign-up attempt from one account in an hour is refused", flood.slice(18));
r = await outsider.post("/api/public/claim/not-a-real-token", {});
ok(r.status === 410, "everyone else's own requests still work after those floods", r.status);
const crossOrigin = await fetch(`${BASE}${G}/members`, { email: `auto3-${RUN}@gymdesk.test`, method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example", Cookie: newOwner.cookie }, body: "{}" });
ok(crossOrigin.status === 403, "a request from another website is refused even with the owner's cookie");


// Members added by Gmail: the first Google sign-in with that address links them. One email per gym, any number of gyms.
const otherGymId = (await ownerB.get("/api/auth/session")).body.staffOf[0].gymId;
const G2 = `/api/gyms/${otherGymId}`;
const nehaEmail = `neha-${RUN}@gymdesk.test`;
r = await newOwner.post(`${G}/members`, { name: "Neha Gupta", phone: phone(901), email: nehaEmail.toUpperCase() });
ok(r.status === 201, "staff add a member with a Gmail", r.body);
const nehaId = r.body.id;
r = await newOwner.post(`${G}/members`, { name: "Neha Again", phone: phone(902), email: nehaEmail });
ok(r.status === 409 && r.body.field === "email", "the same Gmail cannot be added twice at one gym", r.body);
r = await newOwner.post(`${G}/members`, { name: "Asha Again", phone: phone(903), email: `asha-${RUN}@gymdesk.test` });
ok(r.status === 409 && r.body.field === "email", "a Gmail a member here already signs in with cannot be added again", r.body);
r = await newOwner.post(`${G}/members`, { name: "Bad Email", phone: phone(904), email: "not-an-email" });
ok(r.status === 400 && r.body.field === "email", "a malformed email is refused", r.body);
r = await ownerB.post(`${G2}/members`, { name: "Neha Gupta", phone: phone(901), email: nehaEmail });
ok(r.status === 201, "the same Gmail can be a member at another gym", r.body);
const nehaOtherId = r.body.id;
const neha = await new Client("Neha Gupta").login(nehaEmail);
r = await neha.get("/api/auth/session");
const nehaGyms = Object.fromEntries(r.body.memberOf.map((m) => [m.gymId, m.memberId]));
ok(nehaGyms[gymId] === nehaId && nehaGyms[otherGymId] === nehaOtherId, "her first Google sign-in links her at both gyms", r.body.memberOf);
r = await neha.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 200 && r.body.member.name === "Neha Gupta", "she opens her own member page");
r = await newOwner.get(`${G}/members/${nehaId}`);
ok(r.body.member.linkedEmail === nehaEmail && r.body.member.inviteEmail === nehaEmail, "the desk sees her Gmail as linked", r.body.member);
r = await newOwner.patch(`${G}/members/${nehaId}`, { name: "Neha Gupta", phone: phone(901), email: `asha-${RUN}@gymdesk.test` });
ok(r.status === 409 && r.body.field === "email", "an edit cannot take another member's Gmail", r.body);
r = await ownerB.post(`${G2}/members`, { name: "Random Person", phone: phone(905), email: `random-${RUN}@gymdesk.test` });
ok(r.status === 201, "staff add someone who has signed in before", r.body);
r = await outsider.get("/api/auth/session");
ok(r.body.memberOf.some((m) => m.gymId === otherGymId), "they are linked straight away, without signing in again", r.body.memberOf);
r = await outsider.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 404, "being a member at one gym opens nothing at another");

// The owner edits a plan a member already took: plan, start date and price. Payments stay; dues follow.
r = await newOwner.post(`${G}/members`, { email: `auto4-${RUN}@gymdesk.test`, name: "Edit Plan Person", phone: phone(911) });
const editMemberId = r.body.id;
r = await newOwner.post(`${G}/members/${editMemberId}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 150000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: { amountPaise: 100000, mode: "CASH", note: null } });
ok(r.status === 201, "a member takes a monthly plan and pays part of it", r.body);
const editSubId = r.body.subscriptionId;
const editBase = { planId: monthly, startDate: today, finalPricePaise: 150000, reason: "Desk fix" };
r = await newOwner.post(`${G}/staff`, { email: `editmgr-${RUN}@gymdesk.test`, role: "MANAGER" });
const editManager = await new Client("Edit Manager").login(`editmgr-${RUN}@gymdesk.test`);
r = await editManager.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, finalPricePaise: 120000 });
ok(r.status === 403, "a manager cannot edit a member's plan", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, finalPricePaise: 90000 });
ok(r.status === 400 && r.body.field === "finalPricePaise", "the price cannot go below what was already paid", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, reason: "" });
ok(r.status === 400 && r.body.field === "reason", "an edit needs a reason", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: quarterly, finalPricePaise: 380000, startDate: addDays(today, 1) });
ok(r.status === 200 && r.body.endDate > addDays(today, 85) && r.body.endDate < addDays(today, 95), "the owner switches the plan to quarterly with a new start and price", r.body);
r = await newOwner.get(`${G}/members/${editMemberId}`);
const editedSub = r.body.subscriptions.find((x) => x.id === editSubId);
ok(editedSub.planName === "Quarterly" && editedSub.durationMonths === 3 && editedSub.startDate === addDays(today, 1) && editedSub.finalPricePaise === 380000, "the plan now shows the new plan, dates and price", editedSub);
ok(editedSub.paidPaise === 100000 && editedSub.duePaise === 280000, "payments stay and dues follow the new price", editedSub);
r = await newOwner.get(`${G}/audit`);
ok(r.body.items.some((x) => x.action === "SUB_EDIT" && x.reason === "Desk fix"), "the edit is in the audit log with its reason");
r = await newOwner.post(`${G}/subscriptions/${editSubId}/freezes`, { fromDate: addDays(today, 2), days: 3, reason: "Travel" });
ok(r.status === 201, "the plan gets a freeze", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: quarterly, finalPricePaise: 380000, startDate: addDays(today, 2) });
ok(r.status === 400 && r.body.field === "startDate", "a frozen plan's dates are locked", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: quarterly, finalPricePaise: 360000, startDate: addDays(today, 1) });
ok(r.status === 200 && r.body.endDate === addDays(editedSub.endDate, 3), "a frozen plan's price can still change and its end date stays", r.body);

// Worst cases: claim links. Staff can't take them, two people can't both win one, a linked member can't be taken over.
r = await newOwner.post(`${G}/members`, { email: `auto5-${RUN}@gymdesk.test`, name: "Claim Target", phone: phone(921) });
const claimTargetId = r.body.id;
r = await newOwner.patch(`${G}/members/${claimTargetId}`, { name: "Claim Target", phone: phone(921), email: null });
r = await newOwner.post(`${G}/members/${claimTargetId}/claim-link`, {});
const raceToken = r.body.url.split("/claim/")[1];
r = await newOwner.get(`/api/public/claim/${raceToken}`);
ok(r.status === 200 && r.body.blocked === "STAFF", "the owner opening a member's link is told it is for the member", r.body);
r = await newOwner.post(`/api/public/claim/${raceToken}`, {});
ok(r.status === 403, "the owner cannot link a member's record to their own Gmail", r.body);
r = await editManager.post(`/api/public/claim/${raceToken}`, {});
ok(r.status === 403, "a manager cannot either", r.body);
const racerA = await new Client("Racer A").login(`racer-a-${RUN}@gymdesk.test`);
const racerB = await new Client("Racer B").login(`racer-b-${RUN}@gymdesk.test`);
const [ra, rb] = await Promise.all([racerA.post(`/api/public/claim/${raceToken}`, {}), racerB.post(`/api/public/claim/${raceToken}`, {})]);
ok([ra.status, rb.status].sort().join() === "200,410", "two people opening one link at once: exactly one wins", [ra.status, rb.status]);
const winner = ra.status === 200 ? racerA : racerB;
const loser = ra.status === 200 ? racerB : racerA;
r = await newOwner.get(`${G}/members/${claimTargetId}`);
ok(r.body.member.linkedEmail === (await winner.get("/api/auth/session")).body.user.email, "the member is linked to the winner only");
r = await loser.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 404, "the other person sees nothing");
r = await newOwner.post(`${G}/members/${claimTargetId}/claim-link`, {});
ok(r.status === 409, "no new link for a member who is already linked", r.body);
r = await editManager.post(`${G}/members/${claimTargetId}/unlink`, { reason: "x" });
ok(r.status === 403, "only the owner can unlink", r.body);
r = await newOwner.post(`${G}/members/${claimTargetId}/unlink`, { reason: "" });
ok(r.status === 400, "unlinking needs a reason", r.body);
r = await newOwner.post(`${G}/members/${claimTargetId}/unlink`, { reason: "Wrong Gmail" });
ok(r.status === 200, "the owner unlinks a wrong Gmail", r.body);
r = await winner.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 404, "the unlinked Gmail loses the member page at once");
await winner.login((await winner.get("/api/auth/session")).body.user.email);
r = await newOwner.get(`${G}/members/${claimTargetId}`);
ok(r.body.member.linkedEmail === null, "signing in again does not link it back");
r = await newOwner.post(`${G}/members/${claimTargetId}/unlink`, { reason: "again" });
ok(r.status === 409, "unlinking twice is refused", r.body);
r = await newOwner.post(`${G}/members/${claimTargetId}/claim-link`, {});
ok(r.status === 200, "after unlinking, a new link can be sent", r.body);
r = await newOwner.get(`${G}/audit`);
ok(r.body.items.some((x) => x.action === "MEMBER_UNLINK" && x.reason === "Wrong Gmail"), "the unlink is in the audit log");

// Worst cases: a member added with a Gmail only links that Gmail.
const mailEmail = `mailtarget-${RUN}@gymdesk.test`;
r = await newOwner.post(`${G}/members`, { name: "Mail Target", phone: phone(922), email: mailEmail });
const mailTargetId = r.body.id;
r = await newOwner.post(`${G}/members/${mailTargetId}/claim-link`, {});
const mailToken = r.body.url.split("/claim/")[1];
const stranger = await new Client("Stranger").login(`stranger-${RUN}@gymdesk.test`);
r = await stranger.get(`/api/public/claim/${mailToken}`);
ok(r.status === 200 && r.body.blocked === "OTHER_EMAIL", "a different Gmail is told the link isn't for them", r.body);
r = await stranger.post(`/api/public/claim/${mailToken}`, {});
ok(r.status === 403, "and cannot link it", r.body);
const mailPerson = await new Client("Mail Target").login(mailEmail.toUpperCase());
r = await mailPerson.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 200 && r.body.member.name === "Mail Target", "the right Gmail (any letter case) is linked on sign-in", r.body);
r = await mailPerson.post(`/api/public/claim/${mailToken}`, {});
ok(r.status === 200, "the right Gmail can still use its own link", r.body);
r = await newOwner.post(`${G}/members/${mailTargetId}/unlink`, { reason: "Changed phone" });
await mailPerson.login(mailEmail);
r = await mailPerson.get(`/api/public/me/gyms/${gymId}`);
ok(r.status === 404, "after unlink the Gmail is cleared too, so sign-in doesn't re-link", r.status);

// Worst cases: same Gmail in several roles.
r = await stranger.post(`/api/public/gyms/${slug}-new/register`, { ...reg, phone: phone(923) });
ok(r.status === 201 || r.status === 200, "a person registers from the QR", r.body);
r = await newOwner.patch(`${G}/members/${mailTargetId}`, { name: "Mail Target", phone: phone(922), email: `stranger-${RUN}@gymdesk.test` });
ok(r.status === 409 && r.body.field === "email", "a Gmail that already has its own record here can't go on another member", r.body);
r = await newOwner.patch(`${G}/members/${mailTargetId}`, { name: "Mail Target Renamed", phone: phone(922), email: null });
ok(r.status === 200, "editing other details of the member still works", r.body);
r = await newOwner.post(`${G}/members`, { name: "Owner As Member", phone: phone(924), email: `newowner-${RUN}@gymdesk.test` });
ok(r.status === 201, "the owner may add their own Gmail as a member (they train here too)", r.body);
r = await newOwner.get("/api/auth/session");
ok(r.body.staffOf.some((x) => x.gymId === gymId && x.role === "OWNER") && r.body.memberOf.some((x) => x.gymId === gymId), "they stay owner and also see their member page");

// Worst cases: editing a plan.
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: pt, finalPricePaise: 380000, startDate: addDays(today, 1) });
ok(r.status === 400 && r.body.field === "planId", "a membership can't be switched to a PT plan", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: "not-a-plan", finalPricePaise: 380000, startDate: addDays(today, 1) });
ok(r.status === 400, "an unknown plan is refused", r.body);
const otherPlan = (await ownerB.post(`${G2}/plans`, { kind: "MEMBERSHIP", name: "Other gym plan", durationMonths: 1, durationDays: null, pricePaise: 100, maxFreezeDays: 0, trainerCommissionPct: 0 })).body.id;
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: otherPlan, finalPricePaise: 380000, startDate: addDays(today, 1) });
ok(r.status === 400, "another gym's plan is refused", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: quarterly, finalPricePaise: -5, startDate: addDays(today, 1) });
ok(r.status === 400, "a negative price is refused", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: quarterly, finalPricePaise: 10_00_00_000_00, startDate: addDays(today, 1) });
ok(r.status === 400, "an absurd price is refused", r.body);
r = await newOwner.patch(`${G}/subscriptions/${editSubId}`, { ...editBase, planId: quarterly, finalPricePaise: 380000, startDate: "2026-02-31" });
ok(r.status === 400, "an impossible date is refused", r.body);
r = await ownerB.patch(`${G2}/subscriptions/${editSubId}`, { ...editBase, planId: quarterly, finalPricePaise: 380000, startDate: addDays(today, 1) });
ok(r.status === 404, "another gym's owner can't edit this plan through their own gym", r.body);
r = await newOwner.post(`${G}/members`, { email: `auto6-${RUN}@gymdesk.test`, name: "Overlap Person", phone: phone(925) });
const overlapMember = r.body.id;
r = await newOwner.post(`${G}/members/${overlapMember}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 150000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: null });
const firstSub = r.body.subscriptionId;
r = await newOwner.post(`${G}/members/${overlapMember}/subscriptions`, { planId: monthly, startDate: addDays(today, 40), finalPricePaise: 150000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: null });
ok(r.status === 201, "a second plan is queued after a gap", r.body);
r = await newOwner.patch(`${G}/subscriptions/${firstSub}`, { ...editBase, planId: quarterly, finalPricePaise: 400000, startDate: today });
ok(r.status === 409 && r.body.field === "startDate", "an edit that would overlap the next plan is refused", r.body);
r = await newOwner.patch(`${G}/subscriptions/${firstSub}`, { ...editBase, planId: monthly, finalPricePaise: 150000, startDate: addDays(today, 61) });
ok(r.status === 400, "a start more than 60 days ahead is refused", r.body);
r = await newOwner.post(`${G}/subscriptions/${firstSub}/cancel`, { reason: "Test" });
r = await newOwner.patch(`${G}/subscriptions/${firstSub}`, { ...editBase });
ok(r.status === 409, "a cancelled plan can't be edited", r.body);

// Review fixes: a linked member's Gmail can't silently change; archived records don't link; price notes survive date-only edits.
r = await newOwner.patch(`${G}/members/${nehaId}`, { name: "Neha Gupta", phone: phone(901), email: `someone-else-${RUN}@gymdesk.test` });
ok(r.status === 409 && r.body.field === "email", "a linked member's Gmail can't be changed without unlinking", r.body);
r = await newOwner.patch(`${G}/members/${nehaId}`, { name: "Neha G", phone: phone(901), email: nehaEmail });
ok(r.status === 200, "other edits on a linked member still save", r.body);
const archivedEmail = `archived-${RUN}@gymdesk.test`;
r = await newOwner.post(`${G}/members`, { name: "Archived Person", phone: phone(931), email: archivedEmail });
const archivedId = r.body.id;
r = await newOwner.post(`${G}/members/${archivedId}/archive`, { reason: "Left" });
ok(r.status === 200, "the member is archived", r.body);
const archivedPerson = await new Client("Archived Person").login(archivedEmail);
r = await archivedPerson.get("/api/auth/session");
ok(!r.body.memberOf.some((m) => m.gymId === gymId), "an archived record is not linked on sign-in", r.body.memberOf);
r = await newOwner.post(`${G}/members`, { email: `auto7-${RUN}@gymdesk.test`, name: "Discount Person", phone: phone(932) });
const discountMember = r.body.id;
r = await newOwner.post(`${G}/members/${discountMember}/subscriptions`, { planId: monthly, startDate: today, finalPricePaise: 120000, discountReason: "Friend of owner", joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: null });
const discountSub = r.body.subscriptionId;
r = await newOwner.patch(`${G}/subscriptions/${discountSub}`, { planId: monthly, startDate: addDays(today, 2), finalPricePaise: 120000, reason: "Wrong date" });
ok(r.status === 200, "the owner moves only the start date", r.body);
r = await newOwner.get(`${G}/members/${discountMember}`);
ok(r.body.subscriptions.find((x) => x.id === discountSub).discountReason === "Friend of owner", "the original price note is kept", r.body.subscriptions);

// Batch: the time of day a member trains, set at the desk or at QR sign-up.
r = await newOwner.post(`${G}/members`, { email: `auto8-${RUN}@gymdesk.test`, name: "Batch Person", phone: phone(941), batch: "MORNING" });
ok(r.status === 201, "the desk adds a member to the morning batch", r.body);
const batchId = r.body.id;
r = await newOwner.get(`${G}/members/${batchId}`);
ok(r.body.member.batch === "MORNING", "the member shows the morning batch", r.body.member);
r = await newOwner.patch(`${G}/members/${batchId}`, { name: "Batch Person", phone: phone(941), batch: "EVENING" });
ok(r.status === 200, "the desk moves them to the evening batch", r.body);
r = await newOwner.get(`${G}/members?q=Batch%20Person`);
ok(r.body.items.find((x) => x.id === batchId)?.batch === "EVENING", "the member list shows the new batch", r.body.items);
r = await newOwner.patch(`${G}/members/${batchId}`, { name: "Batch Person", phone: phone(941), batch: "MIDNIGHT" });
ok(r.status === 400 && r.body.field === "batch", "an unknown batch is refused", r.body);
r = await newOwner.patch(`${G}/members/${batchId}`, { name: "Batch Person", phone: phone(941), batch: null });
r = await newOwner.get(`${G}/members/${batchId}`);
ok(r.body.member.batch === null, "the batch can be cleared", r.body.member);
const batchJoiner = await new Client("Batch Joiner").login(`batchjoin-${RUN}@gymdesk.test`);
r = await batchJoiner.post(`/api/public/gyms/${slug}-new/register`, { ...reg, name: "Batch Joiner", phone: phone(942), batch: "EVENING" });
ok(r.status === 201, "a person picks the evening batch at QR sign-up", r.body);
const joinerId = r.body.memberId;
r = await newOwner.get(`${G}/members/${joinerId}`);
ok(r.body.member.batch === "EVENING", "the desk sees the evening batch on the sign-up", r.body.member);
const youngJoiner = await new Client("Young Joiner").login(`young-${RUN}@gymdesk.test`);
r = await youngJoiner.post(`/api/public/gyms/${slug}-new/register`, { ...reg, name: "Young Joiner", phone: phone(944), dob: addDays(today, -365 * 12), guardianName: null, guardianPhone: null });
ok(r.status === 201, "a child signs up at the QR with no guardian details", r.body);
r = await newOwner.post(`${G}/members`, { email: `deskchild-${RUN}@gymdesk.test`, name: "Desk Child", phone: phone(926), dob: addDays(today, -365 * 9) });
ok(r.status === 201, "the desk adds a child with no guardian details", r.body);
const deskChild = r.body.id;
r = await newOwner.post(`${G}/members/${deskChild}/subscriptions`, { planId: monthly, startDate: addDays(today, -10), finalPricePaise: 150000, discountReason: null, joiningFeePaise: 0, backdateReason: null, trainerName: null, payment: null });
ok(r.status === 201, "the owner backdates a plan without giving a reason", r.body);

// Members edit their own basic details (never the Gmail); worst cases: other people, other gyms, bad input.
const ME = `/api/public/me/gyms/${gymId}`;
r = await asha.get(ME);
const ashaBefore = r.body.member;
const ashaEdit = { name: "Asha V. Verma", phone: ashaBefore.phone, dob: "1999-05-05", gender: "FEMALE", batch: "EVENING", emergencyName: "Mother", emergencyPhone: phone(960), guardianName: null, guardianPhone: null };
r = await anon.call("PATCH", ME, ashaEdit);
ok(r.status === 401, "signing in is needed to edit details", r.body);
r = await outsider.call("PATCH", ME, ashaEdit);
ok(r.status === 404, "a random Gmail can't edit anyone's details at this gym", r.body);
r = await editManager.call("PATCH", ME, ashaEdit);
ok(r.status === 404, "gym staff who aren't members can't use the member edit", r.body);
r = await asha.call("PATCH", ME, ashaEdit);
ok(r.status === 200, "a member edits her own details", r.body);
r = await asha.get(ME);
ok(r.body.member.name === "Asha V. Verma" && r.body.member.batch === "EVENING" && r.body.member.emergencyName === "Mother" && r.body.member.dob === "1999-05-05", "the new details show on her page", r.body.member);
r = await newOwner.get(`${G}/members/${ashaBefore.id}`);
ok(r.body.member.name === "Asha V. Verma" && r.body.phoneHistory.length === 0, "the desk sees them, and no phone change is recorded", r.body.member);
r = await newOwner.get(`${G}/audit`);
ok(r.body.items.some((x) => x.action === "MEMBER_SELF_EDIT" && x.entityId === ashaBefore.id && x.reason === "Changed by the member"), "her edit is in the audit log");
r = await asha.call("PATCH", ME, { ...ashaEdit, email: `taken-${RUN}@gymdesk.test`, userId: "x", status: "REJECTED", gymId: "x" });
ok(r.status === 200, "extra fields in the request are ignored", r.body);
r = await newOwner.get(`${G}/members/${ashaBefore.id}`);
ok(r.body.member.linkedEmail === `asha-${RUN}@gymdesk.test` && r.body.member.inviteEmail === null && r.body.member.status === ashaBefore.status, "her Gmail, link and status can't be changed this way", r.body.member);
r = await newOwner.patch(`${G}/members/${ashaBefore.id}`, { ...ashaEdit, email: `asha-${RUN}@gymdesk.test` });
ok(r.status === 200, "the desk can save a linked member's form with their own Gmail shown in it", r.body);
r = await newOwner.get(`${G}/members/${ashaBefore.id}`);
ok(r.body.member.inviteEmail === `asha-${RUN}@gymdesk.test`, "saving it records the Gmail on the member", r.body.member);
r = await newOwner.patch(`${G}/members/${copycatId}`, { name: "Copy Cat", phone: ashaBefore.phone, email: `copy-${RUN}@gymdesk.test` });
ok(r.status === 200, "the desk can give a member a number another member here already has", r.body);
r = await asha.call("PATCH", ME, { ...ashaEdit, phone: "12345" });
ok(r.status === 400 && r.body.field === "phone", "a bad mobile number is refused", r.body);
r = await asha.call("PATCH", ME, { ...ashaEdit, name: "" });
ok(r.status === 400 && r.body.field === "name", "an empty name is refused", r.body);
r = await asha.call("PATCH", ME, { ...ashaEdit, batch: "MIDNIGHT" });
ok(r.status === 400 && r.body.field === "batch", "an unknown batch is refused", r.body);
r = await asha.call("PATCH", ME, { ...ashaEdit, dob: "2099-01-01" });
ok(r.status === 400 && r.body.field === "dob", "a birthday in the future is refused", r.body);
r = await asha.call("PATCH", ME, { ...ashaEdit, dob: addDays(today, -365 * 10) });
ok(r.status === 200, "a child without a guardian is accepted", r.body);
r = await asha.call("PATCH", ME, { ...ashaEdit, dob: addDays(today, -365 * 10), guardianName: "Father", guardianPhone: phone(961) });
ok(r.status === 200, "a child with a guardian is accepted", r.body);
r = await asha.call("PATCH", ME, { ...ashaEdit, batch: null, gender: null, emergencyName: null, emergencyPhone: null });
ok(r.status === 200, "optional details can be cleared", r.body);
const newPhone = phone(962);
r = await asha.call("PATCH", ME, { ...ashaEdit, phone: newPhone, batch: null, gender: null, emergencyName: null, emergencyPhone: null });
ok(r.status === 200, "a member changes her own mobile number", r.body);
r = await newOwner.get(`${G}/members/${ashaBefore.id}`);
ok(r.body.member.phone === newPhone && r.body.phoneHistory.length === 1 && r.body.phoneHistory[0].oldPhone === ashaBefore.phone, "the old number is kept in history", r.body.phoneHistory);
r = await newOwner.get(`${G}/audit`);
ok(r.body.items.some((x) => x.action === "MEMBER_PHONE_EDIT" && x.entityId === ashaBefore.id && x.reason === "Changed by the member"), "the number change is in the audit log for the owner to check");
r = await newOwner.post(`${G}/members`, { email: `auto9-${RUN}@gymdesk.test`, name: "Number Taker", phone: ashaBefore.phone });
ok(r.status === 201, "her old number is free for the desk to use again", r.body);
r = await asha.call("PATCH", `/api/public/me/gyms/${otherGymId}`, ashaEdit);
ok(r.status === 404, "being a member at one gym doesn't allow editing at another", r.body);
r = await asha.call("PATCH", `${ME}x`, ashaEdit);
ok(r.status === 404, "an unknown gym is a 404", r.status);
r = await newOwner.post(`${G}/members/${joinerId}/reject`, { reason: "Duplicate" });
r = await batchJoiner.call("PATCH", ME, { name: "Batch Joiner", phone: phone(942), batch: "MORNING" });
ok(r.status === 409, "a rejected request can't be edited", r.body);
const archEmail = `selfarch-${RUN}@gymdesk.test`;
r = await newOwner.post(`${G}/members`, { name: "Self Archived", phone: phone(963), email: archEmail });
const archId = r.body.id;
const archPerson = await new Client("Self Archived").login(archEmail);
r = await newOwner.post(`${G}/members/${archId}/archive`, { reason: "Left" });
r = await archPerson.call("PATCH", ME, { name: "Self Archived", phone: phone(963) });
ok(r.status === 409, "an archived member can't edit, the desk restores first", r.body);
r = await newOwner.post(`${G}/members/${archId}/unarchive`, {});
r = await archPerson.call("PATCH", ME, { name: "Self Archived", phone: phone(963), batch: "EVENING" });
ok(r.status === 200, "after the desk restores them, they can edit again", r.body);
r = await newOwner.post(`${G}/members/${archId}/unlink`, { reason: "Test" });
r = await archPerson.call("PATCH", ME, { name: "Self Archived", phone: phone(963) });
ok(r.status === 404, "after an unlink, the old Gmail can no longer edit", r.body);

// The desk must give a Gmail for every member it adds, so they can sign in.
r = await newOwner.post(`${G}/members`, { name: "No Gmail Person", phone: phone(971) });
ok(r.status === 400 && r.body.field === "email", "the desk can't add a member without a Gmail", r.body);
r = await newOwner.post(`${G}/members`, { name: "Blank Gmail", phone: phone(971), email: "   " });
ok(r.status === 400 && r.body.field === "email", "a blank Gmail is refused too", r.body);
r = await newOwner.post(`${G}/members`, { name: "With Gmail", phone: phone(971), email: `withmail-${RUN}@gymdesk.test` });
ok(r.status === 201, "with a Gmail the member is added", r.body);
r = await newOwner.patch(`${G}/members/${r.body.id}`, { name: "With Gmail", phone: phone(971), email: null });
ok(r.status === 200, "editing an existing member doesn't force a Gmail (older members may have none)", r.body);

// Batches: a gym runs morning and evening unless its owner turns more on; members keep one the gym no longer runs.
r = await newOwner.get(`${G}/settings`);
ok(JSON.stringify(r.body.batches) === JSON.stringify(["MORNING", "EVENING"]), "a gym runs a morning and an evening batch by default", r.body.batches);
r = await ravi.get(`/api/public/gyms/${slug}-new`);
ok(JSON.stringify(r.body.gym.batches) === JSON.stringify(["MORNING", "EVENING"]), "the public gym page offers only those two", r.body.gym.batches);
const batchGymBase = { name: "Batch Gym Person", phone: phone(981), email: `batchgym-${RUN}@gymdesk.test` };
r = await newOwner.post(`${G}/members`, { ...batchGymBase, batch: "NIGHT" });
ok(r.status === 400 && r.body.field === "batch", "the desk can't add someone to a night batch the gym doesn't run", r.body);
r = await newOwner.post(`${G}/members`, { ...batchGymBase, batch: "AFTERNOON" });
ok(r.status === 400 && r.body.field === "batch", "nor an afternoon one", r.body);
const lateJoiner = await new Client("Late Joiner").login(`latejoin-${RUN}@gymdesk.test`);
r = await lateJoiner.post(`/api/public/gyms/${slug}-new/register`, { ...reg, name: "Late Joiner", phone: phone(982), batch: "NIGHT" });
ok(r.status === 400 && r.body.field === "batch", "a QR sign-up can't pick a batch the gym doesn't run", r.body);
r = await newOwner.get(`${G}/settings`);
const settingsNow = r.body;
const { id: _id, slug: _slug, ...settingsBody } = settingsNow;
r = await newOwner.patch(`${G}/settings`, { ...settingsBody, batches: [] });
ok(r.status === 400 && r.body.field === "batches", "a gym must run at least one batch", r.body);
r = await newOwner.patch(`${G}/settings`, { ...settingsBody, batches: ["MORNING", "LUNCH"] });
ok(r.status === 400 && r.body.field === "batches", "an unknown batch is refused", r.body);
r = await newOwner.patch(`${G}/settings`, { ...settingsBody, batches: "MORNING" });
ok(r.status === 400 && r.body.field === "batches", "batches must be a list", r.body);
r = await newOwner.patch(`${G}/settings`, settingsBody);
ok(r.status === 200, "saving settings without batches (an older page) keeps them", r.body);
r = await newOwner.get(`${G}/settings`);
ok(JSON.stringify(r.body.batches) === JSON.stringify(["MORNING", "EVENING"]), "they are still morning and evening", r.body.batches);
r = await newOwner.patch(`${G}/settings`, { ...settingsBody, batches: ["NIGHT", "MORNING", "NIGHT"] });
ok(r.status === 200, "the owner turns on night and drops evening, in any order, even with a repeat", r.body);
r = await newOwner.get(`${G}/settings`);
ok(JSON.stringify(r.body.batches) === JSON.stringify(["MORNING", "NIGHT"]), "they are kept once, morning to night", r.body.batches);
r = await newOwner.post(`${G}/members`, { ...batchGymBase, batch: "NIGHT" });
ok(r.status === 201, "now the desk can add a night member", r.body);
const nightMemberId = r.body.id;
r = await newOwner.post(`${G}/members`, { ...batchGymBase, name: "Evening Person", phone: phone(983), email: `evening-${RUN}@gymdesk.test`, batch: "EVENING" });
ok(r.status === 400 && r.body.field === "batch", "and evening is refused while it is off", r.body);
r = await newOwner.patch(`${G}/settings`, { ...settingsBody, batches: ["MORNING", "EVENING"] });
ok(r.status === 200, "the owner goes back to morning and evening", r.body);
r = await newOwner.patch(`${G}/members/${nightMemberId}`, { name: "Batch Gym Person", phone: phone(981), batch: "NIGHT" });
ok(r.status === 200, "a member who has night keeps it when the desk edits other things", r.body);
r = await newOwner.patch(`${G}/members/${nightMemberId}`, { name: "Batch Gym Person", phone: phone(981), batch: "AFTERNOON" });
ok(r.status === 400 && r.body.field === "batch", "but can't be moved to another batch the gym doesn't run", r.body);
r = await newOwner.patch(`${G}/members/${nightMemberId}`, { name: "Batch Gym Person", phone: phone(981), batch: "MORNING" });
ok(r.status === 200, "or moved to one it does", r.body);
r = await ownerB.patch(`${G2}/settings`, { ...settingsBody, batches: ["AFTERNOON"] });
ok(r.status === 400 || r.status === 200, "another gym's owner only ever changes their own gym's batches", r.status);
r = await newOwner.get(`${G}/settings`);
ok(JSON.stringify(r.body.batches) === JSON.stringify(["MORNING", "EVENING"]), "so this gym's batches are untouched", r.body.batches);

// ---- Tiers: a Starter gym is held to its plan's features and limits; a gym left on the default tier keeps everything.
{
  const starterEmail = `starter-${RUN}@gymdesk.test`;
  r = await admin.post("/api/platform/gyms", { name: "Starter Gym", slug: `starter-${RUN}`, ownerEmail: starterEmail, tier: "STARTER" });
  ok(r.status === 201, "platform creates a gym on the Starter tier", r.body);
  const starterId = r.body.id;
  const S = `/api/gyms/${starterId}`;
  const starter = await new Client("Starter Owner").login(starterEmail);
  r = await admin.post("/api/platform/gyms", { name: "Bad Tier Gym", slug: `badtier-${RUN}`, ownerEmail: `badtier-${RUN}@gymdesk.test`, tier: "FREE" });
  ok(r.status === 400, "an unknown tier is refused", r.body);

  r = await starter.get(`${S}/settings`);
  ok(r.status === 200 && r.body.plan.tier === "STARTER" && r.body.plan.memberLimit === 50 && r.body.plan.staffLimit === 0, "the settings carry the gym's tier and limits", r.body.plan);
  ok(r.body.plan.features.checkin === false && r.body.plan.features.reports === false && r.body.plan.features.auditLog === false, "Starter has no check-in, reports or audit log", r.body.plan.features);

  const starterSettings = { name: "Starter Gym", phone: null, address: null, timezone: "Asia/Kolkata", upiId: null, graceDays: 3, joiningFeePaise: 0, checkinEnabled: false, checkinLat: null, checkinLng: null, checkinRadiusM: null, reminderHour: 9, batches: ["MORNING"] };
  r = await starter.patch(`${S}/settings`, { ...starterSettings, checkinEnabled: true });
  ok(r.status === 403 && r.body.code === "FEATURE_LOCKED", "Starter can't turn check-in on", r.body);
  r = await starter.patch(`${S}/settings`, starterSettings);
  ok(r.status === 200, "Starter can still save the other settings", r.body);
  for (const [path, label] of [["/reports/collections", "reports"], ["/export/members.csv", "the members CSV"], ["/export/payments.csv", "the payments CSV"], ["/audit", "the audit log"], ["/checkins", "the check-in feed"]]) {
    r = await starter.get(`${S}${path}`);
    ok(r.status === 403 && r.body.code === "FEATURE_LOCKED", `Starter is refused ${label}`, r.body);
  }
  r = await starter.get(`${S}/dashboard`);
  ok(r.status === 200, "but the core screens work", r.status);

  // Starter is for the owner only: no staff at all.
  r = await starter.post(`${S}/staff`, { email: `s1-${RUN}@gymdesk.test`, role: "MANAGER" });
  ok(r.status === 403 && r.body.code === "PLAN_LIMIT", "Starter can't add a manager: the plan is for the owner only", r.body);
  r = await starter.post(`${S}/staff`, { email: `s2-${RUN}@gymdesk.test`, role: "TRAINER" });
  ok(r.status === 403 && r.body.code === "PLAN_LIMIT", "or a trainer", r.body);

  // The same phone can belong to two members; only the Gmail is unique. Archived members don't use up the limit.
  const sharedPhone = phone(2999);
  const ids = [];
  for (const n of [1, 2]) {
    r = await starter.post(`${S}/members`, { email: `family${n}-${RUN}@gymdesk.test`, name: `Family ${n}`, phone: sharedPhone, dob: null, gender: null, emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null });
    ok(r.status === 201, `desk adds family member ${n} on a shared number`, r.body);
    ids.push(r.body.id);
  }
  r = await starter.post(`${S}/members`, { email: `family1-${RUN}@gymdesk.test`, name: "Family 3", phone: sharedPhone, dob: null, gender: null, emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null });
  ok(r.status === 409 && r.body.field === "email", "but the same Gmail twice is still refused", r.body);
  for (const id of ids) {
    r = await starter.post(`${S}/members/${id}/archive`, { reason: "Shared-number check" });
    ok(r.status === 200, "the family members are archived again", r.body);
  }

  // Fill the gym to its 50 members (the Starter limit in shared/tiers.ts, checked against the API above), then one more is refused everywhere.
  const STARTER_MEMBERS = 50;
  let firstMemberId = null;
  for (let i = 0; i < STARTER_MEMBERS; i++) {
    r = await starter.post(`${S}/members`, { email: `fill${i}-${RUN}@gymdesk.test`, name: `Filler ${i}`, phone: phone(3000 + i), dob: null, gender: null, emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null });
    if (r.status !== 201) ok(false, `member ${i + 1} of ${STARTER_MEMBERS} is accepted`, r.body);
    firstMemberId ??= r.body.id;
  }
  ok(true, `Starter takes ${STARTER_MEMBERS} members`);
  r = await starter.post(`${S}/members`, { email: `fill${STARTER_MEMBERS}-${RUN}@gymdesk.test`, name: `Filler ${STARTER_MEMBERS}`, phone: phone(3000 + STARTER_MEMBERS), dob: null, gender: null, emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null });
  ok(r.status === 403 && r.body.code === "PLAN_LIMIT", "one more member is refused at the desk", r.body);
  const walkIn = await new Client("Walk In").login(`walkin-${RUN}@gymdesk.test`);
  r = await walkIn.post(`/api/public/gyms/starter-${RUN}/register`, { name: "Walk In", phone: phone(3001 + STARTER_MEMBERS), dob: null, gender: null, emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null, consent: true });
  ok(r.status === 403 && r.body.code === "PLAN_LIMIT" && /isn't taking new sign-ups/.test(r.body.error), "the QR sign-up is refused with a message made for the member", r.body);

  r = await starter.post(`${S}/members/${firstMemberId}/archive`, { reason: "Left the city" });
  ok(r.status === 200, "archiving a member frees a place", r.body);
  r = await starter.post(`${S}/members`, { email: `fill${STARTER_MEMBERS}-${RUN}@gymdesk.test`, name: `Filler ${STARTER_MEMBERS}`, phone: phone(3000 + STARTER_MEMBERS), dob: null, gender: null, emergencyName: null, emergencyPhone: null, guardianName: null, guardianPhone: null });
  ok(r.status === 201, "which the next person takes", r.body);
  r = await starter.post(`${S}/members/${firstMemberId}/unarchive`);
  ok(r.status === 403 && r.body.code === "PLAN_LIMIT", "so the archived one can't come back until there is room", r.body);

  r = await admin.patch(`/api/platform/gyms/${starterId}`, { name: "Starter Gym", slug: `starter-${RUN}`, phone: null, address: null, tier: "GROWTH" });
  ok(r.status === 200, "platform moves the gym up to Growth", r.body);
  r = await starter.post(`${S}/members/${firstMemberId}/unarchive`);
  ok(r.status === 200, "now the archived member comes back", r.body);
  r = await starter.post(`${S}/staff`, { email: `s1-${RUN}@gymdesk.test`, role: "MANAGER" });
  ok(r.status === 201, "Growth has places for staff", r.body);
  r = await starter.get(`${S}/reports/collections`);
  ok(r.status === 200, "Growth has reports", r.status);
  r = await starter.get(`${S}/audit`);
  ok(r.status === 403 && r.body.code === "FEATURE_LOCKED", "but still no audit log", r.body);
  r = await starter.patch(`${S}/settings`, { ...starterSettings, checkinEnabled: true });
  ok(r.status === 200, "and check-in can be turned on", r.body);
  r = await starter.get(`${S}/settings`);
  ok(r.body.checkinEnabled === true && r.body.plan.tier === "GROWTH", "which shows as on", r.body);

  r = await admin.patch(`/api/platform/gyms/${starterId}`, { name: "Starter Gym", slug: `starter-${RUN}`, phone: null, address: null, tier: "STARTER" });
  ok(r.status === 200, "platform moves it back down to Starter", r.body);
  r = await starter.get(`${S}/settings`);
  ok(r.body.checkinEnabled === false, "check-in stops at once, though the owner's switch is kept", r.body.checkinEnabled);
  r = await admin.patch(`/api/platform/gyms/${starterId}`, { name: "Starter Gym", slug: `starter-${RUN}`, phone: null, address: null, tier: "PRO" });
  r = await starter.get(`${S}/settings`);
  ok(r.body.checkinEnabled === true, "and returns when the gym goes up again", r.body.checkinEnabled);
  r = await starter.get(`${S}/audit`);
  ok(r.status === 200, "Pro has the audit log", r.status);

  r = await admin.get("/api/platform/gyms");
  ok(r.body.items.find((g) => g.id === starterId)?.tier === "PRO", "the platform list shows each gym's tier", r.body.items.map((g) => g.tier));
  r = await newOwner.get(`${G}/settings`);
  ok(r.body.plan.tier === "PRO", "a gym created without a tier stays on Pro, as before", r.body.plan);
}

console.log(`\nAll ${checks} checks passed.`);
