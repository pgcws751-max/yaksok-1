import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { dialog } from '../../components/Dialog.jsx';
import { NoticeCarousel } from '../../components/NoticeSheet.jsx';
import * as api from '../../lib/api.js';
import { INTERNAL_PAGES, isLive, linkLabel } from '../../lib/notices.js';
import { navigate } from '../../router.js';

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);
const fmt = (iso) => (iso ? toLocalInput(iso).replace('T', ' ') : '');

function status(n) {
  if (!n.active) return { cls: 'off', text: '숨김' };
  const now = Date.now();
  if (n.starts_at && Date.parse(n.starts_at) > now) return { cls: 'wait', text: '예약' };
  if (n.ends_at && Date.parse(n.ends_at) <= now) return { cls: 'end', text: '종료' };
  return { cls: 'live', text: '노출 중' };
}
const linkText = (n) => {
  if (n.link_type === 'internal') return `앱: ${INTERNAL_PAGES.find((p) => p.path === n.link_url)?.label || n.link_url}`;
  if (n.link_type === 'external') return `외부: ${n.link_url.replace(/^https?:\/\//, '').slice(0, 28)}`;
  return '-';
};

// ───── 목록 ─────
export function NoticeList() {
  const [st, setSt] = useState({ loading: true, rows: [], error: '' });
  const load = () =>
    api.adminNotices().then(
      (rows) => setSt({ loading: false, rows, error: '' }),
      (e) => setSt({ loading: false, rows: [], error: e.userMessage }),
    );
  useEffect(() => {
    load();
  }, []);
  const live = st.rows.filter((n) => isLive(n));

  return (
    <>
      <div className="adm-toolbar">
        <span className="muted" style={{ flex: 1 }}>
          지금 앱에 보이는 공지 {live.length}건 · 전체 {st.rows.length}건 · 순서 숫자가 작을수록 먼저 보여요
        </span>
        <button type="button" className="adm-btn-primary" onClick={() => navigate('/admin/notices/new')}>
          <Icon name="plus" size={18} />새 공지
        </button>
      </div>
      {st.loading && <p className="adm-empty">불러오는 중…</p>}
      {st.error && <p className="adm-empty">{st.error}</p>}
      {!st.loading && !st.error && (
        <div className="card adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>상태</th>
                <th className="num">순서</th>
                <th>이미지</th>
                <th>제목</th>
                <th>링크</th>
                <th>노출 기간</th>
              </tr>
            </thead>
            <tbody>
              {st.rows.map((n) => {
                const s = status(n);
                return (
                  <tr key={n.id} tabIndex={0} onClick={() => navigate(`/admin/notices/${n.id}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/admin/notices/${n.id}`)}>
                    <td>
                      <span className={`adm-status ${s.cls}`}>{s.text}</span>
                    </td>
                    <td className="num">{n.sort_order}</td>
                    <td>{n.image_url ? <img className="adm-thumb" src={n.image_url} alt="" /> : <span className="muted">-</span>}</td>
                    <td style={{ whiteSpace: 'normal', minWidth: 220 }}>
                      <b>{n.title}</b>
                    </td>
                    <td>{linkText(n)}</td>
                    <td>
                      {n.starts_at || n.ends_at ? `${fmt(n.starts_at) || '즉시'} ~ ${fmt(n.ends_at) || '계속'}` : <span className="muted">항상</span>}
                    </td>
                  </tr>
                );
              })}
              {!st.rows.length && (
                <tr className="static">
                  <td colSpan={6} className="adm-empty">
                    아직 공지가 없어요. ‘새 공지’를 눌러 만들어 보세요.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ───── 만들기 · 고치기 ─────
const EMPTY = { title: '', body: '', image_url: '', link_type: 'none', link_url: '', link_label: '', starts_at: '', ends_at: '', active: true, sort_order: 0 };

export function NoticeEdit({ id, toast }) {
  const isNew = !id;
  const [f, setF] = useState(isNew ? EMPTY : null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);
  const set = (patch) => {
    setF((x) => ({ ...x, ...patch }));
    setError('');
  };

  useEffect(() => {
    if (isNew) return;
    api.adminNotice(id).then(
      (n) =>
        setF({
          ...n,
          image_url: n.image_url || '',
          link_url: n.link_url || '',
          link_label: n.link_label || '',
          starts_at: toLocalInput(n.starts_at),
          ends_at: toLocalInput(n.ends_at),
        }),
      (e) => setError(e.userMessage),
    );
  }, [id]);

  if (!f) return <p className="adm-empty">{error || '불러오는 중…'}</p>;

  const pickInternal = INTERNAL_PAGES.some((p) => p.path === f.link_url) ? f.link_url : '__custom';

  const validate = () => {
    if (!f.title.trim()) return '제목을 적어 주세요';
    if (f.title.trim().length > 80) return '제목은 80자 이하로 적어 주세요';
    if (f.body.length > 1000) return '내용은 1000자 이하로 적어 주세요';
    if (f.image_url && !/^https:\/\//.test(f.image_url)) return '이미지 주소는 https:// 로 시작해야 해요';
    if (f.link_type === 'internal' && !/^\/[A-Za-z0-9/_-]*$/.test(f.link_url)) return '앱 화면 주소는 / 로 시작해야 해요 (예: /meds)';
    if (f.link_type === 'external' && !/^https?:\/\/[^\s]+\.[^\s]+/.test(f.link_url)) return '외부 링크는 https:// 로 시작하는 주소를 넣어 주세요';
    if (f.starts_at && f.ends_at && f.starts_at >= f.ends_at) return '끝나는 시각은 시작 시각보다 뒤여야 해요';
    return '';
  };

  const save = async () => {
    const msg = validate();
    if (msg) return setError(msg);
    setBusy(true);
    setError('');
    try {
      await api.saveNotice({ ...f, id: isNew ? undefined : id, starts_at: fromLocalInput(f.starts_at), ends_at: fromLocalInput(f.ends_at) });
      toast(isNew ? '공지를 등록했어요' : '공지를 저장했어요');
      navigate('/admin/notices', { replace: true });
    } catch (e) {
      setError(e.userMessage || '저장하지 못했어요');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!(await dialog.confirm({ title: '이 공지를 지울까요?', message: f.title, confirmText: '지우기', danger: true }))) return;
    try {
      await api.deleteNotice(id);
      toast('공지를 지웠어요');
      navigate('/admin/notices', { replace: true });
    } catch (e) {
      setError(e.userMessage);
    }
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      set({ image_url: await api.uploadNoticeImage(file) });
    } catch (err) {
      setError(err.userMessage || '이미지를 올리지 못했어요');
    } finally {
      setUploading(false);
    }
  };

  const preview = { ...f, id: 'preview', link_url: f.link_url.trim() };

  return (
    <div className="adm-notice-grid">
      <form className="card adm-form" onSubmit={(e) => (e.preventDefault(), save())} noValidate>
        <label className="f">
          <span style={{ display: 'flex' }}>
            제목 <span className="count">{f.title.length}/80</span>
          </span>
          <input type="text" name="title" value={f.title} maxLength={80} placeholder="예: 12월 정기 점검 안내" onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="f">
          <span style={{ display: 'flex' }}>
            내용 <span className="count">{f.body.length}/1000</span>
          </span>
          <textarea name="body" value={f.body} maxLength={1000} placeholder="어르신도 알기 쉽게 짧게 적어 주세요" onChange={(e) => set({ body: e.target.value })} />
        </label>

        <div className="f" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="label-like" style={{ fontSize: '0.875rem' }}>이미지 (선택)</span>
          <div className="adm-img-box">
            {f.image_url && <img src={f.image_url} alt="공지 이미지 미리보기" />}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={upload} />
            <button type="button" className="btn-soft" style={{ height: 40, padding: '0 14px' }} disabled={uploading} onClick={() => fileRef.current?.click()}>
              {uploading ? '올리는 중…' : f.image_url ? '다른 이미지로 바꾸기' : '이미지 올리기'}
            </button>
            {f.image_url && (
              <button type="button" className="btn-text danger" onClick={() => set({ image_url: '' })}>
                이미지 빼기
              </button>
            )}
          </div>
          <input type="url" name="image_url" value={f.image_url} placeholder="또는 이미지 주소 붙여넣기 (https://...)" onChange={(e) => set({ image_url: e.target.value.trim() })} />
          <span className="hint">JPG·PNG·WEBP·GIF, 3MB 이하. 가로로 긴 이미지(약 3:2)가 잘 어울려요.</span>
        </div>

        <div className="f" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="label-like" style={{ fontSize: '0.875rem' }}>링크</span>
          <div className="adm-seg" role="group" aria-label="링크 종류">
            {[
              ['none', '없음'],
              ['internal', '앱 안 화면으로 이동'],
              ['external', '외부 브라우저로 열기'],
            ].map(([v, t]) => (
              <button key={v} type="button" aria-pressed={f.link_type === v} onClick={() => set({ link_type: v, link_url: v === 'internal' ? '/meds' : v === 'external' ? 'https://' : '' })}>
                {t}
              </button>
            ))}
          </div>
          {f.link_type === 'internal' && (
            <div className="row2">
              <label className="f">
                이동할 화면
                <select value={pickInternal} onChange={(e) => set({ link_url: e.target.value === '__custom' ? '/' : e.target.value })}>
                  {INTERNAL_PAGES.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.label} ({p.path})
                    </option>
                  ))}
                  <option value="__custom">직접 입력</option>
                </select>
              </label>
              {pickInternal === '__custom' && (
                <label className="f">
                  화면 주소
                  <input type="text" value={f.link_url} placeholder="/meds" onChange={(e) => set({ link_url: e.target.value.trim() })} />
                </label>
              )}
            </div>
          )}
          {f.link_type === 'external' && (
            <label className="f">
              사이트 주소
              <input type="url" value={f.link_url} placeholder="https://example.com" onChange={(e) => set({ link_url: e.target.value.trim() })} />
              <span className="hint">앱에서는 휴대폰의 기본 브라우저(크롬 등)로 열려요.</span>
            </label>
          )}
          {f.link_type !== 'none' && (
            <label className="f">
              버튼 글자 (선택)
              <input type="text" value={f.link_label} maxLength={30} placeholder={linkLabel({ link_type: f.link_type })} onChange={(e) => set({ link_label: e.target.value })} />
            </label>
          )}
        </div>

        <div className="row2">
          <label className="f">
            보이기 시작 (선택)
            <input type="datetime-local" value={f.starts_at} onChange={(e) => set({ starts_at: e.target.value })} />
          </label>
          <label className="f">
            보이기 끝 (선택)
            <input type="datetime-local" value={f.ends_at} min={f.starts_at || undefined} onChange={(e) => set({ ends_at: e.target.value })} />
          </label>
        </div>
        <div className="row2">
          <label className="f">
            순서 (작을수록 먼저)
            <input type="number" value={f.sort_order} onChange={(e) => set({ sort_order: e.target.value })} />
          </label>
          <div className="f" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="label-like" style={{ fontSize: '0.875rem' }}>앱에 보이기</span>
            <div className="adm-seg">
              <button type="button" aria-pressed={f.active} onClick={() => set({ active: true })}>
                보이기
              </button>
              <button type="button" aria-pressed={!f.active} onClick={() => set({ active: false })}>
                숨기기
              </button>
            </div>
          </div>
        </div>

        {error && (
          <p className="adm-notice" role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
        <div className="adm-actions">
          {!isNew && (
            <button type="button" className="btn-soft" style={{ color: 'var(--warn)', marginRight: 'auto' }} onClick={remove}>
              지우기
            </button>
          )}
          <button type="button" className="btn-soft" onClick={() => navigate('/admin/notices')}>
            취소
          </button>
          <button type="submit" className="btn-primary" style={{ width: 'auto' }} disabled={busy}>
            {busy ? '저장 중…' : isNew ? '등록하기' : '저장하기'}
          </button>
        </div>
      </form>

      <aside className="adm-preview" aria-label="미리보기">
        <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.8125rem' }}>
          앱 미리보기
        </p>
        <div className="phone-mock">
          <section className="notice-sheet">
            <div className="notice-head">
              <span className="notice-badge">공지</span>
              <span>알려 드려요</span>
            </div>
            <NoticeCarousel list={[preview]} onLink={() => toast(f.link_type === 'internal' ? `앱에서 ${f.link_url} 화면으로 이동해요` : `외부 브라우저로 ${f.link_url} 을(를) 열어요`)} />
            <div className="notice-foot">
              <button type="button">오늘 하루 보지 않음</button>
              <button type="button" className="strong">
                닫기
              </button>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
