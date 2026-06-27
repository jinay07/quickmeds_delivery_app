import { Stack } from 'expo-router';
import React from 'react';

export default function ProfileLayout() {
    return (
        <Stack screenOptions={{ headerShown: true }}>
            <Stack.Screen name="Wallet" options={{ title: 'Partner Wallet' }} />
            <Stack.Screen name="VehicleInfo" options={{ title: 'Vehicle Information' }} />
            <Stack.Screen name="Ratings" options={{ title: 'My Ratings' }} />
            <Stack.Screen name="Notifications" options={{ title: 'Notifications' }} />
            <Stack.Screen name="Support" options={{ title: 'Partner Support' }} />
            <Stack.Screen name="Legal" options={{ title: 'Legal Information' }} />
            <Stack.Screen name="EditProfile" options={{ title: 'Edit Profile' }} />
        </Stack>
    );
}
