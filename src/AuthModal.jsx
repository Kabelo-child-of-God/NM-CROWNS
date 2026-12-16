import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from './lib/supabase';

export default function AuthModal({ onClose, onAuth, notice }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();

    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
  };

  const isRegister = mode === 'register';

  const switchMode = (newMode) => {
    setMode(newMode);
    setError('');
    setSuccess('');
  };

  const validate = () => {
    if (isRegister && form.name.trim().length < 2) {
      return 'Please enter your full name.';
    }

    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return 'Please enter a valid email address.';
    }

    if (isRegister && form.password.length < 8) {
      return 'Your password must be at least 8 characters.';
    }

    if (!form.password) {
      return 'Please enter your password.';
    }

    return '';
  };

  const finishLogin = async (authUser) => {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, email, phone, role, reseller_status')
      .eq('id', authUser.id)
      .single();

    if (profileError) {
      throw new Error(
        'Your account was authenticated, but your profile could not be loaded. Please contact support.'
      );
    }

    onAuth({
      id: profile.id,
      name: profile.full_name,
      email: profile.email,
      phone: profile.phone,
      role: profile.role,
      reseller_status: profile.reseller_status,
    });
  };

  const submit = async (e) => {
    e.preventDefault();

    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    setError('');
    setSuccess('');

    try {
      const email = form.email.trim().toLowerCase();

      if (isRegister) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password: form.password,
          options: {
            data: {
              full_name: form.name.trim(),
              phone: form.phone.trim() || null,
            },
          },
        });

        if (signUpError) throw signUpError;

        if (!data.session) {
          setSuccess(
            'Your account has been created. Please check your email and confirm your address before logging in.'
          );
          setMode('login');
          setForm((f) => ({ ...f, password: '' }));
          return;
        }

        await finishLogin(data.user);
      } else {
        const { data, error: loginError } =
          await supabase.auth.signInWithPassword({
            email,
            password: form.password,
          });

        if (loginError) throw loginError;

        await finishLogin(data.user);
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Login or register"
      >
        <button
          className="modal-close"
          aria-label="Close"
          onClick={onClose}
        >
          <X size={22} />
        </button>

        <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>

        <p className="modal-sub">
          {isRegister
            ? 'Join NM Crown Soft Tissues.'
            : 'Log in to your NM Crown account.'}
        </p>

        {notice && <p className="auth-notice">{notice}</p>}
        {success && <div className="auth-notice" role="status">{success}</div>}

        <div className="auth-tabs">
          <button
            type="button"
            className={!isRegister ? 'on' : ''}
            onClick={() => switchMode('login')}
          >
            Login
          </button>

          <button
            type="button"
            className={isRegister ? 'on' : ''}
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={submit} noValidate>
          {isRegister && (
            <>
              <label htmlFor="auth-name">Full name</label>
              <input
                id="auth-name"
                autoComplete="name"
                value={form.name}
                onChange={set('name')}
              />
            </>
          )}

          <label htmlFor="auth-email">Email</label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set('email')}
          />

          {isRegister && (
            <>
              <label htmlFor="auth-phone">Phone (optional)</label>
              <input
                id="auth-phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={set('phone')}
              />
            </>
          )}

          <label htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={isRegister ? 'new-password' : 'current-password'}
            value={form.password}
            onChange={set('password')}
          />

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <button className="auth-submit" type="submit" disabled={busy}>
            {busy
              ? 'Please wait...'
              : isRegister
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister
            ? 'Already have an account? '
            : 'New to NM Crown? '}

          <button
            type="button"
            onClick={() => switchMode(isRegister ? 'login' : 'register')}
          >
            {isRegister ? 'Log in' : 'Create an account'}
          </button>
        </p>
      </div>
    </div>
  );
}