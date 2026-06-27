import React from 'react';
import { View, Text, StyleSheet, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';
import BackButton from '../../components/BackButton';
import Colors from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';

export default function Wallet() {
  const navigation = useNavigation();
  const { userData } = useAuth();

  React.useEffect(() => {
    navigation.setOptions({
      headerTitle: 'Partner Wallet',
      headerTitleAlign: 'center',
      headerShown: true,
      headerStyle: {
        backgroundColor: '#fff',
        ...(Platform.OS === 'ios' && {
          shadowColor: 'transparent',
          shadowOpacity: 0,
        }),
      },
      headerTitleStyle: {
        fontSize: 18,
        fontFamily: 'sora_sbold',
        color: Colors.primary
      },
      headerLeft: () => <BackButton customStyle={{ marginLeft: 0 }} />,
    });
  }, [navigation]);

  const totalDeliveries = userData?.totalDeliveries || 0;
  const standardFee = 40;
  const balance = totalDeliveries * standardFee;

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        
        <View style={styles.walletCard}>
          <Text style={styles.balanceLabel}>Available Balance</Text>
          <Text style={styles.balanceAmount}>₹{balance.toFixed(2)}</Text>
          
          <View style={styles.withdrawButton}>
            <Text style={styles.withdrawText}>Withdraw Funds</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        
        <View style={styles.emptyContainer}>
          <Ionicons name="receipt-outline" size={48} color="#ddd" />
          <Text style={styles.emptyTitle}>No Transactions</Text>
          <Text style={styles.emptySubtitle}>
            Your withdrawal history and earnings will appear here.
          </Text>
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
  content: {
    padding: 24,
  },
  walletCard: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 24,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    marginBottom: 32,
    alignItems: 'center',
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
    marginBottom: 24,
  },
  withdrawButton: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    width: '100%',
    alignItems: 'center',
  },
  withdrawText: {
    fontFamily: 'sora_sbold',
    color: Colors.primary,
    fontSize: 16,
  },
  sectionTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 18,
    color: '#333',
    marginBottom: 16,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee',
    borderStyle: 'dashed',
  },
  emptyTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  }
});
