import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import { sendReminderInternal } from './sendReminder';
import { Room, Participant } from './utils';

const db = admin.firestore();

// Check if a participant should receive a reminder
const shouldSendReminder = (
  participant: Participant,
  room: Room
): boolean => {
  // Skip if already paid or confirmed
  if (participant.status === 'paid' || participant.status === 'confirmed') {
    return false;
  }

  // Skip if not joined yet (only send reminders to people who accepted the invitation)
  if (participant.status !== 'joined') {
    return false;
  }

  // Check max reminders
  if (participant.remindersSent >= room.maxReminders) {
    return false;
  }

  // Check reminder interval
  const now = new Date();
  const lastReminderTime = participant.lastReminderAt?.toDate();
  const payingStartedAt = room.payingStartedAt?.toDate();

  // Use either last reminder time or paying started time as reference
  const referenceTime = lastReminderTime || payingStartedAt;
  if (!referenceTime) {
    return false;
  }

  const hoursSinceReference =
    (now.getTime() - referenceTime.getTime()) / (1000 * 60 * 60);

  return hoursSinceReference >= room.reminderIntervalHours;
};

// Scheduled function to check and send reminders
// Runs every hour
export const checkReminders = functions.pubsub
  .schedule('every 1 hours')
  .onRun(async (context) => {
    console.log('Starting scheduled reminder check...');

    try {
      // Get all rooms in "paying" status
      const roomsSnapshot = await db
        .collection('rooms')
        .where('status', '==', 'paying')
        .get();

      if (roomsSnapshot.empty) {
        console.log('No rooms in paying status');
        return null;
      }

      let totalReminders = 0;
      let successfulReminders = 0;
      const errors: string[] = [];

      for (const roomDoc of roomsSnapshot.docs) {
        const room = { id: roomDoc.id, ...roomDoc.data() } as Room;

        // Get unpaid participants who have joined
        const participantsSnapshot = await db
          .collection('rooms')
          .doc(room.id)
          .collection('participants')
          .where('status', '==', 'joined')
          .get();

        for (const participantDoc of participantsSnapshot.docs) {
          const participant = {
            id: participantDoc.id,
            ...participantDoc.data(),
          } as Participant;

          if (shouldSendReminder(participant, room)) {
            totalReminders++;

            const result = await sendReminderInternal(
              room.id,
              participant.id,
              room,
              participant
            );

            if (result.success) {
              successfulReminders++;
              console.log(
                `Sent reminder to ${participant.displayName} for room ${room.name}`
              );
            } else {
              errors.push(
                `Failed to send to ${participant.displayName}: ${result.error}`
              );
            }
          }
        }
      }

      console.log(
        `Reminder check complete. Sent ${successfulReminders}/${totalReminders} reminders.`
      );

      if (errors.length > 0) {
        console.error('Errors:', errors);
      }

      return null;
    } catch (error) {
      console.error('Scheduled reminder check failed:', error);
      return null;
    }
  });

// Manual trigger for testing (can be removed in production)
export const triggerReminderCheck = functions.https.onCall(
  async (request: functions.https.CallableRequest) => {
    // Only allow authenticated admin users
    if (!request.auth) {
      throw new functions.https.HttpsError(
        'unauthenticated',
        'Authentication required'
      );
    }

    // For testing, we'll allow any authenticated user
    // In production, you might want to restrict this to admins

    console.log('Manual reminder check triggered by', request.auth.uid);

    // Same logic as scheduled function
    const roomsSnapshot = await db
      .collection('rooms')
      .where('status', '==', 'paying')
      .get();

    let sent = 0;
    let skipped = 0;

    for (const roomDoc of roomsSnapshot.docs) {
      const room = { id: roomDoc.id, ...roomDoc.data() } as Room;

      const participantsSnapshot = await db
        .collection('rooms')
        .doc(room.id)
        .collection('participants')
        .where('status', '==', 'joined')
        .get();

      for (const participantDoc of participantsSnapshot.docs) {
        const participant = {
          id: participantDoc.id,
          ...participantDoc.data(),
        } as Participant;

        if (shouldSendReminder(participant, room)) {
          const result = await sendReminderInternal(
            room.id,
            participant.id,
            room,
            participant
          );

          if (result.success) {
            sent++;
          }
        } else {
          skipped++;
        }
      }
    }

    return {
      success: true,
      sent,
      skipped,
      message: `Sent ${sent} reminders, skipped ${skipped} participants`,
    };
  }
);
