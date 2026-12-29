// Dữ liệu của app và trạng thái màn hình. Dữ liệu lưu trong trình duyệt, khóa lich-ngay-v1.
import { CFG, START, plan, keep, dAdd, ofType } from './engine.js';
import { today, nowM } from './format.js';
import { LS } from './backup.js';

let docs = {}, dirty = {}, lsOk = true;
// dirty: các mục đã sửa mà chưa gửi lên máy chủ. Bước nối backend sẽ dùng.
try {
  const s = JSON.parse(localStorage.getItem(LS) || 'null');
  if (s) { docs = s.docs || {}; dirty = s.dirty || {}; }
} catch { lsOk = false; }
if (!docs.cfg) docs = { cfg: { ...CFG }, ...START, ...docs };

export const ui = { tab: 'day', date: today(), dialog: null, toast: null };

// ---------- Báo cho React biết khi có thay đổi ----------
let version = 0;
const subs = new Set();
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const getVersion = () => version;
export const emit = () => { version++; subs.forEach(f => f()); };
export const setUi = x => { Object.assign(ui, x); emit(); };

// ---------- Đọc và ghi ----------
const clone = x => JSON.parse(JSON.stringify(x));
const save = () => { try { localStorage.setItem(LS, JSON.stringify({ docs, dirty })); lsOk = true; } catch { lsOk = false; } };
// Lần sửa đầu tiên: đánh dấu cả dữ liệu mẫu là cần gửi
function seed() {
  if (docs.cfg._s) return;
  docs.cfg = { ...docs.cfg, _s: 1 };
  for (const k of ['cfg', ...Object.keys(START)]) if (docs[k]) dirty[k] ??= 'seed';
}
export const getDocs = () => docs;
export const canSave = () => lsOk;
export function put(k, v) { seed(); docs[k] = clone(v); dirty[k] = Date.now() + Math.random(); save(); emit(); }
export function del(k) { seed(); delete docs[k]; dirty[k] = Date.now() + Math.random(); save(); emit(); }

export const cfg = () => ({ ...CFG, ...docs.cfg });
export const day = d => docs['d_' + d] || {};
export const saveDay = (d, D) => put('d_' + d, D);

// Lịch để xem: ngày chưa động tới thì tính ra, chưa lưu
export function view(d) {
  const D = day(d), p = plan(d, docs);
  return D.blocks ? { blocks: D.blocks, un: D.un || [], warn: p.warn } : p;
}
// Bản sao của một ngày để sửa, luôn có blocks
export function mat(d) {
  const D = clone(day(d));
  if (!D.blocks) { const p = plan(d, docs); D.blocks = clone(p.blocks); D.un = p.un; }
  return D;
}
export function redo(D, d, from) {
  const p = plan(d, { ...docs, ['d_' + d]: D }, from, from == null ? [] : keep(D.blocks, from));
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
  const before = JSON.stringify(docs);
  fn();
  undoTo = before;
  const val = x => typeof x === 'function' ? x() : x;
  say(val(msg), val(extra));
}
export function undo() {
  if (!undoTo) return;
  const o = JSON.parse(undoTo), keys = new Set([...Object.keys(o), ...Object.keys(docs)]);
  undoTo = null;
  for (const k of keys) if (JSON.stringify(o[k]) !== JSON.stringify(docs[k])) o[k] ? put(k, k === 'cfg' ? { ...o[k], _s: 1 } : o[k]) : del(k);
  say('Đã hoàn tác');
}

// ---------- Theo thời gian ----------
// Quên bấm "Xong khách" hôm trước: tính lần đó là 30 phút
export function closeOld() {
  for (const x of ofType(docs, 'd_')) if (x.live && x.id < 'd_' + today()) {
    const D = mat(x.id.slice(2)), a = D.live.a;
    delete D.live;
    D.blocks.push({ k: 'sell', id: 'live' + a, n: 'Tiếp khách', s: a, e: Math.min(1439, a + 30), done: true, live: true });
    D.blocks.sort((p, q) => p.s - q.s);
    saveDay(x.id.slice(2), D);
  }
}
let last = today();
export function tick() {
  if (last !== today()) { if (ui.date === last) ui.date = today(); last = today(); closeOld(); }
  emit();
}
