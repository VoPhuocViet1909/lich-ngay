// Luật đồng bộ. Hàm thuần theo trạng thái, không đụng tới giao diện hay trình duyệt.
// st = { docs, dirty, vers, rev }
//   dirty: mục đã sửa ở máy này mà chưa gửi. 'seed' là dữ liệu mẫu, thua bản trên máy chủ.
//   vers: phiên bản trên máy chủ mà bản ở máy này dựa vào. rev: đã nhận thay đổi tới đâu.
// api = { changes(since), put(key, data, base), del(key, base) }, báo lỗi bằng ApiError.

export class ApiError extends Error {
  constructor(status, body) { super(body?.message || 'Lỗi ' + status); this.status = status; this.body = body; }
}

const sortK = o => Array.isArray(o) ? o.map(sortK) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sortK(o[k])])) : o;
// PostgreSQL không giữ thứ tự các khóa, nên phải sắp lại trước khi so
export const same = (a, b) => JSON.stringify(sortK(a ?? null)) === JSON.stringify(sortK(b ?? null));

function take(st, { key, data, version }) {
  if (data) st.docs[key] = data; else if (key !== 'cfg') delete st.docs[key];
  st.vers[key] = version;
  delete st.dirty[key];
}

// Nhận thay đổi từ máy chủ. Mục đang sửa dở ở máy này thì để push() xử lý,
// nhưng nếu đang chờ người dùng chọn thì bản để chọn phải là bản mới nhất. Trả về true nếu có gì mới.
export async function pull(st, api, conflicts) {
  const { rev, docs } = await api.changes(st.rev);
  let changed = false;
  for (const d of docs) {
    if (d.key in conflicts) conflicts[d.key] = d;
    else if (!(d.key in st.dirty) && st.vers[d.key] !== d.version) { take(st, d); changed = true; }
  }
  st.rev = rev;
  return changed;
}

// Gửi các mục đã sửa. conflicts: { key: bản trên máy chủ }. rejected: { key: dấu của lần sửa bị từ chối }.
export async function push(st, api, conflicts, rejected, alive = () => true) {
  let changed = false;
  for (const k of Object.keys(st.dirty)) {
    if (k in conflicts || rejected[k] === st.dirty[k]) continue;
    for (let tries = 0; tries < 3 && k in st.dirty; tries++) {
      const mark = st.dirty[k], data = st.docs[k], base = st.vers[k] || 0;
      try {
        const { version } = data ? await api.put(k, data, base) : await api.del(k, base);
        if (!alive()) return changed;
        st.vers[k] = version;
        if (st.dirty[k] === mark) delete st.dirty[k];
        break;
      } catch (e) {
        if (!alive()) return changed;
        if (e.status === 400 || e.status === 413) { rejected[k] = mark; break; }
        if (e.status !== 409) throw e;
        const cur = e.body.current;
        if (!cur) { st.vers[k] = 0; continue; }
        if (same(cur.data, st.docs[k])) { st.vers[k] = cur.version; delete st.dirty[k]; break; }
        if (st.dirty[k] === 'seed') { take(st, cur); changed = true; break; }
        conflicts[k] = cur;
        break;
      }
    }
  }
  return changed;
}

// Người dùng chọn bản để giữ
export function resolve(st, conflicts, key, keepLocal) {
  const cur = conflicts[key];
  delete conflicts[key];
  if (keepLocal) st.vers[key] = cur.version; else take(st, cur);
}

// Lần đăng nhập đầu tiên trên máy này: 'server', 'local', hoặc 'ask' nếu cả hai bên đều có dữ liệu khác nhau
export function firstChoice(st, server) {
  const live = server.docs.filter(d => d.data);
  if (!live.length) return 'local';
  if (!st.docs.cfg?._s) return 'server';
  const eq = live.length === Object.keys(st.docs).length && live.every(d => same(d.data, st.docs[d.key]));
  return eq ? 'server' : 'ask';
}
export function adopt(st, server, choice, mark) {
  st.rev = server.rev; st.dirty = {}; st.vers = {};
  for (const d of server.docs) st.vers[d.key] = d.version;
  if (choice === 'server') { st.docs = {}; for (const d of server.docs) if (d.data) st.docs[d.key] = d.data; return; }
  if (!st.docs.cfg?._s) return; // dữ liệu mẫu, chưa ai sửa: chưa cần gửi
  const srv = Object.fromEntries(server.docs.map(d => [d.key, d.data]));
  for (const k of new Set([...Object.keys(st.docs), ...Object.keys(srv)])) if (!same(st.docs[k], srv[k])) st.dirty[k] = mark;
}
