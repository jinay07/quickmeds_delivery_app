import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Switch, Alert, ActivityIndicator, Modal, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { db } from '../../services/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, orderBy } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import EmptyState from '../../components/EmptyState';

export default function Home() {
  const { userData, currentUser } = useAuth();
  const [isOnline, setIsOnline] = useState(userData?.isOnline || false);
  const [activeOrders, setActiveOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [currentOrderForOtp, setCurrentOrderForOtp] = useState<any>(null);
  const [enteredOtp, setEnteredOtp] = useState('');

  useEffect(() => {
    if (!currentUser) return;

    // Listen to active orders assigned to this partner
    const q = query(
      collection(db, 'orders'),
      where('deliveryPartnerId', '==', currentUser.uid),
      where('status', 'in', ['Assigned', 'Picked Up'])
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const orders = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Sort in memory since Firestore requires composite index for query+order on different fields
      orders.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      setActiveOrders(orders);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching active orders: ", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  const toggleOnlineStatus = async (value: boolean) => {
    if (!currentUser) return;
    try {
      setIsOnline(value);
      await updateDoc(doc(db, 'deliveryPartners', currentUser.uid), {
        isOnline: value
      });
    } catch (error) {
      console.error("Error updating online status:", error);
      Alert.alert("Error", "Could not update status. Please try again.");
      setIsOnline(!value);
    }
  };

  const updateOrderStatus = async (order: any, newStatus: string) => {
    try {
      const statusMessage = newStatus === 'Picked Up' ? 'Order picked up from pharmacy' : 'Order delivered to customer';
      
      await updateDoc(doc(db, 'orders', order.id), {
        status: newStatus,
        statusHistory: [
          ...(order.statusHistory || []),
          {
            status: newStatus,
            message: statusMessage,
            timestamp: new Date().toISOString()
          }
        ]
      });
      
      if (newStatus === 'Delivered') {
        // Also increment total deliveries for partner
        await updateDoc(doc(db, 'deliveryPartners', currentUser!.uid), {
          totalDeliveries: (userData?.totalDeliveries || 0) + 1
        });
        Alert.alert("Delivery Complete", "Great job! The order has been delivered.");
      }
    } catch (error) {
      console.error("Error updating order status:", error);
      Alert.alert("Error", "Could not update order status.");
    }
  };

  const handleDeliveryAction = (order: any) => {
    if (order.status === 'Assigned') {
      Alert.alert(
        "Confirm Pickup",
        "Have you collected all items from the pharmacy?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Confirm Pickup", onPress: () => updateOrderStatus(order, 'Picked Up') }
        ]
      );
    } else if (order.status === 'Picked Up') {
      setCurrentOrderForOtp(order);
      setEnteredOtp('');
      setOtpModalVisible(true);
    }
  };

  const handleVerifyOtp = () => {
    if (currentOrderForOtp && enteredOtp === currentOrderForOtp.deliveryPin) {
      updateOrderStatus(currentOrderForOtp, 'Delivered');
      setOtpModalVisible(false);
      setEnteredOtp('');
      setCurrentOrderForOtp(null);
    } else {
      Alert.alert('Invalid OTP', 'The OTP entered is incorrect. Please ask the customer for the correct PIN.');
    }
  };

  const renderOrderCard = ({ item }: { item: any }) => (
    <View style={styles.orderCard}>
      <View style={styles.orderHeader}>
        <Text style={styles.orderId}>Order #{item.id.slice(-6).toUpperCase()}</Text>
        <View style={[styles.statusBadge, item.status === 'Picked Up' ? styles.statusBadgeActive : {}]}>
          <Text style={[styles.statusText, item.status === 'Picked Up' ? styles.statusTextActive : {}]}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.orderDetails}>
        <View style={styles.locationRow}>
          <Ionicons name="storefront-outline" size={20} color={Colors.primary} />
          <View style={styles.locationTextContainer}>
            <Text style={styles.locationTitle}>Pickup from</Text>
            <Text style={styles.locationAddress}>
              {item.pharmacyName || 'QuickMeds Pharmacy'}
              {item.pharmacyAddress ? `\n${item.pharmacyAddress}` : ''}
            </Text>
          </View>
        </View>

        <View style={styles.dashedLine} />

        <View style={styles.locationRow}>
          <Ionicons name="location-outline" size={20} color={Colors.error} />
          <View style={styles.locationTextContainer}>
            <Text style={styles.locationTitle}>Deliver to</Text>
            <Text style={styles.locationAddress}>
              {item.deliveryAddress?.houseNo ? `${item.deliveryAddress.houseNo}, ` : ''}
              {item.deliveryAddress?.street ? `${item.deliveryAddress.street}, ` : ''}
              {item.deliveryAddress?.locality ? `${item.deliveryAddress.locality}, ` : ''}
              {item.deliveryAddress?.landmark ? `${item.deliveryAddress.landmark}, ` : ''}
              {item.deliveryAddress?.city ? `${item.deliveryAddress.city}, ` : ''}
              {item.deliveryAddress?.state ? `${item.deliveryAddress.state} - ` : ''}
              {item.deliveryAddress?.pincode || ''}
            </Text>
            <Text style={styles.customerName}>{item.deliveryAddress?.name} • {item.deliveryAddress?.mobile}</Text>
          </View>
        </View>
      </View>

      <View style={styles.orderFooter}>
        <View style={styles.payoutContainer}>
          <Text style={styles.payoutLabel}>Earnings</Text>
          <Text style={styles.payoutAmount}>₹{item.deliveryFee || 40}</Text>
        </View>
        
        <TouchableOpacity 
          style={[styles.actionButton, item.status === 'Picked Up' && styles.actionButtonActive]}
          onPress={() => handleDeliveryAction(item)}
        >
          <Text style={styles.actionButtonText}>
            {item.status === 'Assigned' ? 'Mark Picked Up' : 'Mark Delivered'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.statusHeader}>
        <View>
          <Text style={styles.statusTitle}>
            {isOnline ? 'You are Online' : 'You are Offline'}
          </Text>
          <Text style={styles.statusSubtitle}>
            {isOnline ? 'Waiting for new orders...' : 'Go online to receive orders'}
          </Text>
        </View>
        <Switch
          value={isOnline}
          onValueChange={toggleOnlineStatus}
          trackColor={{ false: Colors.grey, true: Colors.primary + '80' }}
          thumbColor={isOnline ? Colors.primary : '#f4f3f4'}
        />
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : activeOrders.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="bicycle-outline" size={80} color={Colors.grey} />
          <Text style={styles.emptyTitle}>No Active Orders</Text>
          <Text style={styles.emptySubtitle}>
            {isOnline 
              ? "You don't have any pending deliveries at the moment. We'll notify you when a new order arrives."
              : "Go online to start receiving delivery requests."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={activeOrders}
          renderItem={renderOrderCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* OTP Modal */}
      <Modal
        visible={otpModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setOtpModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Enter Customer PIN</Text>
            <Text style={styles.modalSubtitle}>Ask the customer for the 4-digit PIN to confirm delivery.</Text>
            
            <TextInput
              style={styles.otpInput}
              keyboardType="number-pad"
              maxLength={4}
              value={enteredOtp}
              onChangeText={setEnteredOtp}
              placeholder="0000"
              placeholderTextColor="#999"
              autoFocus
            />

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.modalBtnCancel} 
                onPress={() => setOtpModalVisible(false)}
              >
                <Text style={styles.modalBtnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalBtnConfirm, enteredOtp.length !== 4 && { opacity: 0.5 }]} 
                onPress={handleVerifyOtp}
                disabled={enteredOtp.length !== 4}
              >
                <Text style={styles.modalBtnConfirmText}>Verify & Deliver</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  statusTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 18,
    color: Colors.textDark,
  },
  statusSubtitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: Colors.textLight,
    marginTop: 4,
  },
  listContent: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  orderId: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: Colors.textDark,
  },
  statusBadge: {
    backgroundColor: '#FFF4E5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeActive: {
    backgroundColor: '#E5F4FF',
  },
  statusText: {
    fontFamily: 'sora_sbold',
    fontSize: 12,
    color: '#FF9800',
  },
  statusTextActive: {
    color: '#0098FF',
  },
  orderDetails: {
    backgroundColor: '#FAFAFA',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  locationTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  locationTitle: {
    fontFamily: 'sora',
    fontSize: 12,
    color: Colors.textLight,
  },
  locationAddress: {
    fontFamily: 'sora_sbold',
    fontSize: 14,
    color: Colors.textDark,
    marginTop: 2,
  },
  customerName: {
    fontFamily: 'sora',
    fontSize: 12,
    color: Colors.textLight,
    marginTop: 4,
  },
  dashedLine: {
    height: 1,
    borderWidth: 1,
    borderColor: Colors.grey,
    borderStyle: 'dashed',
    marginVertical: 12,
    marginLeft: 10,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.grey,
    paddingTop: 16,
  },
  payoutContainer: {
    flex: 1,
  },
  payoutLabel: {
    fontFamily: 'sora',
    fontSize: 12,
    color: Colors.textLight,
  },
  payoutAmount: {
    fontFamily: 'sora_sbold',
    fontSize: 18,
    color: Colors.success,
  },
  actionButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonActive: {
    backgroundColor: Colors.success,
  },
  actionButtonText: {
    fontFamily: 'sora_sbold',
    color: 'white',
    fontSize: 14,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 20,
    color: Colors.textDark,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: Colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 20,
    color: Colors.textDark,
    marginBottom: 8,
  },
  modalSubtitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: Colors.textLight,
    textAlign: 'center',
    marginBottom: 24,
  },
  otpInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    fontSize: 32,
    fontFamily: 'sora_sbold',
    textAlign: 'center',
    paddingVertical: 16,
    width: '100%',
    marginBottom: 24,
    letterSpacing: 8,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 12,
  },
  modalBtnCancel: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
  },
  modalBtnCancelText: {
    fontFamily: 'sora_sbold',
    color: Colors.textDark,
    fontSize: 16,
  },
  modalBtnConfirm: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: Colors.success,
    alignItems: 'center',
  },
  modalBtnConfirmText: {
    fontFamily: 'sora_sbold',
    color: 'white',
    fontSize: 16,
  }
});
