import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { Montserrat_600SemiBold } from "@expo-google-fonts/montserrat";
import { useFonts } from "expo-font";
import { useKeepAwake } from "expo-keep-awake";
import { DarkTheme, Slot, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { Platform, StatusBar } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Buffer } from "buffer";
import { useEffect } from "react";

import { Palette } from "@/constants/theme";

// React Native has no Node Buffer global; some libraries expect one.
const g = globalThis as typeof globalThis & { Buffer?: typeof Buffer };
g.Buffer = g.Buffer || Buffer;

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

// The app is dark-only (DESIGN.md); keep navigation surfaces on the palette.
const GlassNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Palette.primary,
    background: Palette.surface,
    card: Palette.surfaceContainer,
    text: Palette.onSurface,
    border: Palette.outline,
    notification: Palette.destructive,
  },
};

export default function TabLayout() {
  const [fontsLoaded] = useFonts({
    // DESIGN.md: Montserrat 600 for structural titles, Inter for everything
    // else (tabular-nums for figures). Zero monospace. Names match `Fonts`.
    "Montserrat-SemiBold": Montserrat_600SemiBold,
    "Inter-Regular": Inter_400Regular,
    "Inter-Medium": Inter_500Medium,
    "Inter-SemiBold": Inter_600SemiBold,
    "Inter-Bold": Inter_700Bold,
  });

  useKeepAwake();
  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      {Platform.OS === "android" && <StatusBar hidden />}
      <ThemeProvider value={GlassNavTheme}>
        <AnimatedSplashOverlay />
        <Slot />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
