import test from 'node:test';
import assert from 'node:assert';
import { ApiError, pull, push, resolve, firstChoice, adopt } from '../src/syncCore.js';

// Máy chủ giả, cùng quy tắc với DocStore.java
function server() {
  const docs = {}; let rev = 0;
  const write = (key, data, base) => {
    const old = docs[key];
    if ((old?.version || 0) !== base) {
      if (old && JSON.stringify(old.data) === JSON.stringify(data)) return { version: old.version };
      throw new ApiError(409, { current: old ? { key, ...old } : null });
    }
    if (key === 't_hong') throw new ApiError(400, {});
    docs[key] = { data, version: ++rev };
    return { version: rev };
  };
  return {
    docs, calls: 0,
    async changes(since) { const l = Object.entries(docs).filter(([, d]) => d.version > since).map(([key, d]) => structuredClone({ key, ...d })).sort((a, b) => a.version - b.version); return { rev: l.at(-1)?.version ?? since, docs: l }; },
    async put(k, d, b) { this.calls++; return write(k, structuredClone(d), b); },
    async del(k, b) { return write(k, null, b); },
  };
}
const device = () => ({ docs: { cfg: { _s: 1 } }, dirty: {}, vers: {}, rev: 0, con: {}, rej: {} });
const edit = (m, k, v) => { v ? m.docs[k] = v : delete m.docs[k]; m.dirty[k] = Math.random(); };
const sync = async (m, s) => { await pull(m, s, m.con); await push(m, s, m.con, m.rej); };

test('sửa và xóa ở máy A thì máy B thấy', async () => {
  const s = server(), a = device(), b = device();
  edit(a, 't_1', { n: 'x' }); await sync(a, s); await sync(b, s);
  assert.deepEqual(b.docs.t_1, { n: 'x' }); assert.deepEqual(a.dirty, {});
  edit(b, 't_1', null); await sync(b, s); await sync(a, s);
  assert.ok(!('t_1' in a.docs));
  edit(a, 't_1', { n: 'tạo lại' }); await sync(a, s); assert.deepEqual(s.docs.t_1.data, { n: 'tạo lại' });
});

test('hai máy cùng sửa một mục: hỏi, không tự ghi đè', async () => {
  for (const keep of [true, false]) {
    const s = server(), a = device(), b = device();
    edit(a, 't_1', { n: 'gốc' }); await sync(a, s); await sync(b, s);
    edit(a, 't_1', { n: 'A' }); edit(b, 't_1', { n: 'B' }); edit(b, 't_2', { n: 'khác' });
    await sync(a, s); await sync(b, s);
    assert.deepEqual(b.con.t_1.data, { n: 'A' }); assert.deepEqual(s.docs.t_1.data, { n: 'A' }); assert.deepEqual(b.docs.t_1, { n: 'B' });
    assert.ok(s.docs.t_2, 'mục khác vẫn được gửi');
    // máy A sửa thêm lần nữa trong lúc máy B chưa chọn
    edit(a, 't_1', { n: 'A2' }); await sync(a, s); await sync(b, s);
    resolve(b, b.con, 't_1', keep); await sync(b, s); await sync(a, s);
    assert.deepEqual(a.docs.t_1, { n: keep ? 'B' : 'A2' }); assert.deepEqual(b.docs, a.docs); assert.deepEqual(b.dirty, {});
  }
});

test('hai máy sửa giống nhau, hoặc gửi lại sau khi rớt mạng: không hỏi', async () => {
  const s = server(), a = device(), b = device();
  edit(a, 't_1', { n: 'x', min: 5 }); await sync(a, s);
  edit(b, 't_1', { min: 5, n: 'x' }); await sync(b, s);
  assert.deepEqual([b.con, b.dirty], [{}, {}]);
});

test('sửa tiếp trong lúc đang gửi: lần sửa sau không bị mất', async () => {
  const s = server(), a = device(), put = s.put;
  s.put = async function (...x) { const r = await put.apply(s, x); if (x[1].n === '1') edit(a, 't_1', { n: '2' }); return r; };
  edit(a, 't_1', { n: '1' }); await sync(a, s);
  assert.ok(a.dirty.t_1); await sync(a, s);
  assert.deepEqual(s.docs.t_1.data, { n: '2' }); assert.deepEqual([a.con, a.dirty], [{}, {}]);
});

test('mất mạng: thay đổi được giữ lại', async () => {
  const s = server(), a = device();
  edit(a, 't_1', { n: 'x' });
  await assert.rejects(push(a, { ...s, put: async () => { throw new TypeError('mất mạng'); } }, a.con, a.rej));
  assert.ok(a.dirty.t_1); await sync(a, s); assert.ok(s.docs.t_1);
});

test('mục bị từ chối không chặn mục khác và không gửi lại mãi', async () => {
  const s = server(), a = device();
  edit(a, 't_hong', { n: 'x' }); edit(a, 't_1', { n: 'y' });
  await sync(a, s); await sync(a, s);
  assert.ok(s.docs.t_1 && a.dirty.t_hong); assert.equal(s.calls, 2);
});

test('dữ liệu mẫu thua bản trên máy chủ', async () => {
  const s = server(), a = device(), b = device();
  edit(a, 't_1', { n: 'thật' }); await sync(a, s);
  b.docs.t_1 = { n: 'mẫu' }; b.dirty.t_1 = 'seed'; b.rev = 9; await sync(b, s);
  assert.deepEqual(b.docs.t_1, { n: 'thật' }); assert.deepEqual(b.con, {});
});

test('đăng nhập lần đầu', async () => {
  const s = server(), a = device();
  a.docs.t_1 = { n: 'A' };
  assert.equal(firstChoice(a, await s.changes(0)), 'local');
  adopt(a, await s.changes(0), 'local', 'moi'); await sync(a, s);
  assert.deepEqual(Object.keys(s.docs).sort(), ['cfg', 't_1']);

  const fresh = { ...device(), docs: { cfg: {}, t_mau: {} } };
  assert.equal(firstChoice(fresh, await s.changes(0)), 'server');
  adopt(fresh, await s.changes(0), 'server'); assert.deepEqual(fresh.docs, a.docs);

  const own = device(); own.docs.t_2 = { n: 'riêng' };
  assert.equal(firstChoice(own, await s.changes(0)), 'ask');
  adopt(own, await s.changes(0), 'local', 'moi'); await sync(own, s); await sync(a, s);
  assert.deepEqual(a.docs, own.docs); assert.ok(!('t_1' in a.docs));
});
