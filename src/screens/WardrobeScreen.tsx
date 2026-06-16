import { FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";

import { Chip } from "../components/Chip";
import { ClothingCard } from "../components/ClothingCard";
import { FeedbackBanner } from "../components/FeedbackBanner";
import { OutfitCanvas } from "../components/OutfitCanvas";
import { StateView } from "../components/StateView";
import { getMissingConfig } from "../config";
import { useWardrobe } from "../hooks/useWardrobe";
import { colors, spacing } from "../theme";
import { outfitCategories, type ClothingCategory } from "../types";
import { useMemo, useState } from "react";

const filters: Array<ClothingCategory | "Alle"> = ["Alle", ...outfitCategories];

export function WardrobeScreen() {
  const { items, loading, error, reload } = useWardrobe();
  const [filter, setFilter] = useState<ClothingCategory | "Alle">("Alle");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const missingConfig = getMissingConfig().filter((key) => key.includes("SUPABASE"));

  const filteredItems = useMemo(
    () => (filter === "Alle" ? items : items.filter((item) => item.category === filter)),
    [filter, items]
  );
  const selectedItems = useMemo(
    () => selectedIds.map((id) => items.find((item) => item.id === id)).filter((item): item is (typeof items)[number] => Boolean(item)),
    [items, selectedIds]
  );

  function toggleDressedItem(id: string) {
    const item = items.find((entry) => entry.id === id);
    setSelectedIds((current) => {
      const selected = current.includes(id);
      setFeedback(item ? `${item.name} ${selected ? "ausgezogen" : "angezogen"}.` : "Auswahl aktualisiert.");
      return selected ? current.filter((entry) => entry !== id) : [...current, id];
    });
  }

  if (missingConfig.length > 0) {
    return (
      <StateView
        title="Supabase fehlt"
        message={`Setze ${missingConfig.join(", ")} in .env, damit der Kleiderschrank Daten speichern kann.`}
      />
    );
  }

  if (loading && items.length === 0) {
    return <StateView title="Kleiderschrank wird geladen" loading />;
  }

  if (error) {
    return <StateView title="Konnte nicht laden" message={error} />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterSection}>
        <Text style={styles.filterTitle}>Kategorie filtern</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroller}
          contentContainerStyle={styles.filters}
        >
        {filters.map((entry) => (
            <Chip
              key={entry}
              label={entry}
              active={filter === entry}
              onPress={() => {
                setFilter(entry);
                setFeedback(`Filter: ${entry}`);
              }}
            />
          ))}
        </ScrollView>
      </View>
      <View style={styles.feedbackWrap}>
        <FeedbackBanner message={feedback} tone="info" />
      </View>
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />}
        ListHeaderComponent={
          <OutfitCanvas
            items={selectedItems}
            title="Outfit zusammenstellen"
            onRemoveItem={(id) => {
              const item = items.find((entry) => entry.id === id);
              setSelectedIds((current) => current.filter((entry) => entry !== id));
              setFeedback(item ? `${item.name} ausgezogen.` : "Teil entfernt.");
            }}
          />
        }
        renderItem={({ item }) => (
          <ClothingCard
            item={item}
            selected={selectedIds.includes(item.id)}
            onPress={() => toggleDressedItem(item.id)}
          />
        )}
        ListEmptyComponent={
          <StateView
            title="Noch keine Teile"
            message="Erfasse die ersten Kleidungsstücke, damit die KI später echte Outfits daraus bauen kann."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1
  },
  filterSection: {
    paddingTop: spacing.md
  },
  filterTitle: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "800",
    paddingHorizontal: spacing.md,
    textTransform: "uppercase"
  },
  filterScroller: {
    flexGrow: 0,
    maxHeight: 58
  },
  filters: {
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  feedbackWrap: {
    paddingHorizontal: spacing.md
  },
  list: {
    gap: spacing.sm,
    padding: spacing.md,
    paddingTop: 0
  }
});
