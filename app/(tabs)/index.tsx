import {
  client,
  COMPLETIONS_COLLECTION_ID,
  DATABASE_ID,
  databases,
  HABITS_COLLECTION_ID,
  RealtimeResponse,
} from "@/lib/appwrite";
import { useAuth } from "@/lib/auth-context";
import { Habit, HabitCompletion } from "@/types/database.type";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { 
  ScrollView, 
  StyleSheet, 
  View, 
  useColorScheme, 
  SafeAreaView, 
  StatusBar,
  Alert 
} from "react-native";
import { ID, Query } from "react-native-appwrite";
import { Swipeable } from "react-native-gesture-handler";
import { Button, Surface, Text, TouchableRipple } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Index() {
  const { signOut, user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedHabits, setCompletedHabits] = useState<string[]>([]);
  const swipeableRefs = useRef<{ [key: string]: Swipeable | null }>({});
  
  const colorScheme = useColorScheme();
  const insets = useSafeAreaInsets();
  const isDark = colorScheme === "dark";

  const theme = {
    background: isDark ? "#0F172A" : "#F8FAFC",
    surface: isDark ? "#1E293B" : "#FFFFFF",
    text: isDark ? "#F1F5F9" : "#1E293B",
    subtext: isDark ? "#94A3B8" : "#64748B",
    primary: isDark ? "#818CF8" : "#6366F1",
    border: isDark ? "#334155" : "#E2E8F0",
    success: "#10B981",
    danger: "#EF4444",
    cardAccent: isDark ? "rgba(129, 140, 248, 0.1)" : "rgba(99, 102, 241, 0.05)",
  };

  useEffect(() => {
    if (user) {
      // Setup subscriptions
      const habitsChannel = `databases.${DATABASE_ID}.collections.${HABITS_COLLECTION_ID}.documents`;
      const habitsSubscription = client.subscribe(habitsChannel, (response: RealtimeResponse) => {
        if (response.events.some(e => e.includes(".documents."))) fetchHabits();
      });

      const completionsChannel = `databases.${DATABASE_ID}.collections.${COMPLETIONS_COLLECTION_ID}.documents`;
      const completionsSubscription = client.subscribe(completionsChannel, (response: RealtimeResponse) => {
        if (response.events.includes("databases.*.collections.*.documents.*.create")) fetchTodayCompletions();
      });

      fetchHabits();
      fetchTodayCompletions();
      return () => {
        habitsSubscription();
        completionsSubscription();
      };
    }
  }, [user]);

  const fetchHabits = async () => {
    try {
      const response = await databases.listDocuments(DATABASE_ID, HABITS_COLLECTION_ID, [
        Query.equal("user_id", user?.$id ?? "")
      ]);
      setHabits(response.documents as Habit[]);
    } catch (error) { console.error(error); }
  };

  const fetchTodayCompletions = async () => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const response = await databases.listDocuments(DATABASE_ID, COMPLETIONS_COLLECTION_ID, [
        Query.equal("user_id", user?.$id ?? ""),
        Query.greaterThanEqual("completed_at", today.toISOString()),
      ]);
      setCompletedHabits((response.documents as HabitCompletion[]).map((c) => c.habit_id));
    } catch (error) { console.error(error); }
  };

  const handleCompleteHabit = async (id: string) => {
    if (!user || completedHabits?.includes(id)) return;
    try {
      const currentDate = new Date().toISOString();
      await databases.createDocument(DATABASE_ID, COMPLETIONS_COLLECTION_ID, ID.unique(), {
        habit_id: id, user_id: user.$id, completed_at: currentDate,
      });
      const habit = habits?.find((h) => h.$id === id);
      if (habit) {
        await databases.updateDocument(DATABASE_ID, HABITS_COLLECTION_ID, id, {
          streak_count: habit.streak_count + 1, last_completed: currentDate,
        });
      }
    } catch (error) { console.error(error); }
  };

  // --- DELETE LOGIC ---
  const handleDeleteHabit = (id: string) => {
    Alert.alert(
      "Delete Habit",
      "Are you sure? This will remove all progress for this habit.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive", 
          onPress: async () => {
            try {
              await databases.deleteDocument(DATABASE_ID, HABITS_COLLECTION_ID, id);
              // Optimistic UI update or wait for subscription
              setHabits(prev => prev.filter(h => h.$id !== id));
            } catch (error) {
              console.error("Delete failed:", error);
            }
          }
        }
      ]
    );
  };

  const isHabitCompleted = (habitId: string) => completedHabits?.includes(habitId);

  // --- SWIPE RENDERERS ---
  const renderLeftActions = () => (
    <View style={[styles.swipeActionBase, { backgroundColor: theme.success, alignItems: 'flex-start' }]}>
      <MaterialCommunityIcons name="check-circle-outline" size={28} color="white" style={{ marginLeft: 25 }} />
    </View>
  );

  const renderRightActions = () => (
    <View style={[styles.swipeActionBase, { backgroundColor: theme.danger, alignItems: 'flex-end' }]}>
      <MaterialCommunityIcons name="trash-can-outline" size={28} color="white" style={{ marginRight: 25 }} />
    </View>
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.container}>
        <View style={styles.header}>
          <View>
            <Text variant="headlineMedium" style={[styles.title, { color: theme.text }]}>Today</Text>
            <Text style={{ color: theme.subtext, fontWeight: '600' }}>Your daily growth</Text>
          </View>
          <Button 
            mode="outlined" 
            onPress={signOut} 
            icon="logout" 
            textColor={theme.primary}
            style={{ borderColor: theme.border, borderRadius: 12 }}
          >
            Exit
          </Button>
        </View>

        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
        >
          {habits.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="leaf" size={64} color={theme.border} />
              <Text style={[styles.emptyStateText, { color: theme.subtext }]}>Your garden is empty.</Text>
            </View>
          ) : (
            habits.map((habit) => (
              <Swipeable
                ref={(ref) => { swipeableRefs.current[habit.$id] = ref; }}
                key={habit.$id}
                friction={2}
                leftThreshold={40}
                rightThreshold={40}
                renderLeftActions={renderLeftActions}
                renderRightActions={renderRightActions}
                onSwipeableOpen={(direction) => {
                  if (direction === 'left') {
                    handleCompleteHabit(habit.$id);
                  } else {
                    handleDeleteHabit(habit.$id);
                  }
                  swipeableRefs.current[habit.$id]?.close();
                }}
              >
                <Surface
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                    isHabitCompleted(habit.$id) && styles.cardCompleted,
                  ]}
                  elevation={isHabitCompleted(habit.$id) ? 0 : 1}
                >
                  <TouchableRipple onPress={() => {}} rippleColor={theme.cardAccent} style={styles.cardContent}>
                    <View>
                      <View style={styles.cardHeader}>
                        <Text style={[styles.cardTitle, { color: theme.text }]}>{habit.title}</Text>
                        {isHabitCompleted(habit.$id) && (
                           <MaterialCommunityIcons name="check-decagram" size={22} color={theme.success} />
                        )}
                      </View>
                      <Text style={[styles.cardDescription, { color: theme.subtext }]} numberOfLines={1}>
                        {habit.description}
                      </Text>
                      <View style={styles.cardFooter}>
                        <View style={[styles.streakBadge, { backgroundColor: isDark ? "#451A03" : "#FFF7ED" }]}>
                          <MaterialCommunityIcons name="fire" size={16} color="#EA580C" />
                          <Text style={styles.streakText}>{habit.streak_count} day streak</Text>
                        </View>
                        <View style={[styles.frequencyBadge, { backgroundColor: isDark ? "#1E1B4B" : "#F5F3FF" }]}>
                          <Text style={[styles.frequencyText, { color: isDark ? "#A5B4FC" : "#6D28D9" }]}>
                            {habit.frequency}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableRipple>
                </Surface>
              </Swipeable>
            ))
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 24 },
  title: { fontWeight: "900", letterSpacing: -1 },
  card: { marginBottom: 16, borderRadius: 28, borderWidth: 1, overflow: 'hidden' },
  cardCompleted: { opacity: 0.6, transform: [{ scale: 0.98 }] },
  cardContent: { padding: 20 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  cardTitle: { fontSize: 20, fontWeight: "800" },
  cardDescription: { fontSize: 14, marginBottom: 16, fontWeight: '500' },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  streakBadge: { flexDirection: "row", alignItems: "center", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  streakText: { marginLeft: 6, color: "#EA580C", fontWeight: "800", fontSize: 12 },
  frequencyBadge: { borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  frequencyText: { fontWeight: "800", fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 },
  // Swipe styles
  swipeActionBase: {
    flex: 1,
    justifyContent: 'center',
    borderRadius: 28,
    marginBottom: 16,
  },
  emptyState: { marginTop: 100, alignItems: "center" },
  emptyStateText: { marginTop: 16, fontSize: 16, fontWeight: '600' },
});