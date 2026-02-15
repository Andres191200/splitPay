import * as admin from 'firebase-admin';

// Initialize Firebase Admin
admin.initializeApp();

// Export functions
export { sendInvitation, sendAllInvitations } from './sendInvitation';
export { sendReminder } from './sendReminder';
export { checkReminders, triggerReminderCheck } from './scheduledReminders';
