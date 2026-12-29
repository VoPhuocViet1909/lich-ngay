import { hm, sold } from '../engine.js';
import { money, dec, today, nowM } from '../format.js';
import { getDocs, day, cfg } from '../store.js';
import { custKey, openForm, openCusts, setPeak, shorten } from '../actions.js';
import { advice } from '../advice.js';

export default function Customers() {
  const t0 = today(), c = cfg(), { list, stats } = advice(getDocs(), t0, nowM());
  const custs = (day(t0).cust || []).map((x, i) => ({ ...x, i: custKey(x, i) })).reverse();
  const max = Math.max(.01, ...Object.values(stats.H).map(v => v.n / v.d)), hours = [];
  for (let h = Math.floor(c.wake / 60); h < Math.ceil(c.sleep / 60); h++) hours.push(h);
  return <>
    <div className="kpi">
      <div><b>{custs.length}</b><span className="sm mut">khách hôm nay</span></div>
      <div><b>{dec(sold(day(t0), nowM()) / 60)}</b><span className="sm mut">tiếng đã bán</span></div>
      <div><b style={{ fontSize: 'clamp(17px,5vw,27px)' }}>{money(custs.reduce((a, x) => a + (+x.amt || 0), 0))}</b><span className="sm mut">tiền đã ghi</span></div>
    </div>
    <div className="two" style={{ marginTop: 32 }}>
      <section>
        <h2>Khách trung bình theo giờ</h2>
        <p className="sm mut">{stats.days.length ? `Từ ${stats.days.length} ngày có ghi khách. Không tính giờ bạn đi vắng.` : 'Chưa có lượt khách nào. Bấm “Có khách” hoặc “+1 khách” ở tab Hôm nay.'}</p>
        <div style={{ marginTop: 10 }}>{hours.map(h => {
          const v = stats.H[h], r = v ? v.n / v.d : 0;
          return <div className="hr" key={h}><span>{h}–{h + 1}h</span>
            {v ? <i className={r >= max * .6 ? 'hot' : ''} style={{ width: Math.max(1, r / max * 100) + '%' }} /> : <i className="na" />}
            <span className="mut">{v ? dec(r) : 'chưa có'}</span></div>;
        })}</div>
      </section>
      <div>
        <section><h2>Lời khuyên</h2><ul className="ls">{list.map(({ t, b }) => <li key={t} style={{ display: 'block' }}>
          <p>{t}</p>
          {b && <button className="pri" style={{ marginTop: 10 }} onClick={() => b.peak ? setPeak(...b.peak) : shorten(...b.half)}>{b.label}</button>}
        </li>)}</ul></section>
        <section style={{ marginTop: 32 }}>
          <div className="row"><h2 className="grow">Lượt khách hôm nay</h2><button onClick={openCusts}>Sửa, ghi bù</button></div>
          <ul className="ls">{custs.map(x => <li key={x.i}><b>{hm(x.t)}</b><span className="grow mut">{x.amt ? money(x.amt) : 'Chưa ghi tiền'}</span><button onClick={() => openForm('cust', x.i)}>Sửa</button></li>)}
            {!custs.length && <li className="mut">Chưa có.</li>}</ul>
        </section>
      </div>
    </div>
  </>;
}
