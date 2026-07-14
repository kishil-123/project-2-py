import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveUploadUrl } from '../api';
import ReportCampaignModal from './ReportCampaignModal';
import './CampaignCard.css';

function formatNPR(amount) {
  if (amount >= 100000) return `Rs ${(amount / 100000).toFixed(1)} L`;
  return `Rs ${amount.toLocaleString('en-IN')}`;
}

export default function CampaignCard({ campaign }) {
  const { id, title, description, goal, raised, donors, daysLeft, category, location, image, urgent } = campaign;
  const pct = Math.min(100, Math.round((raised / goal) * 100));
  const funded = daysLeft === 0 && raised >= goal;

  const [menuOpen, setMenuOpen] = useState(false);
  const [showReport, setShowReport] = useState(false);

  return (
    <article className="card">
      <Link to={`/campaign/${id}`} className="card-image-wrap">
        <img src={resolveUploadUrl(image)} alt={title} className="card-image" loading="lazy" />
        <div className="card-badges">
          <span className="badge badge-sage">{category}</span>
          {urgent && <span className="badge badge-urgent">Urgent</span>}
          {funded && <span className="badge badge-earth">Funded</span>}
        </div>

        {/* Three-dot menu */}
        <div className="card-menu-wrap">
          <button
            className="card-menu-btn"
            aria-label="Campaign options"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen((v) => !v); }}
          >
            ⋮
          </button>
          {menuOpen && (
            <>
              <div className="card-menu-backdrop" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen(false); }} />
              <div className="card-menu-dropdown">
                <button
                  className="card-menu-item"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setMenuOpen(false);
                    setShowReport(true);
                  }}
                >
                  Report this campaign
                </button>
              </div>
            </>
          )}
        </div>
      </Link>

      <div className="card-body">
        <p className="card-location">{location}</p>
        <Link to={`/campaign/${id}`}>
          <h3 className="card-title">{title}</h3>
        </Link>
        <p className="card-desc">{description}</p>

        <div className="card-progress">
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="card-stats">
            <span className="stat-raised">{formatNPR(raised)} raised</span>
            <span className="stat-pct">{pct}%</span>
          </div>
          <div className="card-meta">
            <span>{donors} donors</span>
            <span>{daysLeft > 0 ? `${daysLeft} days left` : funded ? 'Campaign ended' : `${daysLeft} days left`}</span>
          </div>
        </div>

        <Link to={`/campaign/${id}`} className="btn btn-primary card-cta">
          {funded ? 'View Campaign' : 'Donate Now'}
        </Link>
      </div>

      {showReport && (
        <ReportCampaignModal campaign={campaign} onClose={() => setShowReport(false)} />
      )}
    </article>
  );
}
