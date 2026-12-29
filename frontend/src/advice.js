// Lời khuyên theo luật viết sẵn. Hàm thuần: trả về { list: [{ t, b?: { label, peak | half } }], stats }
import { CFG, ALL, custStats, ofType, hm, dur, dAdd, wd, up, sold, habitOn } from './engine.js';
import { DN, dec } from './format.js';

export function advice(docs, t0, now) {
  const c = { ...CFG, ...docs.cfg }, day = d => docs['d_' + d] || {}, stats = custStats(docs, t0, now), N = stats.days.length, list = [];
  if (N < 7) list.push({ t: `Chưa đủ dữ liệu để khuyên giờ bán. Cần 7 ngày có ghi khách, hiện có ${N}.` });
  else {
    const hs = Object.entries(stats.H).filter(([, v]) => v.d >= 3).map(([h, v]) => ({ h: +h, r: v.n / v.d }));
    const top = [...hs].sort((a, b) => b.r - a.r)[0];
    if (top) {
      // Nới khung giờ đông ra hai bên khi còn ít nhất 60% lượng khách của giờ cao điểm
      let a = top.h, b = top.h;
      const rate = h => hs.find(x => x.h === h)?.r || 0;
      while (rate(a - 1) >= top.r * .6) a--;
      while (rate(b + 1) >= top.r * .6) b++;
      const s = a * 60, e = b * 60 + 60, diff = c.sellOn && (Math.abs(s - c.sf) >= 60 || Math.abs(e - c.st) >= 60);
      list.push({
        t: `Đông nhất từ ${hm(s)} đến ${hm(e)}, cao điểm lúc ${top.h}–${top.h + 1} giờ với trung bình ${dec(top.r)} khách. ${diff ? `Lịch đang để giờ đông là ${hm(c.sf)}–${hm(c.st)}.` : 'Lịch đang giữ đúng khung này.'}`,
        b: diff ? { label: `Đổi giờ đông thành ${hm(s)}–${hm(e)}`, peak: [s, e] } : undefined,
      });
      let q = null;
      for (let h = 13; h <= 19; h++) {
        const x = [h, h + 1, h + 2].map(k => hs.find(z => z.h === k));
        if (x.every(Boolean)) { const r = x.reduce((m, z) => m + z.r, 0); if (!q || r < q.r) q = { h, r }; }
      }
      if (q) list.push({ t: `${q.h}:00–${q.h + 3}:00 vắng khách nhất buổi chiều tối (trung bình ${dec(q.r / 3)} khách mỗi giờ). Hợp để hẹn giáo viên hoặc làm việc cần tập trung.` });
    }
    const byDay = ALL.map(w => { const n = stats.days.filter(d => wd(d.date) === w); return { w, k: n.length, r: n.reduce((a, d) => a + d.cust.length, 0) / (n.length || 1) }; });
    const enough = byDay.filter(x => x.k >= 3).sort((a, b) => a.r - b.r);
    if (byDay.every(x => x.k >= 3 || !c.sellDays.includes(x.w)) && enough.length > 1) {
      const lo = enough[0], hi = enough.at(-1);
      list.push({ t: `${DN[lo.w]} vắng nhất (${dec(lo.r)} khách/ngày), ${DN[hi.w]} đông nhất (${dec(hi.r)}). Nên dồn việc riêng vào ${DN[lo.w]}.` });
    } else list.push({ t: 'So các thứ trong tuần cần ít nhất 3 tuần có ghi khách.' });
  }
  const w = [1, 2, 3, 4, 5, 6, 7].map(i => sold(day(dAdd(t0, -i)))).filter(Boolean);
  if (w.length >= 3) {
    const a = w.reduce((x, y) => x + y) / w.length;
    list.push({ t: `${w.length} ngày bán gần đây, bạn bán trung bình ${dur(a)} mỗi ngày, ${Math.abs(a - c.goal) < 30 ? 'sát' : a < c.goal ? 'thấp hơn' : 'cao hơn'} mức đặt ra là ${dur(c.goal)}.` });
  }
  for (const t of ofType(docs, 't_')) {
    const ds = Array.from({ length: 14 }, (_, i) => dAdd(t0, -1 - i)).filter(d => day(d).blocks && t.days.includes(wd(d)));
    if (ds.length < 7 || t.min < 30) continue;
    const k = ds.filter(d => habitOn(docs, t, d)).length;
    if (k / ds.length < .5) {
      const m = Math.max(15, up(t.min / 2));
      list.push({ t: `“${t.n}” chỉ làm được ${k} trong ${ds.length} ngày gần đây. Thử rút còn ${dur(m)} để dễ giữ đều hơn.`, b: { label: `Rút còn ${dur(m)}`, half: [t.id, m] } });
    }
  }
  return { list, stats };
}
