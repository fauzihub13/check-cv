import type { SubmitEvent } from 'react';
import InputField from './InputField';

type LoginProps = {
  busy: boolean;
  onLogin: (email: string, password: string) => void;
};

export default function LoginForm({ busy, onLogin }: LoginProps) {
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onLogin(String(fields.get('email')), String(fields.get('password')));
  }

  return (
    <section className="panel login frame-ticks" id="login">
      <p className="eyebrow">ADMIN // AUTH</p>
      <h1>Masuk admin</h1>
      <form id="login-form" method="post" onSubmit={submit}>
        <InputField label="Email" name="email" type="email" autoComplete="username" maxLength={254} required autoFocus />
        <InputField label="Kata sandi" name="password" type="password" autoComplete="current-password" maxLength={128} required />
        <button className="primary" type="submit" disabled={busy}>Masuk</button>
      </form>
    </section>
  );
}
