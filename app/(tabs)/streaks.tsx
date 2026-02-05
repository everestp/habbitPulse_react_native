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
import { useEffect, useState } from "react";
import { 
  ScrollView, 
  StyleSheet, 
  View, 
  SafeAreaView, 
  Platform, 
  StatusBar, 
  useColorScheme 
} from "react-native";
import { Query } from "react-native-appwrite";
import { Card, Text } from "react-native-paper";

export default function StreaksScreen() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedHabits, setCompletedHabits] = useState<HabitCompletion[]>([]);
  const { user } = useAuth();
  
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";

  // Dynamic Theme Colors
  const theme = {
    background: isDark ? "#121212" : "#FDFCFB",
    card: isDark ? "#1E1E1E" : "#FFFFFF",
    text: isDark ? "#F8FAFC" : "#4A4E69",
    subtext: isDark ? "#94A3B8" : "#718096",
    border: isDark ? "#2D3748" : "#F1F5F9",
    rankingBg: isDark ? "#1E293B" : "#F0F4FF",
  };

  useEffect(() => {
    if (user) {
      const habitsChannel = `databases.${DATABASE_ID}.collections.${HABITS_COLLECTION_ID}.documents`;
      const habitsSubscription = client.subscribe(habitsChannel, (response: RealtimeResponse) => {
        if (response.events.some((e) => e.includes(".documents."))) fetchHabits();
      });

      const completionsChannel = `databases.${DATABASE_ID}.collections.${COMPLETIONS_COLLECTION_ID}.documents`;
      const completionsSubscription = client.subscribe(completionsChannel, (response: RealtimeResponse) => {
        if (response.events.includes("databases.*.collections.*.documents.*.create")) fetchCompletions();
      });

      fetchHabits();
      fetchCompletions();

      return () => {
        habitsSubscription();
        completionsSubscription();
      };
    }
  }, [user]);

  const fetchHabits = async () => {
    try {
      const response = await databases.listDocuments(DATABASE_ID, HABITS_COLLECTION_ID, [
        Query.equal("user_id", user?.$id ?? ""),
      ]);
      setHabits(response.documents as Habit[]);
    } catch (error) { console.error(error); }
  };

  const fetchCompletions = async () => {
    try {
      const response = await databases.listDocuments(DATABASE_ID, COMPLETIONS_COLLECTION_ID, [
        Query.equal("user_id", user?.$id ?? ""),
      ]);
      setCompletedHabits(response.documents as HabitCompletion[]);
    } catch (error) { console.error(error); }
  };

  const getStreakData = (habitId: string) => {
    const habitCompletions = completedHabits
      ?.filter((c) => c.habit_id === habitId)
      .sort((a, b) => new Date(a.completed_at).getTime() - new Date(b.completed_at).getTime());

    if (!habitCompletions || habitCompletions.length === 0) {
      return { streak: 0, bestStreak: 0, total: 0 };
    }

    let bestStreak = 0;
    let currentStreak = 0;
    let lastDate: Date | null = null;

    habitCompletions.forEach((c) => {
      const date = new Date(c.completed_at);
      if (lastDate) {
        const diff = (date.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24);
        currentStreak = diff <= 1.5 ? currentStreak + 1 : 1;
      } else { currentStreak = 1; }
      if (currentStreak > bestStreak) bestStreak = currentStreak;
      lastDate = date;
    });

    return { streak: currentStreak, bestStreak, total: habitCompletions.length };
  };

  const rankedHabits = habits
    .map((habit) => ({ habit, ...getStreakData(habit.$id) }))
    .sort((a, b) => b.bestStreak - a.bestStreak);

  const badgeStyles = [styles.badge1, styles.badge2, styles.badge3];

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <Text style={[styles.title, { color: theme.text }]} variant="headlineSmall">
          Habit Streaks
        </Text>

        {rankedHabits.length > 0 && (
          <View style={[styles.rankingContainer, { backgroundColor: theme.rankingBg }]}>
            <Text style={styles.rankingTitle}>🏅 Top Streaks</Text>
            {rankedHabits.slice(0, 3).map((item, key) => (
              <View key={key} style={styles.rankingRow}>
                <View style={[styles.rankingBadge, badgeStyles[key]]}>
                  <Text style={styles.rankingBadgeText}>{key + 1}</Text>
                </View>
                <Text style={[styles.rankingHabit, { color: theme.text }]} numberOfLines={1}>
                  {item.habit.title}
                </Text>
                <Text style={styles.rankingStreak}>{item.bestStreak}</Text>
              </View>
            ))}
          </View>
        )}

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPadding}>
          {habits.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={{ color: theme.subtext }}>No habits yet. Add your first habit!</Text>
            </View>
          ) : (
            rankedHabits.map(({ habit, streak, bestStreak, total }, key) => (
              <Card key={habit.$id} style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }, key === 0 && styles.firstCard]}>
                <Card.Content>
                  <Text style={[styles.habitTitle, { color: theme.text }]}>{habit.title}</Text>
                  <Text style={[styles.habitDescription, { color: theme.subtext }]} numberOfLines={2}>
                    {habit.description}
                  </Text>
                  <View style={styles.statsRow}>
                    <View style={[styles.statBadge, { backgroundColor: isDark ? "#451A03" : "#FFF5F5" }]}>
                      <Text style={[styles.statBadgeText, { color: theme.text }]}>🔥 {streak}</Text>
                      <Text style={styles.statLabel}>Current</Text>
                    </View>
                    <View style={[styles.statBadgeGold, { backgroundColor: isDark ? "#422006" : "#FFFFF0" }]}>
                      <Text style={[styles.statBadgeText, { color: theme.text }]}>🏆 {bestStreak}</Text>
                      <Text style={styles.statLabel}>Best</Text>
                    </View>
                    <View style={[styles.statBadgeGreen, { backgroundColor: isDark ? "#064E3B" : "#F0FFF4" }]}>
                      <Text style={[styles.statBadgeText, { color: theme.text }]}>✅ {total}</Text>
                      <Text style={styles.statLabel}>Total</Text>
                    </View>
                  </View>
                </Card.Content>
              </Card>
            ))
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  title: {
    fontWeight: "800",
    marginVertical: 20,
    letterSpacing: -0.5,
  },
  scrollPadding: {
    paddingBottom: 40,
  },
  rankingContainer: {
    marginBottom: 24,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  rankingTitle: {
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 16,
    color: "#5A67D8",
    textTransform: "uppercase",
    letterSpacing: 1.2,
  },
  rankingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    padding: 10,
    borderRadius: 16,
  },
  rankingBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  badge1: { backgroundColor: "#FBD38D" },
  badge2: { backgroundColor: "#E2E8F0" },
  badge3: { backgroundColor: "#F6AD55" },
  rankingBadgeText: {
    fontWeight: "800",
    color: "#FFF",
    fontSize: 12,
  },
  rankingHabit: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
  },
  rankingStreak: {
    fontSize: 14,
    color: "#5A67D8",
    fontWeight: "800",
  },
  card: {
    marginBottom: 16,
    borderRadius: 24,
    borderWidth: 1,
  },
  firstCard: {
    borderColor: "#6366F1",
    borderWidth: 2,
  },
  habitTitle: {
    fontWeight: "700",
    fontSize: 17,
    marginBottom: 4,
  },
  habitDescription: {
    fontSize: 13,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
  },
  statBadge: { flex: 1, borderRadius: 16, paddingVertical: 10, alignItems: "center" },
  statBadgeGold: { flex: 1, borderRadius: 16, paddingVertical: 10, alignItems: "center" },
  statBadgeGreen: { flex: 1, borderRadius: 16, paddingVertical: 10, alignItems: "center" },
  statBadgeText: { fontWeight: "800", fontSize: 15 },
  statLabel: { fontSize: 9, color: "#A0AEC0", fontWeight: "700", textTransform: "uppercase", marginTop: 2 },
  emptyState: { alignItems: "center", marginTop: 40 },
});