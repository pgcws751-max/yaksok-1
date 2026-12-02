// 공지사항: 보여 줄지 판단, 링크 열기, 체험 모드 예시
import { navigate } from '../router.js';
import { load, save } from './storage.js';
import { dateKey } from './date.js';

const HIDE_KEY = 'yaksok:noticeHideDay';
let closedThisRun = false; // '닫기'를 누르면 앱을 다시 켤 때까지 안 보여요

export function shouldShowNotices() {
  if (closedThisRun) return false;
  return load(HIDE_KEY, null) !== dateKey();
}
export function closeNotices() {
  closedThisRun = true;
}
export function hideNoticesToday() {
  closedThisRun = true;
  save(HIDE_KEY, dateKey());
}

// 앱 안에서 이동할 수 있는 화면 (관리자 화면에서 고르는 목록)
export const INTERNAL_PAGES = [
  { path: '/home', label: '홈' },
  { path: '/meds', label: '약 관리' },
  { path: '/meds/new', label: '약 등록' },
  { path: '/meds/scan', label: '약봉투 사진으로 등록' },
  { path: '/history', label: '복용이력' },
  { path: '/chat', label: '도우미' },
  { path: '/notices', label: '공지사항 목록' },
  { path: '/settings', label: '설정' },
  { path: '/settings/notify', label: '알림 설정' },
  { path: '/settings/display', label: '글자 크기' },
  { path: '/settings/install', label: '앱 설치' },
  { path: '/settings/contacts', label: '가족·지인 연락처' },
];

export const linkLabel = (n) => n.link_label?.trim() || (n.link_type === 'external' ? '사이트 열기' : '바로 가기');

// 내부 링크 → 앱 화면 이동, 외부 링크 → 외부 브라우저
// (안드로이드 앱에서도 window.open은 앱 밖 브라우저로 열려요)
export function openNoticeLink(n) {
  if (n.link_type === 'internal' && /^\/[A-Za-z0-9/_-]*$/.test(n.link_url || '')) {
    navigate(n.link_url);
    return true;
  }
  if (n.link_type === 'external' && /^https?:\/\//.test(n.link_url || '')) {
    window.open(n.link_url, '_blank', 'noopener,noreferrer');
    return true;
  }
  return false;
}

export function isLive(n, now = Date.now()) {
  if (!n.active) return false;
  if (n.starts_at && Date.parse(n.starts_at) > now) return false;
  if (n.ends_at && Date.parse(n.ends_at) <= now) return false;
  return true;
}

const BASE = typeof window !== 'undefined' ? `${window.location.origin}${import.meta.env.BASE_URL}` : '';
export const SAMPLE_NOTICES = [
  {
    id: 'demo-1',
    title: '약봉투 사진으로 약을 등록해 보세요',
    body: '약봉투나 처방전을 찍기만 하면 약 이름과 먹는 법을 채워 드려요. 영양제 통 라벨도 돼요.',
    image_url: `${BASE}icon-512.png`,
    link_type: 'internal',
    link_url: '/meds/scan',
    link_label: '사진으로 등록하기',
    active: true,
    sort_order: 0,
  },
  {
    id: 'demo-2',
    title: '12월 정기 점검 안내',
    body: '12월 15일(월) 새벽 2시~3시에 서버 점검이 있어요. 이 시간에는 기록이 늦게 저장될 수 있어요.',
    image_url: null,
    link_type: 'none',
    link_url: null,
    active: true,
    sort_order: 1,
  },
  {
    id: 'demo-3',
    title: '식약처 의약품 정보도 확인해 보세요',
    body: '드시는 약의 효능과 주의사항은 식품의약품안전처 의약품안전나라에서 찾아볼 수 있어요.',
    image_url: null,
    link_type: 'external',
    link_url: 'https://nedrug.mfds.go.kr',
    link_label: '의약품안전나라 열기',
    active: true,
    sort_order: 2,
  },
];
