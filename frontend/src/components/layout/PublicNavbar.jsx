import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Lock, LogIn, UserPlus, LayoutDashboard } from 'lucide-react';
import Logo from '../common/Logo';
import { useAuth, getDashboardHome } from '../../context/AuthContext';

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { label: 'Home', href: '/#home' },
    { label: 'About', href: '/#about' },
    { label: 'How It Works', href: '/#how-it-works' },
    { label: 'Challenges', href: '/#challenges' },
    { label: 'Contact', href: '/#contact' },
  ];

  const handleNavClick = (e, href) => {
    setMobileOpen(false);
    const [path, hash] = href.split('#');
    if (location.pathname === '/' && hash) {
      e.preventDefault();
      const el = document.getElementById(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else if (hash) {
      e.preventDefault();
      navigate('/');
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" onClick={() => setMobileOpen(false)}>
          <Logo />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className="text-sm font-medium text-slate-600 transition hover:text-[#102B4E]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <Link to={getDashboardHome(user.role)} className="btn-teal">
              <LayoutDashboard className="h-4 w-4" />
              Go to {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Panel
            </Link>
          ) : (
            <>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#102B4E]"
                title="Authorized Administrator Portal"
              >
                <Lock className="h-3.5 w-3.5 text-[#16A6A0]" />
                Admin Login
              </Link>
              <Link to="/login" className="btn-outline py-2">
                <LogIn className="h-4 w-4" />
                Login
              </Link>
              <Link to="/register" className="btn-primary py-2">
                <UserPlus className="h-4 w-4" />
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {user ? (
              <Link
                to={getDashboardHome(user.role)}
                onClick={() => setMobileOpen(false)}
                className="btn-teal w-full"
              >
                <LayoutDashboard className="h-4 w-4" />
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-outline w-full">
                  Login
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Register
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  <Lock className="h-3.5 w-3.5 text-[#16A6A0]" />
                  Admin Login
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
