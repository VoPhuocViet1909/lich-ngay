// Các biểu mẫu. body: các ô nhập, check: trả về câu báo lỗi, save: lưu, remove: xóa
import { ALL, hm, dAdd, chop, ofType } from './engine.js';
import { DS, WK, atTxt, dShort, nowM, tm, today, uid } from './format.js';
import { ui, getDocs, put, del, cfg, day, mat, saveDay, redo, refresh, nextAt, act } from './store.js';
import { custDay, custFind, deleteCust, seeDay, setSession } from './actions.js';

const Field = ({ label, children }) => <label>{label}{children}</label>;
const Text = ({ label, name, value, ...x }) => <Field label={label}><input name={name} defaultValue={value} {...x} /></Field>;
const Time = p => <Text {...p} value={hm(p.value)} type="time" required />;
const Mins = ({ min = 5, max = 600, ...p }) => <Text {...p} type="number" inputMode="numeric" min={min} max={max} required />;
const Select = ({ label, name, value, options }) => <Field label={label}><select name={name} defaultValue={value}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Field>;
const Check = ({ name, on, children }) => <label className="ch"><input type="checkbox" name={name} defaultChecked={!!on} />{children}</label>;
const Weekdays = ({ label = 'Lặp lại vào', value }) => <fieldset><legend style={{ marginBottom: 5 }}>{label}</legend>
  <div className="wd">{WK.map(w => <label key={w}><input type="checkbox" name={'w' + w} defaultChecked={value.includes(w)} /><span>{DS[w]}</span></label>)}</div></fieldset>;
const weekdays = f => ALL.filter(w => f['w' + w]);
const Two = ({ children }) => <div className="g2">{children}</div>;
const nameBox = { required: true, maxLength: 60 };

export const FORMS = {
  task: {
    title: id => id ? 'Sửa việc' : 'Thêm việc',
    body: id => {
      const t = getDocs()[id] || { n: '', min: 60, pri: 2, kind: 'focus', days: ALL };
      return <>
        <Text label="Tên việc" name="n" value={t.n} {...nameBox} placeholder="Ví dụ: Học tiếng Anh" />
        <Two><Mins label="Số phút mỗi ngày" name="min" value={t.min} /><Select label="Ưu tiên" name="pri" value={t.pri} options={[[1, 'Cao'], [2, 'Vừa'], [3, 'Thấp']]} /></Two>
        <Select label="Loại việc" name="kind" value={t.kind} options={[['focus', 'Tập trung (xếp buổi sáng, đầu chiều)'], ['move', 'Vận động (xếp cuối chiều)'], ['light', 'Nhẹ (xếp buổi tối)']]} />
        <Check name="mix" on={t.mix}>Làm lúc vắng khách trong giờ bán hàng</Check>
        <Weekdays value={t.days} />
      </>;
    },
    save: (f, id) => {
      const k = id || 't_' + uid(), verb = id ? 'lưu' : 'thêm';
      let x;
      act(() => { x = nextAt(k); return x ? `Đã ${verb}. Xếp vào ${atTxt(x)}` : `Đã ${verb}, nhưng 7 ngày tới chưa có chỗ trống`; },
        () => { put(k, { n: f.n.trim(), min: +f.min, pri: +f.pri, kind: f.kind, mix: f.mix, days: weekdays(f) }); refresh(); },
        () => x ? { label: 'Xem', run: () => seeDay(x.d) } : null);
    },
    remove: id => act('Đã xóa việc', () => { del(id); refresh(); }),
  },
  appt: {
    title: id => id ? 'Sửa lịch hẹn' : 'Thêm lịch hẹn',
    body: id => {
      const docs = getDocs(), a = docs[id] || { n: 'Gặp giáo viên tiếng Anh', date: ui.date > today() ? ui.date : dAdd(today(), 1), at: 840, min: 210, travel: 30, cover: docs.t_anh ? 't_anh' : '' };
      return <>
        <Text label="Hẹn gì" name="n" value={a.n} {...nameBox} />
        <Two>
          <Text label="Ngày" name="date" value={a.date} type="date" required /><Time label="Giờ bắt đầu" name="at" value={a.at} />
          <Mins label="Số phút hẹn" name="min" value={a.min} max={720} /><Mins label="Đi lại mỗi lượt (phút)" name="travel" value={a.travel || 0} min={0} max={240} />
        </Two>
        <Select label="Tính là đã làm việc nào" name="cover" value={a.cover} options={[['', 'Không thay việc nào'], ...ofType(docs, 't_').map(t => [t.id, t.n])]} />
      </>;
    },
    save: (f, id) => {
      const a = { n: f.n.trim(), date: f.date, at: tm(f.at), min: +f.min, travel: +f.travel, cover: f.cover };
      act('Đã lưu lịch hẹn ' + dShort(a.date), () => { put(id || 'a_' + uid(), a); refresh(); if (a.date >= today() && ui.tab === 'day') ui.date = a.date; });
    },
    remove: id => act('Đã xóa lịch hẹn', () => { del(id); refresh(); }),
  },
  busy: {
    title: id => id ? 'Sửa giờ bận' : 'Thêm giờ bận',
    body: id => {
      const b = cfg().busy.find(x => x.id === id) || { n: '', s: 780, e: 1020, days: [1, 2, 3, 4, 5] };
      return <>
        <Text label="Bận gì" name="n" value={b.n} {...nameBox} placeholder="Ví dụ: Đi học" />
        <Two><Time label="Từ" name="s" value={b.s} /><Time label="Đến" name="e" value={b.e} /></Two>
        <Weekdays label="Vào các ngày" value={b.days} />
      </>;
    },
    check: f => tm(f.e) <= tm(f.s) && 'Giờ kết thúc phải sau giờ bắt đầu.',
    save: (f, id) => act('Đã lưu giờ bận', () => {
      const c = cfg(), b = { id: id || 'b' + uid(), n: f.n.trim(), s: tm(f.s), e: tm(f.e), days: weekdays(f) };
      put('cfg', { ...c, busy: id ? c.busy.map(x => x.id === id ? b : x) : [...c.busy, b] });
      refresh();
    }),
    remove: id => act('Đã xóa giờ bận', () => { const c = cfg(); put('cfg', { ...c, busy: c.busy.filter(x => x.id !== id) }); refresh(); }),
  },
  cfg: {
    title: () => 'Giờ giấc của bạn',
    body: () => {
      const c = cfg();
      return <>
        <Two>
          <Time label="Giờ dậy" name="wake" value={c.wake} /><Time label="Giờ ngủ" name="sleep" value={c.sleep} />
          <Time label="Ăn trưa lúc" name="lunch" value={c.lunch} /><Time label="Ăn tối lúc" name="dinner" value={c.dinner} />
        </Two>
        <Check name="sellOn" on={c.sellOn}>Có bán hàng</Check>
        <Two>
          <Time label="Đông khách từ" name="sf" value={c.sf} /><Time label="Đến" name="st" value={c.st} />
          <Mins label="Bán mỗi ngày (phút)" name="goal" value={c.goal} min={0} max={900} /><Mins label="Chuẩn bị hàng (phút)" name="prep" value={c.prep} min={0} max={120} />
        </Two>
        <Weekdays label="Ngày bán hàng" value={c.sellDays} />
      </>;
    },
    check: f => tm(f.sleep) <= tm(f.wake) + 240 ? 'Giờ ngủ phải sau giờ dậy và trước 24:00.' : tm(f.st) <= tm(f.sf) && 'Giờ đông khách kết thúc phải sau giờ bắt đầu.',
    save: f => act('Đã lưu, lịch xếp lại', () => {
      const t = Object.fromEntries(['wake', 'sleep', 'lunch', 'dinner', 'sf', 'st'].map(k => [k, tm(f[k])]));
      put('cfg', { ...cfg(), ...t, sellOn: f.sellOn, goal: +f.goal, prep: +f.prep, sellDays: weekdays(f) });
      refresh();
    }),
  },
  urgent: {
    title: () => 'Việc đột xuất',
    body: () => <>
      <Text label="Việc gì" name="n" value="" {...nameBox} placeholder="Ví dụ: Giao hàng gấp" />
      <Mins label="Mất bao nhiêu phút" name="min" value={30} max={480} />
      <Select label="Khi nào" name="w" value="now" options={[['now', 'Làm ngay'], ['day', 'Lúc nào trong hôm nay cũng được']]} />
    </>,
    save: f => act(f.w === 'now' ? 'Đã chèn vào ngay bây giờ' : 'Đã xếp vào hôm nay', () => {
      const d = today(), n = nowM(), D = mat(d), x = { id: 'x_' + uid(), n: f.n.trim(), min: +f.min, pri: 0, kind: 'soon' };
      D.extra = [...(D.extra || []), x];
      if (f.w === 'now') { D.blocks = chop(D.blocks, n); D.blocks.push({ k: 'task', id: x.id, n: x.n, s: n, e: Math.min(1439, n + x.min), pin: true, full: true }); }
      redo(D, d, n);
      ui.date = d;
    }),
  },
  cust: {
    title: k => k === '' ? 'Thêm lượt khách' : 'Sửa lượt khách',
    body: k => {
      const D = day(custDay()), x = D.cust?.[custFind(D, k)] || { t: nowM() };
      return <Two><Time label="Lúc" name="t" value={x.t} /><Text label="Tiền hàng (đồng)" name="amt" value={x.amt || ''} type="number" inputMode="numeric" min="0" step="any" placeholder="Có thể bỏ trống" /></Two>;
    },
    save: (f, k) => act('Đã lưu lượt khách', () => {
      const d = custDay(), D = mat(d), i = custFind(D, k), x = { id: D.cust?.[i]?.id || 'k' + uid(), t: tm(f.t), amt: +f.amt || 0 };
      D.cust ??= [];
      i < 0 ? D.cust.push(x) : D.cust[i] = x;
      D.cust.sort((a, b) => a.t - b.t);
      saveDay(d, D);
    }),
    remove: deleteCust,
  },
  sess: {
    title: () => 'Sửa giờ tiếp khách',
    body: id => { const b = day(custDay()).blocks.find(x => x.id === id); return <Two><Time label="Từ" name="s" value={b.s} /><Time label="Đến" name="e" value={b.e} /></Two>; },
    check: (f, id) => {
      const s = tm(f.s), e = tm(f.e), o = day(custDay()).blocks.find(b => b.id !== id && b.done && b.k !== 'mix' && b.s < e && b.e > s);
      return e <= s ? 'Giờ kết thúc phải sau giờ bắt đầu.' : o && `Trùng với “${o.n}” ${hm(o.s)}–${hm(o.e)}.`;
    },
    save: (f, id) => act('Đã sửa giờ tiếp khách', () => setSession(id, b => ({ ...b, s: tm(f.s), e: tm(f.e) }))),
    remove: id => act('Đã xóa lần tiếp khách', () => setSession(id, () => null)),
  },
};
