// Ngày giờ hiện tại và cách viết chữ, số trên giao diện
import { dStr, dAdd, wd, hm } from './engine.js';

export const DN = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const DS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const WK = [1, 2, 3, 4, 5, 6, 0];
export const KIND = { focus: 'Tập trung', light: 'Nhẹ', move: 'Vận động' };
export const PRI = { 1: 'Ưu tiên cao', 2: 'Ưu tiên vừa', 3: 'Ưu tiên thấp' };

export const today = () => dStr(new Date());
export const nowM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

export const dName = d => d === today() ? 'Hôm nay' : d === dAdd(today(), 1) ? 'Ngày mai' : d === dAdd(today(), -1) ? 'Hôm qua' : DN[wd(d)];
export const dShort = d => { const [, m, x] = d.split('-'); return +x + '/' + +m; };
export const money = x => (+x || 0).toLocaleString('vi-VN') + 'đ';
export const dec = x => x.toFixed(1).replace('.', ',');
export const dayTxt = a => a.length === 7 ? 'hằng ngày' : a.length ? WK.filter(x => a.includes(x)).map(x => DS[x]).join(', ') : 'đang tắt';
export const atTxt = x => `${dName(x.d).toLowerCase()} ${dShort(x.d)}, ${x.b.k === 'mix' ? 'lúc vắng khách' : hm(x.b.s)}`;
export const tm = s => { const [a, b] = (s || '0:0').split(':').map(Number); return a * 60 + b; };
