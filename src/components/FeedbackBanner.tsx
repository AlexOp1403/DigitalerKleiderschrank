import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { colors, spacing } from "../theme";

type Props = {
  message: string | null;
  loading?: boolean;
  tone?: "info" | "success" | "error";
};

export function FeedbackBanner({ message, loading, tone = "info" }: Props) {
  if (!message && !loading) return null;

  return (
    <View style={[styles.banner, styles[tone]]}>
      {loading ? <ActivityIndicator color={colors.primaryDark} size="small" /> : null}
      <Text style={styles.text}>{message ?? "Lädt..."}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  info: {
    backgroundColor: "#EFE7DC"
  },
  success: {
    backgroundColor: "#DFEEE6"
  },
  error: {
    backgroundColor: "#F3DEDB"
  },
  text: {
    color: colors.text,
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 20
  }
});
