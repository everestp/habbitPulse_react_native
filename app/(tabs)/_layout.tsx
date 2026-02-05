import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useColorScheme, Platform } from "react-native";
// Import this to get system screen dimensions
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabsLayout() {
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets(); // This is the magic fix
  const isDark = colorScheme === "dark";

  const theme = {
    background: isDark ? "#121212" : "#FDFCFB",
    active: isDark ? "#818CF8" : "#6366F1",
    inactive: isDark ? "#64748B" : "#94A3B8",
    text: isDark ? "#F8FAFC" : "#4A4E69",
  };

  return (
    <Tabs
      screenOptions={{
        headerStyle: { 
          backgroundColor: theme.background,
        },
        headerTitleStyle: {
          fontWeight: "800",
          color: theme.text,
          fontSize: 18,
        },
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: theme.background,
          borderTopWidth: 0,
          elevation: 0,
          shadowOpacity: 0,
          // --- ANDROID NAVIGATION BAR FIX ---
          // On Android, we add the bottom inset to the height
          height: Platform.OS === 'android' ? 65 + insets.bottom : 85,
          paddingBottom: Platform.OS === 'android' ? insets.bottom + 10 : 30,
          paddingTop: 10,
          // ----------------------------------
        },
        tabBarActiveTintColor: theme.active,
        tabBarInactiveTintColor: theme.inactive,
        tabBarLabelStyle: {
          fontWeight: "700",
          fontSize: 11,
          // Slight adjustment for Android text
          marginBottom: Platform.OS === 'android' ? 5 : 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="calendar-check"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="streaks"
        options={{
          title: "Streaks",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="fire"
              size={size}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="add-habit"
        options={{
          title: "Add",
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="plus-circle-outline"
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}