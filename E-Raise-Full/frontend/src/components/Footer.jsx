import { Link, useNavigate, useLocation } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToSection = (sectionId) => {
    // If not on home page, navigate there first, then scroll
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    } else {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <span className="logo-leaf">🤝</span>
          <span className="logo-text"><span className="logo-e">E-</span>Raise</span>
          <p className="footer-tagline">
            A transparent, community-powered fundraising platform for Nepal.
          </p>
        </div>

        <div className="footer-links">
          <h4>Explore</h4>
          <Link to="/campaigns">All Campaigns</Link>
          <Link to="/how-it-works">How It Works</Link>
          <Link to="/start-campaign">Start a Campaign</Link>
          <Link to="/reports">Reports</Link>
        </div>

        <div className="footer-links">
          <h4>Navigate</h4>
          <button className="footer-link-btn" onClick={() => scrollToSection('hero-section')}>Home</button>
          <button className="footer-link-btn" onClick={() => scrollToSection('featured-section')}>Featured Campaigns</button>
          <button className="footer-link-btn" onClick={() => scrollToSection('how-section')}>How It Works</button>
          <button className="footer-link-btn" onClick={() => scrollToSection('cta-section')}>Start Fundraising</button>
        </div>

        <div className="footer-links">
          <h4>Account</h4>
          <Link to="/donor-login">Donor Login</Link>
          <Link to="/org-login">Organization Login</Link>
          <Link to="/dashboard">Organization Dashboard</Link>
        </div>

        <div className="footer-links">
          <h4>Contact</h4>
          <p className="footer-contact-line">Phone: 9843458722</p>
          <p className="footer-contact-line">New Baneshwor, Kathmandu</p>
        </div>
      </div>
      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} E-Raise. All rights reserved.</p>
        <Link to="/super-admin/login" className="footer-superadmin-link">Platform Owner Login</Link>
      </div>
    </footer>
  );
}
