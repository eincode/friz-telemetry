import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
} from "@expo-google-fonts/instrument-sans";
import {
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
} from "@expo-google-fonts/montserrat";
import {
  RedHatMono_400Regular,
  RedHatMono_500Medium,
  RedHatMono_600SemiBold,
  RedHatMono_700Bold,
} from "@expo-google-fonts/red-hat-mono";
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

global.Buffer = global.Buffer || Buffer;

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

// The app is dark-only (DESIGN.md); keep navigation surfaces on the palette.
const GlassNavTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Palette.primary,
    background: Palette.background,
    card: Palette.surfaceContainer,
    text: Palette.onSurface,
    border: Palette.outlineVariant,
    notification: Palette.error,
  },
};

export default function TabLayout() {
  const [fontsLoaded] = useFonts({
    // GT7 Glass (DESIGN.md): Montserrat display, Instrument Sans body,
    // Red Hat Mono telemetry figures. Names match `Fonts` in theme.ts.
    "Montserrat-Medium": Montserrat_500Medium,
    "Montserrat-SemiBold": Montserrat_600SemiBold,
    "Montserrat-Bold": Montserrat_700Bold,
    "InstrumentSans-Regular": InstrumentSans_400Regular,
    "InstrumentSans-Medium": InstrumentSans_500Medium,
    "InstrumentSans-SemiBold": InstrumentSans_600SemiBold,
    "InstrumentSans-Bold": InstrumentSans_700Bold,
    "RedHatMono-Regular": RedHatMono_400Regular,
    "RedHatMono-Medium": RedHatMono_500Medium,
    "RedHatMono-SemiBold": RedHatMono_600SemiBold,
    "RedHatMono-Bold": RedHatMono_700Bold,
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
