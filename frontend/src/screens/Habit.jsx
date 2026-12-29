import { dAdd, wd, ofType, streak, habitOn } from '../engine.js';
import { DS, dShort, today } from '../format.js';
import { getDocs } from '../store.js';

export default function Habit() {
  const docs = getDocs(), t0 = today(), days = [6, 5, 4, 3, 2, 1, 0].map(i => dAdd(t0, -i));
  const tasks = ofType(docs, 't_').filter(t => t.days.length);
  return <>
    <p className="sm mut">7 ngày gần nhất. Ô đậm: làm đủ. Ô vàng: làm một phần. Ô nét đứt: ngày không có việc này.</p>
    <ul className="ls">{tasks.map(t => <li key={t.id}>
      <div className="grow"><b>{t.n}</b><div className="dots">{days.map(d => {
        const h = habitOn(docs, t, d), off = !t.days.includes(wd(d));
        return <span key={d} className={off && !h ? 'x' : h === 2 ? 'f' : h ? 'p' : ''} title={`${dShort(d)}: ${off ? 'nghỉ' : h === 2 ? 'đủ' : h ? 'một phần' : 'chưa làm'}`}>{DS[wd(d)]}</span>;
      })}</div></div>
      <div className="stk">{streak(docs, t, t0)}<small>ngày liền</small></div>
    </li>)}{!tasks.length && <li className="mut">Thêm việc ở tab Công việc để theo dõi thói quen.</li>}</ul>
  </>;
}
