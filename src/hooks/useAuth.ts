import { useState, useEffect, useCallback } from 'react';
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import {
  sendOTP,
  verifyOTP,
  createOrUpdateUserProfile,
  getUserProfile,
  signOut as authSignOut,
} from '../services/auth';
import { User } from '../types';

interface AuthState {
  user: FirebaseAuthTypes.User | null;
  profile: User | null;
  loading: boolean;
  initialized: boolean;
}

interface UseAuthReturn extends AuthState {
  sendOTP: (phoneNumber: string) => Promise<FirebaseAuthTypes.ConfirmationResult>;
  verifyOTP: (
    confirmation: FirebaseAuthTypes.ConfirmationResult,
    code: string
  ) => Promise<void>;
  signOut: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
}

export const useAuth = (): UseAuthReturn => {
  const [state, setState] = useState<AuthState>({
    user: null,
    profile: null,
    loading: true,
    initialized: false,
  });

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async (user) => {
      if (user) {
        // User is signed in, fetch profile
        const profile = await getUserProfile(user.uid);
        setState({
          user,
          profile,
          loading: false,
          initialized: true,
        });
      } else {
        // User is signed out
        setState({
          user: null,
          profile: null,
          loading: false,
          initialized: true,
        });
      }
    });

    return unsubscribe;
  }, []);

  // Send OTP
  const handleSendOTP = useCallback(async (phoneNumber: string) => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const confirmation = await sendOTP(phoneNumber);
      setState((prev) => ({ ...prev, loading: false }));
      return confirmation;
    } catch (error) {
      setState((prev) => ({ ...prev, loading: false }));
      throw error;
    }
  }, []);

  // Verify OTP
  const handleVerifyOTP = useCallback(
    async (
      confirmation: FirebaseAuthTypes.ConfirmationResult,
      code: string
    ) => {
      setState((prev) => ({ ...prev, loading: true }));
      try {
        const credential = await verifyOTP(confirmation, code);
        if (credential.user) {
          await createOrUpdateUserProfile(
            credential.user.uid,
            credential.user.phoneNumber || ''
          );
        }
        // Auth state listener will handle the rest
      } catch (error) {
        setState((prev) => ({ ...prev, loading: false }));
        throw error;
      }
    },
    []
  );

  // Sign out
  const handleSignOut = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    await authSignOut();
    // Auth state listener will handle the rest
  }, []);

  // Update display name
  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!state.user) return;

      setState((prev) => ({ ...prev, loading: true }));
      await createOrUpdateUserProfile(
        state.user.uid,
        state.user.phoneNumber || '',
        name
      );
      const profile = await getUserProfile(state.user.uid);
      setState((prev) => ({ ...prev, profile, loading: false }));
    },
    [state.user]
  );

  return {
    ...state,
    sendOTP: handleSendOTP,
    verifyOTP: handleVerifyOTP,
    signOut: handleSignOut,
    updateDisplayName,
  };
};
