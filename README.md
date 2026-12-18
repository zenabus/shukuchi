# Shukuchi

Expo / React Native project.

## Local Android Build (Windows)

Run these commands in **Command Prompt (`cmd`)**, not Git Bash.

### 1. Generate the native Android project

```cmd
npx expo prebuild --clean
```

> **Optional (Dev Client):** If you want a development client build, install `expo-dev-client` first:
> ```cmd
> npx expo install expo-dev-client
> ```

### 2. Build the APK with Gradle

```cmd
cd android
gradlew.bat clean
gradlew.bat assembleRelease
```

- For a debug APK, run `gradlew.bat assembleDebug` instead.
- For a much faster local build targeting modern Android phones only (instead of all 4 ABIs):
  ```cmd
  gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
  ```
- Generated APKs are output to `android\app\build\outputs\apk\release\` (or `debug\`).

> **Windows 260-char path fix (after `prebuild --clean`):** If you regenerate `android/`, re-add these CMake settings to `android\app\build.gradle` inside `android { ... }` and `defaultConfig { ... }` so Ninja doesn't hit `Filename longer than 260 characters`:
> ```groovy
> android {
>     externalNativeBuild {
>         cmake {
>             buildStagingDirectory file("C:/cxx")
>         }
>     }
>     defaultConfig {
>         externalNativeBuild {
>             cmake {
>                 arguments "-DCMAKE_OBJECT_PATH_MAX=240"
>             }
>         }
>     }
> }
> ```

### 3. Run directly on a connected device or emulator

```cmd
npx expo run:android
```

## Available Scripts

- `npm start` — Start the Expo dev server (`expo start`)
- `npm run android` — Open in Android (`expo start --android`)
- `npm run ios` — Open in iOS (`expo start --ios`)
- `npm run web` — Open in Web (`expo start --web`)
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run lint` — Run Expo ESLint (`expo lint`)
