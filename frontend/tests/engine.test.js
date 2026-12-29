import test from 'node:test';
import assert from 'node:assert';
import{CFG,START,plan,keep,chop,dropRest,streak}from'../src/engine.js';
const D='2026-12-29',docs={cfg:CFG,...START};
const at=(p,id)=>p.blocks.filter(b=>b.id===id).map(b=>[b.s,b.e]);
const noOverlap=p=>{const o=p.blocks.filter(b=>b.k!=='mix').sort((a,b)=>a.s-b.s);for(let i=1;i<o.length;i++)assert.ok(o[i].s>=o[i-1].e,`${o[i-1].n} đè lên ${o[i].n}`)};

test('ngày thường: xếp đủ việc, không trùng giờ',()=>{const p=plan(D,docs);noOverlap(p);assert.deepEqual(p.un,[]);
  assert.deepEqual(at(p,'t_doan'),[[420,510],[810,900]]);assert.deepEqual(at(p,'peak540'),[[540,750]])});

test('gặp giáo viên buổi chiều: bỏ tự học tiếng Anh, vẫn đủ đồ án',()=>{const p=plan(D,{...docs,a_1:{n:'GV',date:D,at:840,min:210,travel:30,cover:'t_anh'}});noOverlap(p);
  assert.equal(at(p,'t_anh').length,0);assert.equal(at(p,'t_doan').reduce((a,[s,e])=>a+e-s,0),180)});

test('hẹn trùng giờ đông khách thì cảnh báo',()=>{const p=plan(D,{...docs,a_1:{n:'GV',date:D,at:600,min:60,travel:0,cover:''}});assert.equal(p.warn.length,1)});

test('có khách giữa chừng: phần còn lại dời về sau',()=>{let b=chop(plan(D,docs).blocks.map(x=>({...x})),840);b.push({k:'sell',id:'live',n:'Tiếp khách',s:840,e:880,done:true,live:true});
  const p=plan(D,docs,880,keep(b,880));noOverlap(p);assert.equal(at(p,'t_doan').reduce((a,[s,e])=>a+e-s,0),180)});

test('chuỗi ngày: hôm nay chưa làm thì chưa đứt',()=>{const d={...docs};for(const x of['2026-12-27','2026-12-28'])d['d_'+x]={blocks:[{k:'task',id:'t_sach',s:1200,e:1230,done:true}]};
  assert.equal(streak(d,{id:'t_sach',...START.t_sach},D),2)});

const long={...docs,t_doan:{...START.t_doan,min:600}},mins=(p,id)=>at(p,id).reduce((a,[s,e])=>a+e-s,0);
test('dời phần thiếu của việc xếp được một phần: xếp lại vẫn giữ phần còn lại',()=>{const p=plan(D,long),u=p.un.find(x=>x.id==='t_doan'),had=mins(p,'t_doan');assert.ok(had>0&&u.min>0);
  const day=dropRest({blocks:p.blocks,un:p.un},'t_doan');assert.ok(!day.un.some(x=>x.id==='t_doan'));assert.ok(!(day.skip||[]).includes('t_doan'));
  const q=plan(D,{...long,['d_'+D]:day},405,keep(p.blocks,405)),left=q.un.find(x=>x.id==='t_doan')?.min||0;noOverlap(q);assert.ok(mins(q,'t_doan')>0);assert.equal(mins(q,'t_doan')+left,had)});

test('bỏ việc chưa xếp được phần nào: xếp lại không hiện lại',()=>{const p=plan(D,long);assert.equal(at(p,'t_anh').length,0);
  const day=dropRest({blocks:p.blocks,un:p.un},'t_anh'),q=plan(D,{...long,['d_'+D]:day},405,keep(p.blocks,405));
  assert.equal(at(q,'t_anh').length,0);assert.ok(!q.un.some(x=>x.id==='t_anh'))});
