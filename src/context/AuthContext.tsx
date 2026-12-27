import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { BOOTSTRAPPED_ADMIN_EMAIL, type UserProfile, type UserRole } from '../types';

export interface RegisterPayload {
  displayName: string;
  organisationName: string;
  address: string;
  phoneNumber: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  role: UserRole;
  signIn: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  registerWithEmail: (payload: RegisterPayload) => Promise<boolean>;
  resendVerificationEmail: () => Promise<void>;
  logOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(code: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Authentication. Enable it under Firebase Console > Authentication > Sign-in method > Email/Password, or continue with Google.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorised for Google Sign-In in Firebase Authentication.';
    case 'auth/network-request-failed':
      return 'Network error during authentication. Check your internet connection and try again.';
    default:
      return 'Could not complete authentication right now. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [adminRole, setAdminRole] = useState<UserRole | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const signingInRef = useRef(false);
  const registeringRef = useRef(false);

  const loadUserProfile = async (currentUser: User) => {
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else if (!registeringRef.current) {
        const newProfile: Record<string, unknown> = {
          uid: currentUser.uid,
          email: currentUser.email || '',
          displayName: (currentUser.displayName || currentUser.email?.split('@')[0] || 'CCAPAD User').slice(0, 120),
          accountType: 'individual',
          role: 'user',
          suspended: false,
          country: 'Nigeria',
          emailReminders: true,
          newsletterOptIn: false,
          consentAccepted: true,
          createdAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        const reloaded = await getDoc(userRef);
        if (reloaded.exists()) {
          setProfile(reloaded.data() as UserProfile);
        }
      }

      // Admin checks strictly require verified email
      if (currentUser.emailVerified && currentUser.email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setAdminRole('super_admin');
      } else if (currentUser.emailVerified) {
        const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
        if (adminSnap.exists()) {
          setAdminRole((adminSnap.data()?.role as UserRole) || 'admin');
        } else {
          setAdminRole(null);
        }
      } else {
        setAdminRole(null);
      }
    } catch (err) {
      console.error('Failed loading user profile:', err);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        if (!registeringRef.current) {
          await loadUserProfile(currentUser);
        }
      } else {
        setProfile(null);
        setAdminRole(null);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const signIn = async () => {
    if (signingInRef.current) return;
    signingInRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/cancelled-popup-request' || code === 'auth/popup-closed-by-user') {
        return;
      }
      setAuthError(mapFirebaseAuthError(code));
    } finally {
      signingInRef.current = false;
      setIsSigningIn(false);
    }
  };

  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    if (signingInRef.current) return false;
    signingInRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setAuthError(mapFirebaseAuthError(code));
      return false;
    } finally {
      signingInRef.current = false;
      setIsSigningIn(false);
    }
  };

  const registerWithEmail = async (payload: RegisterPayload): Promise<boolean> => {
    if (signingInRef.current) return false;
    signingInRef.current = true;
    registeringRef.current = true;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(
        auth,
        payload.email.trim(),
        payload.password
      );
      const cleanName = payload.displayName.trim().slice(0, 120);
      await updateProfile(cred.user, { displayName: cleanName });

      const userRef = doc(db, 'users', cred.user.uid);
      const orgName = payload.organisationName.trim().slice(0, 180);
      const profileDoc: Record<string, unknown> = {
        uid: cred.user.uid,
        email: (cred.user.email || payload.email.trim()).slice(0, 200),
        displayName: cleanName,
        accountType: orgName ? 'ngo' : 'individual',
        role: 'user',
        suspended: false,
        country: 'Nigeria',
        address: payload.address.trim().slice(0, 300),
        phoneNumber: payload.phoneNumber.trim().slice(0, 40),
        emailReminders: true,
        newsletterOptIn: false,
        consentAccepted: true,
        createdAt: serverTimestamp(),
      };
      if (orgName) {
        profileDoc.organisationName = orgName;
      }

      await setDoc(userRef, profileDoc);
      await sendEmailVerification(cred.user).catch(() => {
        // Non-fatal if verification email dispatch is throttled
      });
      await loadUserProfile(cred.user);
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setAuthError(mapFirebaseAuthError(code));
      return false;
    } finally {
      registeringRef.current = false;
      signingInRef.current = false;
      setIsSigningIn(false);
    }
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logOut = async () => {
    await signOut(auth);
    setProfile(null);
    setAdminRole(null);
    setAuthError(null);
  };

  const refreshProfile = async () => {
    if (user) {
      await loadUserProfile(user);
    }
  };

  const clearAuthError = () => setAuthError(null);

  const isBootstrappedSuper = Boolean(
    user?.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL
  );
  const role: UserRole = adminRole || (isBootstrappedSuper ? 'super_admin' : 'user');
  const isAdmin = role === 'super_admin' || role === 'admin' || role === 'editor' || role === 'reviewer';
  const isSuperAdmin = role === 'super_admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isSigningIn,
        authError,
        isAdmin,
        isSuperAdmin,
        role,
        signIn,
        signInWithEmail,
        registerWithEmail,
        resendVerificationEmail,
        logOut,
        refreshProfile,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
