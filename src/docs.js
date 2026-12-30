import { totalTasks, closeout } from './model.js';
export const usd = x => (x < 0 ? '−$' : '$') + Math.abs(Math.round(x)).toLocaleString('en-US');
export const day = d => Number.isFinite(d) ? 'Day ' + d : 'Never';
export const word = n => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? String(n);
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const late = (f, d) => !Number.isFinite(f) ? 'never finishes' : f > d ? `${plural(f - d, 'day')} late` : f === d ? 'on the deadline, with no spare days' : `${plural(d - f, 'day')} early`;
export const NOTE = 'Simulated engagement with illustrative assumptions.';
export function advice(s, p) {
  const b = s.best, k = s.list[0];
  if (s.left.open === 0) return { head: 'All tasks are approved.', body: 'Run the final check and send the work.' };
  if (!b) return { head: 'None of the three options works.', body: 'Go back to the customer and choose together: fewer tasks, a later date, or a larger budget. Do not promise the current date.' };
  if (b.id === 'keep') return { head: 'Keep going.', body: `The project finishes on ${day(b.finish)} with no changes. Check again in two days.` };
  if (b.id === 'shift') return { head: `Move ${word(p.shiftPeople)} ${p.shiftPeople === 1 ? 'writer' : 'writers'} to review.`, body: `This depends on ${word(p.shiftPeople)} qualified ${p.shiftPeople === 1 ? 'writer' : 'writers'} saying yes. It brings the finish from ${day(k.finish)} to ${day(b.finish)} for ${usd(b.extra)} in training, and they review only tasks they did not write.` };
  return { head: `Bring in ${word(p.addPeople)} new ${p.addPeople === 1 ? 'reviewer' : 'reviewers'}.`, body: `That brings the finish from ${day(k.finish)} to ${day(b.finish)} for ${usd(b.extra)} in setup fees.${s.cheapest !== b ? ` Moving writers is ${usd(b.cost.total - s.cheapest.cost.total)} cheaper, but it leaves no spare day. That is within the ${usd(p.limit)} I can approve.` : ''}` };
}
export function cause(s, p) {
  const n = p.reviewers - p.reviewersNow, h = Math.round(s.left.review);
  return `${h} hours of review are left, and the team can do ${(p.reviewersNow * p.reviewerHours).toFixed(1).replace('.0', '')} a day.${n > 0 ? ` ${n === 1 ? 'One reviewer has' : n + ' reviewers have'} been away since Day 19.` : ''}`;
}
// Why the recommended option costs what it does.
export function why(s) {
  const k = s.list[0], b = s.best; if (!b || b.id === 'keep' || !Number.isFinite(k.finish)) return '';
  const saved = k.cost.coordination - b.cost.coordination, net = k.cost.total - b.cost.total;
  const close = Math.abs(net) < k.cost.total * .01;
  return `${close ? 'This costs about the same as doing nothing, so I choose it for the date, not the savings. ' : ''}${b.id === 'shift' ? 'Training' : 'Setup'} costs ${usd(b.extra)}, and finishing ${plural(k.finish - b.finish, 'day')} sooner saves ${usd(saved)} in coordination. ${close ? `The difference is ${usd(Math.abs(net))}, about ${plural(Math.max(1, Math.round(Math.abs(net) / (k.cost.coordination / k.finish))), 'day')} of coordination.` : `In total that is ${usd(Math.abs(net))} ${net >= 0 ? 'less' : 'more'} than doing nothing.`}`;
}
export function actions(s, p) {
  const b = s.best, t = p.today, me = 'Strategic Operations Lead', cap = x => x[0].toUpperCase() + x.slice(1);
  if (!b) return [['Call the customer with three choices', me, t, 'They pick fewer tasks, a later date, or more budget', 'Pause new work until they decide']];
  const move = ['Reassign work from anyone who is away', 'Review coordinator', t, 'No open task belongs to someone who is away', 'I reassign it myself'];
  const check = x => [['Recalculate the finish date', me, x, `The team has the new forecast, and it is ${day(b.finish)} or sooner`, 'Escalate the same day'], ['Escalate if the date is still at risk', me, x, 'The customer has heard from me, with options', 'My manager joins the call']];
  if (b.id === 'keep') return [move, ...check(t + 2)];
  if (b.id === 'add') return [move, ['Sign the new reviewers', me, t + 1, `${cap(word(p.addPeople))} have agreed in writing`, 'Ask writers to review instead'], ['Train them on two sample reviews', 'Lead reviewer', t + p.addReady, 'Their scores match the lead reviewer’s, and are on file', 'Replace the one who does not match'], ...check(t + p.addReady + 1)];
  return [[`Confirm ${word(p.shiftPeople)} qualified ${p.shiftPeople === 1 ? 'writer' : 'writers'} can review`, me, t, `${cap(word(p.shiftPeople))} have said yes in writing`, 'Price outside reviewers'], move, ['Train them on two sample reviews', 'Lead reviewer', t + p.shiftReady, 'Their scores match the lead reviewer’s, and are on file', 'Price outside reviewers'], ...check(t + p.shiftReady + 1)];
}
// The four things that would make me stop and choose again.
export const changes = p => [['We can’t confirm the reviewers', 'Compare the cost of outside reviewers with the cost of a late day'], ['Another reviewer becomes unavailable', 'Call the customer that day, because no option meets the date'], [`The new forecast passes Day ${p.days}`, 'Offer the customer fewer tasks first, or a later date'], [`The fix costs over ${usd(p.limit)} more`, 'Get my manager’s approval, and ask the customer what a late day costs them']];
export function brief(s, p, c) {
  const a = advice(s, p), k = s.list[0], b = s.best;
  return `<p class="k">Katie Robinson. Executive brief, Day ${p.today} of ${p.days}</p><h1>${a.head}</h1><p class="lead">${a.body}</p>
<h2>The situation</h2><p>A customer ordered ${totalTasks(p)} expert-written tasks to test an AI model. ${c.accepted} are approved. At today’s pace we finish on ${day(k.finish)}, ${late(k.finish, p.days)}. ${cause(s, p)} The delivery budget is ${usd(p.budget)}.</p>
<h2>The options</h2><table><tr><th>Option</th><th>Finish</th><th>Total cost</th><th>Works?</th></tr>${s.list.map(x => `<tr${b && x.id === b.id ? ' class="on"' : ''}><td>${x.name}</td><td>${day(x.finish)}</td><td>${usd(x.cost.total)}</td><td>${b && x.id === b.id ? 'Yes, my pick' : x.ok && x === s.cheapest ? 'Yes, cheapest' : x.ok ? 'Yes' : x.onTime ? 'Over budget' : 'Too late'}</td></tr>`).join('')}</table>${why(s) ? `<p>${why(s)}</p>` : ''}
<h2>What happens next</h2><table><tr><th>Action</th><th>Owner</th><th>By</th></tr>${actions(s, p).filter(x => !x[0].startsWith('Escalate')).map(x => `<tr><td>${x[0]}</td><td>${x[1]}</td><td>${day(x[2])}</td></tr>`).join('')}</table>
<h2>What could change this</h2><p>${b && b.id === 'shift' ? `This needs ${word(p.shiftPeople)} qualified ${p.shiftPeople === 1 ? 'writer' : 'writers'} to say yes, training to take ${word(p.shiftReady)} ${p.shiftReady === 1 ? 'day' : 'days'}, and no one else to be away. ` : ''}I would escalate the same day if another reviewer is away, the forecast passes Day ${p.days}, or a fix costs over ${usd(p.limit)} more than the cheapest option.</p>`;
}
export function customerUpdate(best, p) {
  const x = closeout(p, best);
  return `<p class="k">Customer update, Day ${x.day}</p><h1>${x.sent} of ${x.sent + x.held} tasks are ready. Two are still being checked.</h1>
<p>Hi team,</p>
<p>${x.sent} tasks are approved and ready for you. In the last two, the answer key does not match the source file. We don’t know yet which one is wrong, so I am holding both until an outside expert has checked them.</p>
<h2>What I need from you</h2><p>Would you like the ${x.sent} today, or all ${x.sent + x.held} together once the last two are settled? Taking the ${x.sent} now does not change your order. We still owe you ${x.sent + x.held}.</p>
<h2>What this means for the deadline</h2><p>You ordered ${x.sent + x.held} tasks by Day ${p.days}. The last two will probably be late, and I’m sorry about that. If the delay affects your model review, tell me and I will plan around it.</p>
<h2>What is ready</h2><p>Each task comes with a scoring guide, its source files, and a record of who reviewed it. Two people who did not write the task approved it.</p>
<h2>What happens next</h2><p>I will write to you tomorrow, Day ${x.day + 1}, even if we are still checking. By the end of Day ${x.next}, I will tell you what we found, what is left, and when to expect the last two. I can’t promise they will be fixed by then.</p>
<p>Best,<br>Katie Robinson<br>Strategic Operations Lead</p><p class="k">Project Atlas. ${NOTE}</p>`;
}
export function weekly(s, p, c, risks) {
  const a = advice(s, p), k = s.list[0], b = s.best || k;
  return [`PROJECT ATLAS, WEEKLY UPDATE, DAY ${p.today}`, '', `${a.head} ${a.body}`, '',
    'PROGRESS', `${c.accepted} of ${totalTasks(p)} tasks approved. ${c.waiting} waiting for review, ${c.revising} being revised, ${c.drafting + Math.max(0, p.added)} being written or not started.`, '',
    'FORECAST', `At today's pace: ${day(k.finish)}, ${late(k.finish, p.days)}, ${usd(k.cost.total)}.`, s.best ? `With the recommendation: ${day(b.finish)}, ${late(b.finish, p.days)}, ${usd(b.cost.total)}.` : 'No option meets the date and the budget.', '',
    'RISKS', ...(risks.length ? risks.slice(0, 3).map(r => `- ${r.name}: ${r.evidence} Owner: ${r.owner}. By Day ${r.by}.`) : ['- None open.']), '',
    'DECISION NEEDED', s.best ? (s.best.id === 'keep' ? 'None.' : 'Approve the recommendation today.') : 'Choose what to change: scope, date, or budget.', '', NOTE].join('\n');
}
