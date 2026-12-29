// Dữ liệu của app và trạng thái màn hình. Dữ liệu lưu trong trình duyệt, khóa lich-ngay-v1.
import { CFG, START, plan, keep, dAdd, ofType } from './engine.js';
import { today, nowM } from './format.js';
import { LS } from './backup.js';

let lsOk = true;
// st = { docs, dirty, vers, rev, owner }. Ý nghĩa của dirty, vers, rev: xem syncCore.js. owner: email của tài khoản giữ dữ liệu này.
function read() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { lsOk = false; }
  const docs = s?.docs || {};
  return { docs: docs.cfg ? docs : { cfg: { ...CFG }, ...START, ...docs }, dirty: s?.dirty || {}, vers: s?.vers || {}, rev: s?.rev || 0, owner: s?.owner || null };
}
let st = read();

export const ui = { tab: 'day', date: today(), dialog: null, toast: null, sync: 'off', conflicts: {}, rejected: {} };

// ---------- Báo cho React biết khi có thay đổi ----------
let version = 0;
const subs = new Set();
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const getVersion = () => version;
export const emit = () => { version++; subs.forEach(f => f()); };
export const setUi = x => { Object.assign(ui, x); emit(); };

// ---------- Đọc và ghi ----------
const clone = x => JSON.parse(JSON.stringify(x));
export const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); lsOk = true; } catch { lsOk = false; } };
// Lần sửa đầu tiên: đánh dấu cả dữ liệu mẫu là cần gửi
function seed() {
  if (st.docs.cfg._s) return;
  st.docs.cfg = { ...st.docs.cfg, _s: 1 };
  for (const k of ['cfg', ...Object.keys(START)]) if (st.docs[k]) st.dirty[k] ??= 'seed';
}
export const getState = () => st;
export const getDocs = () => st.docs;
// Xóa dữ liệu trên máy này, quay về dữ liệu mẫu (khi đăng xuất)
export function reset() { try { localStorage.removeItem(LS); } catch { /* không lưu được thì cũng không có gì để xóa */ } st = read(); undoTo = null; emit(); }
// Thẻ khác của trình duyệt vừa lưu: đọc lại
export function reload() { st = read(); emit(); }
let onEdit = () => {};
export const setOnEdit = f => { onEdit = f; };
export const canSave = () => lsOk;
export function put(k, v) { seed(); st.docs[k] = clone(v); st.dirty[k] = Date.now() + Math.random(); save(); emit(); onEdit(); }
export function del(k) { seed(); delete st.docs[k]; st.dirty[k] = Date.now() + Math.random(); save(); emit(); onEdit(); }

export const cfg = () => ({ ...CFG, ...st.docs.cfg });
export const day = d => st.docs['d_' + d] || {};
export const saveDay = (d, D) => put('d_' + d, D);

// Lịch để xem: ngày chưa động tới thì tính ra, chưa lưu
export function view(d) {
  const D = day(d), p = plan(d, st.docs);
  return D.blocks ? { blocks: D.blocks, un: D.un || [], warn: p.warn } : p;
}
// Bản sao của một ngày để sửa, luôn có blocks
export function mat(d) {
  const D = clone(day(d));
  if (!D.blocks) { const p = plan(d, st.docs); D.blocks = clone(p.blocks); D.un = p.un; }
  return D;
}
export function redo(D, d, from) {
  const p = plan(d, { ...st.docs, ['d_' + d]: D }, from, from == null ? [] : keep(D.blocks, from));
  D.blocks = p.blocks; D.un = p.un; saveDay(d, D);
}
export const lateDay = () => nowM() >= cfg().sleep - 45;
// Xếp lại hôm nay sau khi việc hoặc giờ giấc thay đổi
export function refresh() {
  const d = today();
  if (!day(d).blocks || lateDay()) return;
  const X = mat(d);
  redo(X, d, X.blocks.some(b => b.done || b.pin) || X.live ? nowM() : null);
}
// Lần tới một việc nằm ở đâu trong lịch
export function nextAt(id, vs = {}) {
  for (let i = 0; i < 8; i++) {
    const d = dAdd(today(), i), V = vs[d] ??= view(d);
    const b = V.blocks.find(b => b.id === id && !b.done && (i || (b.k === 'mix' ? V.blocks.some(x => x.k === 'sell' && x.s === b.s && x.e > nowM()) : b.s >= nowM())));
    if (b) return { d, b };
  }
}

// ---------- Thông báo và hoàn tác ----------
let undoTo = null, timer;
export function say(msg, extra = null) {
  clearTimeout(timer);
  setUi({ toast: { msg, extra, undo: !!undoTo } });
  timer = setTimeout(hideToast, 7000);
}
export function hideToast() { clearTimeout(timer); setUi({ toast: null }); }
export const clearUndo = () => { undoTo = null; };
// msg và extra có thể là hàm, được gọi sau khi đã sửa xong
export function act(msg, fn, extra) {
  const text = () => Object.fromEntries(Object.entries(st.docs).map(([k, v]) => [k, JSON.stringify(v)]));
  const a = text();
  fn();
  const b = text();
  undoTo = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]).map(k => ({ k, before: a[k], after: b[k] }));
  const val = x => typeof x === 'function' ? x() : x;
  say(val(msg), val(extra));
}
export function undo() {
  if (!undoTo) return;
  const list = undoTo;
  undoTo = null;
  let skipped = 0;
  for (const { k, before, after } of list) {
    // Mục vừa được máy khác sửa thì để yên, không đè lên
    if ((st.docs[k] && JSON.stringify(st.docs[k])) !== after) { skipped++; continue; }
    if (!before) { del(k); continue; }
    const v = JSON.parse(before);
    put(k, k === 'cfg' ? { ...v, _s: 1 } : v);
  }
  say(skipped ? 'Có mục vừa được máy khác sửa nên không hoàn tác được hết' : 'Đã hoàn tác');
}

// ---------- Theo thời gian ----------
// Quên bấm "Xong khách" hôm trước: tính lần đó là 30 phút. Khi có tài khoản thì gọi sau khi nhận bản mới, vì máy khác có thể đã bấm rồi.
export function closeOld() {
  for (const x of ofType(st.docs, 'd_')) if (x.live && x.id < 'd_' + today()) {
    const D = mat(x.id.slice(2)), a = D.live.a;
    delete D.live;
    D.blocks.push({ k: 'sell', id: 'live' + a, n: 'Tiếp khách', s: a, e: Math.min(1439, a + 30), done: true, live: true });
    D.blocks.sort((p, q) => p.s - q.s);
    saveDay(x.id.slice(2), D);
  }
}
let last = today();
export function tick() {
  if (last !== today()) { if (ui.date === last) ui.date = today(); last = today(); st.owner ? onEdit() : closeOld(); }
  emit();
}
