import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';
import * as api from '../lib/api.js';
import { closeNotices, hideNoticesToday, linkLabel, openNoticeLink, shouldShowNotices } from '../lib/notices.js';

// 공지 한 장 (앱 하단 창 · 공지 목록 · 관리자 미리보기에서 같이 써요)
export function NoticeCard({ n, onLink }) {
  return (
    <article className="notice-card">
      {n.image_url && <img className="notice-img" src={n.image_url} alt="" loading="lazy" draggable="false" />}
      <div className="notice-txt">
        <b>{n.title || '제목'}</b>
        {n.body && <p>{n.body}</p>}
      </div>
      {n.link_type !== 'none' && n.link_url && (
        <button type="button" className="notice-link" onClick={() => onLink?.(n)}>
          {linkLabel(n)}
          <Icon name={n.link_type === 'external' ? 'send' : 'chevron'} size={16} strokeWidth={2.4} />
        </button>
      )}
    </article>
  );
}

// 여러 장을 옆으로 넘겨 보기 (스크롤 스냅 + 점 + 화살표)
export function NoticeCarousel({ list, onLink }) {
  const ref = useRef(null);
  const [idx, setIdx] = useState(0);
  const onScroll = () => {
    const el = ref.current;
    if (el) setIdx(Math.round(el.scrollLeft / el.clientWidth));
  };
  const go = (i) => {
    const el = ref.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };
  return (
    <div className="notice-carousel">
      <div className="notice-track" ref={ref} onScroll={onScroll} role="region" aria-roledescription="carousel" aria-label="공지사항">
        {list.map((n, i) => (
          <div className="notice-slide" key={n.id} aria-roledescription="slide" aria-label={`${i + 1} / ${list.length}`}>
            <NoticeCard n={n} onLink={onLink} />
          </div>
        ))}
      </div>
      {list.length > 1 && (
        <div className="notice-nav">
          <button type="button" className="notice-arrow" aria-label="이전 공지" disabled={idx === 0} onClick={() => go(idx - 1)}>
            <Icon name="back" size={16} strokeWidth={2.6} />
          </button>
          <div className="notice-dots" aria-hidden="true">
            {list.map((n, i) => (
              <span key={n.id} className={i === idx ? 'on' : ''} />
            ))}
          </div>
          <span className="notice-count">
            {idx + 1} / {list.length}
          </span>
          <button type="button" className="notice-arrow" aria-label="다음 공지" disabled={idx >= list.length - 1} onClick={() => go(idx + 1)}>
            <Icon name="chevron" size={16} strokeWidth={2.6} />
          </button>
        </div>
      )}
    </div>
  );
}

// 홈 화면 하단 고정 공지 창
export default function NoticeSheet() {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!shouldShowNotices()) return;
    let alive = true;
    api.listNotices().then(
      (rows) => {
        if (alive && rows?.length) {
          setList(rows);
          setOpen(true);
        }
      },
      () => {},
    );
    return () => {
      alive = false;
    };
  }, []);

  if (!open) return null;
  const close = () => {
    closeNotices();
    setOpen(false);
  };
  const hideToday = () => {
    hideNoticesToday();
    setOpen(false);
  };
  const onLink = (n) => {
    if (openNoticeLink(n) && n.link_type === 'internal') close();
  };

  return (
    <div className="notice-layer" role="dialog" aria-modal="true" aria-label="공지사항">
      <div className="notice-dim" onClick={close} />
      <section className="notice-sheet">
        <div className="notice-head">
          <span className="notice-badge">공지</span>
          <span>알려 드려요</span>
        </div>
        <NoticeCarousel list={list} onLink={onLink} />
        <div className="notice-foot">
          <button type="button" onClick={hideToday}>
            오늘 하루 보지 않음
          </button>
          <button type="button" className="strong" onClick={close}>
            닫기
          </button>
        </div>
      </section>
    </div>
  );
}
