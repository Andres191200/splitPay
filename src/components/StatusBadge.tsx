import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { RoomStatus, ParticipantStatus } from '../types';

type Status = RoomStatus | ParticipantStatus;

interface StatusBadgeProps {
  status: Status;
  size?: 'small' | 'medium';
}

const getStatusConfig = (status: Status): { label: string; color: string; bgColor: string } => {
  switch (status) {
    // Room statuses
    case 'draft':
      return { label: 'Draft', color: '#666', bgColor: '#f0f0f0' };
    case 'inviting':
      return { label: 'Inviting', color: '#1976d2', bgColor: '#e3f2fd' };
    case 'paying':
      return { label: 'Active', color: '#388e3c', bgColor: '#e8f5e9' };
    case 'closed':
      return { label: 'Closed', color: '#666', bgColor: '#f0f0f0' };

    // Participant statuses
    case 'pending_invite':
      return { label: 'Pending', color: '#f57c00', bgColor: '#fff3e0' };
    case 'invited':
      return { label: 'Invited', color: '#1976d2', bgColor: '#e3f2fd' };
    case 'joined':
      return { label: 'Joined', color: '#7b1fa2', bgColor: '#f3e5f5' };
    case 'paid':
      return { label: 'Paid', color: '#388e3c', bgColor: '#e8f5e9' };
    case 'confirmed':
      return { label: 'Confirmed', color: '#2e7d32', bgColor: '#c8e6c9' };

    default:
      return { label: status, color: '#666', bgColor: '#f0f0f0' };
  }
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'small',
}) => {
  const config = getStatusConfig(status);
  const isSmall = size === 'small';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: config.bgColor },
        isSmall ? styles.badgeSmall : styles.badgeMedium,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: config.color },
          isSmall ? styles.textSmall : styles.textMedium,
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  badgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeMedium: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  text: {
    fontWeight: '600',
  },
  textSmall: {
    fontSize: 11,
  },
  textMedium: {
    fontSize: 13,
  },
});
