import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function Earnings() {
  const { userData } = useAuth();
  
  // Basic calculation for now based on standard delivery fee
  const totalDeliveries = userData?.totalDeliveries || 0;
  const standardFee = 40;
  const totalEarnings = totalDeliveries * standardFee;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Total Earnings</Text>
          <Text style={styles.balanceAmount}>₹{totalEarnings}</Text>
          <View style={styles.balanceRow}>
            <Ionicons name="checkmark-circle" size={16} color={Colors.primary} />
            <Text style={styles.balanceSubtitle}>{totalDeliveries} Deliveries Completed</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recent Payouts</Text>
        <View style={styles.emptyState}>
          <Ionicons name="wallet-outline" size={48} color={Colors.grey2} />
          <Text style={styles.emptyTitle}>No payouts yet</Text>
          <Text style={styles.emptySubtitle}>Your earnings will be automatically transferred to your registered bank account weekly.</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    padding: 20,
  },
  balanceCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 24,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    marginBottom: 24,
  },
  balanceLabel: {
    fontFamily: 'sora',
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  balanceAmount: {
    fontFamily: 'sora_sbold',
    fontSize: 40,
    color: '#fff',
    marginBottom: 16,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  balanceSubtitle: {
    fontFamily: 'sora_sbold',
    fontSize: 12,
    color: '#fff',
    marginLeft: 6,
  },
  sectionTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 18,
    color: Colors.textDark,
    marginBottom: 16,
  },
  emptyState: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.grey,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: Colors.textDark,
    marginTop: 12,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: Colors.textLight,
    textAlign: 'center',
    lineHeight: 20,
  },
});
