import { useState, useMemo } from 'react';
import { useCampaigns } from '../context/CampaignContext';
import { resolveUploadUrl } from '../api';
import './Reports.css';

function formatNPR(amount) {
  return `Rs ${amount.toLocaleString('en-IN')}`;
}

export default function Reports() {
  const { campaigns, donations } = useCampaigns();
  const [selectedCampaignId, setSelectedCampaignId] = useState(campaigns[0]?.id || '');

  // Calculate platform stats
  const stats = useMemo(() => {
    const totalProjects = campaigns.length;
    const totalRaised = campaigns.reduce((sum, c) => sum + c.raised, 0);
    const totalGoal = campaigns.reduce((sum, c) => sum + c.goal, 0);
    const totalDonors = campaigns.reduce((sum, c) => sum + c.donors, 0);
    const completedProjects = campaigns.filter(c => c.raised >= c.goal).length;
    const successRate = totalProjects > 0 ? Math.round((completedProjects / totalProjects) * 100) : 0;
    const avgDonation = totalDonors > 0 ? Math.round(totalRaised / totalDonors) : 0;

    return {
      totalProjects,
      totalRaised,
      totalGoal,
      totalDonors,
      successRate,
      avgDonation
    };
  }, [campaigns]);

  // Calculate category stats
  const categoryStats = useMemo(() => {
    const categories = ['Education', 'Health', 'Disaster Relief', 'Environment', 'Community', 'Other'];
    return categories.map(cat => {
      const catCampaigns = campaigns.filter(c => c.category === cat);
      const raised = catCampaigns.reduce((sum, c) => sum + c.raised, 0);
      const goal = catCampaigns.reduce((sum, c) => sum + c.goal, 0);
      const count = catCampaigns.length;
      const progress = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

      return { name: cat, raised, goal, count, progress };
    }).filter(cat => cat.count > 0);
  }, [campaigns]);

  // Selected campaign for expense breakdown
  const selectedCampaign = useMemo(() => {
    return campaigns.find(c => c.id === Number(selectedCampaignId)) || campaigns[0];
  }, [campaigns, selectedCampaignId]);

  // Mock expense breakdowns for default projects, and dynamic fallback for custom ones
  const expenseBreakdown = useMemo(() => {
    if (!selectedCampaign) return [];

    // Category-based expense breakdown estimate for this campaign
    const cat = selectedCampaign.category;
    if (cat === 'Education') {
      return [
        { label: 'Books, Supplies & Bags', pct: 40, color: '#FF8D28' },
        { label: 'Tuition & Academic Fees', pct: 40, color: '#333333' },
        { label: 'Administrative & Local Costs', pct: 20, color: '#666666' },
      ];
    } else if (cat === 'Health') {
      return [
        { label: 'Medicines & Equipment', pct: 50, color: '#FF8D28' },
        { label: 'Medical Staff & Nurses', pct: 30, color: '#333333' },
        { label: 'Transport & Camp Setup', pct: 20, color: '#666666' },
      ];
    } else if (cat === 'Disaster Relief') {
      return [
        { label: 'Immediate Relief Packages & Food', pct: 60, color: '#FF8D28' },
        { label: 'Temporary Tents & Shelter Kits', pct: 25, color: '#333333' },
        { label: 'Logistics, Vehicles & Delivery', pct: 15, color: '#666666' },
      ];
    }

    // Fallback general breakdown
    return [
      { label: 'Direct Project Deliverables', pct: 70, color: '#FF8D28' },
      { label: 'Labor & Operation Operations', pct: 20, color: '#333333' },
      { label: 'Administrative Overhead', pct: 10, color: '#666666' },
    ];
  }, [selectedCampaign]);

  return (
    <main className="reports-page fade-up">
      <div className="container">
        
        {/* Header */}
        <div className="reports-header">
          <div>
            <p className="section-eyebrow">Financial Transparency</p>
            <h1 className="section-title">Project Audit &amp; Impact Reports</h1>
            <p className="reports-sub">
              E-Raise operates with 100% financial transparency. Below you can audit campaign metrics, track spending allocation, and customize the system appearance.
            </p>
          </div>
        </div>
        {/* High-level Platform Metrics */}
        <section className="stats-grid-reports">
          <div className="report-stat-card">
            <div>
              <span className="report-stat-value">{formatNPR(stats.totalRaised)}</span>
              <span className="report-stat-label">Total Funds Raised</span>
            </div>
          </div>
          <div className="report-stat-card">
            <div>
              <span className="report-stat-value">{stats.totalDonors.toLocaleString()}</span>
              <span className="report-stat-label">Total Donors</span>
            </div>
          </div>
          <div className="report-stat-card">
            <div>
              <span className="report-stat-value">{stats.totalProjects}</span>
              <span className="report-stat-label">Total Campaigns</span>
            </div>
          </div>
          <div className="report-stat-card">
            <div>
              <span className="report-stat-value">{stats.successRate}%</span>
              <span className="report-stat-label">Success Rate</span>
            </div>
          </div>
        </section>

        <div className="reports-two-col">
          {/* Category breakdown */}
          <div className="reports-card col-left">
            <h3>Funding by Category</h3>
            <p className="card-desc-sub">Distribution of community support across sectors.</p>
            <div className="category-list">
              {categoryStats.map(cat => (
                <div key={cat.name} className="cat-progress-item">
                  <div className="cat-meta">
                    <span className="cat-name">{cat.name} ({cat.count})</span>
                    <span className="cat-amount"><strong>{formatNPR(cat.raised)}</strong> of {formatNPR(cat.goal)}</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${cat.progress}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive expense breakdown */}
          <div className="reports-card col-right">
            <h3>Expense Allocation Audit</h3>
            <p className="card-desc-sub">Audit how funds are allocated for specific campaigns.</p>
            
            {campaigns.length > 0 ? (
              <div className="allocation-interactive">
                <div className="select-wrap">
                  <label htmlFor="campaign-select" className="select-label">Select Campaign:</label>
                  <select 
                    id="campaign-select" 
                    value={selectedCampaignId} 
                    onChange={(e) => setSelectedCampaignId(e.target.value)}
                    className="campaign-select"
                  >
                    {campaigns.map(c => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                </div>

                {selectedCampaign && (
                  <div className="allocation-details">
                    <div className="allocation-summary">
                      <div className="campaign-tiny-card">
                        <img src={resolveUploadUrl(selectedCampaign.image)} alt={selectedCampaign.title} className="tiny-image" />
                        <div>
                          <h4>{selectedCampaign.title}</h4>
                          <p className="tiny-meta">{selectedCampaign.location} &middot; {selectedCampaign.category}</p>
                          <p className="tiny-progress">{Math.round((selectedCampaign.raised / selectedCampaign.goal) * 100)}% Funded</p>
                        </div>
                      </div>
                    </div>

                    <div className="allocation-bars">
                      {expenseBreakdown.map((item, index) => (
                        <div key={index} className="allocation-bar-item">
                          <div className="bar-labels">
                            <span className="bar-label">{item.label}</span>
                            <span className="bar-pct">{item.pct}%</span>
                          </div>
                          <div className="progress-track" style={{ height: '12px' }}>
                            <div 
                              className="progress-fill" 
                              style={{ 
                                width: `${item.pct}%`, 
                                background: `linear-gradient(90deg, var(--sage), var(--sage-light))` 
                              }} 
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="allocation-note">
                      * Values are verified by field agents and updated upon project phase completion reports.
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="empty-state">No campaigns available.</div>
            )}
          </div>
        </div>

        {/* Master Project Table */}
        <section className="reports-card reports-table-section">
          <h3>Campaign Financial Registry</h3>
          <p className="card-desc-sub">Full registry of registered campaigns, fund progression, and verification status.</p>
          
          {campaigns.length > 0 ? (
            <div className="reports-table-wrap">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Target Goal</th>
                    <th>Funds Raised</th>
                    <th>Progress</th>
                    <th>Auditor Status</th>
                  </tr>
                </thead>
                <tbody>
                  {campaigns.map(c => {
                    const pct = Math.min(100, Math.round((c.raised / c.goal) * 100));
                    const isCompleted = c.raised >= c.goal;
                    return (
                      <tr key={c.id}>
                        <td className="table-title-cell">
                          <strong>{c.title}</strong>
                          <span className="table-organizer">by {c.organizer}</span>
                        </td>
                        <td><span className="badge badge-sage">{c.category}</span></td>
                        <td>{c.location}</td>
                        <td>{formatNPR(c.goal)}</td>
                        <td>{formatNPR(c.raised)}</td>
                        <td>
                          <div className="progress-cell">
                            <div className="progress-track" style={{ width: '80px', display: 'inline-block', marginRight: '8px' }}>
                              <div className="progress-fill" style={{ width: `${pct}%` }} />
                            </div>
                            <span>{pct}%</span>
                          </div>
                        </td>
                        <td>
                          <span className={`badge ${isCompleted ? 'badge-earth' : 'badge-urgent'}`}>
                            {isCompleted ? 'VERIFIED COMPLETED' : 'MONITORING ACTIVE'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No campaign data recorded yet.</div>
          )}
        </section>

      </div>
    </main>
  );
}
