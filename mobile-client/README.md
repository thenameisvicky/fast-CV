# JumpJob for Android

The phone app: track applications, craft a resume for a job, keep your resumes. It opens on the tracker, one stage per page: swipe sideways for the next stage. It uses the same backend as the dashboard and the extension, and the same [API client](../client/src/components/common/shared/README.md).

Expo SDK 58, TypeScript, npm. Android only.

## Run it on your phone

Start **Run webapp** (port 8080) and **Run client** (port 3000) first, as in the [root README](../README.md).

There are two ways to open the app:

| | Expo Go | Development build |
|---|---|---|
| Setup | install Expo Go from the Play Store | build once, install the APK |
| Email sign-in, crafting, tracker, resumes, haptics | yes | yes |
| Google and GitHub sign-in | no | yes |
| Appears in Android's Share menu | no | yes |

### Connect the phone to your computer

The app looks for the backend at `localhost:8080`. Over USB, with USB debugging on:

```sh
sudo apt install adb
adb reverse tcp:8080 tcp:8080
adb reverse tcp:3000 tcp:3000
adb reverse tcp:8081 tcp:8081
```

Without USB, put phone and computer on the same network (the phone's own hotspot works) and use your computer's address instead. The **Run mobile** launch configuration does this for you, for Expo Go. Google does not accept such an address for sign-in.

```sh
EXPO_PUBLIC_API_URL=http://192.168.x.x:8080 EXPO_PUBLIC_DASHBOARD_URL=http://192.168.x.x:3000 npx expo start
```

### Expo Go

```sh
npm install
EXPO_NO_REDIRECT_PAGE=1 npx expo start --go
```

Scan the QR code with Expo Go. Without that variable the QR code opens a chooser page in the browser; choose **Expo Go** there, not the development build.

### Development build

In Expo's cloud (needs a free Expo account, nothing to install on this computer):

```sh
npx eas-cli login
npx eas-cli build --profile development --platform android
```

Or on this computer, if you install the Android SDK and Java:

```sh
npm run android
```

Then `npx expo start` and open the app. Build again only when `app.json`, `plugins/` or native packages change.

## Settings

Read when the app is bundled. Neither is a secret; never put a secret in an `EXPO_PUBLIC_` variable.

| Variable | Default |
|---|---|
| `EXPO_PUBLIC_API_URL` | `http://localhost:8080` |
| `EXPO_PUBLIC_DASHBOARD_URL` | `http://localhost:3000` |

For `preview` and `production` builds, set both to your real `https` addresses in `eas.json` (`"env"`) or in the Expo project settings.

## Check

```sh
npm run typecheck
npm test
```

## What you have to do by hand

1. **Google sign-in:** add `<dashboard>/auth/mobile` to the redirect URIs of the web client, the one the backend already uses.
2. **GitHub sign-in:** add the same URL as a callback URL of the GitHub App.
3. **Expo account:** needed for cloud builds. The first build asks to create the project and the signing key.
4. **Play Store, when you release:** a Google Play developer account, a privacy policy page, the data safety form, screenshots and descriptions.

## Where things are

| Path | What it holds |
|---|---|
| `src/app/` | screens (expo-router) |
| `src/ui/` | buttons, fields, lists, sheets, the tab bar |
| `src/ui/LogoMotion.tsx` | the moving logo of the loading pages; each page names its scene from the shared `scenes.ts` |
| `src/api/` | session, queries, crafting, PDF files |
| `src/haptics.ts` | every vibration and when it happens; off until switched on under Account |
| `assets/logo-motion.otf` | the rocket and lightning shapes, as letters of a font; made by `scripts/logo-font.mjs` |
| `src/theme/` | emerald, gold and alabaster colours, type, spacing |
| `plugins/with-share-text.js` | puts the app in Android's Share menu |

Your own model key is kept in the phone's secure store and goes only to the model provider.

## Licences

The app's libraries are MIT licensed, apart from TypeScript (Apache-2.0, used only to build). No code was copied from other projects.
