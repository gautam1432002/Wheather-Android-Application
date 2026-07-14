import axios from 'axios';

// ── WMO weather-code → label / emoji / palette ────────────────────────────────
export const WMO = (code) => {
  if (code === 0)  return { emoji: '☀️',  label: 'Clear Sky',     palette: 'sunny'  };
  if (code <= 2)   return { emoji: '⛅',  label: 'Partly Cloudy', palette: 'sunny'  };
  if (code === 3)  return { emoji: '☁️',  label: 'Overcast',      palette: 'cloudy' };
  if (code <= 49)  return { emoji: '🌫️', label: 'Foggy',          palette: 'cloudy' };
  if (code <= 57)  return { emoji: '🌦️', label: 'Drizzle',        palette: 'rainy'  };
  if (code <= 67)  return { emoji: '🌧️', label: 'Rain',           palette: 'rainy'  };
  if (code <= 77)  return { emoji: '❄️',  label: 'Snow',           palette: 'snowy'  };
  if (code <= 82)  return { emoji: '🌦️', label: 'Showers',        palette: 'rainy'  };
  if (code <= 86)  return { emoji: '🌨️', label: 'Snow Showers',   palette: 'snowy'  };
  if (code <= 99)  return { emoji: '⛈️', label: 'Thunderstorm',   palette: 'storm'  };
  return           { emoji: '🌡️',        label: 'Unknown',         palette: 'sunny'  };
};

// Gradient sets per palette
export const PALETTES = {
  sunny:  ['#3a1c71', '#d76d77', '#ffaf7b'],
  cloudy: ['#1c1c2e', '#2c3e6b', '#4a6fa5'],
  rainy:  ['#0f0c29', '#302b63', '#24243e'],
  snowy:  ['#1a1a2e', '#16213e', '#0f3460'],
  storm:  ['#0a0a1a', '#1a1a2e', '#2c2c4a'],
};

export const fmtTime = (iso) => {
  if (!iso) return '--';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const fmtDay = (dateStr) =>
  new Date(dateStr).toLocaleDateString([], { weekday: 'short' });

export const fmtHour = (iso) => {
  if (!iso) return '--';
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', hour12: true });
};

// ── Open-Meteo fetch ──────────────────────────────────────────────────────────
export const fetchWeatherData = async (cityName) => {
  const geo = await axios.get(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1`
  );
  if (!geo.data.results?.length) throw new Error('City not found');

  const { latitude: lat, longitude: lon, name, country } = geo.data.results[0];

  const wx = await axios.get(
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&current_weather=true` +
    `&hourly=relativehumidity_2m,apparent_temperature,temperature_2m,weathercode,precipitation` +
    `&daily=weathercode,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum` +
    `&timezone=auto&forecast_days=7`
  );

  const cw    = wx.data.current_weather;
  const hrly  = wx.data.hourly;
  const daily = wx.data.daily;

  const nowStr = cw.time;
  const nowIdx = hrly?.time?.findIndex(t => t >= nowStr) ?? 0;
  const hourly = [];
  for (let i = nowIdx; i < Math.min(nowIdx + 24, hrly?.time?.length ?? 0); i++) {
    hourly.push({
      time:   hrly.time[i],
      temp:   Math.round(hrly.temperature_2m?.[i] ?? 0),
      code:   hrly.weathercode?.[i] ?? 0,
      precip: hrly.precipitation?.[i] ?? 0,
    });
  }

  return {
    temp:      Math.round(cw.temperature),
    wind:      Math.round(cw.windspeed),
    code:      cw.weathercode,
    humidity:  hrly?.relativehumidity_2m?.[nowIdx] ?? '--',
    feelsLike: Math.round(hrly?.apparent_temperature?.[nowIdx] ?? 0),
    sunrise:   daily?.sunrise?.[0],
    sunset:    daily?.sunset?.[0],
    uvIndex:   daily?.uv_index_max?.[0] ?? '--',
    rainfall:  daily?.precipitation_sum?.[0] ?? 0,
    location:  name,
    country,
    hourly,
    forecast:  (daily?.time ?? []).map((date, i) => ({
      date,
      code:   daily.weathercode[i],
      max:    Math.round(daily.temperature_2m_max[i]),
      min:    Math.round(daily.temperature_2m_min[i]),
      precip: daily?.precipitation_sum?.[i] ?? 0,
    })),
  };
};
