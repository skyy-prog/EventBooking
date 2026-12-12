import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { Field } from '../components/ui/Field';
import { MagneticWrap } from '../components/ui/MagneticButton';
import { button, field } from '../components/ui/styles';
import { useAuth } from '../context/auth';
import { errorMessage } from '../services/api';
import { authApi } from '../services';

// One component for both forms; registration only adds the name field.
export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, signIn } = useAuth();
  const location = useLocation();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isRegister = mode === 'register';
  const from: string = location.state?.from ?? '/events';

  // Also handles the redirect right after a successful submit.
  if (user) return <Navigate to={from} replace />;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget)) as Record<
      string,
      string
    >;
    const { name, email, password } = values;
    setSaving(true);
    setError('');
    try {
      signIn(
        isRegister
          ? await authApi.register({ name, email, password })
          : await authApi.login({ email, password }),
      );
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-[90%] px-4 pt-14 pb-10">
      <div className="glass-panel-elevated rounded-2xl p-8 shadow-[0_0_50px_rgba(108,77,255,0.25)]">
        <p className="text-xs font-semibold tracking-widest text-amber uppercase">
          Frontrow Access
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-primary">
          {isRegister ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          {isRegister
            ? 'Pick your seats in 3D and check out in seconds.'
            : 'Log in to pick seats and manage your tickets.'}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {isRegister && (
            <Field label="Name">
              <input
                name="name"
                required
                maxLength={100}
                autoComplete="name"
                placeholder="Aarav Mehta"
                className={field}
              />
            </Field>
          )}
          <Field label="Email">
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className={field}
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              name="password"
              required
              minLength={isRegister ? 8 : undefined}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              placeholder="••••••••"
              className={field}
            />
          </Field>
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-amber/30 bg-amber/10 px-3 py-2 text-sm text-amber"
            >
              {error}
            </p>
          )}
          <MagneticWrap className="w-full" strength={0.14}>
            <button className={button('accent', 'h-12 w-full')} disabled={saving}>
              {saving ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
            </button>
          </MagneticWrap>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          {isRegister ? 'Already have an account?' : 'New here?'}{' '}
          <Link
            to={isRegister ? '/login' : '/register'}
            state={location.state}
            className="font-semibold text-amber hover:underline"
          >
            {isRegister ? 'Log in' : 'Sign up'}
          </Link>
        </p>
      </div>
    </div>
  );
}
