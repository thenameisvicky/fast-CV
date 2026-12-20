import { Tabs } from 'expo-router/js-tabs';
import { haptic } from '@/haptics';
import { useTheme } from '@/theme/theme';
import { type } from '@/theme/tokens';
import { Icon, type IconName } from '@/ui/Icon';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Craft', icon: 'auto_awesome' },
  { name: 'tracker', title: 'Tracker', icon: 'view_kanban' },
  { name: 'resumes', title: 'Resumes', icon: 'description' },
  { name: 'account', title: 'Account', icon: 'person' },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.text,
        tabBarInactiveTintColor: colors.secondary,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
        tabBarLabelStyle: type.caption,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{ title: tab.title, tabBarIcon: ({ color }) => <Icon name={tab.icon} color={color} /> }}
          listeners={({ navigation }) => ({
            tabPress: () => {
              if (!navigation.isFocused()) haptic('tabChanged');
            },
          })}
        />
      ))}
    </Tabs>
  );
}
