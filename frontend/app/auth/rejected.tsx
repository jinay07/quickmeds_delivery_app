import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Colors from '../../constants/Colors';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';

export default function Rejected() {
  const { signOutUser } = useAuth();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons name="close-circle-outline" size={80} color={Colors.error} style={styles.icon} />
        <Text style={styles.title}>Application Rejected</Text>
        <Text style={styles.subtitle}>
          Unfortunately, your application to become a delivery partner has been rejected. 
          Please contact support if you believe this is a mistake.
        </Text>
      </View>
      <TouchableOpacity style={styles.button} onPress={signOutUser}>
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
