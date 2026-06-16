import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../theme";
import type { ClothingItem } from "../types";

type Props = {
  item: ClothingItem;
  selected?: boolean;
  onPress?: () => void;
};

export function ClothingCard({ item, selected, onPress }: Props) {
  const content = (
    <>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.image} />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>{item.category.slice(0, 2).toUpperCase()}</Text>
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.meta} numberOfLines={2}>
          {item.category} · {item.color} · {item.season}
        </Text>
        <Text style={styles.status}>{selected ? "Angezogen" : formatAvailability(item.availability)}</Text>
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, selected ? styles.selected : null, pressed ? styles.pressed : null]}
      >
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, selected ? styles.selected : null]}>
      {content}
    </View>
  );
}

export function formatAvailability(value: ClothingItem["availability"]) {
  switch (value) {
    case "verfuegbar":
      return "Verfügbar";
    case "waesche":
      return "In der Wäsche";
    case "eingelagert":
      return "Eingelagert";
    case "nicht_verfuegbar":
      return "Nicht verfügbar";
  }
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.sm
  },
  selected: {
    borderColor: colors.accent,
    borderWidth: 2
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.99 }]
  },
  image: {
    backgroundColor: colors.border,
    borderRadius: 6,
    height: 86,
    width: 86
  },
  placeholder: {
    alignItems: "center",
    backgroundColor: "#E8E0D4",
    borderRadius: 6,
    height: 86,
    justifyContent: "center",
    width: 86
  },
  placeholderText: {
    color: colors.primaryDark,
    fontSize: 20,
    fontWeight: "800"
  },
  body: {
    flex: 1,
    justifyContent: "center",
    minWidth: 0
  },
  name: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800"
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4
  },
  status: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "700",
    marginTop: spacing.xs
  }
});
