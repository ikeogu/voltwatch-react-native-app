# ⚡ VoltWatch — React Native App

## Stack
- **Expo SDK 51** + **Expo Router** (file-based navigation)
- **Redux Toolkit** (state management)
- **React Hook Form + Zod** (form validation)
- **Axios** + **Sanctum** (API auth with secure token storage)
- **Expo Notifications** + **FCM** (push alerts)
- **Laravel Reverb** via Pusher (real-time IoT WebSockets)
- **Syne + DM Sans** (custom fonts)

---

## Quick Start

```bash
# 1. Install
npm install

# 2. Configure environment
cp .env.example .env.local
# Set EXPO_PUBLIC_API_URL to your Laravel backend

# 3. Start
npx expo start

# 4. Run on device (recommended for push notifications)
npx expo start --tunnel   # Use Expo Go on your phone
```

---

## Project Structure

```
voltwatch-rn/
├── app/                          # Expo Router pages
│   ├── _layout.tsx               # Root layout (Redux, fonts, SafeArea)
│   ├── (auth)/                   # Login, Register
│   ├── (onboarding)/             # Meter setup wizard
│   ├── (tabs)/                   # Bottom tab navigator
│   │   ├── dashboard.tsx         # Home screen
│   │   ├── analytics.tsx         # Usage charts
│   │   ├── alerts.tsx            # Notifications
│   │   ├── recharge.tsx          # Recharge log
│   │   └── more.tsx              # Settings, estate, account
│   ├── subscription.tsx          # Upgrade plan (modal)
│   ├── appliances.tsx            # Manage appliances (modal)
│   └── iot.tsx                   # IoT device pairing (modal)
│
└── src/
    ├── types/index.ts            # All TypeScript types
    ├── constants/theme.ts        # Colors, spacing, fonts
    ├── store/                    # Redux store + slices
    │   └── slices/
    │       ├── authSlice.ts      # User auth state
    │       ├── dashboardSlice.ts # Dashboard data
    │       ├── metersSlice.ts    # Meters list
    │       └── uiSlice.ts        # Toast, modals
    ├── services/
    │   ├── api.ts               # All Axios API calls
    │   ├── notifications.ts     # Expo push notifications
    │   └── realtime.ts          # Reverb WebSocket client
    ├── screens/
    │   ├── auth/                # Login, Register
    │   ├── dashboard/           # Dashboard, MeterSetup
    │   ├── analytics/           # Analytics
    │   ├── alerts/              # Alerts list
    │   ├── recharge/            # Recharge log + modal
    │   ├── estate/              # Shared meter / landlord
    │   └── subscription/        # Plan upgrade
    ├── components/
    │   ├── common/              # Button, Input, Card, Badge...
    │   └── dashboard/           # UnitCard, WeeklyChart, ApplianceRow, LiveDataCard
    └── utils/
        └── format.ts            # NGN, kWh, date formatters
```

---

## Key Screens

| Screen | Route | Auth |
|--------|-------|------|
| Login | `/(auth)/login` | Public |
| Register | `/(auth)/register` | Public |
| Meter Setup | `/(onboarding)/meter-setup` | ✅ |
| Dashboard | `/(tabs)/dashboard` | ✅ |
| Analytics | `/(tabs)/analytics` | ✅ |
| Alerts | `/(tabs)/alerts` | ✅ |
| Recharge | `/(tabs)/recharge` | ✅ |
| More/Settings | `/(tabs)/more` | ✅ |
| Subscription | `/subscription` | ✅ (modal) |
| Appliances | `/appliances` | ✅ (modal) |
| IoT Device | `/iot` | ✅ (modal) |

---

## API Connection

All API calls go through `src/services/api.ts`.
Token is stored securely using `expo-secure-store`.

```typescript
// Example usage in a screen
import { rechargesApi } from '../../services/api';

const res = await rechargesApi.list(meterId);
const { recharges, summary } = res.data;
```

---

## Push Notifications Setup

1. Create a Firebase project at https://console.firebase.google.com
2. Add Android + iOS apps
3. Download `google-services.json` → place in project root
4. Download `GoogleService-Info.plist` → place in project root
5. Set `FCM_SERVER_KEY` in your Laravel `.env`

---

## Real-time (IoT Live Data)

The app connects to Laravel Reverb via WebSocket on login.
Channel: `private-voltwatch.user.{userId}`
Events: `IoTReadingReceived`, `UnitsCriticallyLow`, `AlertFired`

See `src/services/realtime.ts` for full implementation.

---

## Build for Production

```bash
# Install EAS CLI
npm install -g eas-cli
eas login

# Configure project
eas build:configure

# Build Android APK
eas build --platform android --profile preview

# Build iOS (requires Apple Developer account)
eas build --platform ios

# Submit to stores
eas submit --platform android
eas submit --platform ios
```

---

## Design System

| Token | Value |
|-------|-------|
| Primary | `#F5C518` (VoltWatch Yellow) |
| Background | `#06080F` |
| Card | `#1C2333` |
| Text | `#F0F2F8` |
| Muted | `#7A859A` |
| Font Display | Syne ExtraBold |
| Font Body | DM Sans Regular |
# voltwatch-react-native-app
