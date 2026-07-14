import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndividualAuth } from '../context/IndividualAuthContext';
import { useCampaigns } from '../context/CampaignContext';
import './StartCampaign.css';

const CATEGORIES = ['Education', 'Health', 'Disaster Relief', 'Environment', 'Community', 'Other'];

export default function StartCampaign() {
  const { org, isAuthenticated: isOrgAuthenticated } = useAuth();
  const { account, isAuthenticated: isIndividualAuthenticated } = useIndividualAuth();
  const { addCampaign } = useCampaigns();
  const navigate = useNavigate();

  const isAuthenticated = isOrgAuthenticated || isIndividualAuthenticated;
  const accountName = org?.orgName || account?.fullName;

  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [limitInfo, setLimitInfo] = useState(null);
  const [form, setForm] = useState({
    title: '', category: '', location: '', goal: '', duration: '30',
    description: '', story: '',
    bankName: '', bankAccount: '', accountHolder: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [errors, setErrors] = useState({});

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  const handleImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : '');
  };

  const validate1 = () => {
    const e = {};
    if (!form.title.trim())    e.title    = 'Campaign title is required.';
    if (!form.category)        e.category = 'Select a category.';
    if (!form.location.trim()) e.location = 'Location is required.';
    if (!form.goal || isNaN(form.goal) || Number(form.goal) < 1000)
      e.goal = 'Enter a goal of at least Rs 1,000.';
    if (!imageFile) e.image = 'A campaign photo is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validate2 = () => {
    const e = {};
    if (!form.description.trim()) e.description = 'Short description is required.';
    if (!form.story.trim())       e.story       = 'Your story is required.';
    if (!form.bankName.trim())      e.bankName      = 'Bank name is required.';
    if (!form.accountHolder.trim()) e.accountHolder = 'Account holder name is required.';
    if (!form.bankAccount.trim())   e.bankAccount   = 'Bank account number is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => { if (step === 1 && validate1()) setStep(2); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate2()) return;
    setSubmitting(true);
    setServerError('');
    setLimitInfo(null);
    try {
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('category', form.category);
      fd.append('location', form.location);
      fd.append('goal', form.goal);
      fd.append('daysLeft', form.duration);
      fd.append('description', form.description);
      fd.append('longDescription', form.story);
      fd.append('bankName', form.bankName);
      fd.append('bankAccount', form.bankAccount);
      fd.append('accountHolder', form.accountHolder);
      fd.append('image', imageFile);

      await addCampaign(fd);
      setSubmitted(true);
    } catch (err) {
      if (err.data?.limitExceeded) {
        setLimitInfo(err.data);
      } else {
        setServerError(err.message || 'Something went wrong while publishing your campaign.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="sc-page">
        <div className="container sc-success fade-up">
          <h1 className="section-title">Log in to start a campaign</h1>
          <p>
            Organizations must be a verified, approved member of E-Raise to publish a campaign.
            Individuals can create a free account to start a personal fundraiser right away.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '16px', flexWrap: 'wrap' }}>
            <Link to="/donor-login" className="btn btn-primary btn-lg">Create a Free Individual Account</Link>
            <Link to="/org-login" className="btn btn-outline btn-lg">Register an Organization</Link>
          </div>
        </div>
      </main>
    );
  }

  if (limitInfo) {
    return (
      <main className="sc-page">
        <div className="container sc-success fade-up">
          <h1 className="section-title">Fundraising limit reached</h1>
          <p>
            Individual accounts can currently raise up to{' '}
            <strong>Rs {Number(limitInfo.currentLimit).toLocaleString('en-IN')}</strong> per campaign.
            To raise more than this, please contact the E-Raise administration to request a higher limit.
          </p>
          <div className="limit-contact-box">
            <div className="limit-contact-row"><span>Phone</span><strong>{limitInfo.supportPhone}</strong></div>
            <div className="limit-contact-row"><span>Address</span><strong>{limitInfo.supportAddress}</strong></div>
          </div>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '20px', flexWrap: 'wrap' }}>
            <button className="btn btn-outline btn-lg" onClick={() => { setLimitInfo(null); update('goal', String(limitInfo.currentLimit)); }}>
              Lower My Goal Instead
            </button>
            <Link to="/" className="btn btn-primary btn-lg">Back to Home</Link>
          </div>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="sc-page">
        <div className="container sc-success fade-up">
          <h1 className="section-title">Campaign published</h1>
          <p>
            Thank you, <strong>{accountName}</strong>. Your campaign is now live and visible to donors.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', marginTop: '20px' }}>
            <Link to={org ? '/dashboard' : '/campaigns'} className="btn btn-primary btn-lg">
              {org ? 'Go to Dashboard' : 'View All Campaigns'}
            </Link>
            <Link to="/campaigns" className="btn btn-outline btn-lg">Browse Campaigns</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="sc-page">
      <div className="container sc-inner">
        <div className="sc-header fade-up">
          <p className="section-eyebrow">Start fundraising</p>
          <h1 className="section-title">Create your campaign</h1>
          <p className="sc-sub">Publishing as <strong>{accountName}</strong>. It takes under 5 minutes.</p>
        </div>

        <div className="sc-steps">
          {['Campaign details', 'Story & payment'].map((label, i) => (
            <div key={i} className={`sc-step ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'done' : ''}`}>
              <span className="sc-step-num">{step > i + 1 ? '✓' : i + 1}</span>
              <span className="sc-step-label">{label}</span>
            </div>
          ))}
        </div>

        {serverError && <div className="org-error-banner" style={{ marginBottom: '16px' }}>{serverError}</div>}

        <form className="sc-form" onSubmit={handleSubmit}>
          {step === 1 && (
            <div className="sc-fields fade-up">
              <Field label="Campaign title" error={errors.title}>
                <input
                  className="sc-input"
                  type="text"
                  placeholder="e.g. Rebuild Jomsom School After Earthquake"
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                />
              </Field>

              <div className="sc-row">
                <Field label="Category" error={errors.category}>
                  <select className="sc-input" value={form.category} onChange={(e) => update('category', e.target.value)}>
                    <option value="">Select category</option>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Location" error={errors.location}>
                  <input
                    className="sc-input"
                    type="text"
                    placeholder="e.g. Mustang, Nepal"
                    value={form.location}
                    onChange={(e) => update('location', e.target.value)}
                  />
                </Field>
              </div>

              <div className="sc-row">
                <Field label="Fundraising goal (NPR)" error={errors.goal}>
                  <input
                    className="sc-input"
                    type="number"
                    min="1000"
                    placeholder="e.g. 250000"
                    value={form.goal}
                    onChange={(e) => update('goal', e.target.value)}
                  />
                </Field>
                <Field label="Campaign duration (days)">
                  <select className="sc-input" value={form.duration} onChange={(e) => update('duration', e.target.value)}>
                    {['15', '30', '45', '60', '90'].map((d) => (
                      <option key={d} value={d}>{d} days</option>
                    ))}
                  </select>
                </Field>
              </div>

              {account && (
                <p className="sc-limit-note">
                  Individual accounts can raise up to Rs {Number(account.fundraisingLimit).toLocaleString('en-IN')} per
                  campaign by default. Need more? You can request a higher limit from the E-Raise administration.
                </p>
              )}

              <Field label="Campaign photo" error={errors.image}>
                <input className="sc-input" type="file" accept=".png,.jpg,.jpeg,.webp,.gif" onChange={handleImageChange} />
                {imagePreview && (
                  <img src={imagePreview} alt="Preview" style={{ marginTop: 10, width: '100%', maxWidth: 320, borderRadius: 10, border: '1px solid var(--border)' }} />
                )}
              </Field>

              <div className="sc-actions">
                <button type="button" className="btn btn-primary btn-lg" onClick={handleNext}>
                  Next: Story & payment
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="sc-fields fade-up">
              <Field label="Short description (shown on campaign card)" error={errors.description}>
                <textarea
                  className="sc-input sc-textarea"
                  rows={2}
                  maxLength={200}
                  placeholder="One or two sentences that capture the urgency of your cause."
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                />
                <span className="char-count">{form.description.length}/200</span>
              </Field>

              <Field label="Your full story (explain the problem, your plan, and how funds will be used)" error={errors.story}>
                <textarea
                  className="sc-input sc-textarea"
                  rows={8}
                  placeholder="Tell donors exactly what happened, what you're going to do, and why it matters."
                  value={form.story}
                  onChange={(e) => update('story', e.target.value)}
                />
              </Field>

              <div className="form-divider"><span>Payment details donors will see</span></div>
              <div className="sc-row">
                <Field label="Bank name" error={errors.bankName}>
                  <input className="sc-input" placeholder="e.g. Nepal Investment Bank" value={form.bankName} onChange={(e) => update('bankName', e.target.value)} />
                </Field>
                <Field label="Account holder name" error={errors.accountHolder}>
                  <input className="sc-input" placeholder="Full name on account" value={form.accountHolder} onChange={(e) => update('accountHolder', e.target.value)} />
                </Field>
              </div>
              <Field label="Bank account number" error={errors.bankAccount}>
                <input className="sc-input" placeholder="e.g. 0412345678901" value={form.bankAccount} onChange={(e) => update('bankAccount', e.target.value)} />
              </Field>

              <div className="sc-actions">
                <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>Back</button>
                <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                  {submitting ? 'Publishing…' : 'Submit Campaign'}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </main>
  );
}

function Field({ label, error, children }) {
  return (
    <div className="sc-field">
      <label className="sc-label">{label}</label>
      {children}
      {error && <span className="sc-error">{error}</span>}
    </div>
  );
}
