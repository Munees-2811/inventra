import React from 'react';
import { Stack } from 'expo-router';

export default function ModulesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="warehouses" />
      <Stack.Screen name="suppliers" />
      <Stack.Screen name="team" />
      <Stack.Screen name="alerts" />
      <Stack.Screen name="activity" />
    </Stack>
  );
}
