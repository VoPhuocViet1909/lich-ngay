// ---------- Bộ xếp lịch: không đụng tới giao diện ----------
const CFG={wake:360,sleep:1380,bf:60,lunch:750,lunchD:60,dinner:1110,dinnerD:60,sellOn:true,sf:540,st:750,prep:30,goal:270,sellDays:[0,1,2,3,4,5,6],busy:[]};
const ALL=[0,1,2,3,4,5,6];
const START={
 t_doan:{n:'Đồ án',min:180,pri:1,kind:'focus',days:ALL},
 t_anh:{n:'Tiếng Anh',min:60,pri:2,kind:'light',days:ALL},
 t_the:{n:'Tập thể dục',min:45,pri:2,kind:'move',days:ALL},
 t_nha:{n:'Việc nhà',min:30,pri:3,kind:'light',days:ALL,mix:true},
 t_sach:{n:'Đọc sách',min:30,pri:3,kind:'light',days:ALL}};
const dParse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const dStr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dAdd=(s,n)=>{const d=dParse(s);d.setDate(d.getDate()+n);return dStr(d)};
const wd=s=>dParse(s).getDay();
const ofType=(docs,p)=>Object.entries(docs).filter(([k])=>k.startsWith(p)).map(([k,v])=>({id:k,...v}));
const isTask=b=>b.k==='task';
const SLOT=5,up=(x,n=SLOT)=>Math.ceil(x/n)*n;

function cut(seg,occ){let r=[seg];for(const o of occ)r=r.flatMap(([s,e])=>o.e<=s||o.s>=e?[[s,e]]:[[s,o.s],[o.e,e]].filter(x=>x[1]-x[0]>0));return r}

// from = null: xếp cả ngày. from = phút: giữ kept, chỉ xếp phần còn lại.
function plan(date,docs,from=null,kept=[]){
  const c={...CFG,...docs.cfg},D=docs['d_'+date]||{},w=wd(date),lo=from==null?c.wake:Math.max(up(from),c.wake),warn=[];
  const got=id=>kept.filter(b=>b.id===id).reduce((a,b)=>a+(b.full?9999:b.k==='mix'?b.min:b.e-b.s),0);
  const base=kept.filter(b=>b.k!=='mix').map(b=>({...b})),out=kept.filter(b=>b.k==='mix').map(b=>({...b}));
  const fix=b=>{if(b.e>b.s&&!got(b.id)&&(from==null||b.e>from))base.push(b)};
  const seek=(occ,len,cost,gap,hi,min=lo)=>{let best=null,bc=1e9;for(let s=up(min);s+len<=hi;s+=SLOT){const g=o=>gap&&isTask(o)?gap:0;if(occ.some(o=>o.s-g(o)<s+len&&o.e+g(o)>s))continue;const k=cost(s);if(k<bc){bc=k;best=s}}return best};
  const near=p=>s=>Math.abs(s-p);
  // 1. Lịch hẹn và giờ bận
  const appts=ofType(docs,'a_').filter(a=>a.date===date);
  for(const a of appts){const tr=a.travel||0;
    fix({k:'travel',id:a.id+'g',n:'Di chuyển',s:a.at-tr,e:a.at});fix({k:'appt',id:a.id,n:a.n,s:a.at,e:a.at+a.min,cov:a.cover||''});fix({k:'travel',id:a.id+'v',n:'Về nhà',s:a.at+a.min,e:a.at+a.min+tr});
    if(c.sellOn&&c.sellDays.includes(w)){const l=Math.min(a.at+a.min+tr,c.st)-Math.max(a.at-tr,c.sf);if(l>0)warn.push(`“${a.n}” trùng ${dur(l)} giờ đông khách. Nếu được, hẹn sau ${hm(c.st)}.`)}}
  for(const b of c.busy)if(b.days.includes(w))for(const[s,e]of cut([b.s,b.e],base.filter(o=>o.k==='appt'||o.k==='travel')))fix({k:'busy',id:b.id+(s===b.s?'':s),n:b.n,s,e});
  // 2. Bữa ăn, dời sang chỗ trống gần nhất nếu vướng
  for(const[id,n,at,len]of[['bf','Dậy, ăn sáng',c.wake,c.bf],['lunch','Ăn trưa, nghỉ',c.lunch,c.lunchD],['dinner','Ăn tối',c.dinner,c.dinnerD]]){
    const g=got(id),r=len-g;if(r<10||(from!=null&&!g&&at+len<=from))continue;
    for(const l of[r,Math.min(r,30),Math.min(r,20)]){const s=seek(base,l,near(at),0,c.sleep);if(s!=null){base.push({k:'meal',id,n,s,e:s+l});break}}}
  // 3. Giờ đông khách
  const sells=c.sellOn&&c.sellDays.includes(w);
  if(sells){if(c.st>lo)for(const[s,e]of cut([Math.max(c.sf,lo),c.st],base))if(e-s>=15)base.push({k:'sell',id:'peak'+s,n:'Bán hàng giờ đông',s,e});
    if(c.prep&&!got('prep')&&c.sf-c.prep>=lo&&!base.some(o=>o.s<c.sf&&o.e>c.sf-c.prep))base.push({k:'prep',id:'prep',n:'Chuẩn bị hàng',s:c.sf-c.prep,e:c.sf});
    const need=c.goal-base.filter(b=>b.k==='sell').reduce((a,b)=>a+b.e-b.s,0);
    if(need>=30)for(const l of[Math.min(need,90),30]){const s=seek(base,l,near(960),0,c.sleep-60,Math.max(lo,c.sf));if(s!=null){base.push({k:'sell',id:'more'+s,n:'Bán hàng, khách lẻ',s,e:s+l});break}}}
  // 4. Các việc
  const cov=appts.map(a=>a.cover).filter(Boolean),skip=D.skip||[],less=D.less||{};
  let todo=[...ofType(docs,'t_').filter(t=>t.days.includes(w)&&!cov.includes(t.id)),...(D.extra||[])].filter(t=>!skip.includes(t.id)).map(t=>({...t,rem:t.min-got(t.id)-(less[t.id]||0)})).filter(t=>t.rem>=5);
  todo=todo.filter(t=>{const s=t.mix&&base.filter(b=>b.k==='sell'&&!b.part&&!b.live&&b.e>lo+t.rem-1).sort((a,b)=>a.s-b.s)[0];if(!s)return true;out.push({k:'mix',id:t.id,n:t.n,s:s.s,e:s.s,min:t.rem});return false});
  const kr={soon:0,focus:1,move:2,light:3};todo.sort((a,b)=>a.pri-b.pri||kr[a.kind]-kr[b.kind]||b.rem-a.rem);
  const cost={soon:s=>s,focus:s=>s<1020?s:s+600,move:near(1035),light:near(1170)};
  const tryIt=(bufs,hi,loose)=>{const occ=base.map(b=>b),un=[];
    for(const[len,at]of bufs){const s=seek(occ,len,near(at),0,hi);if(s!=null&&Math.abs(s-at)<=150)occ.push({k:'buf',id:'buf'+at,n:len>=60?'Dự phòng việc đột xuất':'Dự phòng, làm bù việc dở',s,e:s+len})}
    for(const t of todo){const n=Math.ceil(t.rem/90);let left=t.rem,part=0;const mine=[];
      const put=(l,x={})=>{const s=seek(occ,l,cost[t.kind],15,hi);if(s==null)return false;const b={k:'task',id:t.id,n:t.n,s,e:s+l,...x};occ.push(b);mine.push(b);left-=l;return true};
      for(let i=0;i<n;i++){const l=i===n-1?left:Math.min(left,up(t.rem/n));if(l>0&&!put(l))break}
      if(left>0){if(!loose)return null;
        if(t.pri>1&&t.rem<=60&&t.rem>15&&!mine.length&&put(15,{full:true,cut:true}))continue;
        for(const l of[60,45,30])while(left>=l&&put(l));if(left>0&&left<30&&put(left));
        if(left>0&&!mine.length&&t.kind!=='soon'&&put(Math.min(15,left),{full:true,cut:true}))left=0;
        if(left>=5)un.push({id:t.id,n:t.n,min:left})}}
    return{occ,un}};
  const B1=[60,900],B2=[30,1275],end=c.sleep;
  const r=tryIt([B1,B2],end-60)||tryIt([B2],end-60)||tryIt([],end-30)||tryIt([],end-30,true);
  const blocks=[...r.occ,...out].sort((a,b)=>a.s-b.s||(a.k==='mix')-(b.k==='mix'));
  const tot={};for(const b of blocks)if(isTask(b))(tot[b.id]??=[]).push(b);
  for(const l of Object.values(tot))l.forEach((b,i)=>{if(l.length>1)b.p=(i+1)+'/'+l.length;else delete b.p});
  return{blocks,un:r.un,warn}}

// Bỏ phần không đủ giờ của một việc trong ngày. D phải có blocks và un.
// Đã xếp được một phần: chỉ trừ số phút thiếu (less), để lần xếp lại sau vẫn giữ phần kia. Chưa xếp được gì: bỏ cả việc (skip).
function dropRest(D,id){const u=(D.un||[]).find(x=>x.id===id);
  if(u&&D.blocks.some(b=>b.id===id))D.less={...D.less,[id]:(D.less?.[id]||0)+u.min};else D.skip=[...(D.skip||[]),id];
  D.un=(D.un||[]).filter(x=>x.id!==id);return D}

// Phần của lịch cũ được giữ lại khi xếp lại từ "now"
function keep(blocks,now){return blocks.filter(b=>b.done||(b.pin&&b.e>now)||(!['task','mix','buf'].includes(b.k)&&b.s<now))}
// Cắt việc đang làm dở tại "now"
function chop(blocks,now){return blocks.flatMap(b=>{if(b.done||b.k==='mix'||b.k==='appt'||b.k==='travel'||b.s>now||b.e<=now)return[b];return now-b.s<5?[]:[{...b,e:now,done:true,part:true,full:false}]})}

const hm=m=>{m=Math.round(m);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const dur=m=>{m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?h+' tiếng'+(r?' '+r+' phút':''):r+' phút'};

// ---------- Thống kê ----------
const sold=(d,lim=9999)=>(d?.blocks||[]).filter(b=>b.k==='sell'&&b.done).reduce((a,b)=>a+Math.max(0,Math.min(b.e,lim)-b.s),0);
function habitOn(docs,t,date){const D=docs['d_'+date],bs=D?.blocks||[];const mine=bs.filter(b=>b.id===t.id&&b.k!=='appt');
  if(bs.some(b=>b.done&&b.cov===t.id))return 2;const dn=mine.filter(b=>b.done);if(!dn.length)return 0;return mine.every(b=>b.done&&!b.part&&!b.cut)?2:1}
function streak(docs,t,today){let n=0,d=today,miss=0;for(let i=0;i<1000;i++,d=dAdd(d,-1)){if(!t.days.includes(wd(d)))  {if(!t.days.length)break;continue}if(habitOn(docs,t,d))n++;else if(d!==today)break}return n}
function custStats(docs,today,nowM){const c={...CFG,...docs.cfg},days=ofType(docs,'d_').map(d=>({...d,date:d.id.slice(2)})).filter(d=>d.date<=today&&(d.cust||[]).length);
  const H={},W={};for(const d of days){const away=(d.blocks||[]).filter(b=>['appt','travel','busy'].includes(b.k)),w=wd(d.date);
    for(let h=Math.floor(c.wake/60);h<Math.ceil(c.sleep/60);h++){if(d.date===today&&(h+1)*60>nowM)continue;
      const n=d.cust.filter(x=>Math.floor(x.t/60)===h).length;const free=cut([h*60,h*60+60],away).reduce((a,[s,e])=>a+e-s,0);if(free<30&&!n)continue;
      const add=o=>{o.d=(o.d||0)+1;o.n=(o.n||0)+n};add(H[h]??={});add((W[w]??={})[h]??={})}}
  return{days,H,W}}

// Cho phép chạy kiểm thử bằng Node; trình duyệt bỏ qua dòng này
if(typeof module!=='undefined')module.exports={CFG,START,plan,keep,chop,dropRest,hm,dur,dAdd,habitOn,streak,custStats};
