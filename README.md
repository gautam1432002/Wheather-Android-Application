# Weather App

A modern weather application built with React Native and Expo, featuring a frosted-glass UI and custom navigation.

## Project Structure

```mermaid
mindmap
  root((Weather App))
    UI Components
      GlassCard
      CityCard
      SVG Icons
    State Management
      AppContext
      AsyncStorage
    Navigation
      App.js
      Animated slide
    Data Layer
      Open-Meteo API
      WMO Mapping
```

## Download App

Want to try the app on your Android device right away? You can download the compiled APK file directly from this repository:

[📥 Download Weather App APK](./APK%20file/application-c95b2690-e598-4f2e-bfed-a7ad3bf87d71.apk)

## How to Run Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the Expo server**:
   ```bash
   npx expo start
   ```

3. **Run on a device or emulator**:
   - Press `a` for Android emulator.
   - Press `i` for iOS simulator.
   - Scan the QR code using the Expo Go app on your physical device.

## Architecture & Workflow

- **State Management**: Uses `AppContext` and `AsyncStorage` to globally manage and persist saved cities.
- **Navigation**: Uses custom `Animated` logic in `App.js` instead of a navigation library to achieve a seamless sliding and scaling transition.
- **Data**: Fetches live data from the free Open-Meteo API, formats dates/times, and maps WMO codes to local SVG icons.

```mermaid
flowchart TD
    A[App Launch] --> B{Check AsyncStorage}
    B -- Has Saved Cities --> C[Load Cities]
    B -- Empty --> D[Show Empty State]
    C --> E[Home Screen]
    D --> E
    E --> F[Search New City]
    F --> G[Fetch API]
    G --> H[Save City & Open Details]
    E --> I[Tap Existing City]
    I --> H
    H --> J[Weather Screen]
```

## Key Components

- **`App.js`**: Root component managing custom animated navigation.
- **`context/AppContext.js`**: Global state provider for saved cities.
- **`utils/helpers.js`**: API requests, time formatters, and weather code mappings.
- **`screens/HomeScreen.js`**: Search interface and interactive saved cities list.
- **`screens/WeatherScreen.js`**: Detailed weather view with hourly and weekly forecasts.
- **`screens/icons.js`**: Pure SVG component library for all custom UI graphics.
