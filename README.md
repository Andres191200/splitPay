# SplitPay - Expense Splitting App

A React Native (Expo) app for splitting expenses among friends with SMS invitations and automated payment reminders.

## Features

- **Phone Authentication**: Sign in with phone number via OTP
- **Room Management**: Create rooms for expenses (dinners, trips, etc.)
- **Participant Management**: Add participants with name, phone, and amount owed
- **SMS Invitations**: Send invitations via Twilio SMS
- **Payment Tracking**: Self-report payments with creator confirmation
- **Automated Reminders**: Scheduled SMS reminders for unpaid participants

## Tech Stack

- **Mobile**: React Native (Expo) with TypeScript
- **Backend**: Firebase (Auth, Firestore, Cloud Functions)
- **SMS**: Twilio

## Prerequisites

- Node.js 18+
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- Firebase CLI (`npm install -g firebase-tools`)
- Android Studio (for Android development)
- A Firebase project
- A Twilio account

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
cd SplitPay
npm install
cd functions && npm install && cd ..
```

### 2. Firebase Setup

1. **Create a Firebase Project**:
   - Go to [Firebase Console](https://console.firebase.google.com/)
   - Create a new project
   - Enable **Authentication** with Phone provider
   - Enable **Cloud Firestore**
   - Enable **Cloud Functions** (requires Blaze plan for external API calls like Twilio)

2. **Add Android App**:
   - In Firebase Console, go to Project Settings → Add app → Android
   - Use package name: `com.splitpay.app` (or your own)
   - Download `google-services.json`
   - Place it in `android/app/google-services.json`

3. **Update Firebase Project ID**:
   - Edit `.firebaserc` and replace `YOUR_FIREBASE_PROJECT_ID` with your actual project ID

4. **Deploy Firestore Rules and Indexes**:
   ```bash
   firebase deploy --only firestore
   ```

### 3. Twilio Setup

1. **Create a Twilio Account**:
   - Go to [Twilio](https://www.twilio.com/)
   - Get your Account SID, Auth Token, and a phone number

2. **Set Environment Variables for Cloud Functions**:
   ```bash
   firebase functions:secrets:set TWILIO_ACCOUNT_SID
   firebase functions:secrets:set TWILIO_AUTH_TOKEN
   firebase functions:secrets:set TWILIO_PHONE_NUMBER
   ```

   Or for local development, create `functions/.env`:
   ```
   TWILIO_ACCOUNT_SID=your_account_sid
   TWILIO_AUTH_TOKEN=your_auth_token
   TWILIO_PHONE_NUMBER=+1234567890
   ```

### 4. Deploy Cloud Functions

```bash
cd functions
npm run build
cd ..
firebase deploy --only functions
```

### 5. Run the App

**Development Build** (required for native Firebase modules):

```bash
# Generate native projects
npx expo prebuild

# Run on Android
npx expo run:android

# Or use development client
npx expo start --dev-client
```

**Note**: Firebase native modules require a development build. The Expo Go app won't work with this project.

## Project Structure

```
SplitPay/
├── src/
│   ├── screens/          # App screens
│   │   ├── auth/         # Phone input, OTP verification
│   │   ├── home/         # Home screen with room list
│   │   └── room/         # Create room, room details, add participant
│   ├── components/       # Reusable components
│   ├── services/         # Firebase services (auth, rooms)
│   ├── hooks/            # Custom hooks (useAuth)
│   ├── navigation/       # React Navigation setup
│   ├── types/            # TypeScript types
│   └── utils/            # Utilities (formatters, validators)
├── functions/            # Firebase Cloud Functions
│   └── src/
│       ├── sendInvitation.ts
│       ├── sendReminder.ts
│       └── scheduledReminders.ts
├── firebase.json         # Firebase configuration
├── firestore.rules       # Security rules
└── firestore.indexes.json
```

## User Flow

1. **Sign Up/Login**: User enters phone number → receives OTP → verifies
2. **Create Room**: User creates a room for an expense
3. **Add Participants**: User adds people with their phone numbers and amounts
4. **Send Invitations**: SMS sent to all participants with join link
5. **Accept Invitation**: Participants click link → download app → verify phone → join room
6. **Start Paying Period**: Creator clicks "Start Paying Period"
7. **Mark as Paid**: Participants click "I Paid" after transferring money
8. **Confirm Payment**: Creator confirms each payment
9. **Reminders**: Automated SMS reminders sent to unpaid participants

## Environment Variables

### React Native (.env - optional)
The app uses native Firebase configuration from `google-services.json`.

### Cloud Functions
| Variable | Description |
|----------|-------------|
| `TWILIO_ACCOUNT_SID` | Twilio Account SID |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token |
| `TWILIO_PHONE_NUMBER` | Twilio phone number for sending SMS |

## Testing

### Local Development
```bash
# Start Firebase emulators
firebase emulators:start

# Start Expo
npx expo start --dev-client
```

### Test Phone Numbers (Firebase Emulator)
When using Firebase emulators, you can use test phone numbers without actual SMS.

## Deployment

1. Build the app:
   ```bash
   eas build --platform android
   ```

2. Deploy Cloud Functions:
   ```bash
   firebase deploy --only functions
   ```

## License

MIT
