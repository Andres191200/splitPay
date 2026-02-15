import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Participant, RoomStatus } from '../types';
import { formatCurrency } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface ParticipantCardProps {
  participant: Participant;
  isCreator: boolean;
  roomStatus: RoomStatus;
  onConfirmPayment?: () => void;
  onMarkAsPaid?: () => void;
}

export const ParticipantCard: React.FC<ParticipantCardProps> = ({
  participant,
  isCreator,
  roomStatus,
  onConfirmPayment,
  onMarkAsPaid,
}) => {
  const showConfirmButton =
    isCreator && roomStatus === 'paying' && participant.status === 'paid';

  const showMarkAsPaidButton =
    !isCreator && roomStatus === 'paying' && participant.status === 'joined';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.nameContainer}>
          <Text style={styles.name}>{participant.displayName}</Text>
          <Text style={styles.phone}>{participant.phoneNumber}</Text>
        </View>
        <StatusBadge status={participant.status} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.amount}>
          {formatCurrency(participant.amountOwed)}
        </Text>

        {showConfirmButton && (
          <TouchableOpacity
            style={styles.confirmButton}
            onPress={onConfirmPayment}
          >
            <Text style={styles.confirmButtonText}>Confirm Payment</Text>
          </TouchableOpacity>
        )}

        {showMarkAsPaidButton && (
          <TouchableOpacity
            style={styles.paidButton}
            onPress={onMarkAsPaid}
          >
            <Text style={styles.paidButtonText}>I Paid</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  nameContainer: {
    flex: 1,
    marginRight: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  phone: {
    fontSize: 13,
    color: '#999',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  confirmButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  confirmButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  paidButton: {
    backgroundColor: '#e8f5e9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  paidButtonText: {
    color: '#4CAF50',
    fontSize: 14,
    fontWeight: '600',
  },
});
