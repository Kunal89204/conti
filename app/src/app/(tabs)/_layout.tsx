import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { tabColors } from '../../components/TabPage';

export const unstable_settings = { initialRouteName: 'home' };

export default function TabsLayout() {
  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tabColors.accent,
        tabBarInactiveTintColor: tabColors.muted,
        tabBarStyle: { backgroundColor: tabColors.background, borderTopColor: tabColors.border },
        tabBarLabelStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="home" options={{
        title: 'Home',
        tabBarIcon: ({ focused, size }) => <Ionicons name={focused ? 'home' : 'home-outline'} color={focused ? tabColors.accent : tabColors.muted} size={size} />,
      }} />
      <Tabs.Screen name="groups" options={{
        title: 'Groups',
        tabBarIcon: ({ focused, size }) => <Ionicons name={focused ? 'people' : 'people-outline'} color={focused ? tabColors.accent : tabColors.muted} size={size} />,
      }} />
      <Tabs.Screen name="activity" options={{
        title: 'Activity',
        tabBarIcon: ({ focused, size }) => <Ionicons name={focused ? 'notifications' : 'notifications-outline'} color={focused ? tabColors.accent : tabColors.muted} size={size} />,
      }} />
    </Tabs>
  );
}
