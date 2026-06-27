import { Tabs } from 'expo-router';
import Colors from '../../constants/Colors';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Platform, Text } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: {
          height: Platform.OS === 'android' ? 95 : 80,
          paddingBottom: Platform.OS === 'android' ? 35 : 10,
          paddingTop: Platform.OS === 'android' ? 3 : 5,
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#eee',
        },
        // Reset the navigation state when switching tabs
        unmountOnBlur: true
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Deliveries',
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? Colors.primary : 'gray', fontSize: 11, fontWeight: focused ? '600' : '500', marginTop: Platform.OS === 'android' ? -4 : 0 }}>Deliveries</Text>
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="moped" size={Platform.OS === 'ios' ? 28 : size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? Colors.primary : 'gray', fontSize: 11, fontWeight: focused ? '600' : '500', marginTop: Platform.OS === 'android' ? -4 : 0 }}>Earnings</Text>
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="wallet" size={Platform.OS === 'ios' ? 28 : size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? Colors.primary : 'gray', fontSize: 11, fontWeight: focused ? '600' : '500', marginTop: Platform.OS === 'android' ? -4 : 0 }}>Profile</Text>
          ),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account" size={Platform.OS === 'ios' ? 28 : size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
