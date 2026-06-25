import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useRouter, useSegments } from 'expo-router';
import Colors from '../constants/Colors';

export default function Index() {
  const { currentUser, userData, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === 'auth';

    if (!currentUser) {
      if (!inAuthGroup) {
        router.replace('/auth');
      }
    } else {
      if (!userData) return; // Wait for userData to load
      
      if (userData.approvalStatus === 'pending') {
        router.replace('/auth/pending');
      } else if (userData.approvalStatus === 'approved') {
        if (segments[0] !== '(tabs)') {
          router.replace('/(tabs)');
        }
      } else if (userData.approvalStatus === 'rejected') {
         router.replace('/auth/rejected');
      }
    }
  }, [currentUser, userData, loading, segments]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
});
