import { Link } from 'react-router-dom';
import CampaignCard from '../components/CampaignCard';
import { stats } from '../data/campaigns';
import { useCampaigns } from '../context/CampaignContext';
import './Home.css';

export default function Home() {
  const { campaigns, theme, setTheme } = useCampaigns();
  const featured = campaigns.filter((c) => c.urgent || c.raised / c.goal > 0.5).slice(0, 3);

  const themes = {
    'orange-black': { label: 'Bold Sunset', colors: ['#FF8D28', '#000000'] },
    'classic-sage': { label: 'Classic Rose', colors: ['#C2415A', '#E0972C'] },
    'forest-fresh': { label: 'Forest Fresh', colors: ['#2E7D32', '#1565C0'] },
  };

  return (
    <main className="home">
      {/* ── Hero ── */}
      <section className="hero" id="hero-section">
        <div className="container hero-inner">
          <div className="hero-text fade-up">
            <p className="section-eyebrow">Fundraising for Nepal</p>
            <h1 className="hero-headline">
              Compassion finds<br />
              <em>a way forward.</em>
            </h1>
            <p className="hero-sub">
              E-Raise connects generous hearts with verified campaigns across Nepal —
              education, health, disaster relief, and more. 100% transparent.
            </p>
            <div className="hero-actions">
              <Link to="/campaigns" className="btn btn-primary btn-lg">Explore Campaigns</Link>
              <Link to="/start-campaign" className="btn btn-outline btn-lg">Start a Campaign</Link>
            </div>
          </div>
          <div className="hero-image-wrap fade-up" style={{ animationDelay: '0.15s' }}>
            <img src="https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?w=900&q=80" alt="Children in Nepal" className="hero-image" />
            <div className="hero-pill">
              <span className="pill-dot" />
              <span>92,000+ lives touched</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="stats-band">
        <div className="container stats-grid">
          {stats.map((s) => (
            <div key={s.label} className="stat-item">
              <span className="stat-value">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── Theme Customizer (moved from Reports) ── */}
      <section className="theme-strip" id="theme-section">
        <div className="container">
          <div className="theme-strip-inner">
            <div className="theme-strip-text">
              <span className="theme-strip-label">Choose your theme</span>
            </div>
            <div className="theme-strip-options">
              {Object.entries(themes).map(([key, t]) => (
                <button
                  key={key}
                  className={`theme-pill ${theme === key ? 'active' : ''}`}
                  onClick={() => setTheme(key)}
                >
                  <span className="theme-pill-dot" style={{ background: t.colors[0] }} />
                  <span className="theme-pill-dot" style={{ background: t.colors[1] }} />
                  <span>{t.label}</span>
                  {theme === key && <span className="theme-pill-check">✓</span>}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured ── */}
      <section className="featured section-pad" id="featured-section">
        <div className="container">
          <p className="section-eyebrow">Campaigns that need you now</p>
          <h2 className="section-title">Urgent &amp; Trending</h2>
          <div className="cards-grid" style={{ marginTop: '36px' }}>
            {featured.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: '44px' }}>
            <Link to="/campaigns" className="btn btn-outline btn-lg">See All Campaigns</Link>
          </div>
        </div>
      </section>

      {/* ── How It Works ── */}
      <section className="how section-pad" id="how-section">
        <div className="container">
          <p className="section-eyebrow">Simple by design</p>
          <h2 className="section-title">How E-Raise works</h2>
          <div className="steps-grid">
            {[
              { title: 'Create a campaign', desc: 'Fill out a short form describing your cause, goal, and how funds will be used.' },
              { title: 'Share your page', desc: 'Every campaign gets a shareable link. Post it on social media or WhatsApp.' },
              { title: 'Receive donations', desc: 'Donors give any amount. All transactions are logged and publicly visible.' },
              { title: 'Reach your goal', desc: 'Funds are released when you hit the target, with a full expense report.' },
            ].map((step, i) => (
              <div key={i} className="step-card">
                <span className="step-icon">{i + 1}</span>
                <h3 className="step-title">{step.title}</h3>
                <p className="step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <Link to="/how-it-works" className="btn btn-outline">Learn more →</Link>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="cta-banner" id="cta-section">
        <div className="container cta-inner">
          <div>
            <h2 className="cta-headline">Have a cause close to your heart?</h2>
            <p className="cta-sub">Starting a campaign takes less than 5 minutes.</p>
          </div>
          <Link to="/start-campaign" className="btn btn-lg" style={{ background: '#fff', color: 'var(--sage)', fontWeight: 700 }}>
            Start Fundraising Free
          </Link>
        </div>
      </section>
    </main>
  );
}
