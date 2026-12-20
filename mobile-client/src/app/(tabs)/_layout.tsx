import { Tabs } from 'expo-router/js-tabs';
import { useTheme } from '@/theme/theme';
import type { IconName } from '@/ui/Icon';
import { TabBar } from '@/ui/TabBar';

/** In order. The first one, `index`, is what the app opens on. */
const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Tracker', icon: 'view_kanban' },
  { name: 'craft', title: 'Craft', icon: 'auto_awesome' },
  { name: 'resumes', title: 'Resumes', icon: 'description' },
  { name: 'account', title: 'Account', icon: 'person' },
];
const ICONS = Object.fromEntries(TABS.map((tab) => [tab.name, tab.icon]));

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} icons={ICONS} />}
      screenOptions={{ headerShown: false, animation: 'shift', sceneStyle: { backgroundColor: colors.background } }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}
