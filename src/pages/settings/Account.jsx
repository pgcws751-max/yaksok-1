import { useState } from 'react';
import { dialog } from '../../components/Dialog.jsx';
import * as api from '../../lib/api.js';
import { isSocial } from '../../lib/account.js';
import { ErrorBox, Field, FormSection, SubHeader } from '../../components/ui.jsx';

export default function Account({ ctx }) {
  const { user, setUser, toast } = ctx;
  const [leaving, setLeaving] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const logout = async () => {
    if (!(await dialog.confirm({ title: '로그아웃할까요?', confirmText: '로그아웃' }))) return;
    await api.logOut();
    setUser(null);
    toast('로그아웃했어요');
  };

  const leave = async (e) => {
    e.preventDefault();
    const ok = await dialog.confirm({
      title: '정말 탈퇴할까요?',
      message: '등록한 약과 복용 기록이 모두 지워지고 되돌릴 수 없어요.',
      confirmText: '탈퇴하기',
      danger: true,
    });
    if (!ok) return;
    try {
      await api.withdraw(user.id, password, { skipPassword: isSocial(user) });
      setUser(null);
      toast('탈퇴했어요. 그동안 고마웠어요');
    } catch (err) {
      setError(err.userMessage || '탈퇴하지 못했어요');
    }
  };

  return (
    <main className="screen">
      <SubHeader title="계정" back="/settings" />

      <div className="form" style={{ paddingBottom: 0 }}>
        <FormSection title="로그아웃" desc="이 기기에서 로그아웃해요. 기록은 그대로 남아요.">
          <button type="button" className="btn-primary" onClick={logout}>
            로그아웃
          </button>
        </FormSection>
      </div>

      <form className="form" style={{ marginTop: 0 }} onSubmit={leave} noValidate>
        <FormSection title="회원탈퇴" desc="탈퇴하면 등록한 약과 복용 기록이 모두 지워지고 되돌릴 수 없어요.">
          {!leaving ? (
            <button type="button" className="btn-outline danger-outline" onClick={() => setLeaving(true)}>
              회원탈퇴 하기
            </button>
          ) : (
            <>
              {!isSocial(user) && (
                <Field label="비밀번호 확인" name="password" type="password" icon="lock" required autoComplete="current-password" placeholder="지금 쓰는 비밀번호" value={password} onChange={(e) => setPassword(e.target.value)} />
              )}
              <ErrorBox message={error} />
              <button type="submit" className="btn-danger">
                탈퇴하기
              </button>
              <button type="button" className="btn-text" onClick={() => setLeaving(false)}>
                그만두기
              </button>
            </>
          )}
        </FormSection>
      </form>
    </main>
  );
}
