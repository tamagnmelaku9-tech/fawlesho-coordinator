import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import {
  clearStoredLocalSession,
  coordinatorProfileService,
  getStoredLocalSession,
  localCoordinatorAuthService,
  type LocalAuthUser,
} from '../services/coordinatorApi';
import type { CoordinatorProfile, CoordinatorRole } from '../types/fawlesho';

export type PortalUser = User | LocalAuthUser;

interface AuthContextValue {
  user: PortalUser | null;
  profile: CoordinatorProfile | null;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signInLocalCoordinator: (name: string, email?: string) => Promise<void>;
  signOut: () => Promise<void>;
  saveShiftAssignment: (input: {
    fullName: string;
    badgeOrPhone: string;
    role: CoordinatorRole;
    assignedStationId: string | null;
  }) => Promise<CoordinatorProfile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PortalUser | null>(null);
  const [profile, setProfile] = useState<CoordinatorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setAuthError(null);
      if (nextUser) {
        clearStoredLocalSession();
        setUser(nextUser);
        try {
          const fetchedProfile = await coordinatorProfileService.getProfile();
          setProfile(fetchedProfile);
        } catch (err) {
          setAuthError(
            err instanceof Error ? err.message : 'Unable to load coordinator profile.',
          );
        } finally {
          setLoading(false);
        }
        return;
      }

      const local = getStoredLocalSession();
      if (local) {
        setUser(local.user);
        try {
          const fetchedProfile = await coordinatorProfileService.getProfile();
          setProfile(fetchedProfile);
        } catch {
          clearStoredLocalSession();
          setUser(null);
          setProfile(null);
        } finally {
          setLoading(false);
        }
        return;
      }

      setUser(null);
      setProfile(null);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? `${err.message} (Tip: On LAN HTTP URLs, use Local / LAN Coordinator Access below.)`
          : 'Google sign-in was cancelled or failed.',
      );
    }
  }, []);

  const signInLocalCoordinator = useCallback(async (name: string, email?: string) => {
    setAuthError(null);
    setLoading(true);
    try {
      const session = await localCoordinatorAuthService.signInLocal(name, email);
      setUser(session.user);
      const fetchedProfile = await coordinatorProfileService.getProfile();
      setProfile(fetchedProfile);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to sign in with local coordinator access.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    clearStoredLocalSession();
    await firebaseSignOut(auth).catch(() => {});
    setUser(null);
    setProfile(null);
  }, []);

  const saveShiftAssignment = useCallback(
    async (input: {
      fullName: string;
      badgeOrPhone: string;
      role: CoordinatorRole;
      assignedStationId: string | null;
    }) => {
      const updated = await coordinatorProfileService.updateProfile(input);
      setProfile(updated);
      return updated;
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        authError,
        signInWithGoogle,
        signInLocalCoordinator,
        signOut,
        saveShiftAssignment,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
