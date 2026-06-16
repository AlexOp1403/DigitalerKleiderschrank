import "react-native-url-polyfill/auto";

import { Ionicons } from "@expo/vector-icons";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";

import { AddItemScreen } from "./src/screens/AddItemScreen";
import { FavoritesScreen } from "./src/screens/FavoritesScreen";
import { OutfitScreen } from "./src/screens/OutfitScreen";
import { SuggestionsScreen } from "./src/screens/SuggestionsScreen";
import { WardrobeScreen } from "./src/screens/WardrobeScreen";
import { colors } from "./src/theme";

export type RootTabParamList = {
  Wardrobe: undefined;
  AddItem: undefined;
  Outfit: undefined;
  Suggestions: undefined;
  Favorites: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.background },
          headerTitleStyle: { color: colors.text, fontWeight: "700" },
          headerShadowVisible: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.muted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 84,
            paddingBottom: 22,
            paddingTop: 8
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "700"
          },
          tabBarItemStyle: {
            paddingVertical: 2
          },
          tabBarHideOnKeyboard: true,
          tabBarIcon: ({ color, size }) => {
            const iconName = getIconName(route.name);
            return <Ionicons name={iconName} color={color} size={size} />;
          }
        })}
      >
        <Tab.Screen
          name="Wardrobe"
          component={WardrobeScreen}
          options={{ title: "Schrank", tabBarLabel: "Schrank" }}
        />
        <Tab.Screen
          name="AddItem"
          component={AddItemScreen}
          options={{ title: "Teil erfassen", tabBarLabel: "Neu" }}
        />
        <Tab.Screen
          name="Outfit"
          component={OutfitScreen}
          options={{ title: "KI Outfit", tabBarLabel: "KI" }}
        />
        <Tab.Screen
          name="Suggestions"
          component={SuggestionsScreen}
          options={{ title: "Vorschläge", tabBarLabel: "Ideen" }}
        />
        <Tab.Screen
          name="Favorites"
          component={FavoritesScreen}
          options={{ title: "Favoriten", tabBarLabel: "Favoriten" }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function getIconName(routeName: keyof RootTabParamList) {
  switch (routeName) {
    case "Wardrobe":
      return "shirt-outline";
    case "AddItem":
      return "camera-outline";
    case "Outfit":
      return "sparkles-outline";
    case "Suggestions":
      return "albums-outline";
    case "Favorites":
      return "heart-outline";
  }
}
