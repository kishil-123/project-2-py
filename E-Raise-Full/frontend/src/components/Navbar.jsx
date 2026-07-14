import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useIndividualAuth } from '../context/IndividualAuthContext';
import './Navbar.css';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { isAuthenticated: isOrgAuthenticated, org, logout } = useAuth();
  const { isAuthenticated: isIndividualAuthenticated, account, logout: individualLogout } = useIndividualAuth();
  const navigate = useNavigate();

  const links = [
    { to: '/',         label: 'Home' },
    { to: '/campaigns', label: 'Campaigns' },
    { to: '/reports',   label: 'Reports' },
    { to: '/how-it-works', label: 'How It Works' },
  ];

  const handleOrgLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  const handleIndividualLogout = () => {
    individualLogout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-logo">
          <span className="logo-leaf">🤝</span>
          <span className="logo-text"><span className="logo-e">E-</span>Raise</span>
        </Link>

        <nav className={`navbar-links ${menuOpen ? 'open' : ''}`}>
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={`navbar-link ${pathname === l.to ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/start-campaign"
            className="btn btn-primary"
            onClick={() => setMenuOpen(false)}
          >
            Start a Campaign
          </Link>

          {isOrgAuthenticated ? (
            <div className="navbar-org">
              <Link
                to="/dashboard"
                className="navbar-link navbar-org-name"
                onClick={() => setMenuOpen(false)}
              >
                {org?.orgName || org?.contactName}
              </Link>
              <button className="navbar-logout" onClick={handleOrgLogout}>Log Out</button>
            </div>
          ) : isIndividualAuthenticated ? (
            <div className="navbar-org">
              <span className="navbar-link navbar-org-name">{account?.fullName}</span>
              <button className="navbar-logout" onClick={handleIndividualLogout}>Log Out</button>
            </div>
          ) : (
            <div className="navbar-login-links">
              <Link
                to="/donor-login"
                className="navbar-link"
                onClick={() => setMenuOpen(false)}
              >
                Donor Login
              </Link>
              <Link
                to="/org-login"
                className="btn btn-outline"
                onClick={() => setMenuOpen(false)}
              >
                Organization Login
              </Link>
            </div>
          )}
        </nav>

        <button
          className="hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          <span /><span /><span />
        </button>
      </div>
    </header>
  );
}
