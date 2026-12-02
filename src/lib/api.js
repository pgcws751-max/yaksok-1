// ─────────────────────────────────────────────────────────────
// 데이터 창구: 화면은 이 파일만 부릅니다.
//  - 실제 회원: Supabase (remoteApi.js)
//  - "가입 없이 체험해 보기": 이 기기에만 저장 (localApi.js)
// ─────────────────────────────────────────────────────────────
import * as local from './localApi.js';
import { SAMPLE_NOTICES } from './notices.js';
import * as remote from './remoteApi.js';
import { load, save } from './storage.js';

const MODE = 'yaksok:mode';
const isDemo = () => load(MODE, null) === 'demo';
const be = () => (isDemo() ? local : remote);

export const DEFAULT_SETTINGS = remote.DEFAULT_SETTINGS;

// 로그인 전 기능은 언제나 Supabase
export const signUp = (form) => remote.signUp(form);
export const logIn = (form) => {
  save(MODE, undefined);
  return remote.logIn(form);
};
export const findUsername = (form) => remote.findUsername(form);
export const verifyIdentity = (form) => remote.verifyIdentity(form);
export const resetPassword = (form) => remote.resetPassword(form);
export const oauthProviders = () => remote.oauthProviders();
export const signInWithProvider = (p) => {
  save(MODE, undefined);
  return remote.signInWithProvider(p);
};

export async function startDemo() {
  save(MODE, 'demo');
  return local.startDemo();
}

export async function logOut() {
  const demo = isDemo();
  save(MODE, undefined);
  return demo ? local.logOut() : remote.logOut();
}

export const currentUser = () => be().currentUser();
export const updateProfile = (...a) => be().updateProfile(...a);
export const changePassword = (...a) => be().changePassword(...a);
export async function withdraw(...a) {
  const demo = isDemo();
  await be().withdraw(...a);
  save(MODE, undefined);
  if (demo) await local.logOut();
}
export const loadData = (...a) => be().loadData(...a);
export const syncData = (...a) => be().syncData(...a);

// 웹 푸시: 체험 모드는 서버가 없으므로 지원하지 않아요
export const savePushSubscription = (...a) => (isDemo() ? Promise.resolve() : remote.savePushSubscription(...a));
export const deletePushSubscription = (...a) => (isDemo() ? Promise.resolve() : remote.deletePushSubscription(...a));
export const scanPrescription = (img) => (isDemo() ? Promise.resolve({ configured: false }) : remote.scanPrescription(img));
export const snoozeRemote = (...a) => (isDemo() ? Promise.resolve() : remote.snoozeRemote(...a));

// 관리자 기능은 실제 회원(Supabase)만
export const adminStats = () => remote.adminStats();
export const adminUsers = () => remote.adminUsers();
export const adminUserDetail = (id) => remote.adminUserDetail(id);
export const adminAuditLog = () => remote.adminAuditLog();

// 공지사항 (체험 모드는 예시 공지)
export const listNotices = () => (isDemo() ? Promise.resolve(SAMPLE_NOTICES) : remote.listNotices());
export const adminNotices = () => remote.adminNotices();
export const adminNotice = (id) => remote.adminNotice(id);
export const saveNotice = (n) => remote.saveNotice(n);
export const deleteNotice = (id) => remote.deleteNotice(id);
export const uploadNoticeImage = (f) => remote.uploadNoticeImage(f);
