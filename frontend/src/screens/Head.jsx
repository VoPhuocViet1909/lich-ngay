import { hm, dur, wd } from '../engine.js';
import { DN, dShort, today, nowM } from '../format.js';
import { ui, day, view, cfg } from '../store.js';
import { cur, custTxt, openForm, openCusts, plusCust, startLive, endLive, cancelLive } from '../actions.js';

const TITLES = {
  work: ['Công việc và giờ giấc', 'Sửa ở đây, lịch hôm nay tự xếp lại.'],
  habit: ['Thói quen', 'Làm bản rút gọn vẫn giữ được chuỗi ngày.'],
  cust: ['Khách hàng', 'Ghi mỗi lượt khách để biết giờ nào đông.'],
};

export default function Head() {
  if (ui.tab !== 'day') { const [h, p] = TITLES[ui.tab]; return <><h1>{h}</h1><p>{p}</p></>; }
  const n = nowM(), d = today(), { live } = day(d), c = cfg();
  if (live) return <>
    <p className="sm">Bắt đầu {hm(live.a)}, việc đang làm đã tạm dừng</p>
    <h1>Đang tiếp khách · {dur(Math.max(0, n - live.a))}</h1>
    <div className="row" style={{ marginTop: 14 }}>
      <button className="big ink" onClick={endLive}>Xong khách</button>
      <button className="big" onClick={plusCust}>+1 khách</button>
    </div>
    <div className="row" style={{ marginTop: 10 }}>
      <button className="grow" onClick={openCusts}>{custTxt(d)}</button>
      <button onClick={cancelLive}>Hủy, bấm nhầm</button>
    </div>
  </>;
  const bs = view(d).blocks, b = cur(bs, n), next = bs.find(x => x.s > n && x.k !== 'mix');
  return <>
    <p className="sm">{hm(n)}, {DN[wd(d)].toLowerCase()} {dShort(d)}</p>
    <h1>{b ? b.n : n >= c.sleep || n < c.wake ? 'Giờ ngủ' : 'Giờ trống'}</h1>
    <p>{b && `Còn ${dur(b.e - n)}, đến ${hm(b.e)}. `}{next ? `Tiếp theo: ${next.n} lúc ${hm(next.s)}.` : 'Hết việc trong hôm nay.'}</p>
    <div className="row" style={{ marginTop: 14 }}>
      {b?.k === 'sell'
        ? <button className="big red" onClick={plusCust}>+1 khách</button>
        : <button className="big red" onClick={startLive}>Có khách</button>}
      <button className="big" onClick={() => openForm('urgent')}>Việc đột xuất</button>
    </div>
    <div className="row" style={{ marginTop: 10 }}><button className="grow" onClick={openCusts}>{custTxt(d)}</button></div>
  </>;
}
