import * as admin from 'firebase-admin';

const db = admin.firestore();

// Types
export interface Room {
  id: string;
  name: string;
  description?: string;
  creatorId: string;
  status: 'draft' | 'inviting' | 'paying' | 'closed';
  paymentInfo?: string;
  reminderIntervalHours: number;
  maxReminders: number;
  payingStartedAt?: admin.firestore.Timestamp;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}

export interface Participant {
  id: string;
  phoneNumber: string;
  displayName: string;
  amountOwed: number;
  status: 'pending_invite' | 'invited' | 'joined' | 'paid' | 'confirmed';
  userId?: string;
  inviteSentAt?: admin.firestore.Timestamp;
  joinedAt?: admin.firestore.Timestamp;
  paidAt?: admin.firestore.Timestamp;
  confirmedAt?: admin.firestore.Timestamp;
  remindersSent: number;
  lastReminderAt?: admin.firestore.Timestamp;
}

// Get room by ID
export const getRoom = async (roomId: string): Promise<Room | null> => {
  const doc = await db.collection('rooms').doc(roomId).get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() } as Room;
};

// Get participant by ID
export const getParticipant = async (
  roomId: string,
  participantId: string
): Promise<Participant | null> => {
  const doc = await db
    .collection('rooms')
    .doc(roomId)
    .collection('participants')
    .doc(participantId)
    .get();
  if (!doc.exists) return null;
  return { id: doc.id, ...doc.data() } as Participant;
};

// Update participant status
export const updateParticipantStatus = async (
  roomId: string,
  participantId: string,
  status: Participant['status'],
  additionalData: Partial<Participant> = {}
): Promise<void> => {
  await db
    .collection('rooms')
    .doc(roomId)
    .collection('participants')
    .doc(participantId)
    .update({
      status,
      ...additionalData,
    });
};

// Format currency
export const formatCurrency = (
  amount: number,
  currency: string = 'BRL'
): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
  }).format(amount);
};

// Generate deep link for joining a room
export const generateJoinLink = (roomId: string): string => {
  // For now, return a simple link. In production, use Firebase Dynamic Links
  return `https://splitpay.app/join/${roomId}`;
};
