import { useState } from 'react';
import Logo from '../components/Logo';
import { supabase } from '../lib/supabase';

const MODES = {
  signIn: { title: 'Sign in to your desk', button: 'Sign in' },
  signUp: { title: 'Create your account', button: 'Create account' },
  reset: { title: 'Reset your password', button: 'Email me a reset link' },
  newPassword: { title: 'Choose a new password', button: 'Save password' },
};

const field = 'mt-1.5 h-12 w-full rounded-xl border border-line bg-raised px-4 text-[15px] focus:border-brand';
const link = 'font-semibold text-brand-ink hover:underline';

export default function SignIn({ recovering, onRecovered }) {
  const [chosen, setMode] = useState('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const mode = recovering ? 'newPassword' : chosen;

  const switchTo = (next) => {
    setMode(next);
    setMessage(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    const redirect = window.location.origin;
    try {
      if (mode === 'signIn') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === 'signUp') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
        if (error) throw error;
        if (!data.session) setMessage({ text: `Check ${email} for a link to confirm your account.` });
      } else if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect });
        if (error) throw error;
        setMessage({ text: `If ${email} has an account, a reset link is on its way.` });
      } else {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        onRecovered();
      }
    } catch (error) {
      const offline = /fetch|network/i.test(error.message);
      setMessage({ tone: 'error', text: offline ? "Can't reach Supabase. Check your connection and project URL." : error.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-full lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <Logo />
          <h1 className="mt-10 text-3xl font-bold tracking-tight">{MODES[mode].title}</h1>
          <form onSubmit={submit} className="mt-7 space-y-4">
            {mode !== 'newPassword' && (
              <label className="block text-sm font-semibold">
                Email
                <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={field} />
              </label>
            )}
            {mode !== 'reset' && (
              <label className="block text-sm font-semibold">
                {mode === 'newPassword' ? 'New password' : 'Password'}
                <input
                  type="password"
                  required
                  minLength={mode === 'signIn' ? undefined : 8}
                  autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={field}
                />
                {mode !== 'signIn' && <span className="mt-1.5 block font-normal text-muted">At least 8 characters</span>}
              </label>
            )}
            {message && (
              <p role={message.tone === 'error' ? 'alert' : 'status'} className={message.tone === 'error' ? 'text-sm text-danger' : 'rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-ink'}>
                {message.text}
              </p>
            )}
            <button disabled={busy} className="h-12 w-full rounded-xl bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
              {busy ? 'One moment...' : MODES[mode].button}
            </button>
          </form>
          {mode === 'signIn' && (
            <div className="mt-5 flex justify-between text-sm">
              <button type="button" className={link} onClick={() => switchTo('signUp')}>Create an account</button>
              <button type="button" className={link} onClick={() => switchTo('reset')}>Forgot password?</button>
            </div>
          )}
          {(mode === 'signUp' || mode === 'reset') && (
            <button type="button" className={`${link} mt-5 text-sm`} onClick={() => switchTo('signIn')}>Back to sign in</button>
          )}
        </div>
      </div>
      <DeskPicture />
    </main>
  );
}

/** Decorative: blank windows in the note colors. */
function DeskPicture() {
  const windows = [
    { color: 'sand', box: 'left-[10%] top-[14%] h-[42%] w-[46%]', lines: [70, 90, 84, 52] },
    { color: 'mint', box: 'right-[9%] top-[25%] h-[38%] w-[42%]', lines: [60, 82, 46] },
    { color: 'lavender', box: 'bottom-[12%] left-[24%] h-[42%] w-[50%]', lines: [55, 92, 88, 95, 40] },
  ];
  return (
    <div className="relative m-3 hidden overflow-hidden rounded-[20px] border border-line bg-canvas lg:block" aria-hidden="true">
      {windows.map(({ color, box, lines }) => (
        <div key={color} data-color={color} className={`absolute flex flex-col overflow-hidden rounded-2xl border border-line bg-raised shadow-window-active ${box}`}>
          <div className="bg-note h-10 shrink-0" />
          <div className="space-y-3 p-5">
            {lines.map((width, index) => (
              <div key={index} className={index ? 'h-2.5 rounded-full bg-field' : 'mb-5 h-4 rounded-full bg-marker'} style={{ width: `${width}%` }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
