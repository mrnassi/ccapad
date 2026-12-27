import React, { useEffect, useState } from 'react';
import { ArrowUp, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  currentPath: string;
  navigate: (path: string) => void;
  children: React.ReactNode;
}

const NAV_LINKS = [
  { label: 'Discover', path: '/opportunities' },
  { label: 'Resources', path: '/resources' },
  { label: 'AI Assistant', path: '/ai-assistant' },
  { label: 'NGO Studio', path: '/ngo-studio' },
  { label: 'About', path: '/about' },
];

export function Layout({ currentPath, navigate, children }: LayoutProps) {
  const { user, isAdmin, authError, clearAuthError } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const [cookieDismissed, setCookieDismissed] = useState(() => {
    try {
      return window.localStorage.getItem('ccapad_cookie_ack') === 'true';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      setShowBackTop(y > 520);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLink = (path: string) => {
    setMobileOpen(false);
    navigate(path);
  };

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (user) {
      navigate(isAdmin ? '/admin' : '/dashboard');
    } else {
      navigate('/login');
    }
  };

  const ackCookies = () => {
    try {
      window.localStorage.setItem('ccapad_cookie_ack', 'true');
    } catch {
      // ignore storage failure
    }
    setCookieDismissed(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#171C19]">
      {/* Strictly 3-zone Top Bar Contract */}
      <header
        className={`sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b transition-shadow duration-200 ${
          scrolled ? 'border-[#D4CFC4] shadow-[0_6px_22px_-16px_rgba(17,42,28,0.28)]' : 'border-[#E3E0D8]'
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 right-0 h-[2px] bg-[#134E2E] origin-left transition-transform duration-100 pointer-events-none"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => handleLink('/')}
            className="font-display text-xl font-bold tracking-tight text-[#134E2E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134E2E]"
          >
            CCAPAD Hub
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525C55]">
            {NAV_LINKS.map((item) => {
              const active =
                currentPath === item.path ||
                (item.path === '/opportunities' && currentPath.startsWith('/opportunities'));
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleLink(item.path)}
                  className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer border-b ${
                    active
                      ? 'text-[#134E2E] border-[#134E2E]'
                      : 'border-transparent hover:text-[#171C19] hover:border-[#C7C2B6]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#134E2E] hover:bg-[#0E3B22] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#134E2E]"
            >
              {user ? (isAdmin ? 'Admin Portal' : 'Dashboard') : 'Sign In'}
            </button>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#171C19] hover:bg-[#F2F5F2] cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#E3E0D8] bg-white px-5 py-4 space-y-2 page-enter">
            <button
              type="button"
              onClick={() => handleLink('/')}
              className="block w-full text-left py-2 text-sm font-medium text-[#171C19] border-b border-[#F1EFE9]"
            >
              Home
            </button>
            {NAV_LINKS.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className="block w-full text-left py-2 text-sm font-medium text-[#171C19] border-b border-[#F1EFE9]"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleLink('/submit')}
              className="block w-full text-left py-2 text-sm font-medium text-[#525C55] border-b border-[#F1EFE9]"
            >
              Submit an Opportunity
            </button>
            {user && (
              <button
                type="button"
                onClick={() => handleLink('/dashboard')}
                className="block w-full text-left py-2 text-sm font-medium text-[#525C55] border-b border-[#F1EFE9]"
              >
                My Account Dashboard
              </button>
            )}
            {!user && (
              <button
                type="button"
                onClick={() => handleLink('/register')}
                className="block w-full text-left py-2 text-sm font-medium text-[#134E2E] border-b border-[#F1EFE9]"
              >
                Create Account
              </button>
            )}
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="w-full mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#134E2E] hover:bg-[#0E3B22]"
            >
              {user ? (isAdmin ? 'Admin Portal' : 'Dashboard') : 'Sign In'}
            </button>
          </div>
        )}
      </header>

      {authError && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border-b border-[#FECACA] text-[#991B1B] px-5 py-2.5 text-xs flex items-center justify-between gap-4"
        >
          <span>{authError}</span>
          <button
            type="button"
            onClick={clearAuthError}
            className="font-semibold underline whitespace-nowrap cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Institutional Editorial Footer */}
      <footer className="bg-[#112A1C] text-[#E6ECE7] mt-20">
        <div className="max-w-7xl mx-auto px-5 md:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-4">
            <h3 className="font-display text-2xl font-semibold text-white">CCAPAD Opportunity Hub</h3>
            <p className="text-sm text-[#C3CFC6] leading-relaxed max-w-md">
              An initiative of the Centre for Community Action for Peace and Development (CCAPAD),
              established in 2010 in Nigeria to advance peacebuilding, inclusive governance, women and
              youth empowerment, and resilient communities.
            </p>
            <p className="text-xs text-[#9EB0A3]">
              Jos, Plateau State &amp; Mubi, Adamawa State, Nigeria ·{' '}
              <a
                href="https://ccapadngo.org"
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 text-white hover:text-[#CFE3D4]"
              >
                ccapadngo.org
              </a>
            </p>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9EB0A3]">Opportunities</p>
            <ul className="space-y-2 text-sm text-[#D6DFD8]">
              {['Grants', 'Scholarships', 'Jobs', 'Fellowships', 'Training'].map((cat) => (
                <li key={cat}>
                  <button
                    type="button"
                    onClick={() => navigate(`/opportunities/${cat.toLowerCase()}`)}
                    className="hover:text-white cursor-pointer"
                  >
                    {cat}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9EB0A3]">Platform</p>
            <ul className="space-y-2 text-sm text-[#D6DFD8]">
              <li>
                <button type="button" onClick={() => navigate('/resources')} className="hover:text-white cursor-pointer">
                  NGO Resources
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/ai-assistant')} className="hover:text-white cursor-pointer">
                  AI Assistant
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/ngo-studio')} className="hover:text-white cursor-pointer">
                  NGO AI Studio
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/submit')} className="hover:text-white cursor-pointer">
                  Submit Opportunity
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/register')} className="hover:text-white cursor-pointer">
                  Create Account
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/dashboard')} className="hover:text-white cursor-pointer">
                  My Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#9EB0A3]">Trust &amp; Governance</p>
            <ul className="space-y-2 text-sm text-[#D6DFD8]">
              <li>
                <button type="button" onClick={() => navigate('/about')} className="hover:text-white cursor-pointer">
                  About CCAPAD
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/privacy')} className="hover:text-white cursor-pointer">
                  Privacy Policy (NDPA 2023)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/terms')} className="hover:text-white cursor-pointer">
                  Terms of Use
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate('/unsubscribe')} className="hover:text-white cursor-pointer">
                  Newsletter Unsubscribe
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button type="button" onClick={() => navigate('/admin')} className="hover:text-white cursor-pointer font-semibold">
                    Administrator Portal
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-5 md:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9EB0A3]">
            <span>© {new Date().getFullYear()} Centre for Community Action for Peace and Development (CCAPAD).</span>
            <span>Always verify final deadlines and eligibility on official source portals.</span>
          </div>
        </div>
      </footer>

      {/* Subtle Scroll-to-Top Button */}
      {showBackTop && (
        <button
          type="button"
          aria-label="Scroll back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-20 md:bottom-6 right-5 z-30 w-10 h-10 bg-[#134E2E] text-white hover:bg-[#0E3B22] shadow-md flex items-center justify-center cursor-pointer btn-press page-enter"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}

      {/* Subtle NDPA 2023 Cookie / Privacy Notice */}
      {!cookieDismissed && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:max-w-md z-50 bg-white border border-[#D4CFC4] shadow-sm p-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <p className="text-xs text-[#525C55] leading-relaxed">
            We use essential browser storage for sign-in and preferences in line with the Nigeria Data Protection Act 2023.{' '}
            <button type="button" onClick={() => navigate('/privacy')} className="text-[#134E2E] underline cursor-pointer">
              Learn more
            </button>
          </p>
          <button
            type="button"
            onClick={ackCookies}
            className="px-3.5 py-1.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Got it
          </button>
        </div>
      )}
    </div>
  );
}
