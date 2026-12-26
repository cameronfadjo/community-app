import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, FONTS } from '../../src/constants/theme';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

// The tab someone is on gets a filled icon on a soft pill, so it reads at a
// glance and not by color alone
const tabIcon =
  (outline: IconName, filled: IconName) =>
  ({ color, focused }: { color: string; focused: boolean }) => (
    <View style={[styles.iconPill, focused && styles.iconPillOn]}>
      <MaterialCommunityIcons name={focused ? filled : outline} size={24} color={color} />
    </View>
  );

// Room for the icon pill and a full line of label. Any shorter and the label's
// lower half is cut off.
const BAR_HEIGHT = 72;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primaryDark,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          height: BAR_HEIGHT + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarIconStyle: {
          width: 60,
          height: 30,
        },
        tabBarLabelStyle: {
          fontFamily: FONTS.bold,
          fontSize: 12,
          lineHeight: 16,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="whats-on"
        options={{ title: "What's on", tabBarIcon: tabIcon('calendar-star-outline', 'calendar-star') }}
      />
      <Tabs.Screen name="map" options={{ title: 'Map', tabBarIcon: tabIcon('map-outline', 'map') }} />
      <Tabs.Screen
        name="perks"
        options={{
          title: 'Perks',
          tabBarIcon: tabIcon('ticket-confirmation-outline', 'ticket-confirmation'),
        }}
      />
      <Tabs.Screen
        name="saved"
        options={{ title: 'Saved', tabBarIcon: tabIcon('bookmark-outline', 'bookmark') }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconPill: {
    width: 60,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconPillOn: {
    backgroundColor: COLORS.primaryLight,
  },
});
