import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSuperAdmin } from '../context/SuperAdminContext';
import '../pages/OrgLogin.css';

export default function SuperAdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useSuperAdmin();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await login({ username, password });
      if (result.success) navigate('/super-admin');
      else setError(result.error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="org-login-page">
      <div className="container" style={{ maxWidth: 440, margin: '80px auto' }}>
        <div className="org-login-card fade-up">
          <form className="org-form" onSubmit={handleSubmit}>
            <h1 className="org-form-title">Super Admin</h1>
            <p className="org-form-sub">
              Platform owner access — review and approve organization registrations.
            </p>

            {error && <div className="org-error-banner">{error}</div>}

            <div className="org-field">
              <label className="org-label">Username</label>
              <input className="org-input" type="text" value={username} onChange={(e) => setUsername(e.target.value)} autoFocus />
            </div>
            <div className="org-field">
              <label className="org-label">Password</label>
              <input className="org-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            <button type="submit" className="btn btn-primary btn-lg org-submit" disabled={submitting}>
              {submitting ? 'Logging in…' : 'Log In'}
            </button>

            <p className="org-back-home"><Link to="/">← Back to home</Link></p>
          </form>
        </div>
      </div>
    </main>
  );
}
