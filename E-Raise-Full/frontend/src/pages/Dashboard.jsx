import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCampaigns } from '../context/CampaignContext';
import { resolveUploadUrl, campaigns as campaignsApi } from '../api';
import './Dashboard.css';

const CATEGORIES = ['Education', 'Health', 'Disaster Relief', 'Environment', 'Community', 'Other'];

export default function Dashboard() {
  const { org, logout } = useAuth();
  const { campaigns, pendingPayments, addCampaign, fetchPendingPayments, verifyPayment, theme, setTheme } = useCampaigns();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [showAddProject, setShowAddProject] = useState(false);
  const [projectForm, setProjectForm] = useState({
    title:'', category:'', location:'', goal:'', duration:'30',
    description:'', story:'', bankAccount:'', bankName:'', accountHolder:'',
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState('');
  const [projectErrors, setProjectErrors] = useState({});
  const [projectSubmitted, setProjectSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Report PDF upload state (keyed by campaign id)
  const [reportUploading, setReportUploading] = useState(null);
  const [reportMessage, setReportMessage] = useState({});

  const myCampaigns = campaigns.filter(
    (c) => c.organizerEmail?.toLowerCase() === org?.email?.toLowerCase()
  );

  const myPendingPayments = pendingPayments.filter((p) =>
    myCampaigns.some((c) => c.id === p.campaignId)
  );
  const pendingCount = myPendingPayments.filter((p) => p.status === 'pending').length;

  useEffect(() => {
    if (activeTab === 'payments') fetchPendingPayments();
  }, [activeTab]);

  const handleLogout = async () => { await logout(); navigate('/'); };

  const updateProject = (field, val) => setProjectForm((f) => ({ ...f, [field]: val }));

  const handleImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : '');
  };

  const handleQrChange = (e) => {
    const file = e.target.files?.[0] || null;
    setQrFile(file);
    setQrPreview(file ? URL.createObjectURL(file) : '');
  };

  const validateProject = () => {
    const e = {};
    if (!projectForm.title.trim()) e.title = 'Project name is required.';
    if (!projectForm.category) e.category = 'Select a category.';
    if (!projectForm.location.trim()) e.location = 'Location is required.';
    if (!projectForm.goal || isNaN(projectForm.goal) || Number(projectForm.goal) < 1000) e.goal = 'Enter a goal of at least Rs 1,000.';
    if (!projectForm.description.trim()) e.description = 'Short description is required.';
    if (!projectForm.story.trim()) e.story = 'Full project story is required.';
    if (!projectForm.bankAccount.trim()) e.bankAccount = 'Bank account number is required.';
    if (!projectForm.bankName.trim()) e.bankName = 'Bank name is required.';
    if (!projectForm.accountHolder.trim()) e.accountHolder = 'Account holder name is required.';
    if (!imageFile) e.image = 'A campaign photo is required.';
    setProjectErrors(e);
    return Object.keys(e).length === 0;
  };

  const resetProjectForm = () => {
    setProjectForm({ title:'',category:'',location:'',goal:'',duration:'30',description:'',story:'',bankAccount:'',bankName:'',accountHolder:'' });
    setImageFile(null); setImagePreview('');
    setQrFile(null); setQrPreview('');
  };

  const handleAddProject = async () => {
    if (!validateProject()) return;
    setSaving(true);
    setSaveError('');
    try {
      const fd = new FormData();
      fd.append('title', projectForm.title);
      fd.append('description', projectForm.description);
      fd.append('longDescription', projectForm.story);
      fd.append('goal', projectForm.goal);
      fd.append('daysLeft', projectForm.duration);
      fd.append('category', projectForm.category);
      fd.append('location', projectForm.location);
      fd.append('bankName', projectForm.bankName);
      fd.append('bankAccount', projectForm.bankAccount);
      fd.append('accountHolder', projectForm.accountHolder);
      fd.append('image', imageFile);
      if (qrFile) fd.append('qrImage', qrFile);

      await addCampaign(fd);
      setProjectSubmitted(true);
      setShowAddProject(false);
      resetProjectForm();
      setTimeout(() => setProjectSubmitted(false), 4000);
    } catch (err) {
      setSaveError('Failed to save project: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleVerify = (id, verified) => verifyPayment(id, verified);

  const handleReportUpload = async (campaignId, file) => {
    if (!file) return;
    setReportUploading(campaignId);
    setReportMessage((m) => ({ ...m, [campaignId]: null }));
    try {
      const fd = new FormData();
      fd.append('reportPdf', file);
      await campaignsApi.uploadCampaignReportPdf(campaignId, fd);
      setReportMessage((m) => ({ ...m, [campaignId]: { type: 'success', text: 'Report uploaded.' } }));
    } catch (err) {
      setReportMessage((m) => ({ ...m, [campaignId]: { type: 'error', text: err.message } }));
    } finally {
      setReportUploading(null);
    }
  };

  const themes = {
    'orange-black': { label: 'Bold Sunset', colors: ['#FF8D28', '#000000'] },
    'classic-sage': { label: 'Classic Rose', colors: ['#C2415A', '#E0972C'] },
    'forest-fresh': { label: 'Forest Fresh', colors: ['#2E7D32', '#1565C0'] },
  };

  return (
    <main className="dash-page">
      <div className="container">
        <div className="admin-header fade-up">
          <div className="admin-org-badge">
            <span className="org-avatar">{(org?.orgName || 'O')[0].toUpperCase()}</span>
            <div>
              <p className="admin-org-name">{org?.orgName || 'Your Organization'} <span className="badge badge-sage" style={{ marginLeft: 8 }}>Approved</span></p>
              <p className="admin-greeting">Hello, {org?.contactName || org?.orgName}</p>
              <p className="admin-email">{org?.email}</p>
            </div>
          </div>
          <div className="admin-header-actions">
            <button className="btn btn-primary" onClick={() => { setShowAddProject(true); setActiveTab('projects'); }}>Add Project</button>
            <button className="btn btn-outline" onClick={handleLogout}>Log Out</button>
          </div>
        </div>

        {projectSubmitted && <div className="success-toast fade-up">Project published successfully.</div>}

        <div className="dash-stats">
          {[
            { value: myCampaigns.length, label: 'Active Campaigns' },
            { value: `Rs ${myCampaigns.reduce((s,c) => s+c.raised, 0).toLocaleString('en-IN')}`, label: 'Total Raised' },
            { value: myCampaigns.reduce((s,c) => s+c.donors, 0), label: 'Total Donors' },
            { value: pendingCount, label: 'Payments Pending', highlight: pendingCount > 0 },
          ].map((s, i) => (
            <div key={i} className="dash-stat-card">
              <span className="dash-stat-value" style={s.highlight ? { color: 'var(--sage)' } : {}}>{s.value}</span>
              <span className="dash-stat-label">{s.label}</span>
            </div>
          ))}
        </div>

        <div className="admin-tabs">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'projects', label: 'My Projects' },
            { id: 'payments', label: `Verify Payments${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
            { id: 'theme', label: 'Theme' },
          ].map((tab) => (
            <button key={tab.id} className={`admin-tab ${activeTab === tab.id ? 'active' : ''}`} onClick={() => setActiveTab(tab.id)}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="tab-content fade-up">
            <div className="dash-section">
              <div className="dash-section-header">
                <h2 className="dash-section-title">Your Campaigns</h2>
                <button className="btn btn-primary" onClick={() => { setShowAddProject(true); setActiveTab('projects'); }}>New Campaign</button>
              </div>
              {myCampaigns.length > 0 ? (
                <div className="dash-table-wrap">
                  <table className="dash-table">
                    <thead><tr><th>Campaign</th><th>Category</th><th>Raised</th><th>Goal</th><th>Progress</th><th>Status</th></tr></thead>
                    <tbody>
                      {myCampaigns.map((c) => {
                        const pct = Math.min(100, Math.round((c.raised / c.goal) * 100));
                        return (
                          <tr key={c.id}>
                            <td><Link to={`/campaign/${c.id}`} className="dash-campaign-link">{c.title}</Link></td>
                            <td><span className="badge badge-sage">{c.category}</span></td>
                            <td>Rs {c.raised.toLocaleString('en-IN')}</td>
                            <td>Rs {c.goal.toLocaleString('en-IN')}</td>
                            <td>
                              <div className="dash-progress-cell">
                                <div className="progress-track" style={{ width: '80px' }}>
                                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                                </div>
                                <span>{pct}%</span>
                              </div>
                            </td>
                            <td><span className={`badge ${c.daysLeft > 0 ? 'badge-sage' : 'badge-earth'}`}>{c.daysLeft > 0 ? `${c.daysLeft}d left` : 'Ended'}</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="dash-empty"><p>No campaigns yet.</p><button className="btn btn-primary" onClick={() => { setShowAddProject(true); setActiveTab('projects'); }}>Add Project</button></div>
              )}
            </div>
          </div>
        )}

        {/* PROJECTS */}
        {activeTab === 'projects' && (
          <div className="tab-content fade-up">
            <div className="dash-section-header" style={{ marginBottom: '24px' }}>
              <h2 className="dash-section-title">My Projects</h2>
              <button className="btn btn-primary" onClick={() => setShowAddProject(!showAddProject)}>{showAddProject ? 'Cancel' : 'Add Project'}</button>
            </div>

            {showAddProject && (
              <div className="add-project-form fade-up">
                <h3 className="form-section-title">Add New Project</h3>
                {saveError && <div className="org-error-banner" style={{ marginBottom: 16 }}>{saveError}</div>}
                <div className="form-grid-2">
                  <Field label="Project Name" error={projectErrors.title}><input className="admin-input" placeholder="e.g. Clean Water for Humla" value={projectForm.title} onChange={e => updateProject('title', e.target.value)} /></Field>
                  <Field label="Category" error={projectErrors.category}>
                    <select className="admin-input" value={projectForm.category} onChange={e => updateProject('category', e.target.value)}>
                      <option value="">Select category</option>
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </Field>
                  <Field label="Location" error={projectErrors.location}><input className="admin-input" placeholder="e.g. Humla, Nepal" value={projectForm.location} onChange={e => updateProject('location', e.target.value)} /></Field>
                  <Field label="Fundraising Goal (NPR)" error={projectErrors.goal}><input className="admin-input" type="number" min="1000" placeholder="e.g. 500000" value={projectForm.goal} onChange={e => updateProject('goal', e.target.value)} /></Field>
                  <Field label="Duration">
                    <select className="admin-input" value={projectForm.duration} onChange={e => updateProject('duration', e.target.value)}>
                      {['15','30','45','60','90'].map(d => <option key={d} value={d}>{d} days</option>)}
                    </select>
                  </Field>
                </div>
                <Field label="Short Description" error={projectErrors.description}><textarea className="admin-input admin-textarea" rows={2} maxLength={200} placeholder="One or two sentences..." value={projectForm.description} onChange={e => updateProject('description', e.target.value)} /></Field>
                <Field label="Full Project Story" error={projectErrors.story}><textarea className="admin-input admin-textarea" rows={6} placeholder="Describe the problem, your plan, and how funds will be used..." value={projectForm.story} onChange={e => updateProject('story', e.target.value)} /></Field>

                <div className="form-divider"><span>Campaign Photo</span></div>
                <Field label="Campaign photo" error={projectErrors.image}>
                  <input className="admin-input" type="file" accept=".png,.jpg,.jpeg,.webp,.gif" onChange={handleImageChange} />
                  {imagePreview && <img src={imagePreview} alt="Preview" className="qr-img" style={{ width: 160, height: 100, objectFit: 'cover', marginTop: 8 }} />}
                </Field>

                <div className="form-divider"><span>Payment Details</span></div>
                <div className="form-grid-2">
                  <Field label="Bank Name" error={projectErrors.bankName}><input className="admin-input" placeholder="e.g. Nepal Investment Bank" value={projectForm.bankName} onChange={e => updateProject('bankName', e.target.value)} /></Field>
                  <Field label="Account Holder Name" error={projectErrors.accountHolder}><input className="admin-input" placeholder="Full name on account" value={projectForm.accountHolder} onChange={e => updateProject('accountHolder', e.target.value)} /></Field>
                  <Field label="Bank Account Number" error={projectErrors.bankAccount}><input className="admin-input" placeholder="e.g. 0412345678901" value={projectForm.bankAccount} onChange={e => updateProject('bankAccount', e.target.value)} /></Field>
                  <Field label="QR Code Image (optional)">
                    <input className="admin-input" type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleQrChange} />
                  </Field>
                </div>
                {qrPreview && <div className="qr-preview"><p className="qr-label">QR Preview:</p><img src={qrPreview} alt="QR" className="qr-img" /></div>}
                <div className="form-actions">
                  <button className="btn btn-outline" onClick={() => setShowAddProject(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAddProject} disabled={saving}>{saving ? 'Saving...' : 'Publish Project'}</button>
                </div>
              </div>
            )}

            {myCampaigns.length > 0 ? (
              <div className="projects-grid">
                {myCampaigns.map((c) => {
                  const pct = Math.min(100, Math.round((c.raised / c.goal) * 100));
                  const msg = reportMessage[c.id];
                  return (
                    <div key={c.id} className="project-admin-card">
                      <img src={resolveUploadUrl(c.image)} alt={c.title} className="project-admin-img" />
                      <div className="project-admin-body">
                        <span className="badge badge-sage">{c.category}</span>
                        <h3 className="project-admin-title">{c.title}</h3>
                        <p className="project-admin-loc">{c.location}</p>
                        <div className="project-admin-progress">
                          <div className="progress-track"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
                          <span className="project-pct">{pct}% — Rs {c.raised.toLocaleString('en-IN')} of Rs {c.goal.toLocaleString('en-IN')}</span>
                        </div>
                        {c.bankName && <div className="project-bank-info"><span>{c.bankName} · {c.accountHolder}</span><span className="bank-acc">Acc: {c.bankAccount}</span></div>}

                        <div className="report-upload-row">
                          {c.reportPdf ? (
                            <a href={resolveUploadUrl(c.reportPdf)} target="_blank" rel="noreferrer" className="report-upload-link">
                              View uploaded report
                            </a>
                          ) : (
                            <span className="report-upload-none">No report uploaded yet</span>
                          )}
                          <label className="report-upload-btn">
                            {reportUploading === c.id ? 'Uploading...' : c.reportPdf ? 'Replace report (PDF)' : 'Upload report (PDF)'}
                            <input
                              type="file"
                              accept=".pdf"
                              style={{ display: 'none' }}
                              disabled={reportUploading === c.id}
                              onChange={(e) => handleReportUpload(c.id, e.target.files?.[0])}
                            />
                          </label>
                        </div>
                        {msg && <p className={msg.type === 'error' ? 'report-upload-error' : 'report-upload-success'}>{msg.text}</p>}

                        <Link to={`/campaign/${c.id}`} className="btn btn-outline btn-sm" style={{ marginTop: '12px', display: 'inline-block' }}>View Campaign</Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : !showAddProject && <div className="dash-empty"><p>No projects yet.</p></div>}
          </div>
        )}

        {/* PAYMENTS */}
        {activeTab === 'payments' && (
          <div className="tab-content fade-up">
            <div className="dash-section-header" style={{ marginBottom: '24px' }}>
              <h2 className="dash-section-title">Verify Donor Payments</h2>
              <button className="btn btn-outline" onClick={fetchPendingPayments}>Refresh</button>
            </div>
            <div className="payment-verify-info">
              <p>Each donor is given a unique system-generated code and pastes it into their mobile banking remarks/purpose field when paying. Open your bank statement or SMS, find a transaction with a matching amount and remark, then mark it Verified or Fake below.</p>
            </div>
            {myPendingPayments.length === 0 ? (
              <div className="dash-empty"><p>No payment submissions yet.</p></div>
            ) : (
              <div className="payments-list">
                {myPendingPayments.map((p) => (
                  <div key={p.id} className={`payment-card payment-${p.status}`}>
                    <div className="payment-card-top">
                      <div className="payment-donor-info">
                        <span className="donor-avatar">{(p.donorName || 'A')[0].toUpperCase()}</span>
                        <div>
                          <strong className="payment-donor-name">{p.donorName}</strong>
                          <span className="payment-campaign">{p.campaignTitle}</span>
                          <span className="payment-date">{new Date(p.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</span>
                        </div>
                      </div>
                      <div className="payment-amount">Rs {p.amount.toLocaleString('en-IN')}</div>
                    </div>
                    <div className="payment-codes">
                      <div className="code-box">
                        <span className="code-label">Remark code to look for in your bank statement</span>
                        <span className="code-value system-code">{p.verificationCode}</span>
                      </div>
                    </div>
                    {p.status === 'pending' ? (
                      <div className="payment-actions">
                        <button className="btn-verify verified" onClick={() => handleVerify(p.id, true)}>Found matching transaction — Verify</button>
                        <button className="btn-verify fake" onClick={() => handleVerify(p.id, false)}>No matching transaction — Mark Fake</button>
                      </div>
                    ) : (
                      <div className="payment-status-badge">
                        {p.status === 'verified'
                          ? <span className="status-pill verified">Verified — Donor shown publicly</span>
                          : <span className="status-pill fake">Marked as Fake</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* THEME */}
        {activeTab === 'theme' && (
          <div className="tab-content fade-up">
            <h2 className="dash-section-title" style={{ marginBottom: '16px' }}>Theme Customizer</h2>
            <p className="theme-desc">Choose a color palette to update the look of the entire platform.</p>
            <div className="theme-cards">
              {Object.entries(themes).map(([key, t]) => (
                <button key={key} className={`theme-card ${theme === key ? 'active' : ''}`} onClick={() => setTheme(key)}>
                  <div className="theme-swatches">{t.colors.map((c, i) => <span key={i} className="theme-swatch" style={{ background: c }} />)}</div>
                  <span className="theme-name">{t.label}</span>
                  {theme === key && <span className="theme-check">Active</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function Field({ label, error, children }) {
  return (
    <div className="admin-field">
      <label className="admin-label">{label}</label>
      {children}
      {error && <span className="admin-field-error">{error}</span>}
    </div>
  );
}
