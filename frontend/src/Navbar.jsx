// src/Navbar.jsx
import { useState, useEffect } from 'react'; // Import useState and useEffect
import { Link, useLocation } from 'react-router-dom';
import './Navbar.css'; // We'll update this CSS file next

function Navbar({ onLogout }) {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // State for mobile menu

  const navLinks = [
    { path: '/', label: 'Home' },
    { path: '/insights', label: 'Insights' },
    { path: '/chat', label: 'Chat' },
    { path: '/history', label: 'History' },
    { path: '/charts', label: 'Charts' },
  ];

  // Close mobile menu if the route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">Nova AI</div>

      {/* --- Hamburger Button (Mobile Only) --- */}
      <button className="hamburger-button" onClick={toggleMobileMenu}>
        {/* Simple hamburger icon using divs */}
        <div></div>
        <div></div>
        <div></div>
      </button>

      {/* --- Desktop Links (Hidden on Mobile) --- */}
      <ul className="navbar-links desktop-links">
        {navLinks.map(link => (
          <li key={link.path}>
            <Link
              to={link.path}
              className={location.pathname === link.path ? 'active' : ''}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>

      {/* --- Desktop Logout Button (Hidden on Mobile) --- */}
      <button onClick={onLogout} className="navbar-logout desktop-logout btn btn-danger">
        Log Out
      </button>

      {/* --- Mobile Menu Overlay --- */}
      {/* Conditionally add 'open' class based on state */}
      <div className={`mobile-menu ${isMobileMenuOpen ? 'open' : ''}`}>
        <button className="close-button" onClick={toggleMobileMenu}>
          &times; {/* Simple 'X' close icon */}
        </button>
        <ul className="navbar-links mobile-nav-links">
           {navLinks.map(link => (
            <li key={link.path}>
              <Link
                to={link.path}
                className={location.pathname === link.path ? 'active' : ''}
                onClick={toggleMobileMenu} // Close menu on link click
              >
                {link.label}
              </Link>
            </li>
           ))}
        </ul>
        {/* Mobile Logout Button */}
        <button onClick={() => { onLogout(); toggleMobileMenu(); }} className="navbar-logout mobile-logout btn btn-danger">
            Log Out
        </button>
      </div>
    </nav>
  );
}

export default Navbar;