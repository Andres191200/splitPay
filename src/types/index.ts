// User type
export interface User {
  id: string;
  phoneNumber: string;
  displayName: string;
  createdAt: Date;
  updatedAt: Date;
}

// Room status
export type RoomStatus = 'draft' | 'inviting' | 'paying' | 'closed';

// Room type
export interface Room {
  id: string;
  name: string;
  description?: string;
  creatorId: string;
  status: RoomStatus;
  paymentInfo?: string;
  reminderIntervalHours: number;
  maxReminders: number;
  payingStartedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// Participant status
export type ParticipantStatus =
  | 'pending_invite'
  | 'invited'
  | 'joined'
  | 'paid'
  | 'confirmed';

// Participant type
export interface Participant {
  id: string;
  phoneNumber: string;
  displayName: string;
  amountOwed: number;
  status: ParticipantStatus;
  userId?: string;
  inviteSentAt?: Date;
  joinedAt?: Date;
  paidAt?: Date;
  confirmedAt?: Date;
  remindersSent: number;
  lastReminderAt?: Date;
}

// Create room input
export interface CreateRoomInput {
  name: string;
  description?: string;
  paymentInfo?: string;
  reminderIntervalHours: number;
  maxReminders: number;
}

// Add participant input
export interface AddParticipantInput {
  phoneNumber: string;
  displayName: string;
  amountOwed: number;
}
