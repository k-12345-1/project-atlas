// Every number on the site comes from this file. No page keeps its own copy.
// Days are working days. Money is US dollars. Hours are paid expert hours.
export const BASE = {
  baseTasks: 100, added: 0, days: 30, today: 20, setupDays: 2, packDays: 1,
  writers: 18, writerHours: 2, draftHours: 5, revisionHours: 1,
  reviewers: 4, reviewersNow: 3, reviewerHours: 3.5, reviewHours: 1.5, rounds: 2, revisionRate: 30,
  coordinators: 2, coordHours: 3, taskFee: 500, reviewRate: 120, coordRate: 60, fixed: 5000,
  budget: 120000, contract: 180000,
  shiftPeople: 2, shiftHours: 2, shiftReady: 1, shiftTraining: 2,
  addPeople: 2, addHours: 3.5, addReady: 3, addFee: 1500,
  held: 2, expertHours: 3, expertRate: 150, holdDays: 2,
  sample: 8, reply: 1, limit: 3000,
};
export const START = { accepted: 64, waiting: 18, revising: 8, drafting: 10 };
const MAX_DAYS = 250;
const n0 = x => { const v = Number(x); return Number.isFinite(v) && v > 0 ? v : 0; };
export const clean = p => Object.fromEntries(Object.keys(BASE).map(k => [k, k === 'added' ? (Number.isFinite(+p[k]) ? +p[k] : 0) : n0(p[k])]));
export const totalTasks = p => p.baseTasks + p.added;
export const roundsPerTask = p => p.rounds + p.revisionRate / 100;          // full reviews plus expected re-reviews
export const reviewPerTask = p => roundsPerTask(p) * p.reviewHours;
export const writePerTask = p => p.draftHours + p.revisionRate / 100 * p.revisionHours;

// Day-by-day flow. Reviewers can only review what has been written.
// gate: the customer approves a few sample tasks first. Nothing else is reviewed until they reply.
export function simulate({ from, writeLeft, ready, unlocked, writeCap, reviewCapOn, gate }) {
  let w = writeLeft, r = ready, u = unlocked, day = from, seen = 0, sent = null; const log = [];
  const rate = writeLeft > 0 ? unlocked / writeLeft : 0;                     // review hours unlocked per writing hour
  if (writeLeft === 0) { r += u; u = 0; }
  while ((w > 1e-9 || r > 1e-9 || u > 1e-9) && day < from + MAX_DAYS) {
    day++;
    const wrote = Math.min(w, writeCap); w -= wrote;
    const un = Math.min(u, w <= 1e-9 ? u : wrote * rate); u -= un; r += un;
    const open = !gate || (sent !== null && day > sent + gate.reply), room = open ? Infinity : Math.max(0, gate.hours - seen);
    const cap = reviewCapOn(day), did = Math.min(r, cap, room); r -= did;
    if (gate && sent === null) { seen += did; if (seen >= gate.hours - 1e-9) sent = day; }
    log.push({ day, wrote, cap, did, queue: r, writeLeft: w, left: r + u });
  }
  const ok = w <= 1e-9 && r <= 1e-9 && u <= 1e-9;
  return { ok, day: ok ? day : Infinity, log, sent };
}

export function costs(p, { finish, reviewHours, extra = 0 }) {
  const t = totalTasks(p), first = t * p.rounds * p.reviewHours * p.reviewRate, all = reviewHours * p.reviewRate;
  const c = { writers: t * p.taskFee, review: Math.min(first, all), rework: Math.max(0, all - first),
    coordination: p.coordinators * p.coordHours * p.coordRate * (Number.isFinite(finish) ? finish : 0), fixed: p.fixed, extra };
  c.total = c.writers + c.review + c.rework + c.coordination + c.fixed + c.extra;
  return c;
}

export function plan(raw, capOn, extra = 0) {
  const p = clean(raw), t = totalTasks(p), review = t * reviewPerTask(p), write = t * writePerTask(p);
  const first = Math.min(Math.round(p.sample), t) * reviewPerTask(p), gate = first > 0 ? { hours: first, reply: Math.round(p.reply) } : null;
  const s = simulate({ from: p.setupDays, writeLeft: write, ready: 0, unlocked: review, writeCap: p.writers * p.writerHours, reviewCapOn: capOn || (() => p.reviewers * p.reviewerHours), gate });
  const finish = s.day + p.packDays, cost = costs(p, { finish, reviewHours: review, extra });
  const sent = gate ? s.sent ?? Infinity : null, approved = gate ? sent + gate.reply : p.setupDays;
  const span = Math.max(0, p.days - p.setupDays - p.packDays);
  const capW = p.writers * p.writerHours * span, capR = gate ? (Number.isFinite(approved) ? first + p.reviewers * p.reviewerHours * Math.max(0, p.days - p.packDays - approved) : 0) : p.reviewers * p.reviewerHours * span;
  return { finish, sent, approved, first, log: s.log, reviewDone: s.day, writeDone: (s.log.find(x => x.writeLeft <= 1e-9) || {}).day ?? Infinity,
    reviewHours: review, writeHours: write, capWrite: capW, capReview: capR, useWrite: capW ? write / capW : Infinity, useReview: capR ? review / capR : Infinity,
    gapReview: Math.max(0, review - capR), gapWrite: Math.max(0, write - capW), cost, reserve: p.budget - cost.total, perTask: t ? cost.total / t : 0,
    margin: p.contract - cost.total, onTime: finish <= p.days, limit: (capR ? review / capR : Infinity) >= (capW ? write / capW : Infinity) ? 'review' : 'writing' };
}

// Work left today, read from the task list.
export function remaining(raw, c) {
  const p = clean(raw), fresh = Math.max(0, p.added), cut = Math.min(0, p.added);
  const drafting = Math.max(0, c.drafting + cut), rr = p.revisionRate / 100;
  const later = rr * p.revisionHours;
  const write = drafting * (p.draftHours / 2 + later) + fresh * writePerTask(p) + c.revising * p.revisionHours + c.waiting * later;
  const ready = c.waiting * p.rounds * p.reviewHours;
  const unlocked = (drafting + fresh) * reviewPerTask(p) + c.waiting * rr * p.reviewHours + c.revising * p.reviewHours;
  return { write, ready, unlocked, review: ready + unlocked, open: drafting + fresh + c.waiting + c.revising };
}

export function scenarios(raw, c) {
  const p = clean(raw), left = remaining(p, c), base = p.reviewersNow * p.reviewerHours, planned = plan(p);
  // Review already paid for, so finished work is never charged twice.
  const reviewAll = totalTasks(p) * reviewPerTask(p);
  const run = (id, name, how, capOn, extra, writeCap, risk) => {
    const s = simulate({ from: p.today, writeLeft: left.write, ready: left.ready, unlocked: left.unlocked, writeCap, reviewCapOn: capOn });
    const finish = left.open === 0 ? p.today + p.packDays : s.day + p.packDays, cost = costs(p, { finish, reviewHours: reviewAll, extra });
    const onTime = finish <= p.days, inBudget = cost.total <= p.budget;
    return { id, name, how, finish, cost, extra, buffer: p.days - finish, onTime, inBudget, ok: onTime && inBudget, vsPlan: cost.total - planned.cost.total, reserve: p.budget - cost.total, log: s.log, risk };
  };
  const W = p.writers * p.writerHours, sp = Math.min(p.shiftPeople, p.writers);
  const list = [
    run('keep', 'Keep going', `${p.reviewersNow} reviewers, no changes`, () => base, 0, W, 'One more absence pushes the date again.'),
    run('shift', 'Move writers to review', `${sp} writer${sp === 1 ? ' reviews' : 's review'} tasks they did not write, ${p.shiftHours} hours a day each, starting Day ${p.today + p.shiftReady + 1}`,
      d => base + (d > p.today + p.shiftReady ? sp * p.shiftHours : 0), sp * p.shiftTraining * p.reviewRate, Math.max(0, W - sp * p.writerHours), 'New reviewers may be too easy or too strict. Check their first five reviews.'),
    run('add', 'Bring in new reviewers', `${p.addPeople} outside reviewers, ${p.addHours} hours a day each, starting Day ${p.today + p.addReady + 1}`,
      d => base + (d > p.today + p.addReady ? p.addPeople * p.addHours : 0), p.addPeople * p.addFee, W, 'Finding and training them may take longer than planned.'),
  ];
  const good = list.filter(x => x.ok).sort((a, b) => a.cost.total - b.cost.total || a.finish - b.finish);
  // My rule: take the cheapest option that leaves a spare day, if the extra cost is within what I can approve alone.
  // Otherwise keep the cheapest that works, and ask before spending.
  const cheapest = good[0] || null, best = good.find(x => x.buffer >= 1 && x.cost.total - cheapest.cost.total <= p.limit) || cheapest;
  const other = good.filter(x => x !== cheapest).sort((a, b) => b.buffer - a.buffer || a.cost.total - b.cost.total)[0] || null;
  const safest = other && other.buffer > cheapest.buffer ? other : cheapest;
  return { list, cheapest, best, other, safest, extraCost: other ? other.cost.total - cheapest.cost.total : 0, extraDays: other ? other.buffer - cheapest.buffer : 0, left, planned, reviewDaysNow: base ? left.review / base : Infinity };
}

// First day the early warning would have fired. It uses the plan's own review log, then the reviewers left.
export function warningDay(raw, lostOn = 19) {
  const p = clean(raw), pl = plan(p), all = pl.reviewHours, by = {}; pl.log.forEach(l => { by[l.day] = l.did; });
  let done = 0;
  for (let d = p.setupDays + 1; d <= p.days; d++) {
    const cap = (d >= lostOn ? p.reviewersNow : p.reviewers) * p.reviewerHours, waiting = Number.isFinite(pl.approved) && d <= pl.approved && p.sample > 0;
    const start = waiting ? pl.approved : d - 1, left = waiting ? all - pl.first : all - done;
    if (!cap || start + Math.ceil(left / cap - 1e-9) + p.packDays > p.days) return d;
    done += d >= lostOn ? cap : by[d] || 0;
  }
  return null;
}
// Last day the customer can approve the samples and still get the work on time.
export function lastApproval(raw) {
  let last = null; for (let r = 0; r <= 60; r++) { const q = plan({ ...raw, reply: r }); if (!q.onTime) break; last = q.approved; } return last;
}
// What it would have cost to train the backups before kickoff ended.
export function prevention(raw, lostOn = 19) {
  const p = clean(raw), extra = p.shiftPeople * p.shiftTraining * p.reviewRate;
  const q = plan(p, d => d >= lostOn ? p.reviewersNow * p.reviewerHours + p.shiftPeople * p.shiftHours : p.reviewers * p.reviewerHours, extra);
  return { extra, finish: q.finish, total: q.cost.total };
}
// The end of the example. Two tasks are held, so part of the cost is still ahead.
export function closeout(raw, best) {
  const p = clean(raw), unpaid = p.held * p.taskFee, expert = p.held * p.expertHours * p.expertRate, time = p.holdDays * p.coordinators * p.coordHours * p.coordRate;
  const paid = best.cost.total - unpaid, left = unpaid + expert + time;
  return { sent: totalTasks(p) - p.held, held: p.held, day: best.finish, next: best.finish + p.holdDays, paid, unpaid, expert, time, left, total: paid + left, reserve: p.budget - paid - left };
}
// Fewest reviewers that still make the date if one is away for the whole project.
export function safeReviewers(raw) { for (let n = 1; n <= 60; n++) if (plan({ ...raw, reviewers: n - 1 }).onTime) return n; return null; }
// Small changes that would hurt the recommendation.
export function whatIf(raw, c) {
  const p = clean(raw), run = (name, q) => { const s = scenarios({ ...p, ...q }, c); return { name, finish: s.list[1].finish, ok: s.list[1].ok, best: s.best, add: s.list[2].finish, addOk: s.list[2].ok, more: s.list[2].cost.total - s.list[1].cost.total }; };
  return [run('Everything goes as expected', {}), ...(p.shiftPeople > 1 ? [run('Only one writer says yes', { shiftPeople: 1 })] : []), run('Training takes two days longer', { shiftReady: p.shiftReady + 2, addReady: p.addReady + 2 }), run('Half the tasks are sent back, not ' + Math.round(p.revisionRate) + '%', { revisionRate: 50 }), run('A second reviewer is away', { reviewersNow: Math.max(0, p.reviewersNow - 1) })];
}
export const problems = raw => {
  const p = raw, out = [];
  if (!(+p.writers > 0)) out.push('No writers. Nothing can be written.');
  if (!(+p.reviewers > 0) || !(+p.reviewersNow > 0)) out.push('No reviewers. Nothing can be approved.');
  if (!(+p.reviewerHours > 0) || !(+p.writerHours > 0)) out.push('Someone has zero hours a day, so that step never finishes.');
  if (+p.days <= +p.today) out.push('The deadline has already passed.');
  return out;
};
