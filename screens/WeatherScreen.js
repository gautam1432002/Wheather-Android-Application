import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Dimensions, Platform, ActivityIndicator, RefreshControl,
  Animated as RNAnimated, BackHandler,
} from 'react-native';
import ReAnimated, { FadeInDown, FadeInUp, FadeIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from '../context/AppContext';
import { WMO, fmtTime, fmtDay, fmtHour, fetchWeatherData } from '../utils/helpers';
import {
  WeatherIcon,
  WindMetricIcon, HumidityMetricIcon, UVMetricIcon,
  RainfallMetricIcon, SunriseMetricIcon, SunsetMetricIcon,
  BackChevronIcon, StarIcon,
  HourlyClockIcon, CalendarIcon,
} from './icons';

const { width: W } = Dimensions.get('window');
const GAP  = 12;
const BG   = '#0b0e1a';   // screen background — used on shadow shells so Android elevation corners blend

// ── Current time string ───────────────────────────────────────────────────────
function currentTimeStr() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

// ── Glass card (Android-safe, NO BlurView) ────────────────────────────────────
//
//  Root cause of ghost rectangles: BlurView on Android renders as a visible
//  opaque rectangle because Android does not support backdrop-filter blur.
//
//  Fix: two-layer pattern —
//    Outer  → carries elevation/shadow, borderRadius, backgroundColor = screen bg
//             (no overflow:hidden so Android elevation renders correctly)
//    Inner  → overflow:hidden, borderRadius, glass tint + border
//             (clips content to rounded corners without breaking elevation)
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
        {/* Top shimmer line — matching HTML ::after glass highlight */}
        <View style={[styles.cardShimmer, { borderTopLeftRadius: rounded, borderTopRightRadius: rounded }]} />
        <View style={{ padding: pad }}>{children}</View>
      </View>
    </View>
  );
}

// ── Card section label ────────────────────────────────────────────────────────
function CardLabel({ icon, text }) {
  return (
    <View style={styles.cardLabelRow}>
      {icon}
      <Text style={styles.cardLabelTxt}>{text}</Text>
    </View>
  );
}

// ── Hourly pill ───────────────────────────────────────────────────────────────
function HourlyItem({ item, isNow }) {
  const scale = useRef(new RNAnimated.Value(1)).current;

  useEffect(() => {
    if (!isNow) return;
    const loop = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.delay(2400),
        RNAnimated.timing(scale, { toValue: 1.08, duration: 260, useNativeDriver: true }),
        RNAnimated.timing(scale, { toValue: 1.0,  duration: 260, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isNow]);

  return (
    <RNAnimated.View style={[styles.hItem, isNow && styles.hItemActive, { transform: [{ scale }] }]}>
      <Text style={[styles.hTime, isNow && styles.hTimeActive]}>
        {isNow ? 'Now' : fmtHour(item.time)}
      </Text>
      <WeatherIcon code={item.code ?? 0} size={28} />
      <Text style={[styles.hTemp, isNow && styles.hTempActive]}>{item.temp}°</Text>
    </RNAnimated.View>
  );
}

// ── Weekly row ────────────────────────────────────────────────────────────────
function WeeklyRow({ item, isToday, isLast }) {
  return (
    <View style={[styles.weekRow, !isLast && styles.weekRowBorder]}>
      <Text style={[styles.weekDay, isToday && styles.weekDayToday]}>
        {isToday ? 'Today' : fmtDay(item.date)}
      </Text>
      <View style={styles.weekIcon}>
        <WeatherIcon code={item.code ?? 0} size={22} />
      </View>
      <View style={styles.weekTemps}>
        <Text style={styles.weekHi}>{item.max}°</Text>
        <Text style={styles.weekLo}>{item.min}°</Text>
      </View>
      {item.precip > 0 && (
        <Text style={styles.weekRain}>{item.precip.toFixed(1)}mm</Text>
      )}
    </View>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// WEATHER SCREEN
// ═════════════════════════════════════════════════════════════════════════════
export default function WeatherScreen({ initialData, onBack }) {
  const { addCity, updateCity } = useApp();
  const [data,       setData]    = useState(initialData);
  const [busy,       setBusy]    = useState(false);
  const [refreshing, setRefresh] = useState(false);
  const [saved,      setSaved]   = useState(false);
  const [nowTime,    setNowTime] = useState(currentTimeStr());

  // ── Live clock ───────────────────────────────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => setNowTime(currentTimeStr()), 30_000);
    return () => clearInterval(id);
  }, []);

  // ── Android hardware back button ─────────────────────────────────────────────
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;   // prevent default (exit app)
    });
    return () => sub.remove();
  }, [onBack]);

  const info  = WMO(data?.code ?? 0);
  const high  = data?.forecast?.[0]?.max;
  const low   = data?.forecast?.[0]?.min;

  // ── Humidity bar animation ───────────────────────────────────────────────────
  const humAnim = useRef(new RNAnimated.Value(0)).current;
  useEffect(() => {
    const pct = typeof data?.humidity === 'number' ? data.humidity / 100 : 0;
    RNAnimated.timing(humAnim, { toValue: pct, duration: 1400, useNativeDriver: false }).start();
  }, [data?.humidity]);
  const humWidth = humAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  // ── Data fetch ───────────────────────────────────────────────────────────────
  const doFetch = useCallback(async (isRefresh = false) => {
    if (!data?.location) return;
    isRefresh ? setRefresh(true) : setBusy(true);
    try {
      const fresh = await fetchWeatherData(data.location);
      setData(fresh);
      updateCity(fresh);
    } catch (_) {}
    finally { setRefresh(false); setBusy(false); }
  }, [data?.location, updateCity]);

  useEffect(() => { doFetch(false); }, []);

  const handleSave = useCallback(async () => {
    if (!data) return;
    await addCity(data);
    setSaved(true);
  }, [data, addCity]);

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

      {/* ── Top navigation bar (absolute) ───────────────────────────────── */}
      <ReAnimated.View entering={FadeInDown.delay(30).duration(380)} style={styles.topBar}>

        {/* Back pill */}
        <TouchableOpacity onPress={onBack} activeOpacity={0.75}
          style={[styles.pillOuter, { borderRadius: 20 }]}>
          <View style={[styles.pillInner, { borderRadius: 20 }]}>
            <BackChevronIcon size={18} />
            <Text style={styles.pillTxt}>Back</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.topRight}>
          {busy && <ActivityIndicator color="rgba(255,255,255,0.3)" size="small" />}

          {/* Save pill */}
          <TouchableOpacity onPress={handleSave} disabled={saved} activeOpacity={0.75}
            style={[styles.pillOuter, { borderRadius: 20 }, saved && styles.pillOuterSaved]}>
            <View style={[styles.pillInner, { borderRadius: 20 }]}>
              <StarIcon size={15} color={saved ? '#FFD60A' : 'rgba(255,255,255,0.6)'} filled={saved} />
              <Text style={[styles.pillTxt, saved && { color: '#FFD60A' }]}>
                {saved ? 'Saved' : 'Save'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ReAnimated.View>

      {/* ── Scroll ──────────────────────────────────────────────────────── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => doFetch(true)}
            tintColor="rgba(255,255,255,0.3)" colors={['rgba(255,255,255,0.3)']} />
        }
      >

        {/* ── Header: 📍 city + local time ───────────────────────────── */}
        <ReAnimated.View entering={FadeInDown.delay(60).duration(440)} style={styles.header}>
          <View style={styles.locGroup}>
            <View style={styles.cityRow}>
              {/* Pin dot */}
              <View style={styles.pinDot} />
              <Text style={styles.cityName} numberOfLines={1}>{data?.location ?? '--'}</Text>
            </View>
            <Text style={styles.countryName}>{data?.country ?? ''}</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.headerClock}>{nowTime.replace(/\s(AM|PM)/i, '')}</Text>
            <Text style={styles.headerAmpm}>{/PM/i.test(nowTime) ? 'PM' : 'AM'}</Text>
          </View>
        </ReAnimated.View>

        {/* ── Main temp: big thin number | H/L ───────────────────────── */}
        <ReAnimated.View entering={FadeIn.delay(110).duration(440)} style={styles.mainTemp}>
          <View style={styles.tempLeft}>
            <Text style={styles.degrees}>{data?.temp ?? '--'}</Text>
            <Text style={styles.degSym}>°</Text>
            <Text style={styles.condition} numberOfLines={1}>{info.label}</Text>
          </View>
          <View style={styles.tempRight}>
            <View style={styles.hiLo}>
              <Text style={styles.hi}>H:{high ?? '--'}°</Text>
              <Text style={styles.sep}>·</Text>
              <Text style={styles.lo}>L:{low ?? '--'}°</Text>
            </View>
            <Text style={styles.feelsLike}>Feels like {data?.feelsLike ?? '--'}°</Text>
          </View>
        </ReAnimated.View>

        {/* ── CARD: Hourly ─────────────────────────────────────────────── */}
        {data?.hourly?.length > 0 && (
          <ReAnimated.View entering={FadeInUp.delay(140).duration(440)}>
            <GlassCard pad={14}>
              <CardLabel icon={<HourlyClockIcon size={13} />} text="HOURLY FORECAST" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hourlyRow}>
                {data.hourly.slice(0, 10).map((h, i) => (
                  <HourlyItem key={i} item={h} isNow={i === 0} />
                ))}
              </ScrollView>
            </GlassCard>
          </ReAnimated.View>
        )}

        {/* ── CARD: Weekly ─────────────────────────────────────────────── */}
        {data?.forecast?.length > 0 && (
          <ReAnimated.View entering={FadeInUp.delay(190).duration(440)}>
            <GlassCard pad={14}>
              <CardLabel icon={<CalendarIcon size={13} />} text="WEEKLY FORECAST" />
              {data.forecast.map((d, i) => (
                <WeeklyRow key={i} item={d} isToday={i === 0}
                  isLast={i === data.forecast.length - 1} />
              ))}
            </GlassCard>
          </ReAnimated.View>
        )}

        {/* ── ROW: Wind + Humidity ─────────────────────────────────────── */}
        <ReAnimated.View entering={FadeInUp.delay(240).duration(440)} style={styles.halfRow}>

          <GlassCard style={styles.halfCard}>
            <CardLabel icon={<WindMetricIcon size={14} />} text="WIND" />
            <View style={styles.metricVal}>
              <Text style={styles.bigNum}>{data?.wind ?? '--'}</Text>
              <Text style={styles.bigUnit}> km/h</Text>
            </View>
            <Text style={styles.metricSub}>→ Gusts ~{Math.round((data?.wind ?? 0) * 1.4)} km/h</Text>
          </GlassCard>

          <GlassCard style={styles.halfCard}>
            <CardLabel icon={<HumidityMetricIcon size={14} />} text="HUMIDITY" />
            <View style={styles.metricVal}>
              <Text style={styles.bigNum}>{data?.humidity ?? '--'}</Text>
              <Text style={styles.bigUnit}> %</Text>
            </View>
            {/* Animated fill bar */}
            <View style={styles.humTrack}>
              <RNAnimated.View style={[styles.humFill, { width: humWidth }]}>
                <LinearGradient colors={['#7cc8ff', '#a78bfa']}
                  style={StyleSheet.absoluteFill}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              </RNAnimated.View>
            </View>
          </GlassCard>

        </ReAnimated.View>

        {/* ── CARD: Rain + Sunrise/Sunset ──────────────────────────────── */}
        <ReAnimated.View entering={FadeInUp.delay(290).duration(440)}>
          <GlassCard pad={16}>
            <View style={styles.rainRow}>
              <View style={styles.rainLeft}>
                <View style={styles.rainIconWrap}>
                  {data?.rainfall > 0
                    ? <RainfallMetricIcon size={28} color="rgba(124,200,255,0.8)" />
                    : <UVMetricIcon       size={28} color="rgba(255,210,100,0.8)" />
                  }
                </View>
                <View>
                  <Text style={styles.rainLabel}>
                    {data?.rainfall > 0 ? 'Rainfall' : 'UV Index'}
                  </Text>
                  <Text style={styles.rainSub}>
                    {data?.rainfall > 0
                      ? `${data.rainfall.toFixed(1)} mm today`
                      : `Level ${data?.uvIndex ?? '--'} today`}
                  </Text>
                </View>
              </View>

              <View style={styles.sunCols}>
                <View style={styles.sunCol}>
                  <SunriseMetricIcon size={20} />
                  <Text style={styles.sunVal}>{fmtTime(data?.sunrise)}</Text>
                  <Text style={styles.sunLbl}>Sunrise</Text>
                </View>
                <View style={styles.sunDivider} />
                <View style={styles.sunCol}>
                  <SunsetMetricIcon size={20} />
                  <Text style={styles.sunVal}>{fmtTime(data?.sunset)}</Text>
                  <Text style={styles.sunLbl}>Sunset</Text>
                </View>
              </View>
            </View>
          </GlassCard>
        </ReAnimated.View>

        <View style={{ height: 60 }} />
      </ScrollView>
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
    paddingTop:        Platform.OS === 'android' ? 100 : 110,
    paddingHorizontal: 20,
    paddingBottom:     40,
    gap:               GAP,
  },

  // ── Top nav ─────────────────────────────────────────────────────────────────
  topBar: {
    position: 'absolute',
    top:      Platform.OS === 'android' ? 42 : 52,
    left: 20, right: 20, zIndex: 100,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  // Nav pill — same two-layer pattern as cards
  pillOuter: {
    backgroundColor:  'transparent',
    shadowColor:      '#000',
    shadowOffset:     { width: 0, height: 2 },
    shadowOpacity:    0.15,
    shadowRadius:     6,
  },
  pillOuterSaved: {},
  pillInner: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  pillTxt: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '500' },

  // ── Glass card (NO BlurView) ─────────────────────────────────────────────────
  cardOuter: {
    backgroundColor: 'transparent',
    shadowColor:     '#000',
    shadowOffset:    { width: 0, height: 4 },
    shadowOpacity:   0.15,
    shadowRadius:    8,
  },
  cardInner: {
    borderWidth:     1,
    borderColor:     'rgba(255,255,255,0.08)',
    overflow:        'hidden',
  },
  cardShimmer: {
    display: 'none',
  },

  // Card label row
  cardLabelRow: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12,
  },
  cardLabelTxt: {
    color: 'rgba(255,255,255,0.28)', fontSize: 10,
    fontWeight: '600', letterSpacing: 0.9,
  },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingBottom: 12,
  },
  locGroup:    { flex: 1, gap: 3 },
  cityRow:     { flexDirection: 'row', alignItems: 'center', gap: 7 },
  pinDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  cityName: {
    color: '#fff', fontSize: 22, fontWeight: '700',
    letterSpacing: -0.3, flex: 1,
  },
  countryName: {
    color: 'rgba(255,255,255,0.38)', fontSize: 13,
    fontWeight: '400', marginLeft: 15,
  },
  headerRight:  { alignItems: 'flex-end', gap: 2 },
  headerClock:  { color: 'rgba(255,255,255,0.7)', fontSize: 15, fontWeight: '500' },
  headerAmpm:   { color: 'rgba(255,255,255,0.3)', fontSize: 11, fontWeight: '400' },

  // ── Main temperature section ─────────────────────────────────────────────────
  mainTemp: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
    marginBottom: 4,
  },
  tempLeft: { flexDirection: 'row', alignItems: 'flex-end', flexShrink: 1 },
  degrees: {
    color: '#fff', fontSize: 72, fontWeight: '300',
    lineHeight: 76, letterSpacing: -4,
  },
  degSym: {
    color: 'rgba(255,255,255,0.42)', fontSize: 38,
    fontWeight: '300', marginLeft: 2, marginBottom: 6,
  },
  condition: {
    color: 'rgba(255,255,255,0.62)', fontSize: 14,
    fontWeight: '400', marginLeft: 8, marginBottom: 10, flexShrink: 1,
  },
  tempRight: { alignItems: 'flex-end', gap: 4, flexShrink: 0, marginLeft: 8 },
  hiLo:      { flexDirection: 'row', alignItems: 'center', gap: 4 },
  hi:        { color: '#ffb07c', fontSize: 14, fontWeight: '500' },
  sep:       { color: 'rgba(255,255,255,0.22)', fontSize: 14, fontWeight: '300' },
  lo:        { color: '#7cc8ff', fontSize: 14, fontWeight: '500' },
  feelsLike: { color: 'rgba(255,255,255,0.28)', fontSize: 12, fontWeight: '400' },

  // ── Hourly ──────────────────────────────────────────────────────────────────
  hourlyRow: { gap: 14, paddingVertical: 4 },
  hItem: {
    alignItems: 'center', minWidth: 56, gap: 5,
    paddingVertical: 8, paddingHorizontal: 6,
    borderRadius: 14,
    // subtle active bg handled by hItemActive
  },
  hItemActive: { backgroundColor: 'rgba(255,255,255,0.04)' },
  hTime:       { color: 'rgba(255,255,255,0.38)', fontSize: 11, fontWeight: '400' },
  hTimeActive: { color: '#ffb07c' },
  hTemp:       { color: '#fff', fontSize: 13, fontWeight: '600' },
  hTempActive: { color: '#ffb07c' },

  // ── Weekly ──────────────────────────────────────────────────────────────────
  weekRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 9, paddingHorizontal: 4, borderRadius: 8,
  },
  weekRowBorder: { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)' },
  weekDay:      { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '500', width: 50 },
  weekDayToday: { color: '#fff', fontWeight: '600' },
  weekIcon:     { width: 30, alignItems: 'center' },
  weekTemps:    { flex: 1, flexDirection: 'row', gap: 8, marginLeft: 6 },
  weekHi:       { color: '#ffb07c', fontSize: 13, fontWeight: '500' },
  weekLo:       { color: 'rgba(255,255,255,0.28)', fontSize: 13, fontWeight: '400' },
  weekRain:     { color: 'rgba(255,255,255,0.22)', fontSize: 11, fontWeight: '400', marginLeft: 4 },

  // ── Half-width row ───────────────────────────────────────────────────────────
  halfRow:  { flexDirection: 'row', gap: GAP },
  halfCard: { flex: 1 },

  // ── Metric values ────────────────────────────────────────────────────────────
  metricVal: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 4 },
  bigNum:    { color: '#fff', fontSize: 30, fontWeight: '300', letterSpacing: -0.5 },
  bigUnit:   { color: 'rgba(255,255,255,0.3)', fontSize: 13, fontWeight: '400', marginBottom: 3 },
  metricSub: { color: 'rgba(255,255,255,0.3)', fontSize: 11, fontWeight: '400', marginTop: 2 },

  // Humidity bar
  humTrack: {
    width: '100%', height: 4, backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 4, marginTop: 10, overflow: 'hidden',
  },
  humFill: { height: 4, borderRadius: 4, overflow: 'hidden' },

  // ── Rain / status card ───────────────────────────────────────────────────────
  rainRow:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rainLeft:   { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  rainIconWrap: {},
  rainLabel:  { color: 'rgba(255,255,255,0.78)', fontSize: 14, fontWeight: '500' },
  rainSub:    { color: 'rgba(255,255,255,0.28)', fontSize: 11, fontWeight: '400', marginTop: 2 },

  sunCols:   { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sunCol:    { alignItems: 'center', gap: 3 },
  sunVal:    { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '500', marginTop: 2 },
  sunLbl:    { color: 'rgba(255,255,255,0.26)', fontSize: 10, fontWeight: '500', letterSpacing: 0.4 },
  sunDivider:{ width: 1, height: 30, backgroundColor: 'rgba(255,255,255,0.08)' },
});
