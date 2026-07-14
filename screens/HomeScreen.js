import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, Platform, ActivityIndicator, Dimensions,
  Animated as RNAnimated,
} from 'react-native';
import ReAnimated, { FadeIn, FadeInDown, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../context/AppContext';
import { fetchWeatherData, WMO } from '../utils/helpers';
import {
  WeatherIcon, GlobeIcon, PlusIcon,
  SearchIcon, LocationPinIcon,
  TrashIcon, CloseIcon,
} from './icons';

const { width: W } = Dimensions.get('window');
const GAP = 12;
const BG  = '#0b0e1a';

// ── Glass card (NO BlurView — prevents Android ghost rectangles) ───────────────
//  Same two-layer pattern:
//    Outer → elevation/shadow, bg = screen bg so corner bleed is invisible
//    Inner → overflow:hidden, glass tint + border
//
function GlassCard({ children, style, rounded = 20, pad = 14 }) {
  return (
    <View style={[styles.cardOuter, { borderRadius: rounded }, style]}>
      <View style={[styles.cardInner, { borderRadius: rounded }]}>
        <LinearGradient
          colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.cardShimmer, {
          borderTopLeftRadius: rounded, borderTopRightRadius: rounded,
        }]} />
        <View style={{ padding: pad }}>{children}</View>
      </View>
    </View>
  );
}

// ── City card ─────────────────────────────────────────────────────────────────
function CityCard({ item, onPress, onLongPress, index, isSelected }) {
  const info  = WMO(item.code ?? 0);
  const high  = item.forecast?.[0]?.max;
  const low   = item.forecast?.[0]?.min;

  return (
    <ReAnimated.View entering={FadeInDown.delay(90 * index + 120).springify().damping(16).stiffness(90)}>
      {/* Shadow outer — no overflow so elevation works on Android */}
      <View style={[styles.cityCardOuter, { borderRadius: 20 }, isSelected && styles.cityCardSelected]}>
        <TouchableOpacity
          onPress={onPress}
          onLongPress={onLongPress}
          activeOpacity={0.82}
          style={[styles.cityCardInner, { borderRadius: 20 }]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.04)', 'rgba(255,255,255,0.01)']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.cardShimmer, { borderTopLeftRadius: 20, borderTopRightRadius: 20 }]} />
          <View style={styles.cityCardContent}>
            {/* Left: location info + condition */}
            <View style={styles.cityLeft}>
              <View style={styles.cityPinRow}>
                <LocationPinIcon size={13} color="rgba(255,255,255,0.42)" />
                <Text style={styles.cityName} numberOfLines={1}>{item.location}</Text>
              </View>
              <Text style={styles.cityCountry}>{item.country}</Text>
              <View style={styles.cityCondRow}>
                <WeatherIcon code={item.code ?? 0} size={20} />
                <Text style={styles.cityCondTxt}>{info.label}</Text>
              </View>
            </View>
            {/* Right: big temperature + H/L */}
            <View style={styles.cityRight}>
              <View style={styles.cityTempRow}>
                <Text style={styles.cityTemp}>{item.temp ?? '--'}</Text>
                <Text style={styles.cityDegSym}>°</Text>
              </View>
              {(high != null && low != null) && (
                <View style={styles.cityHiLo}>
                  <Text style={styles.cityHi}>{high}°</Text>
                  <Text style={styles.cityLo}>{low}°</Text>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </View>
    </ReAnimated.View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// HOME SCREEN
// ═════════════════════════════════════════════════════════════════════════════
export default function HomeScreen({ onOpenWeather }) {
  const { savedCities, addCity, removeCity } = useApp();
  const [query,        setQuery]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [focused,      setFocused]      = useState(false);
  const [selectedCity, setSelectedCity] = useState(null);
  const inputRef = useRef(null);

  // ── Action bar animation ─────────────────────────────────────────────────────
  const actionSlide   = useRef(new RNAnimated.Value(-100)).current;
  const actionOpacity = useRef(new RNAnimated.Value(0)).current;
  const backdropOpacity = useRef(new RNAnimated.Value(0)).current;

  const showActionBar = useCallback((city) => {
    setSelectedCity(city);
    RNAnimated.parallel([
      RNAnimated.spring(actionSlide, {
        toValue: 0, tension: 80, friction: 12, useNativeDriver: true,
      }),
      RNAnimated.timing(actionOpacity, {
        toValue: 1, duration: 200, useNativeDriver: true,
      }),
      RNAnimated.timing(backdropOpacity, {
        toValue: 1, duration: 250, useNativeDriver: true,
      }),
    ]).start();
  }, [actionSlide, actionOpacity, backdropOpacity]);

  const hideActionBar = useCallback(() => {
    RNAnimated.parallel([
      RNAnimated.timing(actionSlide, {
        toValue: -100, duration: 260, useNativeDriver: true,
      }),
      RNAnimated.timing(actionOpacity, {
        toValue: 0, duration: 200, useNativeDriver: true,
      }),
      RNAnimated.timing(backdropOpacity, {
        toValue: 0, duration: 200, useNativeDriver: true,
      }),
    ]).start(() => setSelectedCity(null));
  }, [actionSlide, actionOpacity, backdropOpacity]);

  const handleDelete = useCallback(() => {
    if (!selectedCity) return;
    removeCity(selectedCity.location);
    hideActionBar();
  }, [selectedCity, removeCity, hideActionBar]);

  // ── Search ───────────────────────────────────────────────────────────────────
  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchWeatherData(query.trim());
      await addCity(data);
      onOpenWeather(data);
      setQuery('');
    } catch (e) {
      setError(e.message === 'City not found'
        ? 'City not found. Try another name.'
        : 'Network error. Check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* ── Background ─────────────────────────────────────────────────── */}
      <LinearGradient
        colors={['#141b33', '#0b0e1a', '#0b0e1a']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
      />
      <View style={styles.orbTR} />
      <View style={styles.orbBL} />

      {/* ── Dim backdrop for action bar ──────────────────────────────────── */}
      {selectedCity && (
        <RNAnimated.View
          style={[styles.backdrop, { opacity: backdropOpacity }]}
          pointerEvents="box-none"
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={hideActionBar}
          />
        </RNAnimated.View>
      )}

      {/* ── Scroll area ─────────────────────────────────────────────────── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Header ──────────────────────────────────────────────────── */}
        <ReAnimated.View entering={FadeInDown.delay(50).duration(500)}>
          <Text style={styles.appTitle}>Weather</Text>
          <Text style={styles.appSub}>Your world at a glance</Text>
        </ReAnimated.View>

        {/* ── Search bar ──────────────────────────────────────────────── */}
        <ReAnimated.View entering={FadeIn.delay(120).duration(450)}>
          <View style={[styles.searchOuter, { borderRadius: 16 }]}>
            <View style={[styles.searchInner, { borderRadius: 16 }, focused && styles.searchFocused]}>
              <LinearGradient
                colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={[styles.cardShimmer, { borderTopLeftRadius: 16, borderTopRightRadius: 16 }]} />
              <View style={styles.searchRow}>
                <SearchIcon size={18} color={focused ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.28)'} />
                <TextInput
                  ref={inputRef}
                  style={styles.searchInput}
                  placeholder="Search a city…"
                  placeholderTextColor="rgba(255,255,255,0.2)"
                  value={query}
                  onChangeText={t => { setQuery(t); setError(''); }}
                  onSubmitEditing={handleSearch}
                  onFocus={() => setFocused(true)}
                  onBlur={() => setFocused(false)}
                  returnKeyType="search"
                  autoCorrect={false}
                />
                {loading
                  ? <ActivityIndicator color="rgba(255,255,255,0.4)" size="small" />
                  : query.length > 0 && (
                    <TouchableOpacity onPress={handleSearch} style={styles.goBtn} activeOpacity={0.75}>
                      <View style={styles.goBtnInner}>
                        <Text style={styles.goTxt}>Search</Text>
                      </View>
                    </TouchableOpacity>
                  )
                }
              </View>
            </View>
          </View>
        </ReAnimated.View>

        {/* ── Error ───────────────────────────────────────────────────── */}
        {error !== '' && (
          <ReAnimated.View entering={FadeIn.duration(280)} style={styles.errorBubble}>
            <Text style={styles.errorTxt}>{error}</Text>
          </ReAnimated.View>
        )}

        {/* ── Empty state ─────────────────────────────────────────────── */}
        {savedCities.length === 0 && !loading && (
          <ReAnimated.View entering={FadeInUp.delay(200).springify()} style={styles.empty}>
            <GlobeIcon size={72} color="rgba(255,255,255,0.12)" />
            <Text style={styles.emptyTitle}>No cities yet</Text>
            <Text style={styles.emptySub}>Search a city above to{'\n'}see its weather</Text>
          </ReAnimated.View>
        )}

        {/* ── Section label ────────────────────────────────────────────── */}
        {savedCities.length > 0 && (
          <ReAnimated.View entering={FadeIn.delay(160)}>
            <Text style={styles.sectionLabel}>YOUR CITIES</Text>
          </ReAnimated.View>
        )}

        {/* ── City cards ───────────────────────────────────────────────── */}
        {savedCities.map((city, i) => (
          <CityCard
            key={city.location + i}
            item={city}
            index={i}
            isSelected={selectedCity?.location === city.location}
            onPress={() => { if (!selectedCity) onOpenWeather(city); }}
            onLongPress={() => showActionBar(city)}
          />
        ))}

        {savedCities.length > 0 && (
          <Text style={styles.hintTxt}>Hold a card to manage it</Text>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ── FAB: focus search ────────────────────────────────────────────── */}
      <ReAnimated.View entering={ZoomIn.delay(450).springify().damping(14).stiffness(100)} style={styles.fabWrap}>
        <View style={[styles.fabOuter, { borderRadius: 30 }]}>
          <TouchableOpacity
            onPress={() => inputRef.current?.focus()}
            activeOpacity={0.82}
            style={[styles.fabInner, { borderRadius: 30 }]}
          >
            <LinearGradient
              colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0.01)']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.cardShimmer, { borderTopLeftRadius: 30, borderTopRightRadius: 30 }]} />
            <PlusIcon size={26} color="rgba(255,255,255,0.72)" />
          </TouchableOpacity>
        </View>
      </ReAnimated.View>

      {/* ── Long-press action bar ─────────────────────────────────────────── */}
      {selectedCity && (
        <RNAnimated.View
          style={[
            styles.actionBar,
            { transform: [{ translateY: actionSlide }], opacity: actionOpacity },
          ]}
        >
          {/* Glass background */}
          <View style={styles.actionBarGlass}>
            {/* Shimmer */}
            <View style={[styles.cardShimmer, { borderTopLeftRadius: 0, borderTopRightRadius: 0 }]} />
            {/* Bottom separator line */}
            <View style={styles.actionBarBottomLine} />

            <View style={styles.actionBarContent}>
              {/* City label */}
              <View style={styles.actionBarLeft}>
                <LocationPinIcon size={13} color="rgba(255,255,255,0.45)" />
                <Text style={styles.actionBarCity} numberOfLines={1}>
                  {selectedCity.location}
                </Text>
              </View>

              {/* Buttons */}
              <View style={styles.actionBarBtns}>
                {/* Cancel */}
                <TouchableOpacity onPress={hideActionBar} style={styles.actionCancel} activeOpacity={0.75}>
                  <CloseIcon size={15} color="rgba(255,255,255,0.55)" />
                  <Text style={styles.actionCancelTxt}>Cancel</Text>
                </TouchableOpacity>

                {/* Delete */}
                <TouchableOpacity onPress={handleDelete} style={styles.actionDelete} activeOpacity={0.75}>
                  <TrashIcon size={15} color="#fff" />
                  <Text style={styles.actionDeleteTxt}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </RNAnimated.View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },

  orbTR: {
    position: 'absolute', top: -120, right: -100,
    width: 340, height: 340, borderRadius: 170,
    backgroundColor: '#4a3f7a', opacity: 0.2,
  },
  orbBL: {
    position: 'absolute', bottom: -80, left: -80,
    width: 280, height: 280, borderRadius: 140,
    backgroundColor: '#1f3a6b', opacity: 0.2,
  },

  scroll:        { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingTop:        Platform.OS === 'android' ? 56 : 66,
    paddingHorizontal: 20,
    paddingBottom:     40,
    gap:               GAP,
  },

  // ── Glass card base ─────────────────────────────────────────────────────────
  cardOuter: {
    backgroundColor: 'transparent',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 8,
  },
  cardInner: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  cardShimmer: {
    display: 'none',
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  appTitle: {
    color: '#fff', fontSize: 30, fontWeight: '700', letterSpacing: -0.3,
  },
  appSub: {
    color: 'rgba(255,255,255,0.28)', fontSize: 13, fontWeight: '400', marginTop: 3,
  },

  // ── Search ──────────────────────────────────────────────────────────────────
  searchOuter: {
    backgroundColor: 'transparent',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 8,
  },
  searchInner: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  searchFocused: { borderColor: 'rgba(255,255,255,0.16)' },
  searchRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 13, gap: 10,
  },
  searchInput: {
    flex: 1, color: '#fff', fontSize: 14, fontWeight: '400', padding: 0,
  },
  goBtn: { borderRadius: 10, overflow: 'hidden' },
  goBtnInner: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
  },
  goTxt: { color: 'rgba(255,255,255,0.65)', fontSize: 12, fontWeight: '500' },

  // ── Error ───────────────────────────────────────────────────────────────────
  errorBubble: {
    backgroundColor: 'rgba(220,50,50,0.12)',
    borderRadius: 12, borderWidth: 1, borderColor: 'rgba(220,50,50,0.2)',
    paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center',
  },
  errorTxt: { color: 'rgba(252,165,165,0.85)', fontSize: 13, fontWeight: '400' },

  // ── Section label ────────────────────────────────────────────────────────────
  sectionLabel: {
    color: 'rgba(255,255,255,0.2)', fontSize: 10,
    fontWeight: '600', letterSpacing: 1.6,
  },

  // ── Empty state ──────────────────────────────────────────────────────────────
  empty:      { alignItems: 'center', marginTop: 72, gap: 10 },
  emptyTitle: { color: 'rgba(255,255,255,0.6)', fontSize: 20, fontWeight: '600', marginTop: 8 },
  emptySub:   { color: 'rgba(255,255,255,0.25)', fontSize: 13, textAlign: 'center', lineHeight: 20 },

  // ── City card ────────────────────────────────────────────────────────────────
  cityCardOuter: {
    backgroundColor: 'transparent',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 8,
  },
  cityCardSelected: {
    shadowColor: '#ff5555', shadowOpacity: 0.3,
  },
  cityCardInner: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  cityCardContent: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 16,
  },
  cityLeft:    { flex: 1, gap: 3 },
  cityPinRow:  { flexDirection: 'row', alignItems: 'center', gap: 5 },
  cityName:    { color: '#fff', fontSize: 18, fontWeight: '600', letterSpacing: -0.2 },
  cityCountry: { color: 'rgba(255,255,255,0.28)', fontSize: 12, fontWeight: '400', marginLeft: 18 },
  cityCondRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4, marginLeft: 18 },
  cityCondTxt: { color: 'rgba(255,255,255,0.42)', fontSize: 12, fontWeight: '400' },

  cityRight:   { alignItems: 'flex-end', marginLeft: 12 },
  cityTempRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 1 },
  cityTemp:    { color: '#fff', fontSize: 48, fontWeight: '300', letterSpacing: -2, lineHeight: 52 },
  cityDegSym:  { color: 'rgba(255,255,255,0.38)', fontSize: 24, fontWeight: '300', marginBottom: 4 },
  cityHiLo:    { flexDirection: 'column', alignItems: 'flex-end', gap: 1 },
  cityHi:      { color: '#ffb07c', fontSize: 11, fontWeight: '500' },
  cityLo:      { color: '#7cc8ff', fontSize: 11, fontWeight: '500' },

  hintTxt: {
    color: 'rgba(255,255,255,0.1)', fontSize: 11, textAlign: 'center', marginTop: 2,
  },

  // ── FAB ──────────────────────────────────────────────────────────────────────
  fabWrap: { position: 'absolute', bottom: 34, alignSelf: 'center' },
  fabOuter: {
    backgroundColor: 'transparent',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 10,
  },
  fabInner: {
    width: 58, height: 58,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
  },

  // ── Backdrop ─────────────────────────────────────────────────────────────────
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    zIndex: 50,
  },

  // ── Action bar (long-press) ───────────────────────────────────────────────────
  actionBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    zIndex: 100,
  },
  actionBarGlass: {
    backgroundColor: 'rgba(20,10,45,0.92)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,80,80,0.22)',
  },
  actionBarBottomLine: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    height: 1, backgroundColor: 'rgba(255,80,80,0.18)',
  },
  actionBarContent: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingTop:        Platform.OS === 'ios' ? 54 : 46,
    paddingBottom:     16,
    paddingHorizontal: 20,
  },
  actionBarLeft:  { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  actionBarCity:  { color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 },
  actionBarBtns:  { flexDirection: 'row', gap: 10 },

  actionCancel: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  actionCancelTxt: { color: 'rgba(255,255,255,0.55)', fontSize: 13, fontWeight: '500' },

  actionDelete: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(220,50,50,0.25)',
    borderWidth: 1, borderColor: 'rgba(220,80,80,0.35)',
  },
  actionDeleteTxt: { color: '#fff', fontSize: 13, fontWeight: '600' },
});
