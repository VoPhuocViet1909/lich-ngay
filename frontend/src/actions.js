// Những gì xảy ra khi bấm nút
import { hm, dur, dAdd, chop, dropRest, isTask } from './engine.js';
import { today, nowM, uid, dShort } from './format.js';
import { readBackup, writeBackup } from './backup.js';
import * as S from './store.js';

const { ui, act, mat, day, view, saveDay, redo, put } = S;

// ---------- Di chuyển ----------
export const goTab = tab => { S.setUi(tab === 'day' ? { tab, date: today() } : { tab }); scrollTo(0, 0); };
export const goDay = n => S.setUi({ date: n ? dAdd(ui.date, n) : today() });
export const seeDay = date => { S.setUi({ tab: 'day', date }); scrollTo(0, 0); };
export const openForm = (name, arg = '') => S.setUi({ dialog: { name, arg } });
export const openCusts = () => S.setUi({ dialog: { name: 'custs', arg: '' } });
export const closeDialog = () => S.setUi({ dialog: null });

// ---------- Khách ----------
export const custDay = () => ui.tab === 'day' && ui.date < today() ? ui.date : today();
export const custKey = (x, i) => x.id || 'i' + i;
export const custFind = (D, k) => (D.cust || []).findIndex((x, i) => custKey(x, i) === k);
export const custTxt = d => { const n = (day(d).cust || []).length; return n ? `${n} khách, bấm để sửa` : 'Ghi bù khách'; };
export const cur = (bs, n) => bs.find(b => b.k !== 'mix' && b.s <= n && b.e > n);

function addCust(D, t) { const id = 'k' + uid(); (D.cust ??= []).push({ id, t, amt: 0 }); return id; }
const editCust = id => ({ label: 'Sửa', run: () => openForm('cust', id) });

export function plusCust() {
  const d = today(), n = nowM(), D = mat(d), id = addCust(D, n);
  act(`Khách thứ ${D.cust.length}, lúc ${hm(n)}`, () => { const b = cur(D.blocks, n); if (b?.k === 'sell') b.done = true; saveDay(d, D); }, editCust(id));
}
export function startLive() {
  const d = today(), n = nowM(), D = mat(d), id = addCust(D, n);
  act('Bắt đầu tính giờ tiếp khách', () => { D.blocks = chop(D.blocks, n); D.live = { a: n }; saveDay(d, D); ui.date = d; }, editCust(id));
}
export function endLive() {
  const d = today(), D = mat(d), a = D.live.a, e = Math.max(nowM(), a + 1);
  act(`Đã tiếp khách ${dur(e - a)}, lịch dời theo`, () => {
    delete D.live;
    D.blocks = D.blocks.filter(b => b.done || ['mix', 'appt', 'travel'].includes(b.k) || b.e <= a || b.s >= e || isTask(b) || b.k === 'buf');
    D.blocks.push({ k: 'sell', id: 'live' + a, n: 'Tiếp khách', s: a, e, done: true, live: true });
    redo(D, d, e);
  });
}
export function cancelLive() {
  act('Đã hủy lượt khách này', () => {
    const d = today(), D = mat(d), i = (D.cust || []).findIndex(x => x.t === D.live.a);
    delete D.live;
    if (i >= 0) D.cust.splice(i, 1);
    S.lateDay() ? saveDay(d, D) : redo(D, d, nowM());
  });
}
export function deleteCust(k) {
  const d = custDay(), D = mat(d), i = custFind(D, k);
  if (i < 0) return;
  act('Đã xóa lượt khách ' + hm(D.cust[i].t), () => { D.cust.splice(i, 1); saveDay(d, D); });
}
// Sửa một lần tiếp khách đã xong. fn trả về null thì xóa.
export function setSession(id, fn) {
  const d = custDay(), D = mat(d);
  D.blocks = D.blocks.map(b => b.id === id ? fn(b) : b).filter(Boolean).sort((a, b) => a.s - b.s);
  d === today() && !S.lateDay() ? redo(D, d, nowM()) : saveDay(d, D);
}

// ---------- Lịch trong ngày ----------
export function toggleDone(block) {
  const date = ui.date, D = mat(date), b = D.blocks.find(x => x.k === block.k && x.id === block.id && x.s === block.s);
  if (!b) return;
  act(b.done ? 'Đã bỏ đánh dấu' : 'Xong: ' + b.n, () => { b.done = !b.done; saveDay(date, D); });
}
export function replan() {
  act('Đã xếp lại từ ' + hm(nowM()), () => { const d = today(); redo(mat(d), d, nowM()); ui.date = d; });
}
const drop = id => saveDay(ui.date, dropRest(mat(ui.date), id));
function toNext(u) {
  drop(u.id);
  const t = dAdd(ui.date, 1), D = { ...day(t) };
  D.extra = [...(D.extra || []), { id: 'x_' + uid(), n: u.n + ' (làm bù)', min: u.min, pri: 1, kind: S.getDocs()[u.id]?.kind || 'soon' }];
  delete D.blocks;
  saveDay(t, D);
}
export function moveRest() { const u = view(ui.date).un; act(`Đã dời ${u.length} việc sang ${dShort(dAdd(ui.date, 1))}`, () => u.forEach(toNext)); }
export function skipRest() { const u = view(ui.date).un; act(`Đã bỏ qua ${u.length} việc`, () => u.forEach(x => drop(x.id))); }

// ---------- Lời khuyên ----------
export const setPeak = (sf, st) => act('Đã đổi giờ đông khách', () => { put('cfg', { ...S.cfg(), sf, st }); S.refresh(); });
export const shorten = (id, min) => act('Đã rút ngắn', () => { put(id, { ...S.getDocs()[id], min }); S.refresh(); });

// ---------- Sao lưu ----------
export function exportData() {
  const name = `lich-ngay-${today()}.json`, a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([writeBackup(S.getDocs())], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  S.clearUndo();
  S.say('Đã xuất ' + name);
}
export function importData(text) {
  let docs;
  try { docs = readBackup(text); } catch { S.clearUndo(); return S.say('File này không phải bản sao lưu của app, hoặc đã bị hỏng.'); }
  act(`Đã nhập ${Object.keys(docs).length} mục`, () => {
    for (const k of Object.keys(S.getDocs())) if (!docs[k]) S.del(k);
    for (const [k, v] of Object.entries(docs)) put(k, k === 'cfg' ? { ...v, _s: 1 } : v);
  });
}
