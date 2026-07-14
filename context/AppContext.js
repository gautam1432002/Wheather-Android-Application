import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AppContext = createContext({});
const CITIES_KEY = '@wn_cities_v2';
const THEME_KEY  = '@wn_theme_v2';

export function AppProvider({ children }) {
  const [dark, setDark]         = useState(false);
  const [savedCities, setSaved] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [theme, cities] = await Promise.all([
          AsyncStorage.getItem(THEME_KEY),
          AsyncStorage.getItem(CITIES_KEY),
        ]);
        if (theme !== null) setDark(theme === 'true');
        if (cities)         setSaved(JSON.parse(cities));
      } catch (_) {}
    })();
  }, []);

  const toggleDark = useCallback(async () => {
    setDark(prev => {
      const next = !prev;
      AsyncStorage.setItem(THEME_KEY, String(next)).catch(() => {});
      return next;
    });
  }, []);

  const addCity = useCallback(async (cityData) => {
    setSaved(prev => {
      if (prev.some(c => c.location === cityData.location)) return prev;
      const next = [cityData, ...prev];
      AsyncStorage.setItem(CITIES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const removeCity = useCallback(async (location) => {
    setSaved(prev => {
      const next = prev.filter(c => c.location !== location);
      AsyncStorage.setItem(CITIES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const updateCity = useCallback(async (cityData) => {
    setSaved(prev => {
      const next = prev.map(c =>
        c.location === cityData.location ? { ...c, ...cityData } : c
      );
      AsyncStorage.setItem(CITIES_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return (
    <AppContext.Provider value={{ dark, toggleDark, savedCities, addCity, removeCity, updateCity }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
