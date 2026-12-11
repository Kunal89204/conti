import { NativeTabs } from 'expo-router/native-tabs';
import { tabColors } from '../../components/TabPage';
import { tapHaptic } from '../../utils/haptics';

export const unstable_settings = { initialRouteName: 'home' };

export default function TabsLayout() {
  return (
    <NativeTabs tintColor={tabColors.accent} backgroundColor={tabColors.background}
      screenListeners={{ tabPress: tapHaptic }}>
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="groups">
        <NativeTabs.Trigger.Label>Groups</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="person.2.fill" md="group" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="activity">
        <NativeTabs.Trigger.Label>Activity</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="bell.fill" md="notifications" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
