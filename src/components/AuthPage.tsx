import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Lock, Mail, MapPin, Building2, Phone, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthPageProps {
  initialMode?: 'register' | 'login';
  onNavigate: (path: string) => void;
}

export function AuthPage({ initialMode = 'register', onNavigate }: AuthPageProps) {
  const {
    user,
    isAdmin,
    isSigningIn,
    authError,
    clearAuthError,
    signIn,
    signInWithEmail,
    registerWithEmail,
  } = useAuth();

  const [mode, setMode] = useState<'register' | 'login'>(initialMode);
  const [showPassword, setShowPassword] = useState(false);

  // Registration fields
  const [fullName, setFullName] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [address, setAddress] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setFormError('');
    setSuccessMsg('');
    clearAuthError();
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      onNavigate(isAdmin ? '/admin' : '/dashboard');
    }
  }, [user, isAdmin, onNavigate]);

  const switchMode = (next: 'register' | 'login') => {
    setMode(next);
    setFormError('');
    setSuccessMsg('');
    clearAuthError();
    const target = next === 'register' ? '/register' : '/login';
    if (window.location.pathname !== target) {
      window.history.replaceState({}, '', target);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSuccessMsg('');
    clearAuthError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (mode === 'register') {
      if (fullName.trim().length < 2) {
        setFormError('Please enter your full name.');
        return;
      }
      if (address.trim().length < 4) {
        setFormError('Please enter your address.');
        return;
      }
      if (phoneNumber.trim().length < 7) {
        setFormError('Please enter a valid phone number.');
        return;
      }
      if (password.length < 6) {
        setFormError('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Passwords do not match.');
        return;
      }
      if (!consent) {
        setFormError('Please agree to the Privacy Policy (NDPA 2023) to create your account.');
        return;
      }

      const ok = await registerWithEmail({
        displayName: fullName.trim(),
        organisationName: organisation.trim(),
        address: address.trim(),
        phoneNumber: phoneNumber.trim(),
        email: cleanEmail,
        password,
      });

      if (ok) {
        setSuccessMsg('Account created! A verification email has been sent to your inbox.');
      }
    } else {
      if (!password) {
        setFormError('Please enter your password.');
        return;
      }
      await signInWithEmail(cleanEmail, password);
    }
  };

  const displayError = formError || authError;

  return (
    <div className="max-w-xl mx-auto px-5 md:px-8 py-12 md:py-16">
      <div className="text-center mb-8 space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E]">
          CCAPAD Opportunity Hub
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#171C19]">
          {mode === 'register' ? 'Create Your Account' : 'Sign In to Your Account'}
        </h1>
        <p className="text-sm text-[#525C55] max-w-md mx-auto leading-relaxed">
          {mode === 'register'
            ? 'Register with your details or continue with Google to save opportunities, set deadline reminders, and store private NGO Studio drafts.'
            : 'Welcome back. Sign in with your email and password or continue with Google.'}
        </p>
      </div>

      <div className="bg-white border border-[#E3E0D8] p-6 md:p-8 space-y-6">
        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border border-[#E3E0D8] p-1 bg-[#FAF9F6]">
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-[#134E2E] text-white'
                : 'text-[#525C55] hover:text-[#171C19]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[#134E2E] text-white'
                : 'text-[#525C55] hover:text-[#171C19]'
            }`}
          >
            Sign In
          </button>
        </div>

        {/* Google Sign-In Button */}
        <button
          type="button"
          disabled={isSigningIn}
          onClick={() => {
            setFormError('');
            void signIn();
          }}
          className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-medium border border-[#D4CFC4] bg-white text-[#171C19] hover:bg-[#FAF9F6] disabled:opacity-60 transition-colors cursor-pointer"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{isSigningIn ? 'Connecting...' : mode === 'register' ? 'Register with Google' : 'Continue with Google'}</span>
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#E3E0D8]" />
          <span className="shrink-0 mx-3 text-[11px] uppercase tracking-wider text-[#6A746D]">
            or {mode === 'register' ? 'register with email' : 'sign in with email'}
          </span>
          <div className="flex-grow border-t border-[#E3E0D8]" />
        </div>

        {/* Standard Registration / Sign In Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-[#525C55] mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6A746D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    maxLength={120}
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Amina Yusuf"
                    className="w-full border border-[#D4CFC4] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#134E2E]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-org" className="block text-xs font-medium text-[#525C55] mb-1">
                  Organisation <span className="text-[#6A746D] font-normal">(optional for individuals)</span>
                </label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-[#6A746D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-org"
                    type="text"
                    maxLength={180}
                    autoComplete="organization"
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                    placeholder="e.g. Jos Youth Peace Initiative"
                    className="w-full border border-[#D4CFC4] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#134E2E]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-address" className="block text-xs font-medium text-[#525C55] mb-1">
                  Address *
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#6A746D] absolute left-3 top-3 pointer-events-none" />
                  <input
                    id="auth-address"
                    type="text"
                    required
                    maxLength={300}
                    autoComplete="street-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, city, and state"
                    className="w-full border border-[#D4CFC4] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#134E2E]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-phone" className="block text-xs font-medium text-[#525C55] mb-1">
                  Phone Number *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#6A746D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    maxLength={40}
                    autoComplete="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="e.g. +234 803 000 0000"
                    className="w-full border border-[#D4CFC4] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#134E2E]"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#525C55] mb-1">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#6A746D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                required
                maxLength={200}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.org"
                className="w-full border border-[#D4CFC4] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#134E2E]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#525C55] mb-1">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#6A746D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 6 : 1}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                className="w-full border border-[#D4CFC4] pl-9 pr-10 py-2.5 text-sm focus:outline-none focus:border-[#134E2E]"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6A746D] hover:text-[#171C19] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="auth-confirm" className="block text-xs font-medium text-[#525C55] mb-1">
                  Confirm Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6A746D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full border border-[#D4CFC4] pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:border-[#134E2E]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#525C55] pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 accent-[#134E2E]"
                />
                <span>
                  I agree to the{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('/terms')}
                    className="text-[#134E2E] underline cursor-pointer"
                  >
                    Terms of Use
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('/privacy')}
                    className="text-[#134E2E] underline cursor-pointer"
                  >
                    Privacy Policy (NDPA 2023)
                  </button>
                  . My password is handled securely by Firebase Authentication and never stored in
                  application records.
                </span>
              </label>
            </>
          )}

          {displayError && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] px-3.5 py-2.5 text-xs leading-relaxed"
            >
              {displayError}
            </div>
          )}

          {successMsg && (
            <div className="bg-[#F2F5F2] border border-[#B8D2C2] text-[#134E2E] px-3.5 py-2.5 text-xs leading-relaxed">
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={isSigningIn}
            className="w-full py-3 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSigningIn
              ? mode === 'register'
                ? 'Creating account...'
                : 'Signing in...'
              : mode === 'register'
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-[#525C55] pt-2 border-t border-[#ECE9E1]">
          {mode === 'register' ? (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-semibold text-[#134E2E] hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </>
          ) : (
            <>
              New to CCAPAD Opportunity Hub?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-[#134E2E] hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
