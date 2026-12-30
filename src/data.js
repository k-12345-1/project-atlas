// 100 invented task records and 24 invented roles. No scientific content.
export const TYPES = [
  ['W1', 'Evidence handling', 'Find, check, and weigh sources.', 18], ['W2', 'Analysis', 'Read results, tables, and figures.', 22],
  ['W3', 'Design and optimization', 'Plan or improve an approach.', 8], ['W4', 'Scientific reasoning', 'Explain what the evidence supports.', 20],
  ['W5', 'Validation and operations', 'Check methods and practical steps.', 10], ['W6', 'Translation', 'Connect findings to patients and programs.', 14],
  ['W7', 'Scientific communication', 'Explain work to a specific reader.', 8]];
const WR = Array.from({ length: 18 }, (_, i) => 'Drug developer ' + (i + 1));
const RV = ['Expert reviewer 1', 'Lead reviewer', 'Expert reviewer 2', 'Expert reviewer 3'];
const CO = ['Writing coordinator', 'Review coordinator'];
const LATE = 3; // Drug developer 4
export function people() {
  return [...WR.map((n, i) => ({ id: 'P' + String(i + 1).padStart(2, '0'), name: n, role: 'Writer', kind: 'writer', hours: 2, away: false })),
    ...RV.map((n, i) => ({ id: 'P' + (19 + i), name: n, role: 'Reviewer', kind: 'reviewer', hours: 3.5, away: i === 3 })),
    ...CO.map((n, i) => ({ id: 'P' + (23 + i), name: n, role: 'Coordinator', kind: 'coordinator', hours: 3, away: false }))];
}
export const STATUS = { accepted: 'Approved', waiting: 'Waiting for review', revising: 'Being revised', drafting: 'Being written' };
export function tasks() {
  const seq = []; const left = TYPES.map(t => t[3]);
  while (seq.length < 100) TYPES.forEach((t, i) => { if (left[i] > 0) { left[i]--; seq.push(i); } });
  const count = {};
  return seq.map((ti, i) => {
    const status = i < 64 ? 'accepted' : i < 82 ? 'waiting' : i < 90 ? 'revising' : 'drafting';
    let w = i % 18, due = 4 + Math.floor(i * 19 / 100);
    if (status === 'drafting') { w = [3, 3, 7, 11, 14, 3, 16, 9, 5, 12][i - 90]; due = [17, 18, 21, 21, 22, 22, 22, 23, 23, 24][i - 90]; }
    if (status === 'revising') due = 20 + (i % 4);
    const c = count[ti] = (count[ti] || 0) + 1, t = TYPES[ti];
    const sent = status === 'drafting' ? null : status === 'revising' ? 17 + (i % 2) : Math.max(4, Math.min(20, due + (i % 3 === 0 ? 1 : 0)));
    const r = i % 4, rev = status === 'accepted' ? RV[r] : RV[r === 3 ? i % 3 : r];
    const h = [[Math.max(3, Math.min(due, sent ?? 99) - 3), 'Assigned to ' + WR[w]]];
    if (sent) h.push([sent > 20 ? 20 : sent, 'Draft sent for review']);
    if (status === 'accepted') h.push([Math.min(20, sent + 2), 'Two reviewers approved it']);
    if (status === 'revising') h.push([19 + (i % 2), 'Sent back with notes']);
    return { id: 'A' + String(i + 1).padStart(3, '0'), type: t[1], label: `${t[1]} ${c}`, writer: WR[w], reviewer: rev, status, due,
      priority: status === 'accepted' ? 'Done' : status === 'waiting' && i < 70 ? 'High' : w === LATE && status === 'drafting' ? 'High' : 'Normal',
      updated: h[h.length - 1][0],
      issue: status === 'waiting' && i >= 78 ? 'Its reviewer is away' : status === 'drafting' && due < 20 ? 'Past due' : status === 'revising' ? 'Answer key needs a source' : '',
      history: h };
  });
}
export const NEXT = { accepted: 'None', waiting: 'Finish both reviews', revising: 'Writer answers the notes', drafting: 'Writer sends a draft' };
export const count = list => list.reduce((c, t) => (c[t.status]++, c), { accepted: 0, waiting: 0, revising: 0, drafting: 0 });
