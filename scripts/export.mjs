import { BASE, START, plan, scenarios, closeout } from '../src/model.js'; import { brief, customerUpdate } from '../src/docs.js'; import { writeFileSync as w } from 'node:fs';
const s = scenarios(BASE, START), p = plan(BASE);
w('model.json', JSON.stringify({ base: BASE, start: START, plan: { finish: p.finish, cost: p.cost }, left: s.left, close: closeout(BASE, s.best), list: s.list.map(x => ({ id: x.id, name: x.name, finish: x.finish, cost: x.cost, ok: x.ok })), brief: brief(s, BASE, START), update: customerUpdate(s.best, BASE),
  sens: [2, 3, 4, 5, 6].map(r => [2.5, 3, 3.5, 4].map(h => scenarios({ ...BASE, reviewersNow: r, reviewerHours: h }, START).list[0].finish)), rev: [10, 20, 30, 40, 50].map(r => scenarios({ ...BASE, revisionRate: r }, START).list.map(x => x.finish)) }));
