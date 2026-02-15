import * as functions from 'firebase-functions';
import { Twilio } from 'twilio';
import { twilioConfig, validateTwilioConfig } from './config';
import {
  getRoom,
  getParticipant,
  updateParticipantStatus,
  formatCurrency,
  generateJoinLink,
} from './utils';

interface SendInvitationData {
  roomId: string;
  participantId: string;
}

// Send SMS invitation to a participant
export const sendInvitation = functions.https.onCall(
  async (request: functions.https.CallableRequest<SendInvitationData>) => {
    const { roomId, participantId } = request.data;

    // Validate auth
    if (!request.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'You must be logged in to send invitations'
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
        'Only the room creator can send invitations'
      );
    }

    // Get participant
    const participant = await getParticipant(roomId, participantId);
    if (!participant) {
      throw new functions.https.HttpsError('not-found', 'Participant not found');
    }

    // Generate join link
    const joinLink = generateJoinLink(roomId);

    // Compose message
    const message = `Hi ${participant.displayName}! You've been invited to "${room.name}" on SplitPay. You owe ${formatCurrency(participant.amountOwed)}. Join here: ${joinLink}`;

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

      // Update participant status
      await updateParticipantStatus(roomId, participantId, 'invited', {
        inviteSentAt: new Date() as any,
      });

      return { success: true, message: 'Invitation sent successfully' };
    } catch (error: any) {
      console.error('Failed to send SMS:', error);
      throw new functions.https.HttpsError(
        'internal',
        `Failed to send SMS: ${error.message}`
      );
    }
  }
);

// Send invitations to all pending participants in a room
export const sendAllInvitations = functions.https.onCall(
  async (request: functions.https.CallableRequest<{ roomId: string }>) => {
    const { roomId } = request.data;

    // Validate auth
    if (!request.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'You must be logged in to send invitations'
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
        'Only the room creator can send invitations'
      );
    }

    // Get all pending participants
    const participantsSnapshot = await functions
      .firestore()
      .collection('rooms')
      .doc(roomId)
      .collection('participants')
      .where('status', '==', 'pending_invite')
      .get();

    if (participantsSnapshot.empty) {
      return { success: true, sent: 0, message: 'No pending invitations to send' };
    }

    const twilioClient = new Twilio(
      twilioConfig.accountSid,
      twilioConfig.authToken
    );

    const joinLink = generateJoinLink(roomId);
    let sent = 0;
    const errors: string[] = [];

    for (const doc of participantsSnapshot.docs) {
      const participant = { id: doc.id, ...doc.data() } as any;

      const message = `Hi ${participant.displayName}! You've been invited to "${room.name}" on SplitPay. You owe ${formatCurrency(participant.amountOwed)}. Join here: ${joinLink}`;

      try {
        await twilioClient.messages.create({
          to: participant.phoneNumber,
          from: twilioConfig.phoneNumber,
          body: message,
        });

        await updateParticipantStatus(roomId, participant.id, 'invited', {
          inviteSentAt: new Date() as any,
        });

        sent++;
      } catch (error: any) {
        console.error(`Failed to send to ${participant.phoneNumber}:`, error);
        errors.push(`${participant.displayName}: ${error.message}`);
      }
    }

    return {
      success: errors.length === 0,
      sent,
      total: participantsSnapshot.size,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
);
