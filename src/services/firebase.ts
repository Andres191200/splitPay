import { firebase } from '@react-native-firebase/app';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

// Firebase is auto-initialized from google-services.json (Android)
// and GoogleService-Info.plist (iOS)

export { firebase, auth, firestore };

// Firestore collections
export const COLLECTIONS = {
  USERS: 'users',
  ROOMS: 'rooms',
  PARTICIPANTS: 'participants',
} as const;

// Get typed collection references
export const usersCollection = () => firestore().collection(COLLECTIONS.USERS);
export const roomsCollection = () => firestore().collection(COLLECTIONS.ROOMS);
export const participantsCollection = (roomId: string) =>
  firestore()
    .collection(COLLECTIONS.ROOMS)
    .doc(roomId)
    .collection(COLLECTIONS.PARTICIPANTS);
