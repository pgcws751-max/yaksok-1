// 약봉투·처방전·영양제 라벨 사진 읽기 도우미
import { addDays } from './date.js';
import { SLOTS } from './medVoice.js';

// 사진을 긴 변 1568px JPEG로 줄여서 보냅니다 (글씨는 그대로 읽히고 전송은 빨라져요)
export async function shrinkImage(file, max = 1568) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error('사진을 열 수 없어요'));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    const dataUrl = c.toDataURL('image/jpeg', 0.85);
    return { dataUrl, base64: dataUrl.split(',')[1], mediaType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// 서버(또는 샘플) 결과 → 등록 화면에서 고칠 수 있는 초안
export function toDrafts(result, today) {
  const issued = /^\d{4}-\d{2}-\d{2}$/.test(result.issued_date || '') && result.issued_date <= today ? result.issued_date : today;
  return (result.meds || []).map((m, i) => {
    const slots = [...new Set((m.slots || []).filter((s) => SLOTS.some((x) => x.id === s)))];
    return {
      key: `${i}-${m.name}`,
      on: true,
      name: String(m.name || '').trim().slice(0, 60),
      purpose: String(m.purpose || '').trim(),
      dose: String(m.dose || '1알').trim() || '1알',
      slots: slots.length ? slots : ['morning'],
      meal: ['before', 'after', 'any'].includes(m.meal) ? m.meal : 'after',
      days: Number.isInteger(m.days) && m.days > 0 ? Math.min(m.days, 365) : 0,
      startDate: issued,
      note: String(m.note || '').trim(),
      confident: m.confident !== false,
    };
  });
}

// 초안 → 앱의 약 데이터
export function draftToMed(d, id) {
  const memo = [d.purpose, d.note].filter(Boolean).join(' · ');
  return {
    id,
    name: d.name.trim(),
    dose: d.dose,
    startDate: d.startDate,
    endDate: d.days ? addDays(d.startDate, d.days - 1) : null,
    memo,
    times: SLOTS.filter((s) => d.slots.includes(s.id)).map((s) => s.minutes),
    days: [0, 1, 2, 3, 4, 5, 6],
    meal: d.meal,
  };
}

// 사진 읽기 서버가 아직 준비되지 않았을 때(또는 체험 모드) 보여 주는 예시
export const SAMPLE_RESULT = {
  readable: true,
  kind: 'pharmacy_bag',
  source: '튼튼약국 (예시)',
  issued_date: '',
  message: '',
  meds: [
    { name: '아모잘탄정 5/50mg', purpose: '혈압약', dose: '1알', slots: ['morning'], meal: 'after', days: 30, note: '', confident: true },
    { name: '다이아벡스정 500mg', purpose: '당뇨약', dose: '1알', slots: ['morning', 'dinner'], meal: 'after', days: 30, note: '', confident: true },
    { name: '리피토정 10mg', purpose: '콜레스테롤약', dose: '1알', slots: ['bed'], meal: 'any', days: 30, note: '', confident: false },
  ],
};
