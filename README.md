# Glassmorphic Weather App

A premium, modern weather application built with React Native and Expo. It features a highly refined **frosted-glass (glassmorphic) design**, fluid animations, and a unified architecture that provides a seamless user experience on both iOS and Android.

---

## 🚀 How to Run the App

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed along with the [Expo CLI](https://docs.expo.dev/get-started/installation/).

### Installation
1. **Clone the repository** and navigate into the project directory:
   ```bash
   git clone <your-repo-url>
   cd weatherapp2
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the Expo server**:
   ```bash
   npx expo start
   ```

4. **Run on a device or emulator**:
   - Press `a` in the terminal to open on an Android emulator.
   - Press `i` to open on an iOS simulator.
   - Or, scan the QR code using the Expo Go app on your physical device.

---

## 🏗 Architecture Overview

The application is built with a simple but robust component-driven architecture, avoiding heavy navigation libraries in favor of lightweight, custom Animated views for maximum control over the "glass" aesthetic and transitions.

### 1. State Management (`AppContext.js`)
- **Context API**: Handles global state, specifically the list of saved cities.
- **AsyncStorage**: Persists the user's saved cities locally on the device so data remains across app restarts.
- **Unified Actions**: Provides `addCity`, `removeCity`, and `updateCity` hooks so any screen can interact with the global store without prop drilling.

### 2. Navigation (`App.js`)
Instead of using React Navigation, the app uses **custom gesture and transition logic**. 
- The `HomeScreen` remains mounted at the bottom of the stack.
- The `WeatherScreen` slides in from the right when a city is selected, applying a subtle background scale effect (`0.95` -> `1.0`) and bezier curve easing for a premium feel.
- This custom approach ensures seamless transition animations without the overhead of heavy navigation routers.

### 3. API Integration (`utils/helpers.js`)
- **Open-Meteo API**: We use the free, open-source Open-Meteo API for fetching highly accurate weather data.
- **WMO Code Mapping**: Converts standard meteorological codes into human-readable labels and connects them to our custom SVG icon components.
- **Data Normalization**: Transforms raw API responses into a clean JavaScript object containing `temp`, `humidity`, `wind`, `hourly`, and `forecast` arrays before passing it to the UI.

---

## 🔄 App Workflow

1. **Initialization**: When the app boots, `AppContext` reads `AsyncStorage` to load the user's previously saved cities.
2. **Home Screen (City Management)**:
   - Displays a list of saved cities using glassmorphic `CityCard`s.
   - The user can type into the search bar. `handleSearch` calls the API, and if a valid city is found, it automatically saves the city and navigates to the Weather detail screen.
   - A long-press on any city card triggers a smooth, slide-down **Action Bar** from the top of the screen to allow deletion.
3. **Weather Screen (Detailed View)**:
   - When opened, it triggers an immediate `doFetch` to ensure the weather data for that location is up-to-the-minute.
   - Uses `ReAnimated` staggered entrance animations (`FadeInUp.springify()`) to load the Bento cards sequentially.
   - Back navigation triggers an `Animated.timing` slide-out, returning the user to the Home Screen state.

---

## 🧩 Components Structure

The project is organized to keep UI presentation decoupled from logic.

```text
/weatherapp2
├── App.js                   # Root component, custom animated navigation
├── app.json                 # Expo configuration
├── package.json             # Dependencies
│
├── /context
│   └── AppContext.js        # Global state provider & AsyncStorage hooks
│
├── /utils
│   └── helpers.js           # API calls, date/time formatters, WMO mappings
│
└── /screens
    ├── HomeScreen.js        # Search bar, saved cities list, long-press action bar
    ├── WeatherScreen.js     # Detail view, hourly/weekly forecasts, metric grids
    └── icons.js             # SVG library for all custom icons (no emojis used)
```

### Key UI Components

- **`GlassCard`**: The core container used throughout the app to achieve the frosted-glass look. It utilizes `expo-linear-gradient` over a transparent shell and a uniform 1px border. Designed specifically to circumvent Android `BlurView` limitations by rendering a flawless semi-transparent glass illusion without native blurring artifacts.
- **`CityCard`**: A specialized interactive version of the glass card displayed on the Home Screen. 
- **`HourlyItem` & `WeeklyRow`**: Presentational components within the Weather Screen that format and display arrays of temporal weather data.
- **SVG Icon Library (`icons.js`)**: All graphics (Sun, Clouds, Rain, Wind, UV, etc.) are built natively using `react-native-svg` to ensure perfect crispness across all screen densities without relying on external assets or emojis.
