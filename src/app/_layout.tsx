import React, { useState } from 'react';
import { ThemeProvider, Slot, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'react-native';
import SplashScreenComponent from '../components/SplashScreen';

const LIGHT_THEME = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: '#F2F2F2',
    text: '#0D0D0D',
    primary: '#F2811D',
    card: '#F2F2F2',
    border: '#A69586',
    notification: '#A64732',
  },
};

export default function RootLayout() {
  const [splashDone, setSplashDone] = useState(false);

  if (!splashDone) {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor="#F2F2F2" />
        <SplashScreenComponent onFinish={() => setSplashDone(true)} />
      </>
    );
  }

  return (
    <ThemeProvider value={LIGHT_THEME}>
      <StatusBar barStyle="dark-content" backgroundColor="#F2F2F2" />
      <Slot />
    </ThemeProvider>
  );
}
