import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useIndividualAuth } from '../context/IndividualAuthContext';
import './OrgLogin.css';

const EMPTY_FORM = { fullName: '', email: '', password: '', confirmPassword: '' };

export default function IndividualLogin() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { login, signup } = useIndividualAuth();
  const navigate = useNavigate();

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const validate = () => {
    const e = {};
    if (!form.email.trim() || !form.email.includes('@')) e.email = 'Enter a valid email address.';
    if (!form.password || form.password.length < 6) e.password = 'Password must be at least 6 characters.';
    if (mode === 'signup') {
      if (!form.fullName.trim()) e.fullName = 'Your name is required.';
      if (form.confirmPassword !== form.password) e.confirmPassword = 'Passwords do not match.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setErrors({});
    try {
      const result = mode === 'login'
        ? await login({ email: form.email, password: form.password })
        : await signup({ fullName: form.fullName, email: form.email, password: form.password });

      if (result.success) {
        navigate('/start-campaign');
      } else {
        setErrors({ form: result.error });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setErrors({});
  };

  return (
    <main className="org-login-page">
      <div className="org-login-grid">
        <div className="org-login-visual">
          <div className="visual-content fade-up">
            <h2 className="visual-title">Support causes that matter to you</h2>
            <p className="visual-text">
              Create a free account to start your own fundraiser, track the campaigns
              you've supported, and see the difference your donations have made.
            </p>
            <ul className="visual-list">
              <li>Free, no fees to sign up</li>
              <li>Start a personal fundraiser in minutes</li>
              <li>Keep track of the causes you've donated to</li>
            </ul>
          </div>
        </div>

        <div className="org-login-form-wrap">
          <div className="org-login-card fade-up">
            <div className="org-tabs">
              <button className={`org-tab ${mode === 'login' ? 'active' : ''}`} onClick={() => switchMode('login')} type="button">
                Log In
              </button>
              <button className={`org-tab ${mode === 'signup' ? 'active' : ''}`} onClick={() => switchMode('signup')} type="button">
                Create Account
              </button>
            </div>

            <form className="org-form" onSubmit={handleSubmit}>
              <h1 className="org-form-title">
                {mode === 'login' ? 'Welcome back' : 'Create your free account'}
              </h1>
              <p className="org-form-sub">
                {mode === 'login'
                  ? 'Log in to start a fundraiser or manage your donations.'
                  : 'Individual accounts are always free — perfect for personal fundraisers and keeping track of your giving.'}
              </p>

              {errors.form && <div className="org-error-banner">{errors.form}</div>}

              {mode === 'signup' && (
                <Field label="Full name" error={errors.fullName}>
                  <input
                    className="org-input"
                    type="text"
                    placeholder="Your full name"
                    value={form.fullName}
                    onChange={(e) => update('fullName', e.target.value)}
                  />
                </Field>
              )}

              <Field label="Email address" error={errors.email}>
                <input
                  className="org-input"
                  type="email"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => update('email', e.target.value)}
                />
              </Field>

              <Field label="Password" error={errors.password}>
                <div className="pw-wrap">
                  <input
                    className="org-input"
                    type={showPw ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                  />
                  <button type="button" className="pw-toggle" onClick={() => setShowPw(!showPw)} aria-label="Toggle password visibility">
                    {showPw ? 'Hide' : 'Show'}
                  </button>
                </div>
              </Field>

              {mode === 'signup' && (
                <Field label="Confirm password" error={errors.confirmPassword}>
                  <input
                    className="org-input"
                    type={showPw ? 'text' : 'password'}
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => update('confirmPassword', e.target.value)}
                  />
                </Field>
              )}

              <button type="submit" className="btn btn-primary btn-lg org-submit" disabled={submitting}>
                {submitting ? 'Please wait…' : mode === 'login' ? 'Log In' : 'Create Account'}
              </button>

              <p className="org-switch-text">
                {mode === 'login' ? (
                  <>Don't have an account?{' '}
                    <button type="button" className="org-switch-link" onClick={() => switchMode('signup')}>
                      Create one for free
                    </button>
                  </>
                ) : (
                  <>Already have an account?{' '}
                    <button type="button" className="org-switch-link" onClick={() => switchMode('login')}>
                      Log in instead
                    </button>
                  </>
                )}
              </p>

              <p className="org-back-home">
                <Link to="/">Back to home</Link>
              </p>
              <p className="org-back-home">
                Registering an organization instead?{' '}
                <Link to="/org-login">Go to organization sign-up</Link>
              </p>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

function Field({ label, error, children }) {
  return (
    <div className="org-field">
      <label className="org-label">{label}</label>
      {children}
      {error && <span className="org-field-error">{error}</span>}
    </div>
  );
}
