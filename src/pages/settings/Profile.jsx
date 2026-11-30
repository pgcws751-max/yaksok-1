import { useState } from 'react';
import * as api from '../../lib/api.js';
import { accountLabel, isSocial } from '../../lib/account.js';
import { ErrorBox, Field, FormSection, ReadOnly, SubHeader, formatPhoneInput } from '../../components/ui.jsx';

const phoneText = (p) => formatPhoneInput(p || '');

export default function Profile({ ctx }) {
  const { user, setUser, toast } = ctx;
  const [info, setInfo] = useState({ name: user.name, phone: phoneText(user.phone) });
  const [pw, setPw] = useState({ current: '', next: '', next2: '' });
  const [infoErr, setInfoErr] = useState('');
  const [pwErr, setPwErr] = useState('');

  const saveInfo = async (e) => {
    e.preventDefault();
    try {
      setInfoErr('');
      setUser(await api.updateProfile(user.id, info));
      toast('내 정보를 저장했어요');
    } catch (err) {
      setInfoErr(err.userMessage || '저장하지 못했어요');
    }
  };

  const savePw = async (e) => {
    e.preventDefault();
    if (pw.next !== pw.next2) return setPwErr('새 비밀번호 두 칸이 서로 달라요');
    try {
      setPwErr('');
      await api.changePassword(user.id, pw);
      setPw({ current: '', next: '', next2: '' });
      toast('비밀번호를 바꿨어요');
    } catch (err) {
      setPwErr(err.userMessage || '바꾸지 못했어요');
    }
  };

  return (
    <main className="screen">
      <SubHeader title="내 정보" back="/settings" />

      <form className="form" style={{ paddingBottom: 0 }} onSubmit={saveInfo} noValidate>
        <FormSection title="기본 정보">
          <ReadOnly label={user.username ? '아이디' : '로그인 방식'} value={accountLabel(user)} />
          <Field label="이름" name="name" icon="user" required autoComplete="name" placeholder="예: 김영희" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} />
          <Field
            label="연락처"
            name="phone"
            type="tel"
            icon="phone"
            required
            inputMode="numeric"
            autoComplete="tel"
            placeholder="010-0000-0000"
            value={info.phone}
            onChange={(e) => setInfo({ ...info, phone: e.target.value })}
            hint="아이디·비밀번호를 찾을 때 써요"
          />
          <ErrorBox message={infoErr} />
          <button type="submit" className="btn-primary">
            정보 저장
          </button>
        </FormSection>
      </form>

      {!isSocial(user) && (
        <form className="form" style={{ marginTop: 0 }} onSubmit={savePw} noValidate>
          <FormSection title="비밀번호 변경">
            <Field label="지금 비밀번호" name="current" type="password" icon="lock" required autoComplete="current-password" placeholder="지금 쓰는 비밀번호" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            <Field
              label="새 비밀번호"
              name="next"
              type="password"
              icon="lock"
              required
              autoComplete="new-password"
              placeholder="6자 이상"
              hint="6자 이상"
              value={pw.next}
              onChange={(e) => setPw({ ...pw, next: e.target.value })}
              status={pw.next ? (pw.next.length >= 6 ? 'ok' : 'error') : undefined}
              message={pw.next ? (pw.next.length >= 6 ? '좋아요' : '6자 이상 적어 주세요') : undefined}
            />
            <Field
              label="새 비밀번호 확인"
              name="next2"
              type="password"
              icon="lock"
              required
              autoComplete="new-password"
              placeholder="한 번 더 적어 주세요"
              value={pw.next2}
              onChange={(e) => setPw({ ...pw, next2: e.target.value })}
              status={pw.next2 ? (pw.next2 === pw.next ? 'ok' : 'error') : undefined}
              message={pw.next2 ? (pw.next2 === pw.next ? '비밀번호가 같아요' : '위 비밀번호와 달라요') : undefined}
            />
            <ErrorBox message={pwErr} />
            <button type="submit" className="btn-outline">
              비밀번호 바꾸기
            </button>
          </FormSection>
        </form>
      )}
    </main>
  );
}
