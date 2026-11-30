import { useState } from 'react';
import Icon from './Icon.jsx';
import { goBack } from '../router.js';

// 뒤로 버튼 + 제목이 있는 화면 머리
export function SubHeader({ title, sub, back = '/home' }) {
  return (
    <header style={{ padding: '16px 20px 0' }}>
      <button type="button" className="back" onClick={() => goBack(back)}>
        <Icon name="back" size={20} strokeWidth={2.6} />
        뒤로
      </button>
      <h1 className="title" style={{ marginTop: 4 }}>
        {title}
      </h1>
      {sub && <div className="sub">{sub}</div>}
    </header>
  );
}

// 연락처를 적는 대로 010-1234-5678 모양으로
export function formatPhoneInput(v) {
  const d = String(v || '').replace(/\D/g, '').slice(0, 11);
  if (d.startsWith('02')) {
    if (d.length <= 2) return d;
    if (d.length <= 5) return `${d.slice(0, 2)}-${d.slice(2)}`;
    if (d.length <= 9) return `${d.slice(0, 2)}-${d.slice(2, 5)}-${d.slice(5)}`;
    return `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6, 10)}`;
  }
  if (d.length <= 3) return d;
  if (d.length <= 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length <= 10) return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}

/**
 * 입력칸: 흰 바탕 + 테두리 + 왼쪽 아이콘, 아래에 안내/결과 문구
 *  - status: 'ok' | 'error' (message 와 함께 쓰면 초록 ✓ / 빨강 ⚠ 문구)
 *  - type="password" 이면 보기/숨기기 버튼, type="tel" 이면 자동으로 하이픈
 */
export function Field({ label, hint, icon, required, status, message, type = 'text', onChange, ...props }) {
  const id = props.id || `f_${props.name}`;
  const [show, setShow] = useState(false);
  const isPw = type === 'password';
  const msg = message || hint;
  const msgId = msg ? `${id}_msg` : undefined;
  const handle = (e) => {
    if (type === 'tel') e.target.value = formatPhoneInput(e.target.value);
    onChange?.(e);
  };
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && (
          <span className="req" aria-hidden="true">
            *
          </span>
        )}
      </label>
      <div className={`input-wrap ${status ? `is-${status}` : ''}`}>
        {icon && <Icon name={icon} size={20} strokeWidth={2} className="ico" />}
        <input
          id={id}
          type={isPw && show ? 'text' : type}
          aria-invalid={status === 'error' ? 'true' : undefined}
          aria-describedby={msgId}
          aria-required={required || undefined}
          onChange={handle}
          {...props}
        />
        {status === 'ok' && !isPw && <Icon name="check" size={18} strokeWidth={3} className="ok-ico" />}
        {isPw && (
          <button type="button" className="pw-eye" aria-label={show ? '비밀번호 숨기기' : '비밀번호 보기'} aria-pressed={show} onClick={() => setShow(!show)}>
            <Icon name={show ? 'eyeOff' : 'eye'} size={20} strokeWidth={2} />
          </button>
        )}
      </div>
      {msg && (
        <p id={msgId} className={`field-msg ${message && status ? status : ''}`}>
          {message && status === 'ok' && <Icon name="check" size={14} strokeWidth={3} />}
          {message && status === 'error' && <span aria-hidden="true">⚠</span>}
          {msg}
        </p>
      )}
    </div>
  );
}

// 여러 줄 입력칸
export function TextArea({ label, hint, rows = 3, ...props }) {
  const id = props.id || `f_${props.name}`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-wrap area">
        <textarea id={id} rows={rows} {...props} />
      </div>
      {hint && <p className="field-msg">{hint}</p>}
    </div>
  );
}

// 바꿀 수 없는 값 (입력칸처럼 보이지 않게)
export function ReadOnly({ label, value, note = '바꿀 수 없어요' }) {
  return (
    <div className="field">
      <span className="label-like">{label}</span>
      <div className="readonly-box">
        <span>{value}</span>
        <em>
          <Icon name="lock" size={14} strokeWidth={2.4} />
          {note}
        </em>
      </div>
    </div>
  );
}

// 입력칸 묶음 카드
export function FormSection({ title, desc, children }) {
  return (
    <section className="form-card">
      {title && <h2>{title}</h2>}
      {desc && <p className="form-desc">{desc}</p>}
      <div className="form-fields">{children}</div>
    </section>
  );
}

// 체크 한 줄 (전체를 눌러도 체크)
export function CheckRow({ checked, onChange, title, desc, name }) {
  return (
    <label className={`check-row ${checked ? 'is-on' : ''}`}>
      <input type="checkbox" name={name} checked={checked} onChange={onChange} />
      <span className="check-box" aria-hidden="true">
        {checked && <Icon name="check" size={14} strokeWidth={3.4} />}
      </span>
      <span className="check-txt">
        <b>{title}</b>
        {desc && <small>{desc}</small>}
      </span>
    </label>
  );
}

export function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <p className="error-box" role="alert">
      {message}
    </p>
  );
}

export function Toggle({ on, onChange, labelOn = '켜짐', labelOff = '꺼짐', label }) {
  return (
    <button type="button" className="toggle" aria-pressed={on} aria-label={label} onClick={() => onChange(!on)}>
      {on ? labelOn : labelOff}
      <span className="track">
        <span className="knob" />
      </span>
    </button>
  );
}

export function MenuRow({ icon, title, desc, onClick, danger }) {
  return (
    <button type="button" className={`menu-row ${danger ? 'danger' : ''}`} onClick={onClick}>
      {icon && (
        <span className="ic">
          <Icon name={icon} size={20} strokeWidth={2.3} />
        </span>
      )}
      <span className="txt">
        <b>{title}</b>
        {desc && <span>{desc}</span>}
      </span>
      <Icon name="chevron" size={20} strokeWidth={2.6} style={{ marginLeft: 'auto', flex: 'none' }} />
    </button>
  );
}
