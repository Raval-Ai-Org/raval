# Mellox for Android and iPhone

A thin app around the live website ([ADR-0054](../docs/adr/0054-phone-app.md)).
It opens `https://mellox.ai/projects`, so a normal website deploy updates the app
too. Only a change in this folder needs a new version in the stores, and that is
sent by itself too (below).

## How updates reach people

| You change             | What happens by itself                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------ |
| Anything on the web    | Push to `main` → Railway deploys → both apps show it. An app left open refreshes on return |
| Something in `mobile/` | Push to `main` → `android.yml` / `ios.yml` build, test and send a new store version        |

- **An open app** (`src/lib/mobile/live-update.ts`) asks which build is live on every
  return and every ten minutes. Away five minutes with nothing open or typed: it
  refreshes. Otherwise it shows "Mellox has an update" with a Refresh button.
- **`live-check.yml`** waits for the pushed commit on mellox.ai and goes red if it
  never arrives. If it does, turn on automatic deploys from `main` in Railway.
- Store versions are numbered `1.<run>` by the workflow. Never edit them by hand.

### Set up once (GitHub → Settings → Secrets and variables → Actions)

The first version of each app is sent by hand, because the stores ask for the
listing, pictures and forms then. After that:

| Android secret              | What it is                                                               |
| --------------------------- | ------------------------------------------------------------------------ |
| `ANDROID_KEYSTORE_BASE64`   | The upload key file, in base64                                           |
| `ANDROID_KEYSTORE_PASSWORD` | `storePassword` in `android/keystore.properties`                         |
| `ANDROID_KEY_ALIAS`         | `keyAlias` there                                                         |
| `ANDROID_KEY_PASSWORD`      | `keyPassword` there                                                      |
| `PLAY_SERVICE_ACCOUNT_JSON` | Key of a Google Cloud service account allowed to release in Play Console |

iPhone secrets: `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_PRIVATE_KEY`
(an App Store Connect API key with the App Manager role).

Two **variables** decide who gets it: `ANDROID_TRACK` = `production` (without it:
internal testers) and `IOS_RELEASE` = `appstore` (without it: TestFlight). Google and
Apple still review each store version; nothing can skip that. Without the secrets the
workflows only build and test. "What's new" on the App Store is
`store/ios/en-US/release_notes.txt`.

App ID: `ai.mellox.app` (permanent once published). Android 10 and newer.

## What the shell adds

| Part                                                           | Where                                            |
| -------------------------------------------------------------- | ------------------------------------------------ |
| Which address opens where (app, browser, download)             | `Links.java`, `LinksTest.java`                   |
| Back, offline page, file picker, pop-ups, sign-ins coming back | `MainActivity.java`                              |
| Phone browser, Google sign-in, saving, sharing, printing       | `MelloxPlugin.java` ↔ `src/lib/mobile/native.ts` |

Java files are in `android/app/src/main/java/ai/mellox/app/`.

## Tools (Windows, all on H:)

`H:/MelloxAndroid` (or `MELLOX_ANDROID_HOME`) holds `jdk/` (Temurin 21) and `sdk/`
(command-line tools, platform-tools, `platforms;android-37.0`, `build-tools;37.0.0`).
Gradle's cache and the build output go there too, because C: and G: are nearly full.

## Build

```powershell
cd mobile
npm install
npm run build:apk       # H:/MelloxAndroid/mellox.apk, signed, to install on a phone
npm run build:debug     # H:/MelloxAndroid/mellox-debug.apk, with the debugger open
npm run build:release   # H:/MelloxAndroid/mellox.aab, for Google Play
```

A build made here is always 1.0 (version code 1): right for the first upload only.
Icons for both phones come from `node icons.mjs` (the web app's lime tile); don't
edit them by hand. Gradle's memory is kept small in `gradle.properties` because this
PC ran out of it once; run nothing else heavy during a build.

## iPhone (`ios/`): written, not compiled yet

Swift only compiles on a Mac, so `.github/workflows/ios.yml` builds it, opens it in a
simulator and sends it to Apple. Treat it as untested until that workflow has passed. Connecting an account uses Apple's sign-in window:
`/api/mobile/connect` marks that browser, and `src/proxy.ts` hands the return page
back to the app. It also needs Sign in with Apple turned on in Supabase and the
`APPLE_*` / `GOOGLE_IOS_CLIENT_ID` values in `.env.example`.

**To try it without an Apple Developer account:** the workflow's `mellox-ipa` download is
an unsigned app. A sideloading tool signs it with a free Apple ID; Apple lets that run
for seven days, without Apple sign-in or links that open the app. TestFlight has no
such limits.

It looks like an iPhone app: Apple's font, round Back, centred titles, grouped lists,
Apple's switch, alerts and menus (the iPhone part of `src/styles/phone-app.css`). The
strips by the clock and the home bar take the page's colour and dim with a sheet
(`setBars`).

`src/lib/mobile/shells.test.ts` keeps the two shells in step.

## The upload key

`android/keystore.properties` (never committed) says where the key is and its
password. Keep a copy of the key file **and** the password somewhere safe: Google
can reset a lost upload key, but it takes days.

## Needed once, outside this folder

1. **Google sign-in:** Google Cloud → Credentials → OAuth client → Android, package
   `ai.mellox.app`, with the upload key's SHA-1
   `F6:D6:4E:27:A7:30:6A:B9:40:01:7D:F3:87:D3:A8:03:97:CB:6D:F2`; a second one with the SHA-1
   Google Play shows under App signing.
2. **Sign-ins coming back to the app:** works by itself for the app built here. Once
   it is on Google Play, put the SHA-256 Google shows under App signing in
   `ANDROID_APP_CERT_SHA256` on Railway and check
   `https://mellox.ai/.well-known/assetlinks.json`. Until then a person sees a page
   with an "Open Mellox" button.

## Rules

- The app sells nothing: no prices, no checkout, no link to either
  (`useNativeApp`, `NOT_IN_APP`). Check this for anything new about plans.
- Looks live in `src/styles/phone-app.css` under `html[data-app]`, so a website
  change reaches the app with the next deploy and needs no new app version.
- A new folder in `src/app` must be added to `APP_SEGMENTS`
  (`src/lib/mobile/app-pages.ts`; a test fails otherwise).
- A hand-made window that Escape doesn't close marks its close button `data-back`.

## Not in the app yet

Push notifications (need a Firebase project).
