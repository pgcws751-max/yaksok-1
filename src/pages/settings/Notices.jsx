import { useEffect, useState } from 'react';
import { NoticeCard } from '../../components/NoticeSheet.jsx';
import { SubHeader } from '../../components/ui.jsx';
import * as api from '../../lib/api.js';
import { openNoticeLink } from '../../lib/notices.js';

// 지금 진행 중인 공지 모아 보기 (설정 → 공지사항)
export default function Notices() {
  const [state, setState] = useState({ loading: true, list: [], error: '' });
  useEffect(() => {
    api.listNotices().then(
      (list) => setState({ loading: false, list: list || [], error: '' }),
      (e) => setState({ loading: false, list: [], error: e.userMessage || '불러오지 못했어요' }),
    );
  }, []);
  return (
    <main className="screen">
      <SubHeader title="공지사항" back="/settings" />
      {state.loading && <p className="empty">불러오는 중…</p>}
      {state.error && <p className="empty">{state.error}</p>}
      {!state.loading && !state.error && !state.list.length && <p className="empty">지금은 공지사항이 없어요</p>}
      <div className="notice-list">
        {state.list.map((n) => (
          <div key={n.id} className="card notice-list-item">
            <NoticeCard n={n} onLink={openNoticeLink} />
          </div>
        ))}
      </div>
    </main>
  );
}
