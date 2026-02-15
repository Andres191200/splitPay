import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { useAuth } from '../../hooks/useAuth';
import {
  getRoom,
  getParticipants,
  updateRoomStatus,
  updateParticipantStatus,
} from '../../services/rooms';
import { Room, Participant, RoomStatus } from '../../types';
import { MainStackParamList } from '../../navigation/AppNavigator';
import { ParticipantCard } from '../../components/ParticipantCard';
import { StatusBadge } from '../../components/StatusBadge';
import { formatCurrency } from '../../utils/formatters';

type RoomDetailScreenProps = {
  navigation: NativeStackNavigationProp<MainStackParamList, 'RoomDetail'>;
  route: RouteProp<MainStackParamList, 'RoomDetail'>;
};

export const RoomDetailScreen: React.FC<RoomDetailScreenProps> = ({
  navigation,
  route,
}) => {
  const { roomId } = route.params;
  const { user } = useAuth();
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const isCreator = user?.uid === room?.creatorId;

  const loadData = useCallback(async () => {
    try {
      const [roomData, participantsData] = await Promise.all([
        getRoom(roomId),
        getParticipants(roomId),
      ]);
      setRoom(roomData);
      setParticipants(participantsData);
    } catch (error) {
      console.error('Failed to load room:', error);
      Alert.alert('Error', 'Failed to load room data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [roomId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (room) {
      navigation.setOptions({ headerTitle: room.name });
    }
  }, [room, navigation]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAddParticipant = () => {
    navigation.navigate('AddParticipant', { roomId });
  };

  const handleSendInvitations = async () => {
    if (!room) return;

    setActionLoading(true);
    try {
      // Update room status to inviting
      await updateRoomStatus(roomId, 'inviting');

      // Update all pending participants to invited
      const pendingParticipants = participants.filter(
        (p) => p.status === 'pending_invite'
      );

      for (const participant of pendingParticipants) {
        await updateParticipantStatus(roomId, participant.id, 'invited');
        // TODO: Call Cloud Function to send SMS
      }

      Alert.alert('Success', 'Invitations sent!');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to send invitations');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartPayingPeriod = async () => {
    Alert.alert(
      'Start Paying Period',
      'This will notify all participants that they can start paying. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: async () => {
            setActionLoading(true);
            try {
              await updateRoomStatus(roomId, 'paying');
              Alert.alert('Success', 'Paying period has started!');
              loadData();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to start paying period');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleCloseRoom = async () => {
    Alert.alert(
      'Close Room',
      'Are you sure you want to close this room?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Close',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await updateRoomStatus(roomId, 'closed');
              loadData();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to close room');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleConfirmPayment = async (participant: Participant) => {
    setActionLoading(true);
    try {
      await updateParticipantStatus(roomId, participant.id, 'confirmed');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to confirm payment');
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkAsPaid = async (participant: Participant) => {
    setActionLoading(true);
    try {
      await updateParticipantStatus(roomId, participant.id, 'paid');
      loadData();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to mark as paid');
    } finally {
      setActionLoading(false);
    }
  };

  const totalAmount = participants.reduce((sum, p) => sum + p.amountOwed, 0);
  const confirmedAmount = participants
    .filter((p) => p.status === 'confirmed')
    .reduce((sum, p) => sum + p.amountOwed, 0);

  const renderActions = () => {
    if (!room || !isCreator) return null;

    switch (room.status) {
      case 'draft':
        return (
          <>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleAddParticipant}
            >
              <Text style={styles.actionButtonText}>+ Add Participant</Text>
            </TouchableOpacity>
            {participants.length > 0 && (
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={handleSendInvitations}
                disabled={actionLoading}
              >
                <Text style={[styles.actionButtonText, styles.primaryButtonText]}>
                  Send Invitations
                </Text>
              </TouchableOpacity>
            )}
          </>
        );

      case 'inviting':
        return (
          <>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={handleAddParticipant}
            >
              <Text style={styles.actionButtonText}>+ Add Participant</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryButton]}
              onPress={handleStartPayingPeriod}
              disabled={actionLoading}
            >
              <Text style={[styles.actionButtonText, styles.primaryButtonText]}>
                Start Paying Period
              </Text>
            </TouchableOpacity>
          </>
        );

      case 'paying':
        return (
          <TouchableOpacity
            style={[styles.actionButton, styles.dangerButton]}
            onPress={handleCloseRoom}
            disabled={actionLoading}
          >
            <Text style={[styles.actionButtonText, styles.dangerButtonText]}>
              Close Room
            </Text>
          </TouchableOpacity>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  if (!room) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Room not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <StatusBadge status={room.status} size="medium" />
        </View>

        {room.description && (
          <Text style={styles.description}>{room.description}</Text>
        )}

        {room.paymentInfo && (
          <View style={styles.paymentInfoContainer}>
            <Text style={styles.paymentInfoLabel}>Payment Info:</Text>
            <Text style={styles.paymentInfo}>{room.paymentInfo}</Text>
          </View>
        )}

        <View style={styles.summaryContainer}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{participants.length}</Text>
            <Text style={styles.summaryLabel}>Participants</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={[styles.summaryValue, styles.confirmedValue]}>
              {formatCurrency(confirmedAmount)}
            </Text>
            <Text style={styles.summaryLabel}>Confirmed</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={participants}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ParticipantCard
            participant={item}
            isCreator={isCreator}
            roomStatus={room.status}
            onConfirmPayment={() => handleConfirmPayment(item)}
            onMarkAsPaid={() => handleMarkAsPaid(item)}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No participants yet</Text>
            <Text style={styles.emptySubtext}>
              Add people to split expenses with
            </Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#4CAF50"
          />
        }
      />

      {actionLoading && (
        <View style={styles.actionLoadingOverlay}>
          <ActivityIndicator size="large" color="#4CAF50" />
        </View>
      )}

      <View style={styles.actionsContainer}>{renderActions()}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  paymentInfoContainer: {
    backgroundColor: '#e3f2fd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  paymentInfoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1976d2',
    marginBottom: 4,
  },
  paymentInfo: {
    fontSize: 14,
    color: '#1976d2',
  },
  summaryContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 8,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  confirmedValue: {
    color: '#388e3c',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#eee',
  },
  list: {
    padding: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
  },
  actionsContainer: {
    padding: 16,
    paddingBottom: 32,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    gap: 12,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  primaryButtonText: {
    color: '#fff',
  },
  dangerButton: {
    backgroundColor: '#fff',
    borderColor: '#f44336',
  },
  dangerButtonText: {
    color: '#f44336',
  },
  actionLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
