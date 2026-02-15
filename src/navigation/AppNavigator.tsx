import React from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FirebaseAuthTypes } from '@react-native-firebase/auth';

import { useAuth } from '../hooks/useAuth';
import { PhoneInputScreen } from '../screens/auth/PhoneInputScreen';
import { OTPVerificationScreen } from '../screens/auth/OTPVerificationScreen';
import { HomeScreen } from '../screens/home/HomeScreen';
import { CreateRoomScreen } from '../screens/room/CreateRoomScreen';
import { RoomDetailScreen } from '../screens/room/RoomDetailScreen';
import { AddParticipantScreen } from '../screens/room/AddParticipantScreen';

// Auth stack params
export type AuthStackParamList = {
  PhoneInput: undefined;
  OTPVerification: {
    phoneNumber: string;
    confirmation: FirebaseAuthTypes.ConfirmationResult;
  };
};

// Main stack params
export type MainStackParamList = {
  Home: undefined;
  CreateRoom: undefined;
  RoomDetail: { roomId: string };
  AddParticipant: { roomId: string };
};

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const MainStack = createNativeStackNavigator<MainStackParamList>();

const AuthNavigator = () => (
  <AuthStack.Navigator
    screenOptions={{
      headerShown: false,
    }}
  >
    <AuthStack.Screen name="PhoneInput" component={PhoneInputScreen} />
    <AuthStack.Screen
      name="OTPVerification"
      component={OTPVerificationScreen}
      options={{
        headerShown: true,
        headerTitle: '',
        headerBackTitle: 'Back',
        headerShadowVisible: false,
      }}
    />
  </AuthStack.Navigator>
);

const MainNavigator = () => (
  <MainStack.Navigator
    screenOptions={{
      headerShown: false,
    }}
  >
    <MainStack.Screen name="Home" component={HomeScreen} />
    <MainStack.Screen
      name="CreateRoom"
      component={CreateRoomScreen}
      options={{
        headerShown: true,
        headerTitle: 'Create Room',
        headerBackTitle: 'Back',
        headerShadowVisible: false,
      }}
    />
    <MainStack.Screen
      name="RoomDetail"
      component={RoomDetailScreen}
      options={{
        headerShown: true,
        headerTitle: '',
        headerBackTitle: 'Back',
        headerShadowVisible: false,
      }}
    />
    <MainStack.Screen
      name="AddParticipant"
      component={AddParticipantScreen}
      options={{
        headerShown: true,
        headerTitle: 'Add Participant',
        headerBackTitle: 'Back',
        headerShadowVisible: false,
      }}
    />
  </MainStack.Navigator>
);

export const AppNavigator = () => {
  const { user, initialized } = useAuth();

  if (!initialized) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {user ? <MainNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
});
