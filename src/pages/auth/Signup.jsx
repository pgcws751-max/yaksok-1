import { useState } from 'react';
import * as api from '../../lib/api.js';
import { subscribePush } from '../../lib/pwa.js';
import { CheckRow, ErrorBox, Field, FormSection, SubHeader } from '../../components/ui.jsx';

const ID_RE = /^[a-zA-Z0-9_]{4,20}$/;

export default function Signup({ ctx }) {
  const [form, setForm] = useState({ username: '', password: '', password2: '', name: '', phone: '', agreePush: true });
  const [touched, setTouched] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const touch = (k) => () => setTouched((t) => ({ ...t, [k]: true }));
  const digits = form.phone.replace(/\D/g, '');

  // 칸마다 바로 알려 주기 (적기 시작했거나 칸을 벗어난 뒤에만)
  const check = {
    username: !form.username ? null : ID_RE.test(form.username) ? ['ok', '사용할 수 있는 형식이에요'] : ['error', '영문·숫자 4~20자로 적어 주세요'],
    password: !form.password ? null : form.password.length >= 6 ? ['ok', '좋아요'] : ['error', `6자 이상 적어 주세요 (지금 ${form.password.length}자)`],
    password2: !form.password2 ? null : form.password2 === form.password ? ['ok', '비밀번호가 같아요'] : ['error', '위 비밀번호와 달라요'],
    name: !touched.name ? null : form.name.trim() ? ['ok', ''] : ['error', '이름을 적어 주세요'],
    phone: !form.phone ? null : digits.length >= 10 ? ['ok', ''] : ['error', '번호를 끝까지 적어 주세요'],
  };
  const st = (k) => check[k]?.[0];
  const msg = (k) => check[k]?.[1] || undefined;
  const allOk = ['username', 'password', 'password2', 'phone'].every((k) => st(k) === 'ok') && form.name.trim();

  const submit = async (e) => {
    e.preventDefault();
    setTouched({ name: true });
    if (!allOk) return setError('빨간 글씨로 표시된 칸을 고쳐 주세요');
    setBusy(true);
    setError('');
    try {
      await api.signUp(form);
      const user = await api.logIn({ username: form.username, password: form.password, autoLogin: true });
      if (form.agreePush) {
        try {
          await api.savePushSubscription(user.id, await subscribePush());
        } catch {
          /* 알림 허용은 나중에 설정에서 다시 할 수 있어요 */
        }
      }
      ctx.setUser(user);
      ctx.toast(`${form.name}님, 반가워요!`);
    } catch (err) {
      setError(err.userMessage || '가입하지 못했어요');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen">
      <SubHeader title="회원가입" sub="* 표시는 꼭 적어야 해요" back="/login" />
      <form className="form" onSubmit={submit} noValidate>
        <FormSection title="계정 정보" desc="로그인할 때 쓰는 아이디와 비밀번호예요">
          <Field
            label="아이디"
            name="username"
            icon="id"
            required
            autoComplete="username"
            autoCapitalize="none"
            placeholder="영문·숫자 4~20자"
            value={form.username}
            onChange={set('username')}
            hint="영문·숫자 4~20자"
            status={st('username')}
            message={msg('username')}
          />
          <Field
            label="비밀번호"
            name="password"
            type="password"
            icon="lock"
            required
            autoComplete="new-password"
            placeholder="6자 이상"
            value={form.password}
            onChange={set('password')}
            hint="6자 이상"
            status={st('password')}
            message={msg('password')}
          />
          <Field
            label="비밀번호 확인"
            name="password2"
            type="password"
            icon="lock"
            required
            autoComplete="new-password"
            placeholder="한 번 더 적어 주세요"
            value={form.password2}
            onChange={set('password2')}
            status={st('password2')}
            message={msg('password2')}
          />
        </FormSection>

        <FormSection title="내 정보" desc="아이디·비밀번호를 잊었을 때 찾는 데 써요">
          <Field
            label="이름"
            name="name"
            icon="user"
            required
            autoComplete="name"
            placeholder="예: 김영희"
            value={form.name}
            onChange={set('name')}
            onBlur={touch('name')}
            status={st('name')}
            message={msg('name')}
          />
          <Field
            label="연락처"
            name="phone"
            type="tel"
            icon="phone"
            required
            inputMode="numeric"
            autoComplete="tel"
            placeholder="010-0000-0000"
            value={form.phone}
            onChange={set('phone')}
            status={st('phone')}
            message={msg('phone')}
          />
        </FormSection>

        <FormSection title="알림">
          <CheckRow name="agreePush" checked={form.agreePush} onChange={set('agreePush')} title="약 드실 시간에 알림 받기" desc="나중에 설정에서 바꿀 수 있어요" />
        </FormSection>

        <div className="form-actions">
          <ErrorBox message={error} />
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? '가입하는 중…' : '가입하기'}
          </button>
        </div>
      </form>
    </main>
  );
}
