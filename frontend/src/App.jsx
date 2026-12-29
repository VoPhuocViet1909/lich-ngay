import { useEffect, useSyncExternalStore } from 'react';
import { subscribe, getVersion, ui, tick, closeOld, canSave, getState, hideToast, undo } from './store.js';
import { goTab } from './actions.js';
import Head from './screens/Head.jsx';
import Day from './screens/Day.jsx';
import Work from './screens/Work.jsx';
import Habit from './screens/Habit.jsx';
import Customers from './screens/Customers.jsx';
import Dialog from './Dialog.jsx';
import { SyncNotes, syncText } from './Account.jsx';
import { startSync } from './sync.js';

const TABS = [['day', 'Hôm nay', Day], ['work', 'Công việc', Work], ['habit', 'Thói quen', Habit], ['cust', 'Khách hàng', Customers]];

export default function App() {
  useSyncExternalStore(subscribe, getVersion);
  // Cập nhật giờ mỗi 30 giây
  useEffect(() => { if (!getState().owner) closeOld(); startSync(); const t = setInterval(tick, 30000); return () => clearInterval(t); }, []);
  const Screen = TABS.find(([k]) => k === ui.tab)[2];
  return <>
    <div id="top"><div className="awn" /><div className="wrap" id="now"><Head /></div></div>
    <main className="wrap" id="main"><SyncNotes /><Screen /></main>
    <p className="wrap mut sm" id="foot" role="status">{canSave()
      ? getState().owner ? syncText() : 'Đã lưu trong trình duyệt này. Xuất file mỗi tuần để phòng mất.'
      : 'Trình duyệt này không cho lưu. Đóng trang là mất, hãy xuất file trước.'}</p>
    <nav aria-label="Màn hình">{TABS.map(([k, name]) =>
      <button key={k} aria-current={ui.tab === k ? 'page' : undefined} onClick={() => goTab(k)}>{name}</button>)}</nav>
    <Toast />
    <Dialog />
  </>;
}

function Toast() {
  const t = ui.toast;
  return <div id="toast" role="status" hidden={!t}>{t && <>
    <span>{t.msg}</span>
    {t.extra && <button onClick={() => { hideToast(); t.extra.run(); }}>{t.extra.label}</button>}
    {t.undo && <button onClick={undo}>Hoàn tác</button>}
  </>}</div>;
}
