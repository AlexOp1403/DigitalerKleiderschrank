import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../theme";
import type { ClothingItem } from "../types";

type Props = {
  item: ClothingItem;
  selected?: boolean;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  deleting?: boolean;
};

export function ClothingCard({ item, selected, onPress, onEdit, onDelete, deleting }: Props) {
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
        <Text style={styles.status}>{selected ? "Angezogen" : item.occasion}</Text>
        {onEdit || onDelete ? (
          <View style={styles.actions}>
            {onEdit ? (
              <Pressable
                onPress={onEdit}
                style={({ pressed }) => [styles.actionButton, pressed ? styles.pressed : null]}
              >
                <Text style={styles.actionText}>Bearbeiten</Text>
              </Pressable>
            ) : null}
            {onDelete ? (
              <Pressable
                onPress={onDelete}
                disabled={deleting}
                style={({ pressed }) => [
                  styles.actionButton,
                  styles.deleteButton,
                  deleting ? styles.disabled : null,
                  pressed ? styles.pressed : null
                ]}
              >
                <Text style={[styles.actionText, styles.deleteText]}>{deleting ? "Löscht..." : "Löschen"}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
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
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.sm
  },
  actionButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs
  },
  deleteButton: {
    borderColor: colors.danger
  },
  disabled: {
    opacity: 0.55
  },
  actionText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "900"
  },
  deleteText: {
    color: colors.danger
  }
});
