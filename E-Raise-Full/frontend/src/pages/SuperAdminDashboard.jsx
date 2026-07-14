import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSuperAdmin } from '../context/SuperAdminContext';
import { superAdmin } from '../api';
import { resolveUploadUrl } from '../api';
import './SuperAdminDashboard.css';

const ORG_TABS = [
  { id: 'pending', label: 'Pending Verification' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All Organizations' },
];

const TOP_TABS = [
  { id: 'orgs', label: 'Organizations' },
  { id: 'individuals', label: 'Individual Accounts' },
  { id: 'reports', label: 'Campaign Reports' },
];

export default function SuperAdminDashboard() {
  const { logout } = useSuperAdmin();
  const navigate = useNavigate();

  const [topTab, setTopTab] = useState('orgs');
  const handleLogout = async () => { await logout(); navigate('/super-admin/login'); };

  return (
    <main className="sa-page">
      <div className="container">
        <div className="sa-header fade-up">
          <div>
            <h1 className="section-title" style={{ marginBottom: 4 }}>Super Admin Panel</h1>
            <p className="sa-sub">Review organizations, manage individual account limits, and handle campaign reports.</p>
          </div>
          <button className="btn btn-outline" onClick={handleLogout}>Log Out</button>
        </div>

        <div className="admin-tabs">
          {TOP_TABS.map((t) => (
            <button key={t.id} className={`admin-tab ${topTab === t.id ? 'active' : ''}`} onClick={() => setTopTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {topTab === 'orgs' && <OrgsPanel />}
        {topTab === 'individuals' && <IndividualsPanel />}
        {topTab === 'reports' && <ReportsPanel />}
      </div>
    </main>
  );
}

function OrgsPanel() {
  const [tab, setTab] = useState('pending');
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    superAdmin.listOrgs(tab)
      .then(setOrgs)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const handleApprove = async (orgId) => {
    setBusyId(orgId);
    try {
      await superAdmin.approveOrg(orgId);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const openReject = (orgId) => { setRejectingId(orgId); setRejectReason(''); };

  const confirmReject = async (orgId) => {
    setBusyId(orgId);
    try {
      await superAdmin.rejectOrg(orgId, rejectReason);
      setRejectingId(null);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div className="admin-tabs admin-subtabs">
        {ORG_TABS.map((t) => (
          <button key={t.id} className={`admin-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="org-error-banner" style={{ margin: '16px 0' }}>{error}</div>}

      {loading ? (
        <div className="dash-empty"><p>Loading...</p></div>
      ) : orgs.length === 0 ? (
        <div className="dash-empty"><p>No organizations in this list.</p></div>
      ) : (
        <div className="sa-org-list">
          {orgs.map((org) => (
            <div key={org.id} className="sa-org-card">
              <div className="sa-org-top">
                <div>
                  <h3 className="sa-org-name">{org.orgName}</h3>
                  <p className="sa-org-contact">{org.contactName} · {org.email} · {org.phone}</p>
                </div>
                <span className={`status-pill ${org.status === 'approved' ? 'verified' : org.status === 'rejected' ? 'fake' : 'pending'}`}>
                  {org.status === 'approved' && 'Approved'}
                  {org.status === 'rejected' && 'Rejected'}
                  {org.status === 'pending' && 'Pending'}
                </span>
              </div>

              <div className="sa-org-details">
                <div className="sa-detail"><span>National ID / Citizenship</span><strong>{org.nationalId}</strong></div>
                <div className="sa-detail"><span>Company Reg. Number</span><strong>{org.companyRegNumber}</strong></div>
                <div className="sa-detail">
                  <span>Registration Certificate</span>
                  <a href={resolveUploadUrl(org.registrationCertificate)} target="_blank" rel="noreferrer" className="sa-doc-link">
                    View document
                  </a>
                </div>
                <div className="sa-detail"><span>Registered on</span><strong>{new Date(org.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</strong></div>
              </div>

              <div className="sa-org-details">
                <div className="sa-detail"><span>Subscription plan</span><strong>{org.planLabel || '—'}</strong></div>
                <div className="sa-detail"><span>Amount due</span><strong>{org.planAmount != null ? `Rs ${org.planAmount.toLocaleString('en-IN')}` : '—'}</strong></div>
                <div className="sa-detail"><span>Payment reference code</span><strong>{org.subscriptionVerificationCode || '—'}</strong></div>
                <div className="sa-detail">
                  <span>Subscription status</span>
                  <strong className={`sa-sub-status sa-sub-status-${org.subscriptionStatus}`}>{org.subscriptionStatus?.replace('_', ' ')}</strong>
                </div>
                {org.subscriptionExpiresAt && (
                  <div className="sa-detail"><span>Active until</span><strong>{new Date(org.subscriptionExpiresAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</strong></div>
                )}
              </div>
              <p className="sa-payment-hint">
                Check the organization's payment reference code against your bank statement before approving.
              </p>

              {org.status === 'rejected' && org.rejectionReason && (
                <p className="sa-reject-reason">Reason: {org.rejectionReason}</p>
              )}

              {org.status === 'pending' && (
                <div className="sa-org-actions">
                  {rejectingId === org.id ? (
                    <div className="sa-reject-form">
                      <input
                        className="admin-input"
                        placeholder="Reason for rejection (optional)"
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                      />
                      <button className="btn-verify fake" disabled={busyId === org.id} onClick={() => confirmReject(org.id)}>
                        Confirm Reject
                      </button>
                      <button className="btn btn-outline btn-sm" onClick={() => setRejectingId(null)}>Cancel</button>
                    </div>
                  ) : (
                    <>
                      <button className="btn-verify verified" disabled={busyId === org.id} onClick={() => handleApprove(org.id)}>
                        Approve
                      </button>
                      <button className="btn-verify fake" disabled={busyId === org.id} onClick={() => openReject(org.id)}>
                        Reject
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function IndividualsPanel() {
  const [individuals, setIndividuals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [newLimit, setNewLimit] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    superAdmin.listIndividuals()
      .then(setIndividuals)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const openEdit = (individual) => {
    setEditingId(individual.id);
    setNewLimit(String(individual.fundraisingLimit));
  };

  const saveLimit = async (individualId) => {
    setBusyId(individualId);
    try {
      await superAdmin.setIndividualLimit(individualId, Number(newLimit));
      setEditingId(null);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="tab-content fade-up">
      {error && <div className="org-error-banner" style={{ margin: '16px 0' }}>{error}</div>}
      {loading ? (
        <div className="dash-empty"><p>Loading...</p></div>
      ) : individuals.length === 0 ? (
        <div className="dash-empty"><p>No individual accounts yet.</p></div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead><tr><th>Name</th><th>Email</th><th>Fundraising Limit</th><th>Registered</th><th>Action</th></tr></thead>
            <tbody>
              {individuals.map((ind) => (
                <tr key={ind.id}>
                  <td>{ind.fullName}</td>
                  <td>{ind.email}</td>
                  <td>
                    {editingId === ind.id ? (
                      <input
                        className="admin-input"
                        style={{ width: 140 }}
                        type="number"
                        min="0"
                        value={newLimit}
                        onChange={(e) => setNewLimit(e.target.value)}
                      />
                    ) : (
                      `Rs ${ind.fundraisingLimit.toLocaleString('en-IN')}`
                    )}
                  </td>
                  <td>{new Date(ind.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</td>
                  <td>
                    {editingId === ind.id ? (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn-verify verified" disabled={busyId === ind.id} onClick={() => saveLimit(ind.id)}>Save</button>
                        <button className="btn btn-outline btn-sm" onClick={() => setEditingId(null)}>Cancel</button>
                      </div>
                    ) : (
                      <button className="btn btn-outline btn-sm" onClick={() => openEdit(ind)}>Change Limit</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ReportsPanel() {
  const [tab, setTab] = useState('pending');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    superAdmin.listReports(tab)
      .then(setReports)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const resolve = async (reportId, status) => {
    setBusyId(reportId);
    try {
      await superAdmin.resolveReport(reportId, status);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="tab-content fade-up">
      <div className="admin-tabs admin-subtabs">
        {['pending', 'reviewed', 'dismissed', 'all'].map((s) => (
          <button key={s} className={`admin-tab ${tab === s ? 'active' : ''}`} onClick={() => setTab(s)}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {error && <div className="org-error-banner" style={{ margin: '16px 0' }}>{error}</div>}

      {loading ? (
        <div className="dash-empty"><p>Loading...</p></div>
      ) : reports.length === 0 ? (
        <div className="dash-empty"><p>No reports in this list.</p></div>
      ) : (
        <div className="sa-org-list">
          {reports.map((r) => (
            <div key={r.id} className="sa-org-card">
              <div className="sa-org-top">
                <div>
                  <h3 className="sa-org-name">{r.campaignTitle}</h3>
                  <p className="sa-org-contact">Reason: {r.reason}</p>
                </div>
                <span className={`status-pill ${r.status === 'reviewed' ? 'verified' : r.status === 'dismissed' ? 'fake' : 'pending'}`}>
                  {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                </span>
              </div>
              {r.details && <p className="sa-report-details">{r.details}</p>}
              <div className="sa-org-details">
                <div className="sa-detail"><span>Reported by</span><strong>{r.reporterName || 'Anonymous'}</strong></div>
                {r.reporterEmail && <div className="sa-detail"><span>Contact email</span><strong>{r.reporterEmail}</strong></div>}
                <div className="sa-detail"><span>Submitted</span><strong>{new Date(r.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}</strong></div>
              </div>
              {r.status === 'pending' && (
                <div className="sa-org-actions">
                  <button className="btn-verify verified" disabled={busyId === r.id} onClick={() => resolve(r.id, 'reviewed')}>Mark Reviewed</button>
                  <button className="btn-verify fake" disabled={busyId === r.id} onClick={() => resolve(r.id, 'dismissed')}>Dismiss</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
