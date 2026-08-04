import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { InventoryStackParamList } from '../types/navigation';
import { InventoryListScreen } from '../screens/doctor/InventoryListScreen';
import { InventoryDetailScreen } from '../screens/doctor/InventoryDetailScreen';
import { InventoryRestockScreen } from '../screens/doctor/InventoryRestockScreen';

const Stack = createNativeStackNavigator<InventoryStackParamList>();

export function InventoryStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="InventoryList" component={InventoryListScreen} />
      <Stack.Screen name="InventoryDetail" component={InventoryDetailScreen} />
      <Stack.Screen name="InventoryRestock" component={InventoryRestockScreen} />
    </Stack.Navigator>
  );
}
