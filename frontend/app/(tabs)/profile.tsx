import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import Colors from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function Profile() {
  const { userData, signOutUser } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: signOutUser }
      ]
    );
  };

  const renderProfileItem = (icon: any, title: string, value: string | undefined) => (
    <View style={styles.profileItem}>
      <View style={styles.profileItemLeft}>
        <Ionicons name={icon} size={22} color={Colors.grey2} />
        <Text style={styles.profileItemTitle}>{title}</Text>
      </View>
      <Text style={styles.profileItemValue}>{value || 'N/A'}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        <View style={styles.headerCard}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person" size={40} color={Colors.primary} />
          </View>
          <Text style={styles.name}>{userData?.name || 'Partner'}</Text>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={14} color="#FF9800" />
            <Text style={styles.ratingText}>
              {userData?.averageRating ? userData.averageRating.toFixed(1) : 'New'}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Personal Info</Text>
        <View style={styles.infoCard}>
          {renderProfileItem('mail-outline', 'Email', userData?.email)}
          <View style={styles.divider} />
          {renderProfileItem('call-outline', 'Mobile', userData?.mobile)}
          <View style={styles.divider} />
          {renderProfileItem('card-outline', 'Aadhaar', userData?.aadhaarNumber?.replace(/.(?=.{4})/g, 'x'))}
        </View>

        <Text style={styles.sectionTitle}>Vehicle Info</Text>
        <View style={styles.infoCard}>
          {renderProfileItem('bicycle-outline', 'Type', userData?.vehicleType)}
          {userData?.vehicleType !== 'Bicycle' && (
            <>
              <View style={styles.divider} />
              {renderProfileItem('car-sport-outline', 'Registration', userData?.vehicleNumber)}
            </>
          )}
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} style={styles.logoutIcon} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  headerCard: {
    alignItems: 'center',
    marginBottom: 32,
    paddingTop: 10,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  name: {
    fontFamily: 'sora_sbold',
    fontSize: 22,
    color: Colors.textDark,
    marginBottom: 8,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF4E5',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  ratingText: {
    fontFamily: 'sora_sbold',
    fontSize: 14,
    color: '#FF9800',
    marginLeft: 4,
  },
  sectionTitle: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: Colors.textDark,
    marginBottom: 12,
    marginLeft: 4,
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  profileItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  profileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileItemTitle: {
    fontFamily: 'sora',
    fontSize: 14,
    color: Colors.textLight,
    marginLeft: 12,
  },
  profileItemValue: {
    fontFamily: 'sora_sbold',
    fontSize: 14,
    color: Colors.textDark,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.grey,
    marginVertical: 8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  logoutIcon: {
    marginRight: 8,
  },
  logoutText: {
    fontFamily: 'sora_sbold',
    fontSize: 16,
    color: Colors.error,
  },
});
