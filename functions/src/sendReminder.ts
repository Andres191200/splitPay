import * as functions from 'firebase-functions';
import { Twilio } from 'twilio';
import { twilioConfig, validateTwilioConfig } from './config';
import {
  getRoom,
  getParticipant,
  formatCurrency,
  Participant,
} from './utils';
import * as admin from 'firebase-admin';

const db = admin.firestore();

interface SendReminderData {
  roomId: string;
  participantId: string;
}

// Send a single reminder to a participant
export const sendReminder = functions.https.onCall(
  async (request: functions.https.CallableRequest<SendReminderData>) => {
    const { roomId, participantId } = request.data;

    // Validate auth
    if (!request.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'You must be logged in to send reminders'
      );
    }

    // Validate Twilio config
    if (!validateTwilioConfig()) {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'SMS service is not configured'
      );
    }

    // Get room and verify ownership
    const room = await getRoom(roomId);
    if (!room) {
      throw new functions.https.HttpsError('not-found', 'Room not found');
    }

    if (room.creatorId !== request.auth.uid) {
      throw new functions.https.HttpsError(
        'permission-denied',
        'Only the room creator can send reminders'
      );
    }

    if (room.status !== 'paying') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Room must be in paying status to send reminders'
      );
    }

    // Get participant
    const participant = await getParticipant(roomId, participantId);
    if (!participant) {
      throw new functions.https.HttpsError('not-found', 'Participant not found');
    }

    // Check if participant should receive reminder
    if (participant.status === 'paid' || participant.status === 'confirmed') {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Participant has already paid'
      );
    }

    // Check max reminders
    if (participant.remindersSent >= room.maxReminders) {
      throw new functions.https.HttpsError(
        'failed-precondition',
        'Maximum reminders already sent to this participant'
      );
    }

    // Compose reminder message
    const reminderNumber = participant.remindersSent + 1;
    const message = `Reminder ${reminderNumber}/${room.maxReminders}: Hi ${participant.displayName}, this is a friendly reminder that you owe ${formatCurrency(participant.amountOwed)} for "${room.name}". ${room.paymentInfo ? `Pay via: ${room.paymentInfo}` : ''}`;

    try {
      // Send SMS via Twilio
      const twilioClient = new Twilio(
        twilioConfig.accountSid,
        twilioConfig.authToken
      );

      await twilioClient.messages.create({
        to: participant.phoneNumber,
        from: twilioConfig.phoneNumber,
        body: message,
      });

      // Update participant reminder count
      await db
        .collection('rooms')
        .doc(roomId)
        .collection('participants')
        .doc(participantId)
        .update({
          remindersSent: admin.firestore.FieldValue.increment(1),
          lastReminderAt: admin.firestore.FieldValue.serverTimestamp(),
        });

      return { success: true, message: 'Reminder sent successfully' };
    } catch (error: any) {
      console.error('Failed to send reminder:', error);
      throw new functions.https.HttpsError(
        'internal',
        `Failed to send reminder: ${error.message}`
      );
    }
  }
);

// Internal function to send reminder (used by scheduled function)
export const sendReminderInternal = async (
  roomId: string,
  participantId: string,
  room: any,
  participant: Participant
): Promise<{ success: boolean; error?: string }> => {
  if (!validateTwilioConfig()) {
    return { success: false, error: 'SMS service not configured' };
  }

  const reminderNumber = participant.remindersSent + 1;
  const message = `Reminder ${reminderNumber}/${room.maxReminders}: Hi ${participant.displayName}, this is a friendly reminder that you owe ${formatCurrency(participant.amountOwed)} for "${room.name}". ${room.paymentInfo ? `Pay via: ${room.paymentInfo}` : ''}`;

  try {
    const twilioClient = new Twilio(
      twilioConfig.accountSid,
      twilioConfig.authToken
    );

    await twilioClient.messages.create({
      to: participant.phoneNumber,
      from: twilioConfig.phoneNumber,
      body: message,
    });

    await db
      .collection('rooms')
      .doc(roomId)
      .collection('participants')
      .doc(participantId)
      .update({
        remindersSent: admin.firestore.FieldValue.increment(1),
        lastReminderAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    return { success: true };
  } catch (error: any) {
    console.error(`Failed to send reminder to ${participant.phoneNumber}:`, error);
    return { success: false, error: error.message };
  }
};
