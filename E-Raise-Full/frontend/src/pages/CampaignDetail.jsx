import { useState, useEffect } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import DonateModal from '../components/DonateModal';
import { useCampaigns } from '../context/CampaignContext';
import { resolveUploadUrl } from '../api';
import './CampaignDetail.css';

function formatNPR(amount) {
  return `Rs ${amount.toLocaleString('en-IN')}`;
}

export default function CampaignDetail() {
  const { id } = useParams();
  const { campaigns, fetchCampaignDonations } = useCampaigns();
  const campaign = campaigns.find((c) => c.id === Number(id));
  const [modalOpen, setModalOpen] = useState(false);
  const [verifiedDonations, setVerifiedDonations] = useState([]);

  useEffect(() => {
    if (id) {
      fetchCampaignDonations(id).then(setVerifiedDonations).catch(console.error);
    }
  }, [id]);

  if (!campaign) return <Navigate to="/campaigns" replace />;

  const pct = Math.min(100, Math.round((campaign.raised / campaign.goal) * 100));
  const funded = campaign.daysLeft === 0 && campaign.raised >= campaign.goal;

  return (
    <main className="detail-page">
      <div className="container detail-layout">
        <div className="detail-main">
          <div className="detail-breadcrumb"><Link to="/campaigns">← All Campaigns</Link></div>
          <div className="detail-badges">
            <span className="badge badge-sage">{campaign.category}</span>
            {campaign.urgent && <span className="badge badge-urgent">Urgent</span>}
            {funded && <span className="badge badge-earth">Fully Funded</span>}
          </div>
          <h1 className="detail-title">{campaign.title}</h1>
          <p className="detail-meta">{campaign.location} &nbsp;·&nbsp; Organised by <strong>{campaign.organizer}</strong></p>
          <img src={resolveUploadUrl(campaign.image)} alt={campaign.title} className="detail-image" />
          <div className="detail-body">
            {(campaign.longDescription || campaign.description || '').split('\n\n').map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          {campaign.bankName && (
            <div className="campaign-payment-info">
              <h3 className="updates-title">Payment Details</h3>
              <div className="campaign-bank-card">
                <div className="bank-detail-row"><span>Bank</span><strong>{campaign.bankName}</strong></div>
                <div className="bank-detail-row"><span>Account Name</span><strong>{campaign.accountHolder}</strong></div>
                <div className="bank-detail-row"><span>Account No.</span><strong>{campaign.bankAccount}</strong></div>
              </div>
              {campaign.qrImage && (
                <div className="campaign-qr">
                  <p style={{ fontSize: '0.85rem', color: 'var(--ink-mid)', marginBottom: '8px' }}>Scan to Pay:</p>
                  <img src={resolveUploadUrl(campaign.qrImage)} alt="QR" className="campaign-qr-img" onError={e => e.target.style.display='none'} />
                </div>
              )}
            </div>
          )}

          {campaign.updates?.length > 0 && (
            <div className="updates-section">
              <h3 className="updates-title">Campaign Updates</h3>
              {campaign.updates.map((u, i) => (
                <div key={i} className="update-item">
                  <span className="update-date">{new Date(u.date).toDateString()}</span>
                  <p>{u.text}</p>
                </div>
              ))}
            </div>
          )}

          {verifiedDonations.length > 0 && (
            <div className="updates-section">
              <h3 className="updates-title">Verified Donors</h3>
              <p className="verified-note">These donations have been verified by the campaign admin.</p>
              {verifiedDonations.slice(0, 8).map((d) => (
                <div key={d.id} className="donor-item">
                  <div className="donor-avatar">{(d.donorName || 'A').charAt(0)}</div>
                  <div>
                    <p className="donor-name">
                      <strong>{d.donorName}</strong> donated <strong>{formatNPR(d.amount)}</strong>
                      <span className="donor-verified-badge">Verified</span>
                    </p>
                    {d.message && <p className="donor-msg">"{d.message}"</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <aside className="detail-sidebar">
          <div className="sidebar-card">
            <div className="sidebar-amount">{formatNPR(campaign.raised)}</div>
            <div className="sidebar-goal">raised of {formatNPR(campaign.goal)} goal</div>
            <div className="progress-track" style={{ margin: '14px 0 10px' }}>
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="sidebar-stats">
              <span>{pct}% funded</span>
              <span>{campaign.donors} verified donors</span>
              <span>{campaign.daysLeft > 0 ? `${campaign.daysLeft} days left` : 'Ended'}</span>
            </div>
            {!funded && (
              <button className="btn btn-primary btn-lg sidebar-donate" onClick={() => setModalOpen(true)}>
                Donate Now
              </button>
            )}
            <button className="btn btn-outline sidebar-donate" onClick={() => { navigator.clipboard?.writeText(window.location.href); alert('Link copied!'); }}>
              Share this campaign
            </button>
          </div>
        </aside>
      </div>

      {modalOpen && (
        <DonateModal campaign={campaign} onClose={() => setModalOpen(false)} onSuccess={() => fetchCampaignDonations(id).then(setVerifiedDonations)} />
      )}
    </main>
  );
}
