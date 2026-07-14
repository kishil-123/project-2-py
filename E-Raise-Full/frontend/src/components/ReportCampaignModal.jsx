import { useState, useEffect } from 'react';
import { campaigns as campaignsApi } from '../api';
import './ReportCampaignModal.css';

export default function ReportCampaignModal({ campaign, onClose }) {
  const [reasons, setReasons] = useState([]);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [reporterName, setReporterName] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    campaignsApi.getReportReasons().then(setReasons).catch(() => setReasons([]));
  }, []);

  const handleSend = async () => {
    if (!reason) {
      setError('Please select a reason for the report.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await campaignsApi.reportCampaign(campaign.id, {
        reason,
        details,
        reporterName: reporterName || undefined,
        reporterEmail: reporterEmail || undefined,
      });
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send the report. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal report-modal">
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

        {sent ? (
          <div className="modal-body modal-success fade-up">
            <h2 className="modal-title">Report sent</h2>
            <p className="success-msg">
              Thanks for looking out. Our super admin team will review{' '}
              <strong>{campaign.title}</strong> and take action if needed.
            </p>
            <button className="btn btn-primary btn-lg modal-cta" onClick={onClose}>Close</button>
          </div>
        ) : (
          <div className="modal-body fade-up">
            <p className="modal-eyebrow">Report a problem with</p>
            <h2 className="modal-title">{campaign.title}</h2>
            <p className="report-modal-sub">
              This sends a report directly to the E-Raise super admin for review — the campaign
              stays live while they look into it.
            </p>

            <label className="modal-label">
              Reason *
              <select className="modal-input" value={reason} onChange={(e) => setReason(e.target.value)}>
                <option value="">Select a reason</option>
                {reasons.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>

            <label className="modal-label">
              Describe what's wrong *
              <textarea
                className="modal-input modal-textarea"
                rows={4}
                placeholder="Tell us what you noticed — the more detail, the faster we can review it."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
              />
            </label>

            <div className="report-modal-row">
              <label className="modal-label">
                Your name (optional)
                <input
                  className="modal-input"
                  type="text"
                  placeholder="So we can follow up"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                />
              </label>
              <label className="modal-label">
                Your email (optional)
                <input
                  className="modal-input"
                  type="email"
                  placeholder="you@example.com"
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                />
              </label>
            </div>

            {error && <p className="modal-error">{error}</p>}

            <button className="btn btn-primary btn-lg modal-cta" onClick={handleSend} disabled={submitting}>
              {submitting ? 'Sending…' : 'Send Report to Super Admin'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
