# HealthQuest

HealthQuest is an Expo + React Native mobile game that turns your Apple Health or Google Fit metrics into RPG-style daily quests. Complete your quests, earn XP and Gold, and deck out your avatar with cosmetics.

## Tech Stack

- Expo SDK 51 with Expo Router and TypeScript
- Zustand + immer for state management
- expo-sqlite for offline-first persistence
- Health integrations: `react-native-health` (iOS) & `react-native-google-fit` (Android)
- Background updates via `expo-background-fetch` and `expo-task-manager`
- Notifications using `expo-notifications`

## Getting Started

```bash
cd apps/healthquest
npm install
npm run start
```

### Platform Permissions

| Platform | Permissions |
| --- | --- |
| iOS | HealthKit read permissions for steps, active energy, distance walking/running, heart rate, workouts |
| Android | Google Fit scopes for activity, location (distance) and heart rate |

Run the onboarding modal (`/onboarding`) to request permissions. If you deny them, the app automatically switches to the built-in mock adapter and shows a banner so you can continue exploring.

### Simulators & Mock Data

Health APIs do not work on simulators. Open the developer modal (`/dev`) and tap **Enable Mock Adapter** to use deterministic mock data. You can also reseed shop items or purge local data from that screen.

## Background Tasks & Notifications

- `HEALTH_SYNC_TASK` runs every ~15 minutes to pull the latest health snapshot, update SQLite, auto-complete quests, and send nudge notifications when you are close to completion.
- Daily at 08:00 local time a scheduled notification reminds players that new quests are ready.

Notifications are configured in `src/utils/notifications.ts` and background fetch registration lives in `src/tasks/background.ts`.

## Data Schema

```
┌────────────┐    ┌────────────┐    ┌───────────────┐
│   users    │    │  quests    │    │  health_daily │
├────────────┤    ├────────────┤    ├───────────────┤
│ level      │ ◄──┤ dateISO    │    │ dateISO       │
│ xp         │    │ metric     │    │ steps         │
│ gold       │    │ target     │    │ activeMin     │
│ streakDays │    │ status     │    │ distanceKm    │
└────────────┘    │ xpReward   │    │ workouts      │
                  │ goldReward │    │ hrZone2Min    │
                  └────────────┘    └───────────────┘

┌────────────┐    ┌───────────────┐
│ inventory  │    │  shop_items    │
├────────────┤    ├───────────────┤
│ slot       │    │ slot          │
│ rarity     │    │ rarity        │
│ equipped   │    │ priceGold     │
└────────────┘    └───────────────┘
```

Transactions (quest rewards and shop purchases) are stored in the `transactions` table for analytics and auditing.

## Quest Generation

`RuleBasedQuestGenerator` uses 7-day rolling averages to produce 3–5 deterministic quests every morning. The LLM adapter is stubbed in `src/game/LLMQuestGenerator.ts` with a pluggable interface—swap in your favourite provider by implementing `generateForDate` with a real API call.

## Health Adapters

Implementations live under `src/adapters/health`:

- `AppleHealthAdapter` for HealthKit
- `GoogleFitAdapter` for Google Fit
- `MockHealthAdapter` for simulators and testing

Each adapter implements a shared `HealthAdapter` interface so stores and services can remain platform-agnostic.

## Testing & Linting

```bash
npm run lint
npm run test
```

`jest` covers rule-based quest generation and the leveling system. ESLint + Prettier keep the codebase tidy.

## Clearing Local Data

Use the developer modal action **Delete All Local Data**. It wipes SQLite tables and AsyncStorage to honour data deletion requests.

## Extending the LLM Quest Generator

1. Implement an API client that calls your LLM of choice with the recent `HealthSnapshot[]`.
2. Return `Quest[]` matching the domain types.
3. Swap the stub in `src/game/LLMQuestGenerator.ts` for your new implementation.
4. Wire it into the quest generation pipeline (e.g. blend rule-based + AI quests).

Happy questing!
