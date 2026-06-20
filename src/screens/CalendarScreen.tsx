import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { OutfitResult } from "../components/OutfitResult";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { fetchOutfitCalendar } from "../services/wardrobe";
import { colors, spacing } from "../theme";
import type { WornOutfit } from "../types";

export function CalendarScreen() {
  const { items, error: wardrobeError } = useWardrobe();
  const [entries, setEntries] = useState<WornOutfit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const missingConfig = getMissingConfig().filter((key) => key.includes("SUPABASE"));

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEntries(await fetchOutfitCalendar());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kalender konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  if (missingConfig.length > 0) {
    return <StateView title="Supabase fehlt" message={`Setze ${missingConfig.join(", ")} in .env.`} />;
  }

  if (loading && entries.length === 0) {
    return <StateView title="Kalender wird geladen" loading />;
  }

  if (error || wardrobeError) {
    return <StateView title="Konnte nicht laden" message={error ?? wardrobeError ?? undefined} />;
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={entries}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      ListHeaderComponent={
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>Getragene Looks</Text>
          <Text style={styles.infoText}>
            Diese Historie nutzt die KI, um kürzlich getragene Teile möglichst nicht direkt wieder vorzuschlagen.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.entry}>
          <Text style={styles.date}>{formatDateLabel(item.worn_date)}</Text>
          <OutfitResult outfit={item} wardrobe={items} />
        </View>
      )}
      ListEmptyComponent={
        <StateView
          title="Noch keine getragenen Looks"
          message="Tippe bei einem Outfit auf Tragen, dann taucht es hier auf."
        />
      }
    />
  );
}

function formatDateLabel(value: string) {
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1
  },
  content: {
    gap: spacing.md,
    padding: spacing.md,
    paddingBottom: spacing.xl
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.xs,
    padding: spacing.md
  },
  infoTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  infoText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20
  },
  entry: {
    gap: spacing.sm
  },
  date: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "900"
  }
});
