import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-brand">ShiftBrief</div>
      <nav className="navbar-links">
        <NavLink to="/" end>
          Dashboard
        </NavLink>
        <NavLink to="/incidents">Incidents</NavLink>
        <NavLink to="/handovers">Handovers</NavLink>
        <NavLink to="/runbooks">Runbooks</NavLink>
      </nav>
      <div className="navbar-user">
        <span>
          {user?.name} ({user?.role})
        </span>
        <button className="btn btn-secondary" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}