import * as functions from 'firebase-functions';

// Twilio configuration - set these using Firebase Functions config
// firebase functions:config:set twilio.account_sid="xxx" twilio.auth_token="xxx" twilio.phone_number="+1234567890"
export const twilioConfig = {
  accountSid: process.env.TWILIO_ACCOUNT_SID || '',
  authToken: process.env.TWILIO_AUTH_TOKEN || '',
  phoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
};

// App configuration
export const appConfig = {
  // Base URL for deep links
  baseUrl: process.env.APP_BASE_URL || 'https://splitpay.app',
  // Dynamic link domain
  dynamicLinkDomain: process.env.DYNAMIC_LINK_DOMAIN || 'splitpay.page.link',
};

// Validate config
export const validateTwilioConfig = (): boolean => {
  return !!(
    twilioConfig.accountSid &&
    twilioConfig.authToken &&
    twilioConfig.phoneNumber
  );
};
