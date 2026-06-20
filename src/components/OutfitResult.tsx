import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../theme";
import type { ClothingItem, GeneratedOutfit, Outfit } from "../types";
import { ClothingCard } from "./ClothingCard";
import { OutfitCanvas } from "./OutfitCanvas";

type Props = {
  outfit: GeneratedOutfit | Outfit;
  wardrobe: ClothingItem[];
  onSave?: () => void;
  saving?: boolean;
  onWear?: () => void;
  wearing?: boolean;
};

export function OutfitResult({ outfit, wardrobe, onSave, saving, onWear, wearing }: Props) {
  const items = outfit.item_ids
    .map((id) => wardrobe.find((item) => item.id === id))
    .filter((item): item is ClothingItem => Boolean(item));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{outfit.title}</Text>
          <Text style={styles.meta}>
            {outfit.occasion} · {outfit.season} · {Math.round(outfit.confidence * 100)}%
          </Text>
        </View>
        {onSave || onWear ? (
          <View style={styles.actions}>
            {onSave ? (
              <Pressable
                style={({ pressed }) => [styles.saveButton, saving ? styles.disabled : null, pressed ? styles.pressed : null]}
                onPress={onSave}
                disabled={saving || wearing}
              >
                {saving ? <ActivityIndicator color={colors.surface} size="small" /> : null}
                <Text style={styles.saveText}>{saving ? "Speichert" : "Merken"}</Text>
              </Pressable>
            ) : null}
            {onWear ? (
              <Pressable
                style={({ pressed }) => [styles.wearButton, wearing ? styles.disabled : null, pressed ? styles.pressed : null]}
                onPress={onWear}
                disabled={wearing || saving}
              >
                {wearing ? <ActivityIndicator color={colors.primaryDark} size="small" /> : null}
                <Text style={styles.wearText}>{wearing ? "Speichert" : "Tragen"}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
      <OutfitCanvas items={items} title="Outfit-Ansicht" />
      <Text style={styles.reasoning}>{outfit.reasoning}</Text>
      <View style={styles.items}>
        {items.map((item) => (
          <ClothingCard key={item.id} item={item} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md
  },
  header: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.md
  },
  headerText: {
    flex: 1,
    minWidth: 0
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800"
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 4
  },
  reasoning: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 22
  },
  items: {
    gap: spacing.sm
  },
  actions: {
    gap: spacing.xs
  },
  saveButton: {
    alignItems: "center",
    backgroundColor: colors.accent,
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: spacing.md
  },
  wearButton: {
    alignItems: "center",
    borderColor: colors.primary,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.xs,
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: spacing.md
  },
  disabled: {
    opacity: 0.6
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  },
  saveText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "800"
  },
  wearText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "800"
  }
});
