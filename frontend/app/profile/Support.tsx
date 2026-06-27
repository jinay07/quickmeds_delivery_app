import React from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useNavigation } from 'expo-router';
import BackButton from '../../components/BackButton';
import Colors from '../../constants/Colors';
import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';

export default function Support() {
  const router = useRouter();
  const navigation = useNavigation();

  React.useEffect(() => {
    navigation.setOptions({
      headerTitle: 'Partner Support',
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

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <View style={styles.content}>
        <View style={styles.headerSection}>
          <MaterialCommunityIcons name="headset" size={80} color={Colors.primary} />
          <Text style={styles.title}>Need Help?</Text>
          <Text style={styles.subtitle}>
            We're here to assist you with your deliveries, earnings, and account.
          </Text>
        </View>

        <TouchableOpacity style={styles.contactCard}>
          <View style={styles.iconContainer}>
            <Ionicons name="call" size={24} color={Colors.primary} />
          </View>
          <View style={styles.contactText}>
            <Text style={styles.contactTitle}>Call Support Line</Text>
            <Text style={styles.contactDesc}>Available 24/7 for urgent delivery issues</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.contactCard}>
          <View style={styles.iconContainer}>
            <Ionicons name="mail" size={24} color={Colors.primary} />
          </View>
          <View style={styles.contactText}>
            <Text style={styles.contactTitle}>Email Us</Text>
            <Text style={styles.contactDesc}>partners@quickmeds.com</Text>
          </View>
        </TouchableOpacity>
      </View>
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
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  title: {
    fontFamily: 'sora_sbold',
    fontSize: 24,
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#eee',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  contactText: {
    flex: 1,
  },
  contactTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  contactDesc: {
    fontFamily: 'sora',
    fontSize: 13,
    color: '#666',
  },
});
