import { useEffect, useRef, useState } from 'react';
import { hm } from './engine.js';
import { dName, dShort, money } from './format.js';
import { ui, day } from './store.js';
import { closeDialog, custDay, custKey, deleteCust, openForm } from './actions.js';
import { FORMS } from './forms.jsx';
import { ACCOUNT_DIALOGS } from './Account.jsx';
import { cancelChoice } from './sync.js';

export default function Dialog() {
  const ref = useRef(null), d = ui.dialog, Account = d && ACCOUNT_DIALOGS[d.name];
  useEffect(() => {
    if (d && !ref.current.open) ref.current.showModal();
    if (!d && ref.current.open) ref.current.close();
  }, [d]);
  return <dialog id="dlg" ref={ref} aria-labelledby="dt" onClose={() => { if (ui.dialog) { cancelChoice(); closeDialog(); } }}>
    {d && (d.name === 'custs' ? <CustList /> : Account ? <Account key={d.name} /> : <Form key={d.name + d.arg} {...d} />)}
  </dialog>;
}

function CustList() {
  const d = custDay(), list = (day(d).cust || []).map((x, i) => ({ ...x, k: custKey(x, i) })).sort((a, b) => b.t - a.t);
  return <>
    <h2 id="dt">Khách {dName(d).toLowerCase()} {dShort(d)}: {list.length} lượt</h2>
    <ul className="ls">{list.map(x => <li key={x.k}>
      <b>{hm(x.t)}</b><span className="grow mut">{x.amt ? money(x.amt) : 'Chưa ghi tiền'}</span>
      <button onClick={() => openForm('cust', x.k)}>Sửa</button>
      <button onClick={() => deleteCust(x.k)} aria-label={'Xóa lượt ' + hm(x.t)}>Xóa</button>
    </li>)}{!list.length && <li className="mut">Chưa có lượt nào.</li>}</ul>
    <div className="row" style={{ marginTop: 14 }}><button className="pri grow" onClick={() => openForm('cust')}>Thêm một lượt</button><button onClick={closeDialog}>Đóng</button></div>
  </>;
}

function readForm(form) {
  const o = {};
  for (const e of form.elements) if (e.name) o[e.name] = e.type === 'checkbox' ? e.checked : e.value;
  return o;
}

function Form({ name, arg }) {
  const f = FORMS[name], [error, setError] = useState(''), [sure, setSure] = useState(false);
  // Giữ giá trị lúc mở, để đồng hồ 30 giây không đổi ô đang nhập
  const [body] = useState(() => f.body(arg));
  const submit = e => {
    e.preventDefault();
    const bad = [...e.target.elements].find(x => x.name && (!x.checkValidity() || (x.required && !x.value.trim())));
    if (bad) {
      const label = bad.closest('label').childNodes[0].textContent;
      setError(bad.type === 'number' ? `${label}: nhập số từ ${bad.min || 0}${bad.max ? ' đến ' + bad.max : ' trở lên'}.` : `${label}: chưa điền đúng.`);
      return bad.focus();
    }
    const v = readForm(e.target), wrong = f.check?.(v, arg);
    if (wrong) return setError(wrong);
    closeDialog();
    f.save(v, arg);
  };
  return <>
    <h2 id="dt">{f.title(arg)}</h2>
    <form noValidate onSubmit={submit}>
      {body}
      {error && <p role="alert" style={{ color: 'var(--red)' }}>{error}</p>}
      <div className="row"><button type="submit" className="pri grow">Lưu</button><button type="button" onClick={closeDialog}>Hủy</button></div>
      {arg !== '' && f.remove && (sure
        ? <button type="button" className="red" onClick={() => { closeDialog(); f.remove(arg); }}>Bấm lần nữa để xóa</button>
        : <button type="button" className="txt" onClick={() => setSure(true)}>Xóa mục này</button>)}
    </form>
  </>;
}
