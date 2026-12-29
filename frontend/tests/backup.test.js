import test from 'node:test';
import assert from 'node:assert';
import { CFG, START } from '../src/engine.js';
import { readBackup, writeBackup } from '../src/backup.js';

const docs = { cfg: { ...CFG, _s: 1 }, ...START, a_1: { n: 'GV', date: '2026-12-29', at: 840, min: 60 }, 'd_2026-12-29': { blocks: [], un: [], cust: [{ t: 600, amt: 5 }] } };

test('xuất rồi nhập: dữ liệu giữ nguyên', () => assert.deepEqual(readBackup(writeBackup(docs)), docs));

test('nhập file lạ thì báo lỗi', () => {
  for (const x of ['', '{}', 'null', '{"app":"khac","docs":{"cfg":{}}}', '{"app":"lich-ngay-v1","docs":{}}']) assert.throws(() => readBackup(x));
});

test('mục hỏng thì từ chối cả file, khóa lạ thì bỏ qua', () => {
  assert.throws(() => readBackup(writeBackup({ ...docs, t_x: { n: 'thiếu ngày', min: 5 } })));
  assert.throws(() => readBackup(writeBackup({ ...docs, 'd_2026-12-28': { blocks: 'x' } })));
  assert.deepEqual(readBackup(writeBackup({ ...docs, la: { a: 1 } })), docs);
});
