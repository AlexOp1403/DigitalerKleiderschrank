import { Pressable, StyleSheet, Text } from "react-native";

import { colors, spacing } from "../theme";

type Props = {
  label: string;
  active?: boolean;
  onPress?: () => void;
};

export function Chip({ label, active, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, active ? styles.active : null, pressed ? styles.pressed : null]}
    >
      <Text style={[styles.label, active ? styles.activeLabel : null]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 38,
    justifyContent: "center",
    maxWidth: 180,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  active: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600"
  },
  activeLabel: {
    color: colors.surface
  }
});
