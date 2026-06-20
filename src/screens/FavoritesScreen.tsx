import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { FeedbackBanner } from "../components/FeedbackBanner";
import { OutfitResult } from "../components/OutfitResult";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { fetchFavoriteOutfits, saveWornOutfit } from "../services/wardrobe";
import { colors, spacing } from "../theme";
import type { Outfit } from "../types";

export function FavoritesScreen() {
  const { items, error: wardrobeError } = useWardrobe();
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [wearingId, setWearingId] = useState<string | null>(null);
  const missingConfig = getMissingConfig().filter((key) => key.includes("SUPABASE"));

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOutfits(await fetchFavoriteOutfits());
      setFeedback("Favoriten aktualisiert.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Favoriten konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  async function onWear(outfit: Outfit) {
    setWearingId(outfit.id);
    setFeedback("Outfit wird im Kalender gespeichert...");
    try {
      await saveWornOutfit(outfit);
      setFeedback("Outfit wurde für heute eingetragen.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Outfit konnte nicht eingetragen werden.");
    } finally {
      setWearingId(null);
    }
  }

  if (missingConfig.length > 0) {
    return <StateView title="Supabase fehlt" message={`Setze ${missingConfig.join(", ")} in .env.`} />;
  }

  if (loading && outfits.length === 0) {
    return <StateView title="Favoriten werden geladen" loading />;
  }

  if (error || wardrobeError) {
    return <StateView title="Konnte nicht laden" message={error ?? wardrobeError ?? undefined} />;
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={outfits}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
      ListHeaderComponent={<FeedbackBanner message={feedback} loading={(loading && outfits.length > 0) || Boolean(wearingId)} tone="info" />}
      renderItem={({ item }) => (
        <OutfitResult outfit={item} wardrobe={items} onWear={() => void onWear(item)} wearing={wearingId === item.id} />
      )}
      ListEmptyComponent={
        <StateView
          title="Noch keine Favoriten"
          message="Merke dir gelungene KI-Outfits, damit sie hier wieder auftauchen."
        />
      }
    />
  );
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
  }
});
