import { Fragment } from 'react';
import { hm, dur, isTask } from '../engine.js';
import { dName, dShort, today, nowM } from '../format.js';
import { ui, day, view, cfg } from '../store.js';
import { custTxt, goDay, openForm, openCusts, replan, moveRest, skipRest, toggleDone } from '../actions.js';

export default function Day() {
  const date = ui.date, n = nowM(), V = view(date), isToday = date === today(), c = cfg();
  const checks = V.blocks.filter(b => isTask(b) || b.k === 'mix'), done = checks.filter(b => b.done).length;
  const pc = checks.length ? Math.round(done / checks.length * 100) : 0;
  const late = isToday ? V.blocks.filter(b => isTask(b) && !b.done && b.e <= n).length : 0;
  const dayOver = n >= c.sleep - 45 || (n < c.wake && n < 240);
  return <>
    <div className="row">
      <button onClick={() => goDay(-1)} aria-label="Ngày trước">‹</button>
      <div className="grow"><h2>{dName(date)}, {dShort(date)}</h2><p className="sm mut">{checks.length ? `Xong ${done} trong ${checks.length} phần việc` : 'Không có việc nào'}</p></div>
      {!isToday && <button onClick={() => goDay(0)}>Hôm nay</button>}
      <button onClick={() => goDay(1)} aria-label="Ngày sau">›</button>
    </div>
    <div className="bar" role="progressbar" aria-valuenow={pc} aria-valuemin="0" aria-valuemax="100" aria-label="Hoàn thành"><i style={{ width: pc + '%' }} /></div>
    {V.warn.map(w => <div className="note warn" key={w}>{w}</div>)}
    {late > 0 && !day(date).live && <div className="note">
      <span>{late} phần việc đã trễ giờ.{dayOver && ' Hôm nay gần hết giờ.'}</span>
      <div className="row">{dayOver
        ? <button className="pri" onClick={() => goDay(1)}>Xem lịch ngày mai</button>
        : <button className="pri" onClick={replan}>Xếp lại từ bây giờ</button>}</div>
    </div>}
    {date >= today() && V.un.length > 0 && <div className="note warn">
      <span>Không đủ giờ cho: {V.un.map((u, i) => <Fragment key={u.id}>{i > 0 && ', '}<b>{u.n}</b> ({dur(u.min)})</Fragment>)}.</span>
      <div className="row">
        <button className="pri" onClick={moveRest}>{V.un.length > 1 ? 'Dời tất cả sang hôm sau' : 'Dời sang hôm sau'}</button>
        <button onClick={skipRest}>Bỏ qua ngày này</button>
      </div>
    </div>}
    <ol className="tl">{V.blocks.map(b => <Block key={`${b.k}|${b.id}|${b.s}`} b={b} date={date} n={n} />)}</ol>
    <div className="row" style={{ marginTop: 16 }}>
      {date < today() && <button onClick={openCusts}>{custTxt(date)}</button>}
      {isToday && !late && <button onClick={replan}>Xếp lại từ bây giờ</button>}
      {date >= today() && <button onClick={() => openForm('appt')}>Thêm lịch hẹn</button>}
    </div>
  </>;
}

function Block({ b, date, n }) {
  const isToday = date === today(), mix = b.k === 'mix';
  const on = isToday && !mix && b.s <= n && b.e > n, late = isToday && isTask(b) && !b.done && b.e <= n;
  const canTick = date <= today() && !['buf', 'travel', 'busy', 'prep'].includes(b.k);
  const sub = [mix ? `Làm lúc vắng khách, ${dur(b.min)}` : dur(b.e - b.s), b.p && `phần ${b.p}`, b.cut && 'bản rút gọn', b.part && 'dừng giữa chừng', late && 'trễ giờ'].filter(Boolean).join(' · ');
  return <li className={[on && 'on', late && 'late', b.done && 'done'].filter(Boolean).join(' ')}>
    <time>{mix ? '' : hm(b.s)}</time>
    <div className={'bk ' + b.k} style={{ minHeight: mix ? 56 : Math.max(56, Math.min(150, (b.e - b.s) * .8)) }}>
      <div className="grow"><b>{b.n}</b><span className="sm mut">{sub}</span></div>
      {b.live
        ? <button onClick={() => openForm('sess', b.id)} aria-label="Sửa giờ tiếp khách">Sửa</button>
        : canTick && <button className="ck" onClick={() => toggleDone(b)} aria-pressed={!!b.done} aria-label={'Xong: ' + b.n}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </button>}
    </div>
  </li>;
}
