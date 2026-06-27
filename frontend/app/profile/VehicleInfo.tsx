import React from 'react';
import { View, Text, StyleSheet, Platform, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from 'expo-router';
import BackButton from '../../components/BackButton';
import Colors from '../../constants/Colors';
import { useAuth } from '../../contexts/AuthContext';
import { MaterialIcons } from '@expo/vector-icons';

export default function VehicleInfo() {
  const navigation = useNavigation();
  const { userData } = useAuth();

  React.useEffect(() => {
    navigation.setOptions({
      headerTitle: 'Vehicle Information',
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
        
        <View style={styles.iconWrapper}>
          <MaterialIcons 
            name={
              userData?.vehicleType === 'Bicycle' ? 'directions-bike' : 
              userData?.vehicleType === 'Scooter' ? 'moped' :
              userData?.vehicleType === 'Car' ? 'directions-car' :
              'two-wheeler'
            } 
            size={64} 
            color={Colors.primary} 
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Vehicle Type</Text>
          <TextInput
            style={[styles.input, { color: '#999', backgroundColor: '#f9f9f9' }]}
            value={userData?.vehicleType || 'Not specified'}
            editable={false}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Vehicle Registration Number</Text>
          <TextInput
            style={[styles.input, { color: '#999', backgroundColor: '#f9f9f9' }]}
            value={userData?.vehicleNumber || 'N/A'}
            editable={false}
          />
          <Text style={styles.helperText}>
            Contact support to update your registered vehicle details.
          </Text>
        </View>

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
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 30,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
    fontFamily: 'sora_sbold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontFamily: 'sora',
  },
  helperText: {
    fontSize: 12,
    color: '#999',
    marginTop: 8,
    fontFamily: 'sora',
  }
});
