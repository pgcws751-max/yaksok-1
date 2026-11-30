import { useState } from 'react';
import * as api from '../../lib/api.js';
import { navigate } from '../../router.js';
import { ErrorBox, Field, FormSection, SubHeader } from '../../components/ui.jsx';

export default function FindPassword({ ctx }) {
  const [form, setForm] = useState({ username: '', name: '', phone: '', password: '', password2: '' });
  const [userId, setUserId] = useState(null);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const verify = async (e) => {
    e.preventDefault();
    try {
      setError('');
      setUserId((await api.verifyIdentity(form)).userId);
    } catch (err) {
      setError(err.userMessage || '본인 확인에 실패했어요');
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    if (form.password !== form.password2) return setError('비밀번호 두 칸이 서로 달라요');
    try {
      await api.resetPassword({ userId, password: form.password });
      ctx.toast('비밀번호를 바꿨어요. 새 비밀번호로 로그인하세요');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(err.userMessage || '바꾸지 못했어요');
    }
  };

  if (userId) {
    return (
      <main className="screen">
        <SubHeader title="새 비밀번호" sub="본인 확인이 끝났어요" back="/login" />
        <form className="form" onSubmit={reset} noValidate>
          <FormSection title="새 비밀번호 정하기">
            <Field
              label="새 비밀번호"
              name="password"
              type="password"
              icon="lock"
              required
              autoComplete="new-password"
              placeholder="6자 이상"
              hint="6자 이상"
              value={form.password}
              onChange={set('password')}
              status={form.password ? (form.password.length >= 6 ? 'ok' : 'error') : undefined}
              message={form.password ? (form.password.length >= 6 ? '좋아요' : '6자 이상 적어 주세요') : undefined}
            />
            <Field
              label="새 비밀번호 확인"
              name="password2"
              type="password"
              icon="lock"
              required
              autoComplete="new-password"
              placeholder="한 번 더 적어 주세요"
              value={form.password2}
              onChange={set('password2')}
              status={form.password2 ? (form.password2 === form.password ? 'ok' : 'error') : undefined}
              message={form.password2 ? (form.password2 === form.password ? '비밀번호가 같아요' : '위 비밀번호와 달라요') : undefined}
            />
          </FormSection>
          <div className="form-actions">
            <ErrorBox message={error} />
            <button type="submit" className="btn-primary">
              비밀번호 바꾸기
            </button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="screen">
      <SubHeader title="비밀번호 찾기" sub="본인 확인 후 새 비밀번호를 정해요" back="/login" />
      <form className="form" onSubmit={verify} noValidate>
        <FormSection title="본인 확인" desc="가입할 때 적은 정보와 똑같이 적어 주세요">
          <Field label="아이디" name="username" icon="id" required autoComplete="username" autoCapitalize="none" placeholder="아이디" value={form.username} onChange={set('username')} />
          <Field label="이름" name="name" icon="user" required autoComplete="name" placeholder="예: 김영희" value={form.name} onChange={set('name')} />
          <Field label="연락처" name="phone" type="tel" icon="phone" required inputMode="numeric" placeholder="010-0000-0000" value={form.phone} onChange={set('phone')} />
        </FormSection>
        <div className="form-actions">
          <ErrorBox message={error} />
          <button type="submit" className="btn-primary" disabled={!form.username.trim() || !form.name.trim() || form.phone.replace(/\D/g, '').length < 10}>
            본인 확인
          </button>
        </div>
      </form>
    </main>
  );
}
