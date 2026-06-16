import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";

import { fetchClothingItems } from "../services/wardrobe";
import type { ClothingItem } from "../types";

export function useWardrobe() {
  const [items, setItems] = useState<ClothingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await fetchClothingItems());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kleiderschrank konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  return { items, loading, error, reload: load };
}
