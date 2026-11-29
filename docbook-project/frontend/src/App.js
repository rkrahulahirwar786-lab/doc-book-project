import React, { useContext, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, NavLink } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import NotFound from './pages/NotFound';
import { LogoIcon, MenuIcon } from './components/Icons';

function Header() {
  const { user, logout } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className={`site-header${open ? ' open' : ''}`}>
      <div className="inner">
        <Link to="/" className="brand" onClick={close}><LogoIcon /> DocBook</Link>
        <button className="btn ghost menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}><MenuIcon /></button>
        <nav className="nav-links" aria-label="Main" onClick={close}>
          <NavLink to="/" end>Doctors</NavLink>
          {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          {!user && <NavLink to="/login">Log in</NavLink>}
          {!user && <NavLink to="/register">Register</NavLink>}
        </nav>
        {user && (
          <div className="nav-user">
            <div className="who"><b>{user.name}</b><span>{user.role}</span></div>
            <button className="btn secondary sm" onClick={() => { close(); logout(); }}>Log out</button>
          </div>
        )}
      </div>
    </header>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="app">
          <a className="skip-link" href="#main">Skip to content</a>
          <Header />
          <main id="main" className="container">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <footer className="site-footer">DocBook · Doctor appointment booking</footer>
        </div>
      </Router>
    </AuthProvider>
  );
}
