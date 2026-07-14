import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './OrgLogin.css';

const EMPTY_FORM = {
  orgName: '',
  contactName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  nationalId: '',
  companyRegNumber: '',
  plan: '',
};

const PLANS = [
  { id: 'annual', label: 'Annual', sublabel: '12 months', amount: 12999 },
  { id: 'semi_annual', label: 'Semi-Annual', sublabel: '6 months', amount: 7999 },
];

export default function OrgLogin() {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [form, setForm] = useState(EMPTY_FORM);
  const [certificateFile, setCertificateFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingMessage, setPendingMessage] = useState('');
  const [paymentInfo, setPaymentInfo] = useState(null);

  const { login, signup } = useAuth();
  const navigate = useNavigate();

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const validate = () => {
    const e = {};
    if (!form.email.trim() || !form.email.includes('@')) e.email = 'Enter a valid email address.';
    if (!form.password || form.password.length < 6) e.password = 'Password must be at least 6 characters.';

    if (mode === 'signup') {
      if (!form.orgName.trim()) e.orgName = 'Organization name is required.';
      if (!form.contactName.trim()) e.contactName = 'Contact person name is required.';
      if (!form.phone.trim()) e.phone = 'Phone number is required.';
      if (!form.nationalId.trim()) e.nationalId = "Owner's citizenship or national ID is required.";
      if (!form.companyRegNumber.trim()) e.companyRegNumber = 'Company registration number is required.';
      if (!certificateFile) e.certificateFile = 'Upload your official registration certificate.';
      if (!form.plan) e.plan = 'Select a subscription plan to continue.';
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
      if (mode === 'login') {
        const result = await login({ email: form.email, password: form.password });
        if (result.success) {
          navigate('/dashboard');
        } else {
          setErrors({ form: result.error });
        }
      } else {
        const fd = new FormData();
        fd.append('orgName', form.orgName);
        fd.append('contactName', form.contactName);
        fd.append('email', form.email);
        fd.append('phone', form.phone);
        fd.append('password', form.password);
        fd.append('nationalId', form.nationalId);
        fd.append('companyRegNumber', form.companyRegNumber);
        fd.append('plan', form.plan);
        fd.append('registrationCertificate', certificateFile);

        const result = await signup(fd);
        if (result.success) {
          setPendingMessage(result.message);
          setPaymentInfo(result.payment || null);
        } else {
          setErrors({ form: result.error });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (newMode) => {
    setMode(newMode);
    setErrors({});
    setPendingMessage('');
    setPaymentInfo(null);
  };

  if (pendingMessage) {
    return (
      <main className="org-login-page">
        <div className="container" style={{ maxWidth: 620, margin: '60px auto', textAlign: 'center' }}>
          <div className="org-login-card fade-up" style={{ padding: '40px 32px' }}>
            <h1 className="org-form-title">Registration received</h1>
            <p className="org-form-sub">{pendingMessage}</p>

            {paymentInfo && (
              <div className="payment-instructions-box">
                <p className="payment-instructions-title">Complete your subscription payment</p>
                <p className="payment-instructions-sub">
                  Plan: <strong>{paymentInfo.planLabel}</strong> — Amount due: <strong>Rs {paymentInfo.amount.toLocaleString('en-IN')}</strong>
                </p>
                <div className="payment-detail-row">
                  <span className="pd-label">Bank</span>
                  <span className="pd-value">{paymentInfo.bankName}</span>
                </div>
                <div className="payment-detail-row">
                  <span className="pd-label">Account Name</span>
                  <span className="pd-value">{paymentInfo.accountHolder}</span>
                </div>
                <div className="payment-detail-row">
                  <span className="pd-label">Account No.</span>
                  <span className="pd-value">{paymentInfo.accountNumber}</span>
                </div>
                <div className="payment-instructions-code">
                  <span className="payment-instructions-code-label">Your payment reference code</span>
                  <span className="payment-instructions-code-value">{paymentInfo.verificationCode}</span>
                  <span className="payment-instructions-code-hint">
                    Enter this exact code as the remark/purpose when you transfer the amount above.
                    Our team will match it against your bank statement as part of reviewing your account.
                  </span>
                </div>
              </div>
            )}

            <p className="org-form-sub" style={{ marginTop: '16px' }}>
              Once we've reviewed your documents and confirmed your payment, your account will be
              approved and you'll be able to log in. This usually takes 1–2 business days.
            </p>
            <button
              className="btn btn-primary btn-lg"
              style={{ marginTop: '20px' }}
              onClick={() => { switchMode('login'); setForm(EMPTY_FORM); setCertificateFile(null); }}
            >
              Back to Log In
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="org-login-page">
      <div className="org-login-grid">
        <div className="org-login-visual">
          <div className="visual-content fade-up">
            <h2 className="visual-title">Partner with E-Raise</h2>
            <p className="visual-text">
              Register your organization to launch verified fundraising campaigns,
              track donations in real time, and post transparent updates for your donors.
            </p>
            <ul className="visual-list">
              <li>Verified badge once our team reviews your documents</li>
              <li>Manage every campaign from one dashboard</li>
              <li>Simple annual or semi-annual subscription — no hidden fees</li>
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
                Register Organization
              </button>
            </div>

            <form className="org-form" onSubmit={handleSubmit}>
              <h1 className="org-form-title">
                {mode === 'login' ? 'Welcome back' : 'Create your organization account'}
              </h1>
              <p className="org-form-sub">
                {mode === 'login'
                  ? 'Log in to manage your campaigns and view donations.'
                  : 'Register your NGO or organization to start fundraising on E-Raise. Your account will be reviewed before activation.'}
              </p>

              {errors.form && <div className="org-error-banner">{errors.form}</div>}

              {mode === 'signup' && (
                <>
                  <Field label="Organization name" error={errors.orgName}>
                    <input
                      className="org-input"
                      type="text"
                      placeholder="e.g. Shelter Nepal NGO"
                      value={form.orgName}
                      onChange={(e) => update('orgName', e.target.value)}
                    />
                  </Field>

                  <div className="org-row">
                    <Field label="Contact person" error={errors.contactName}>
                      <input
                        className="org-input"
                        type="text"
                        placeholder="Full name"
                        value={form.contactName}
                        onChange={(e) => update('contactName', e.target.value)}
                      />
                    </Field>
                    <Field label="Phone number" error={errors.phone}>
                      <input
                        className="org-input"
                        type="tel"
                        placeholder="98XXXXXXXX"
                        value={form.phone}
                        onChange={(e) => update('phone', e.target.value)}
                      />
                    </Field>
                  </div>

                  <div className="org-row">
                    <Field label="Owner's citizenship or national ID" error={errors.nationalId}>
                      <input
                        className="org-input"
                        type="text"
                        placeholder="e.g. citizenship certificate no."
                        value={form.nationalId}
                        onChange={(e) => update('nationalId', e.target.value)}
                      />
                    </Field>
                    <Field label="Company registration number" error={errors.companyRegNumber}>
                      <input
                        className="org-input"
                        type="text"
                        placeholder="e.g. registration / PAN number"
                        value={form.companyRegNumber}
                        onChange={(e) => update('companyRegNumber', e.target.value)}
                      />
                    </Field>
                  </div>

                  <Field label="Official registration certificate" error={errors.certificateFile}>
                    <input
                      className="org-input"
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp"
                      onChange={(e) => setCertificateFile(e.target.files?.[0] || null)}
                    />
                    <span className="org-field-hint">PDF, PNG or JPG — used only to verify your organization.</span>
                  </Field>

                  <Field label="Subscription plan" error={errors.plan}>
                    <div className="plan-options">
                      {PLANS.map((p) => (
                        <button
                          type="button"
                          key={p.id}
                          className={`plan-option ${form.plan === p.id ? 'active' : ''}`}
                          onClick={() => update('plan', p.id)}
                        >
                          <span className="plan-option-label">{p.label}</span>
                          <span className="plan-option-sublabel">{p.sublabel}</span>
                          <span className="plan-option-amount">Rs {p.amount.toLocaleString('en-IN')}</span>
                        </button>
                      ))}
                    </div>
                    <span className="org-field-hint">
                      A campaign can only be published once your organization is approved and your
                      subscription payment is confirmed.
                    </span>
                  </Field>
                </>
              )}

              <Field label="Email address" error={errors.email}>
                <input
                  className="org-input"
                  type="email"
                  placeholder="org@example.com"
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

              {mode === 'login' && (
                <div className="org-form-extra">
                  <label className="checkbox-label">
                    <input type="checkbox" /> Remember me
                  </label>
                  <a href="#" className="forgot-link">Forgot password?</a>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg org-submit" disabled={submitting}>
                {submitting ? 'Please wait…' : mode === 'login' ? 'Log In' : 'Submit for Review'}
              </button>

              <p className="org-switch-text">
                {mode === 'login' ? (
                  <>Don't have an account?{' '}
                    <button type="button" className="org-switch-link" onClick={() => switchMode('signup')}>
                      Register your organization
                    </button>
                  </>
                ) : (
                  <>Already registered?{' '}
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
                Fundraising for yourself instead?{' '}
                <Link to="/donor-login">Create a free individual account</Link>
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
