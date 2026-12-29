import { useRef } from 'react';
import { hm, dur, ofType } from '../engine.js';
import { KIND, PRI, dayTxt, atTxt, dName, dShort, today } from '../format.js';
import { getDocs, cfg, nextAt } from '../store.js';
import { AccountSection } from '../Account.jsx';
import { openForm, exportData, importData } from '../actions.js';

export default function Work() {
  const docs = getDocs(), c = cfg(), seen = {}, file = useRef(null);
  const tasks = ofType(docs, 't_').sort((a, b) => a.pri - b.pri || b.min - a.min);
  const appts = ofType(docs, 'a_').filter(a => a.date >= today()).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.at - b.at);
  const pick = async e => { const f = e.target.files[0]; if (!f) return; const text = await f.text(); e.target.value = ''; importData(text); };
  return <div className="two">
    <section>
      <div className="row"><h2 className="grow">Việc trong ngày</h2><button className="pri" onClick={() => openForm('task')}>Thêm việc</button></div>
      <ul className="ls">{tasks.map(t => {
        const x = nextAt(t.id, seen);
        return <li key={t.id}>
          <div className="grow"><b>{t.n}</b>
            <div className="sm mut">{dur(t.min)}, {dayTxt(t.days)}. {PRI[t.pri]}, {t.mix ? 'làm lúc vắng khách' : (KIND[t.kind] || '').toLowerCase()}</div>
            {x && <div className="sm">Lần tới: {atTxt(x)}</div>}
          </div>
          <button onClick={() => openForm('task', t.id)} aria-label={'Sửa ' + t.n}>Sửa</button>
        </li>;
      })}{!tasks.length && <li className="mut">Chưa có việc nào. Bấm “Thêm việc” để bắt đầu.</li>}</ul>
    </section>
    <section>
      <div className="row"><h2 className="grow">Lịch hẹn</h2><button className="pri" onClick={() => openForm('appt')}>Thêm lịch hẹn</button></div>
      <ul className="ls">{appts.map(a => <li key={a.id}>
        <div className="grow"><b>{a.n}</b><div className="sm mut">{dName(a.date)} {dShort(a.date)}, {hm(a.at)}–{hm(a.at + a.min)}{a.travel ? `, đi lại ${dur(a.travel)} mỗi lượt` : ''}</div></div>
        <button onClick={() => openForm('appt', a.id)}>Sửa</button>
      </li>)}{!appts.length && <li className="mut">Hôm nào gặp giáo viên tiếng Anh, thêm vào đây để app chừa giờ.</li>}</ul>
    </section>
    <section>
      <div className="row"><h2 className="grow">Giờ giấc của bạn</h2><button onClick={() => openForm('cfg')}>Sửa</button></div>
      <ul className="ls">
        <li><span className="grow">Dậy – ngủ</span><b>{hm(c.wake)} – {hm(c.sleep)}</b></li>
        <li><span className="grow">Giờ đông khách</span><b>{c.sellOn ? hm(c.sf) + ' – ' + hm(c.st) : 'Đang tắt'}</b></li>
        <li><span className="grow">Bán hàng mỗi ngày</span><b>{dur(c.goal)}</b></li>
        <li><span className="grow">Ăn trưa, ăn tối</span><b>{hm(c.lunch)}, {hm(c.dinner)}</b></li>
      </ul>
    </section>
    <section>
      <div className="row"><h2 className="grow">Giờ bận cố định</h2><button onClick={() => openForm('busy')}>Thêm</button></div>
      <ul className="ls">{c.busy.map(b => <li key={b.id}>
        <div className="grow"><b>{b.n}</b><div className="sm mut">{hm(b.s)}–{hm(b.e)}, {dayTxt(b.days)}</div></div>
        <button onClick={() => openForm('busy', b.id)}>Sửa</button>
      </li>)}{!c.busy.length && <li className="mut">Giờ học, giờ làm cố định hằng tuần.</li>}</ul>
    </section>
    <AccountSection />
    <section>
      <h2>Sao lưu</h2><p className="mut sm" style={{ margin: '6px 0 12px' }}>Tải một file về máy để phòng khi cần.</p>
      <div className="row">
        <button onClick={exportData}>Xuất dữ liệu</button><button onClick={() => file.current.click()}>Nhập dữ liệu</button>
        <input type="file" ref={file} accept=".json,application/json" hidden onChange={pick} />
      </div>
    </section>
  </div>;
}
