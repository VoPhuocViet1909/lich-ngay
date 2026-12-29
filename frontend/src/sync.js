// Tài khoản và lịch đồng bộ: khi nào gửi, khi nào nhận, làm gì khi lỗi. Luật so và gộp nằm ở syncCore.js.
import { API, docsApi, login, register } from './api.js';
import { LS } from './backup.js';
import * as core from './syncCore.js';
import { ui, setUi, getState, save, reset, reload, emit, closeOld, setOnEdit, clearUndo, say } from './store.js';

const KEY = 'lich-ngay-tai-khoan'; // { token, email }
export const canSync = !!API;
export function session() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } }
export const pending = () => Object.keys(getState().dirty).length;

// ui.sync: off (chưa đăng nhập), wait, ok, err (sẽ tự thử lại), login (hết hạn đăng nhập)
let running = false, again = false, timer, delay = 0, lastRun = 0;
const later = ms => { clearTimeout(timer); timer = setTimeout(syncNow, ms); };

export async function syncNow() {
  const me = session();
  if (!canSync || !me || getState().owner !== me.email) return;
  if (running) { again = true; return; }
  running = true; again = false; lastRun = Date.now();
  clearTimeout(timer);
  const st = getState(), api = docsApi(me.token), alive = () => getState() === st;
  if (ui.sync !== 'ok') setUi({ sync: 'wait' });
  try {
    await core.pull(st, api, ui.conflicts);
    if (alive()) { closeOld(); save(); emit(); await core.push(st, api, ui.conflicts, ui.rejected, alive); }
    if (alive()) { delay = 0; save(); setUi({ sync: 'ok' }); }
  } catch (e) {
    if (alive()) {
      save();
      if (e.status === 401) setUi({ sync: 'login' });
      else { setUi({ sync: 'err' }); delay = Math.min(delay ? delay * 2 : 15000, 300000); later(delay); }
    }
  }
  running = false;
  if (again) later(0);
}

// ---------- Tài khoản ----------
const NEW = 'moi';
let waiting = null; // đã đăng nhập, đang chờ người dùng chọn bộ dữ liệu
export async function signIn(kind, values) {
  const s = await (kind === 'register' ? register : login)(values), owner = getState().owner;
  if (ui.dialog?.name !== kind) return; // người dùng đã bấm Hủy trong lúc chờ
  if (owner === s.email) { finish(s); return; }
  const server = await docsApi(s.token).changes(0), choice = core.firstChoice(getState(), server);
  if (ui.dialog?.name !== kind) return;
  if (choice === 'ask') { waiting = { s, server }; setUi({ dialog: { name: 'which', arg: '' } }); return; }
  start(s, server, choice);
}
export function chooseData(choice) { if (waiting) start(waiting.s, waiting.server, choice); }
export function cancelChoice() { waiting = null; }
function start(s, server, choice) {
  core.adopt(getState(), server, choice, NEW);
  getState().owner = s.email;
  clearUndo();
  finish(s);
}
function finish(s) {
  waiting = null;
  try { localStorage.setItem(KEY, JSON.stringify({ token: s.token, email: s.email })); } catch { /* báo ở chân trang */ }
  save();
  setUi({ dialog: null, conflicts: {}, rejected: {}, sync: 'wait' });
  say('Đã đăng nhập');
  syncNow();
}
export function signOut() {
  clearTimeout(timer);
  try { localStorage.removeItem(KEY); } catch { /* không có gì để xóa */ }
  reset();
  setUi({ sync: 'off', conflicts: {}, rejected: {}, dialog: null });
  say('Đã đăng xuất');
}

export function pick(key, keepLocal) {
  if (!ui.conflicts[key]) return;
  core.resolve(getState(), ui.conflicts, key, keepLocal);
  clearUndo();
  save();
  setUi(Object.keys(ui.conflicts).length ? {} : { dialog: null });
  syncNow();
}

// ---------- Khi nào đồng bộ ----------
export function startSync() {
  if (!canSync) return;
  const me = session();
  if (me) { setUi({ sync: 'wait' }); syncNow(); } else if (getState().owner) setUi({ sync: 'login' });
  setOnEdit(() => { if (ui.sync !== 'login') later(800); });
  // Mở lại app hoặc có mạng lại thì nhận bản mới. Không hỏi máy chủ liên tục, để gói miễn phí được nghỉ.
  const wake = () => { if (document.visibilityState === 'visible' && ui.sync !== 'login' && Date.now() - lastRun > 5000) syncNow(); };
  addEventListener('online', () => { if (ui.sync !== 'login') syncNow(); });
  addEventListener('focus', wake);
  document.addEventListener('visibilitychange', wake);
  setInterval(wake, 15 * 60 * 1000);
  addEventListener('storage', e => {
    if (e.key === LS) reload();
    if (e.key === KEY) setUi({ sync: session() ? 'ok' : getState().owner ? 'login' : 'off', conflicts: {}, rejected: {} });
  });
}
