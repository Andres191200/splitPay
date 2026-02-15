import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { usersCollection } from './firebase';
import { User } from '../types';

// Send OTP to phone number
export const sendOTP = async (
  phoneNumber: string
): Promise<FirebaseAuthTypes.ConfirmationResult> => {
  return auth().signInWithPhoneNumber(phoneNumber);
};

// Verify OTP and sign in
export const verifyOTP = async (
  confirmation: FirebaseAuthTypes.ConfirmationResult,
  code: string
): Promise<FirebaseAuthTypes.UserCredential> => {
  return confirmation.confirm(code);
};

// Create or update user profile in Firestore
export const createOrUpdateUserProfile = async (
  userId: string,
  phoneNumber: string,
  displayName?: string
): Promise<void> => {
  const userRef = usersCollection().doc(userId);
  const userDoc = await userRef.get();

  if (userDoc.exists) {
    // Update existing user
    await userRef.update({
      phoneNumber,
      ...(displayName && { displayName }),
      updatedAt: new Date(),
    });
  } else {
    // Create new user
    const newUser: Omit<User, 'id'> = {
      phoneNumber,
      displayName: displayName || phoneNumber,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    await userRef.set(newUser);
  }
};

// Get current user profile
export const getUserProfile = async (userId: string): Promise<User | null> => {
  const userDoc = await usersCollection().doc(userId).get();

  if (!userDoc.exists) {
    return null;
  }

  return {
    id: userDoc.id,
    ...userDoc.data(),
  } as User;
};

// Sign out
export const signOut = async (): Promise<void> => {
  return auth().signOut();
};

// Get current auth user
export const getCurrentUser = (): FirebaseAuthTypes.User | null => {
  return auth().currentUser;
};
