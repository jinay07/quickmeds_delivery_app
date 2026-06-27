import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';

import { useRouter } from 'expo-router';

export default function Rejected() {
  const { signOutUser, userData } = useAuth();
  const router = useRouter();
  
  const isSuspended = userData?.approvalStatus === 'suspended';

  const handleSignOut = async () => {
    await signOutUser();
    router.replace('/auth');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="close-circle-outline" size={80} color={Colors.error} style={styles.icon} />
        <Text style={styles.title}>{isSuspended ? 'Account Suspended' : 'Application Rejected'}</Text>
        <Text style={styles.subtitle}>
          {isSuspended 
            ? 'Your delivery partner account has been suspended. Please contact support to resolve this issue.'
            : 'Unfortunately, your application to become a delivery partner has been rejected. Please contact support if you believe this is a mistake.'}
        </Text>
      </View>
      <View style={styles.actionContainer}>
        <TouchableOpacity 
          style={styles.supportButton} 
          onPress={() => Linking.openURL('mailto:support@quickmeds.com')}
        >
          <Ionicons name="mail-outline" size={20} color={Colors.primary} style={{marginRight: 8}} />
          <Text style={styles.supportButtonText}>Contact Support</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.button} onPress={handleSignOut}>
          <Text style={styles.buttonText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontFamily: 'sora_sbold',
    color: Colors.error,
    marginBottom: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontFamily: 'sora',
    color: Colors.textLight,
    textAlign: 'center',
    lineHeight: 24,
  },
  actionContainer: {
    width: '100%',
  },
  supportButton: {
    backgroundColor: '#E8F5F1',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  supportButtonText: {
    fontFamily: 'sora_sbold',
    color: Colors.primary,
    fontSize: 16,
  },
  button: {
    backgroundColor: Colors.grey,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    fontFamily: 'sora_sbold',
    color: Colors.textDark,
    fontSize: 16,
  },
});
