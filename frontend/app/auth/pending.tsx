import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';

import { useRouter } from 'expo-router';

export default function Pending() {
  const { signOutUser } = useAuth();
  const router = useRouter();

  const handleSignOut = async () => {
    await signOutUser();
    router.replace('/auth');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="time-outline" size={80} color={Colors.primary} style={styles.icon} />
        <Text style={styles.title}>Application Under Review</Text>
        <Text style={styles.subtitle}>
          Your application has been successfully submitted. Our team is currently reviewing your documents and details. 
          You will be notified once you are approved to start delivering!
        </Text>
      </View>
      <TouchableOpacity style={styles.button} onPress={handleSignOut}>
        <Text style={styles.buttonText}>Sign Out</Text>
      </TouchableOpacity>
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
    color: Colors.textDark,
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
