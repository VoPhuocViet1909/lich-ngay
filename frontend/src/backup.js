// Đọc file sao lưu. Trả về các mục dùng được, hoặc báo lỗi nếu file không phải của app.
export const LS = 'lich-ngay-v1';

const num = Number.isFinite, arr = Array.isArray, str = x => typeof x === 'string';
const okDoc = {
  c: v => (v.busy === undefined || arr(v.busy)) && (v.sellDays === undefined || arr(v.sellDays)),
  t: v => str(v.n) && num(v.min) && arr(v.days),
  a: v => str(v.n) && /^\d{4}-\d\d-\d\d$/.test(v.date) && num(v.at) && num(v.min),
  d: v => ['blocks', 'un', 'cust', 'extra', 'skip'].every(k => v[k] === undefined || arr(v[k])),
};

export function readBackup(text) {
  const j = JSON.parse(text);
  if (j?.app !== LS || !j.docs?.cfg) throw new Error('Không phải bản sao lưu của app');
  const docs = {};
  for (const [k, v] of Object.entries(j.docs)) {
    if (!/^(cfg|[tad]_[\w-]+)$/.test(k) || !v || typeof v !== 'object') continue;
    if (!okDoc[k[0]](v)) throw new Error('Mục bị hỏng: ' + k);
    docs[k] = v;
  }
  return docs;
}

export const writeBackup = docs => JSON.stringify({ app: LS, docs }, null, 1);
