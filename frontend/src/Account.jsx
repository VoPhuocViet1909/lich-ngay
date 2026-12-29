// Tài khoản: phần trong tab Công việc, biểu mẫu đăng nhập, chọn bộ dữ liệu, chọn bản khi hai máy cùng sửa
import { useState } from 'react';
import { CFG, hm, dur, isTask } from './engine.js';
import { dShort, dayTxt, money, PRI } from './format.js';
import { ui, getState, getDocs, setUi } from './store.js';
import { closeDialog, exportData } from './actions.js';
import { canSync, session, pending, signIn, signOut, syncNow, chooseData, cancelChoice, pick } from './sync.js';

const open = name => setUi({ dialog: { name, arg: '' } });
const STATUS = { wait: 'Đang kết nối máy chủ. Lần đầu trong ngày có thể mất khoảng 1 phút.', err: 'Chưa gửi được. App sẽ tự thử lại.', login: 'Đã hết hạn đăng nhập. Đăng nhập lại để đồng bộ tiếp.' };
export function syncText() {
  const bad = Object.keys(ui.rejected).filter(k => ui.rejected[k] === getState().dirty[k]).length;
  if (ui.sync !== 'ok') return STATUS[ui.sync];
  return bad ? `Có ${bad} mục máy chủ không nhận. Hãy xuất dữ liệu để giữ lại.` : pending() ? 'Đang lưu…' : 'Đã đồng bộ.';
}

export function AccountSection() {
  if (!canSync) return null;
  const owner = getState().owner;
  return <section>
    <h2>Tài khoản</h2>
    {owner ? <>
      <p style={{ marginTop: 6, overflowWrap: 'anywhere' }}><b>{owner}</b></p>
      <p className="mut sm" style={{ marginBottom: 12 }}>{syncText()}</p>
      <div className="row">
        {ui.sync === 'login' ? <button className="pri" onClick={() => open('login')}>Đăng nhập lại</button> : <button onClick={syncNow}>Đồng bộ ngay</button>}
        <button onClick={() => pending() ? open('out') : signOut()}>Đăng xuất</button>
      </div>
    </> : <>
      <p className="mut sm" style={{ margin: '6px 0 12px' }}>Đăng nhập để thấy cùng một lịch trên điện thoại và máy tính.</p>
      <div className="row"><button className="pri" onClick={() => open('login')}>Đăng nhập</button><button onClick={() => open('register')}>Tạo tài khoản</button></div>
    </>}
  </section>;
}

// Báo ở đầu mọi màn hình, không che việc đang làm
export function SyncNotes() {
  const n = Object.keys(ui.conflicts).length;
  return <>
    {n > 0 && <div className="note warn" style={{ margin: '0 0 16px' }}><span>{n} mục đã được sửa ở cả hai máy.</span><div className="row"><button className="pri" onClick={() => open('conflict')}>Chọn bản để giữ</button></div></div>}
    {ui.sync === 'login' && <div className="note warn" style={{ margin: '0 0 16px' }}><span>Đã hết hạn đăng nhập. Thay đổi đang giữ trên máy này.</span><div className="row"><button className="pri" onClick={() => open('login')}>Đăng nhập lại</button></div></div>}
  </>;
}

function SignForm({ kind }) {
  const isNew = kind === 'register', owner = getState().owner, [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    v.email = v.email.trim();
    if (!v.email || !v.password || (isNew && !v.inviteCode.trim())) return setError('Điền đủ các ô.');
    if (isNew && v.password.length < 10) return setError('Mật khẩu cần ít nhất 10 ký tự.');
    setBusy(true); setError('');
    try { await signIn(kind, v); } catch (x) {
      setError(x.status && x.body?.message ? x.message : 'Chưa kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
      setBusy(false);
    }
  };
  return <>
    <h2 id="dt">{isNew ? 'Tạo tài khoản' : 'Đăng nhập'}</h2>
    <form noValidate onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="username" defaultValue={owner || session()?.email || ''} readOnly={!!owner} /></label>
      <label>Mật khẩu<input name="password" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} placeholder={isNew ? 'Ít nhất 10 ký tự' : ''} /></label>
      {isNew && <label>Mã mời<input name="inviteCode" autoComplete="off" /></label>}
      {error && <p role="alert" style={{ color: 'var(--red)' }}>{error}</p>}
      {busy && <p role="status" className="sm mut">Đang kết nối, có thể mất khoảng 1 phút…</p>}
      <div className="row"><button type="submit" className="pri grow" disabled={busy}>{isNew ? 'Tạo tài khoản' : 'Đăng nhập'}</button><button type="button" onClick={closeDialog}>Hủy</button></div>
      {!owner && <button type="button" className="txt" onClick={() => open(isNew ? 'login' : 'register')}>{isNew ? 'Đã có tài khoản' : 'Chưa có tài khoản'}</button>}
    </form>
  </>;
}

function WhichData() {
  return <>
    <h2 id="dt">Dùng bộ dữ liệu nào?</h2>
    <p style={{ margin: '10px 0' }}>Máy này và tài khoản của bạn đang có dữ liệu khác nhau. Bộ không được chọn sẽ bị thay thế, nên hãy xuất file trước nếu còn cần dữ liệu trên máy này.</p>
    <div style={{ display: 'grid', gap: 10 }}>
      <button className="pri" onClick={() => chooseData('server')}>Dùng dữ liệu của tài khoản</button>
      <button onClick={() => chooseData('local')}>Dùng dữ liệu trên máy này</button>
      <button onClick={exportData}>Xuất dữ liệu trên máy này</button>
      <button className="txt" onClick={() => { cancelChoice(); closeDialog(); }}>Hủy, chưa đăng nhập</button>
    </div>
  </>;
}

function ConfirmOut() {
  return <>
    <h2 id="dt">Còn thay đổi chưa gửi</h2>
    <p style={{ margin: '10px 0' }}>{pending()} mục chưa lên máy chủ. Đăng xuất bây giờ thì các thay đổi này sẽ mất.</p>
    <div className="row"><button className="pri grow" onClick={closeDialog}>Ở lại</button><button className="red" onClick={signOut}>Đăng xuất, bỏ thay đổi</button></div>
  </>;
}

function nameOf(key, a, b) {
  if (key === 'cfg') return 'Giờ giấc của bạn';
  if (key.startsWith('d_')) return 'Lịch ngày ' + dShort(key.slice(2));
  return (key.startsWith('a_') ? 'Lịch hẹn' : 'Việc') + ` “${(a || b)?.n || ''}”`;
}
function describe(key, v) {
  if (!v) return 'Đã xóa';
  if (key === 'cfg') v = { ...CFG, ...v };
  if (key === 'cfg') return `Dậy ${hm(v.wake)}, ngủ ${hm(v.sleep)}. Đông khách ${hm(v.sf)}–${hm(v.st)}, bán ${dur(v.goal)} mỗi ngày. Giờ bận: ${v.busy?.length || 0}.`;
  if (key.startsWith('t_')) return `${v.n}: ${dur(v.min)}, ${dayTxt(v.days)}. ${PRI[v.pri]}.`;
  if (key.startsWith('a_')) return `${v.n}: ${dShort(v.date)}, ${hm(v.at)}–${hm(v.at + v.min)}.`;
  const bs = (v.blocks || []).filter(b => isTask(b) || b.k === 'mix'), done = bs.filter(b => b.done), cs = v.cust || [];
  return `Xong ${done.length} trong ${bs.length} phần việc${done.length ? ` (${[...new Set(done.map(b => b.n))].join(', ')})` : ''}. ${cs.length} khách, ${money(cs.reduce((a, x) => a + (+x.amt || 0), 0))}.`;
}
function Conflict() {
  const keys = Object.keys(ui.conflicts), key = keys[0];
  if (!key) return null;
  const mine = getDocs()[key], other = ui.conflicts[key].data;
  const box = (title, v, keep) => <div className="note"><b>{title}</b><span>{describe(key, v)}</span><button className="pri" onClick={() => pick(key, keep)}>Giữ bản này</button></div>;
  return <>
    <h2 id="dt">{nameOf(key, mine, other)}</h2>
    <p style={{ marginTop: 6 }}>Mục này được sửa ở cả hai máy. Bản không được chọn sẽ bị bỏ.{keys.length > 1 && ` Còn ${keys.length} mục.`}</p>
    {box('Trên máy này', mine, true)}
    {box('Từ máy khác', other, false)}
    <div className="row" style={{ marginTop: 14 }}><button className="grow" onClick={closeDialog}>Để sau</button></div>
  </>;
}

export const ACCOUNT_DIALOGS = { login: () => <SignForm kind="login" />, register: () => <SignForm kind="register" />, which: WhichData, out: ConfirmOut, conflict: Conflict };
