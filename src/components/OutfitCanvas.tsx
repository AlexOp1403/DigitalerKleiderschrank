import { Image, Pressable, StyleSheet, Text, View, type DimensionValue } from "react-native";

import { colors, spacing } from "../theme";
import type { ClothingItem } from "../types";

type Props = {
  items: ClothingItem[];
  title?: string;
  onRemoveItem?: (id: string) => void;
};

const visibleCategories: ClothingItem["category"][] = ["Jacke", "Oberteil", "Kleid", "Unterteil", "Schuhe"];

type CanvasLayout = { top: number; left: DimensionValue; size: "small" | "medium" | "large" };

const categoryLayout: Record<string, CanvasLayout> = {
  Jacke: { top: 22, left: "4%", size: "medium" },
  Oberteil: { top: 28, left: "34%", size: "medium" },
  Kleid: { top: 94, left: "34%", size: "large" },
  Unterteil: { top: 156, left: "35%", size: "large" },
  Schuhe: { top: 292, left: "31%", size: "medium" }
};

const defaultLayout: CanvasLayout = { top: 24, left: "34%", size: "medium" };

const fallbackLayout: CanvasLayout[] = [
  { top: 24, left: "4%", size: "medium" as const },
  { top: 24, left: "34%", size: "medium" as const },
  { top: 24, left: "66%", size: "medium" as const },
  { top: 156, left: "7%", size: "large" as const },
  { top: 156, left: "35%", size: "large" as const },
  { top: 156, left: "66%", size: "large" as const },
  { top: 302, left: "8%", size: "medium" as const },
  { top: 302, left: "36%", size: "medium" as const },
  { top: 302, left: "66%", size: "medium" as const }
];

export function OutfitCanvas({ items, title = "Outfit-Leinwand", onRemoveItem }: Props) {
  const visibleItems = items.filter((item) => visibleCategories.includes(item.category));
  const hiddenCount = items.length - visibleItems.length;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.count}>{visibleItems.length} Teile</Text>
      </View>

      <View style={styles.canvas}>
        {visibleItems.length > 0 ? (
          visibleItems.map((item, index) => {
            const layout = getItemLayout(item, index, visibleItems);
            return <CanvasItem key={item.id} item={item} layout={layout} onRemoveItem={onRemoveItem} />;
          })
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Noch kein Outfit</Text>
            <Text style={styles.emptyText}>Tippe im Schrank auf Kleidungsstücke, um sie hier zu kombinieren.</Text>
          </View>
        )}
      </View>

      {hiddenCount > 0 ? (
        <Text style={styles.hint}>{hiddenCount} Accessoire/Sonstiges ausgeblendet.</Text>
      ) : null}
    </View>
  );
}

function getItemLayout(item: ClothingItem, index: number, visibleItems: ClothingItem[]) {
  const categoryItems = visibleItems.filter((entry) => entry.category === item.category);
  const categoryIndex = categoryItems.findIndex((entry) => entry.id === item.id);
  const baseLayout = categoryLayout[item.category] ?? fallbackLayout[index % fallbackLayout.length] ?? defaultLayout;

  if (categoryItems.length <= 1) return baseLayout;

  const columns = getColumns(categoryItems.length);
  return {
    ...baseLayout,
    left: columns[categoryIndex] ?? baseLayout.left,
    size: item.category === "Unterteil" || item.category === "Kleid" ? "medium" : baseLayout.size
  } satisfies CanvasLayout;
}

function getColumns(count: number): DimensionValue[] {
  if (count === 2) return ["16%", "55%"];
  return ["4%", "35%", "66%"];
}

type CanvasItemProps = {
  item: ClothingItem;
  layout: CanvasLayout;
  onRemoveItem?: (id: string) => void;
};

function CanvasItem({ item, layout, onRemoveItem }: CanvasItemProps) {
  const content = (
    <>
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.itemImage} resizeMode="contain" />
      ) : (
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>{item.category}</Text>
        </View>
      )}
      <Text style={styles.itemName} numberOfLines={1}>
        {item.name}
      </Text>
    </>
  );
  const containerStyle = [styles.item, styles[layout.size], { top: layout.top, left: layout.left }];

  if (!onRemoveItem) {
    return <View style={containerStyle}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityLabel={`${item.name} aus Outfit entfernen`}
      accessibilityRole="button"
      onPress={() => onRemoveItem(item.id)}
      style={({ pressed }) => [containerStyle, pressed ? styles.pressed : null]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  count: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: "800"
  },
  canvas: {
    backgroundColor: "#FFFFFF",
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 410,
    overflow: "hidden",
    position: "relative"
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
    position: "absolute"
  },
  small: {
    height: 96,
    width: "24%"
  },
  medium: {
    height: 122,
    width: "29%"
  },
  large: {
    height: 152,
    width: "30%"
  },
  itemImage: {
    flex: 1,
    width: "100%"
  },
  placeholder: {
    alignItems: "center",
    backgroundColor: "#EEE8DE",
    borderColor: colors.border,
    borderRadius: 8,
    borderStyle: "dashed",
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    width: "100%"
  },
  placeholderText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center"
  },
  itemName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
    marginTop: 3,
    textAlign: "center",
    width: "100%"
  },
  pressed: {
    opacity: 0.72,
    transform: [{ scale: 0.98 }]
  },
  emptyState: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: spacing.lg,
    position: "absolute",
    right: spacing.lg,
    top: 0
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center"
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: spacing.xs,
    textAlign: "center"
  },
  hint: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center"
  }
});
