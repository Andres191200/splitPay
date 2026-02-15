import firestore from '@react-native-firebase/firestore';
import { roomsCollection, participantsCollection } from './firebase';
import {
  Room,
  RoomStatus,
  Participant,
  CreateRoomInput,
  AddParticipantInput,
} from '../types';

// Create a new room
export const createRoom = async (
  creatorId: string,
  input: CreateRoomInput
): Promise<string> => {
  const roomRef = roomsCollection().doc();

  const room: Omit<Room, 'id'> = {
    ...input,
    creatorId,
    status: 'draft',
    reminderIntervalHours: input.reminderIntervalHours || 24,
    maxReminders: input.maxReminders || 3,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  await roomRef.set(room);
  return roomRef.id;
};

// Get a room by ID
export const getRoom = async (roomId: string): Promise<Room | null> => {
  const doc = await roomsCollection().doc(roomId).get();

  if (!doc.exists) {
    return null;
  }

  const data = doc.data();
  return {
    id: doc.id,
    ...data,
    createdAt: data?.createdAt?.toDate() || new Date(),
    updatedAt: data?.updatedAt?.toDate() || new Date(),
    payingStartedAt: data?.payingStartedAt?.toDate(),
  } as Room;
};

// Get all rooms for a user (as creator or participant)
export const getUserRooms = async (userId: string): Promise<Room[]> => {
  // Get rooms where user is creator
  const creatorRooms = await roomsCollection()
    .where('creatorId', '==', userId)
    .orderBy('createdAt', 'desc')
    .get();

  const rooms: Room[] = creatorRooms.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      createdAt: data?.createdAt?.toDate() || new Date(),
      updatedAt: data?.updatedAt?.toDate() || new Date(),
      payingStartedAt: data?.payingStartedAt?.toDate(),
    } as Room;
  });

  // TODO: Also get rooms where user is a participant
  // This requires querying subcollections which is more complex

  return rooms;
};

// Update room status
export const updateRoomStatus = async (
  roomId: string,
  status: RoomStatus
): Promise<void> => {
  const updates: Partial<Room> = {
    status,
    updatedAt: new Date(),
  };

  if (status === 'paying') {
    updates.payingStartedAt = new Date();
  }

  await roomsCollection().doc(roomId).update(updates);
};

// Update room details
export const updateRoom = async (
  roomId: string,
  updates: Partial<CreateRoomInput>
): Promise<void> => {
  await roomsCollection().doc(roomId).update({
    ...updates,
    updatedAt: new Date(),
  });
};

// Delete a room
export const deleteRoom = async (roomId: string): Promise<void> => {
  // Delete all participants first
  const participants = await participantsCollection(roomId).get();
  const batch = firestore().batch();

  participants.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });

  batch.delete(roomsCollection().doc(roomId));
  await batch.commit();
};

// Add a participant to a room
export const addParticipant = async (
  roomId: string,
  input: AddParticipantInput
): Promise<string> => {
  const participantRef = participantsCollection(roomId).doc();

  const participant: Omit<Participant, 'id'> = {
    ...input,
    status: 'pending_invite',
    remindersSent: 0,
  };

  await participantRef.set(participant);
  return participantRef.id;
};

// Get all participants for a room
export const getParticipants = async (roomId: string): Promise<Participant[]> => {
  const snapshot = await participantsCollection(roomId).get();

  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      inviteSentAt: data?.inviteSentAt?.toDate(),
      joinedAt: data?.joinedAt?.toDate(),
      paidAt: data?.paidAt?.toDate(),
      confirmedAt: data?.confirmedAt?.toDate(),
      lastReminderAt: data?.lastReminderAt?.toDate(),
    } as Participant;
  });
};

// Update participant status
export const updateParticipantStatus = async (
  roomId: string,
  participantId: string,
  status: Participant['status']
): Promise<void> => {
  const updates: Partial<Participant> = { status };

  switch (status) {
    case 'invited':
      updates.inviteSentAt = new Date();
      break;
    case 'joined':
      updates.joinedAt = new Date();
      break;
    case 'paid':
      updates.paidAt = new Date();
      break;
    case 'confirmed':
      updates.confirmedAt = new Date();
      break;
  }

  await participantsCollection(roomId).doc(participantId).update(updates);
};

// Delete a participant
export const deleteParticipant = async (
  roomId: string,
  participantId: string
): Promise<void> => {
  await participantsCollection(roomId).doc(participantId).delete();
};

// Link participant to user (when they join via invitation)
export const linkParticipantToUser = async (
  roomId: string,
  participantId: string,
  userId: string
): Promise<void> => {
  await participantsCollection(roomId).doc(participantId).update({
    userId,
    status: 'joined',
    joinedAt: new Date(),
  });
};

// Get participant by phone number
export const getParticipantByPhone = async (
  roomId: string,
  phoneNumber: string
): Promise<Participant | null> => {
  const snapshot = await participantsCollection(roomId)
    .where('phoneNumber', '==', phoneNumber)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const doc = snapshot.docs[0];
  const data = doc.data();
  return {
    id: doc.id,
    ...data,
    inviteSentAt: data?.inviteSentAt?.toDate(),
    joinedAt: data?.joinedAt?.toDate(),
    paidAt: data?.paidAt?.toDate(),
    confirmedAt: data?.confirmedAt?.toDate(),
    lastReminderAt: data?.lastReminderAt?.toDate(),
  } as Participant;
};
