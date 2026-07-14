import React, { useState, useRef, useCallback } from 'react';
import {
  StatusBar, View, StyleSheet, Dimensions,
  Animated, Easing,
} from 'react-native';
import { AppProvider } from './context/AppContext';
import HomeScreen    from './screens/HomeScreen';
import WeatherScreen from './screens/WeatherScreen';

const { width: W } = Dimensions.get('window');

export default function App() {
  const [cityData,     setCityData]     = useState(null);
  const [showWeather,  setShowWeather]  = useState(false);

  // Slide value: W = off-screen right, 0 = fully visible
  const slideX  = useRef(new Animated.Value(W)).current;
  const fadeIn  = useRef(new Animated.Value(0)).current;
  const scale   = useRef(new Animated.Value(0.95)).current; // Add scale animation

  // ── Open weather detail (slide in + scale up) ─────────────────────────────
  const openWeather = useCallback((data) => {
    setCityData(data);
    slideX.setValue(W * 0.25); // Start closer for subtle slide
    fadeIn.setValue(0);
    scale.setValue(0.95);
    setShowWeather(true);

    Animated.parallel([
      Animated.timing(slideX, {
        toValue:         0,
        duration:        400,
        easing:          Easing.out(Easing.poly(4)),
        useNativeDriver: true,
      }),
      Animated.timing(fadeIn, {
        toValue:         1,
        duration:        350,
        easing:          Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue:         1,
        duration:        400,
        easing:          Easing.out(Easing.poly(4)),
        useNativeDriver: true,
      }),
    ]).start();
  }, [slideX, fadeIn, scale]);

  // ── Go home (slide out + scale down) ──────────────────────────────────────
  const goHome = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideX, {
        toValue:         W * 0.25,
        duration:        350,
        easing:          Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(fadeIn, {
        toValue:         0,
        duration:        250,
        easing:          Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue:         0.95,
        duration:        350,
        easing:          Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowWeather(false);
      setCityData(null);
    });
  }, [slideX, fadeIn, scale]);

  return (
    <AppProvider>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <View style={styles.root}>
        {/* Home screen — always mounted beneath */}
        <HomeScreen onOpenWeather={openWeather} />

        {/* Weather screen — slides in from the right on demand */}
        {showWeather && (
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                transform: [{ translateX: slideX }, { scale: scale }],
                opacity:   fadeIn,
              },
            ]}
          >
            <WeatherScreen initialData={cityData} onBack={goHome} />
          </Animated.View>
        )}
      </View>
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});