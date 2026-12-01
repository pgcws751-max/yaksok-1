import { useRef, useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { dialog } from '../../components/Dialog.jsx';
import * as api from '../../lib/api.js';
import { addDays, dateLabel } from '../../lib/date.js';
import { DOSES, SLOTS } from '../../lib/medVoice.js';
import { SAMPLE_RESULT, draftToMed, shrinkImage, toDrafts } from '../../lib/rxScan.js';
import { newId } from '../../lib/storage.js';
import { goBack, navigate } from '../../router.js';

const MEALS = [
  { id: 'after', label: '식후' },
  { id: 'before', label: '식전' },
  { id: 'any', label: '상관없음' },
];
const KIND = { pharmacy_bag: '약봉투', prescription: '처방전', supplement: '영양제', other: '사진' };

// 약봉투 · 처방전 · 영양제 라벨 사진으로 약 등록
export default function MedScan({ ctx }) {
  const { update, today, toast } = ctx;
  const camRef = useRef(null);
  const albumRef = useRef(null);
  const [phase, setPhase] = useState('pick'); // pick | reading | review | fail
  const [photo, setPhoto] = useState('');
  const [info, setInfo] = useState(null); // { kind, source, message, sample }
  const [drafts, setDrafts] = useState([]);
  const [error, setError] = useState('');

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setPhase('reading');
    try {
      const img = await shrinkImage(file);
      setPhoto(img.dataUrl);
      const res = await api.scanPrescription(img);
      const sample = !res?.configured;
      const result = sample ? SAMPLE_RESULT : res.result;
      if (!result?.readable || !result.meds?.length) {
        setError(result?.message || '약 정보를 찾지 못했어요. 글씨가 잘 보이게 다시 찍어 주세요.');
        setPhase('fail');
        return;
      }
      setInfo({ kind: result.kind, source: result.source, message: result.message, sample });
      setDrafts(toDrafts(result, today));
      setPhase('review');
    } catch (err) {
      setError(err.userMessage || err.message || '사진을 읽지 못했어요');
      setPhase('fail');
    }
  };

  const patch = (key, p) => setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...p } : d)));
  const toggleSlot = (d, id) => {
    const has = d.slots.includes(id);
    if (has && d.slots.length === 1) return toast('먹는 때를 하나는 골라 주세요');
    patch(d.key, { slots: has ? d.slots.filter((s) => s !== id) : [...d.slots, id] });
  };

  const chosen = drafts.filter((d) => d.on);
  const save = async () => {
    if (!chosen.length) return toast('등록할 약을 하나 이상 골라 주세요');
    if (chosen.some((d) => !d.name.trim())) return toast('약 이름이 비어 있어요');
    if (chosen.some((d) => !d.confident)) {
      const ok = await dialog.confirm({
        title: '흐리게 읽힌 약이 있어요',
        message: '노란색으로 표시된 약은 이름과 먹는 법을 약봉투와 한 번 더 비교해 주세요.',
        confirmText: '확인했어요, 등록',
        cancelText: '다시 볼게요',
      });
      if (!ok) return;
    }
    const meds = chosen.map((d) => draftToMed(d, newId()));
    update((data) => ({ ...data, meds: [...data.meds, ...meds] }));
    toast(`약 ${meds.length}개를 등록했어요`);
    navigate('/meds', { replace: true });
  };

  const pickers = (
    <>
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={albumRef} type="file" accept="image/*" hidden onChange={onFile} />
    </>
  );

  return (
    <main className="screen wiz scan">
      <header className="wiz-top">
        <button type="button" className="back" onClick={() => (phase === 'review' ? setPhase('pick') : goBack('/meds'))}>
          <Icon name="back" size={20} strokeWidth={2.6} />
          {phase === 'review' ? '다시 찍기' : '닫기'}
        </button>
        <span className="wiz-count">사진으로 등록</span>
      </header>
      {pickers}

      {phase === 'pick' && (
        <section className="wiz-body">
          <h1 className="wiz-q">약봉투나 처방전을 찍어 주세요</h1>
          <p className="wiz-sub">영양제 통의 라벨도 돼요. 약 이름과 먹는 법을 읽어서 채워 드려요.</p>
          <div className="scan-frame" aria-hidden="true">
            <span className="c tl" /><span className="c tr" /><span className="c bl" /><span className="c br" />
            <div className="scan-bag">
              <b>복약안내</b>
              <i /><i /><i className="short" />
              <em>1일 3회 · 식후 30분 · 7일분</em>
            </div>
          </div>
          <button type="button" className="btn-primary with-icon" onClick={() => camRef.current?.click()}>
            <Icon name="camera" size={22} />
            사진 찍기
          </button>
          <button type="button" className="btn-soft with-icon" style={{ marginTop: 10 }} onClick={() => albumRef.current?.click()}>
            <Icon name="image" size={22} />
            앨범에서 고르기
          </button>
          <ul className="scan-tips">
            <li>밝은 곳에서, 글씨가 화면에 꽉 차게 찍어 주세요</li>
            <li>약 이름과 "1일 ○회" 부분이 보이면 충분해요</li>
            <li>사진은 약 정보를 읽는 데만 쓰고 저장하지 않아요</li>
          </ul>
          <button type="button" className="btn-text" onClick={() => navigate('/meds/new', { replace: true })}>
            사진 없이 직접 등록하기
          </button>
        </section>
      )}

      {phase === 'reading' && (
        <section className="wiz-body scan-reading" aria-live="polite">
          {photo && <img src={photo} alt="찍은 사진" className="scan-photo" />}
          <div className="scan-spin" aria-hidden="true" />
          <h1 className="wiz-q" style={{ textAlign: 'center' }}>사진을 읽고 있어요</h1>
          <p className="wiz-sub" style={{ textAlign: 'center' }}>약 이름과 먹는 법을 찾는 중이에요. 10초쯤 걸려요.</p>
        </section>
      )}

      {phase === 'fail' && (
        <section className="wiz-body">
          {photo && <img src={photo} alt="찍은 사진" className="scan-photo" />}
          <h1 className="wiz-q">읽지 못했어요</h1>
          <p className="wiz-sub">{error}</p>
          <button type="button" className="btn-primary with-icon" onClick={() => camRef.current?.click()}>
            <Icon name="camera" size={22} />
            다시 찍기
          </button>
          <button type="button" className="btn-soft" style={{ marginTop: 10 }} onClick={() => navigate('/meds/new', { replace: true })}>
            직접 등록하기
          </button>
        </section>
      )}

      {phase === 'review' && (
        <section className="wiz-body">
          <h1 className="wiz-q">약 {drafts.length}개를 찾았어요</h1>
          <p className="wiz-sub">
            {KIND[info.kind] || '사진'}
            {info.source && ` · ${info.source}`} · 맞는지 확인하고 고쳐 주세요
          </p>
          {info.sample && (
            <p className="notice scan-sample">
              지금은 <b>예시 결과</b>예요. 사진 읽기 서버가 연결되면 실제 사진 내용으로 채워져요.
            </p>
          )}
          {info.message && <p className="notice">{info.message}</p>}

          <div className="scan-list">
            {drafts.map((d) => (
              <article key={d.key} className={`card scan-card ${d.on ? '' : 'is-off'} ${d.confident ? '' : 'is-unsure'}`}>
                <label className="scan-head">
                  <input type="checkbox" checked={d.on} onChange={(e) => patch(d.key, { on: e.target.checked })} />
                  <span className="scan-check" aria-hidden="true"><Icon name="check" size={16} strokeWidth={3.4} /></span>
                  <span className="scan-title">
                    <b>{d.name || '이름 없음'}</b>
                    <small>{[d.purpose, !d.confident && '흐리게 읽혔어요 · 확인해 주세요'].filter(Boolean).join(' · ')}</small>
                  </span>
                </label>
                {d.on && (
                  <div className="scan-fields">
                    <div className="field">
                      <label htmlFor={`n-${d.key}`}>약 이름</label>
                      <input id={`n-${d.key}`} value={d.name} maxLength={60} onChange={(e) => patch(d.key, { name: e.target.value })} />
                    </div>
                    <div className="scan-row">
                      <span className="label-like">먹는 때</span>
                      <div className="chips">
                        {SLOTS.map((s) => (
                          <button key={s.id} type="button" className={`chip-opt ${d.slots.includes(s.id) ? 'is-on' : ''}`} aria-pressed={d.slots.includes(s.id)} onClick={() => toggleSlot(d, s.id)}>
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="scan-row">
                      <span className="label-like">한 번에</span>
                      <div className="chips">
                        {[...new Set([d.dose, ...DOSES])].map((x) => (
                          <button key={x} type="button" className={`chip-opt ${d.dose === x ? 'is-on' : ''}`} aria-pressed={d.dose === x} onClick={() => patch(d.key, { dose: x })}>
                            {x}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="scan-row">
                      <span className="label-like">식사</span>
                      <div className="chips">
                        {MEALS.map((m) => (
                          <button key={m.id} type="button" className={`chip-opt ${d.meal === m.id ? 'is-on' : ''}`} aria-pressed={d.meal === m.id} onClick={() => patch(d.key, { meal: m.id })}>
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="scan-row">
                      <span className="label-like">기간</span>
                      <div className="scan-days">
                        <button type="button" className="round" aria-label="하루 줄이기" onClick={() => patch(d.key, { days: Math.max(0, d.days - 1) })}>
                          <Icon name="minus" size={18} strokeWidth={2.6} />
                        </button>
                        <b>{d.days ? `${d.days}일분` : '계속'}</b>
                        <button type="button" className="round" aria-label="하루 늘리기" onClick={() => patch(d.key, { days: Math.min(365, d.days + 1) })}>
                          <Icon name="plus" size={18} strokeWidth={2.6} />
                        </button>
                        <small>{dateLabel(d.startDate)}부터{d.days ? ` ${dateLabel(addDays(d.startDate, d.days - 1))}까지` : ''}</small>
                      </div>
                    </div>
                    {d.note && <p className="field-hint">⚠ {d.note}</p>}
                  </div>
                )}
              </article>
            ))}
          </div>

          <button type="button" className="btn-primary" style={{ marginTop: 16 }} onClick={save} disabled={!chosen.length}>
            {chosen.length ? `약 ${chosen.length}개 등록하기` : '등록할 약을 골라 주세요'}
          </button>
          <p className="field-hint" style={{ textAlign: 'center', marginTop: 10 }}>
            사진으로 읽은 내용은 틀릴 수 있어요. 약봉투와 꼭 한 번 비교해 주세요.
          </p>
        </section>
      )}
    </main>
  );
}
