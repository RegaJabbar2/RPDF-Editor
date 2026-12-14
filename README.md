# RPDF-Editor (v0.2.5)

Offline Android & PWA PDF Reader, Editor, Scanner, Combiner, and Digital Signer.

## Build Android APK on GitHub Actions

1. Push this repository to GitHub (`main` or `master` branch).
2. Open the **Actions** tab in your GitHub repository and select **Build Android APK** (it also runs automatically on every push).
3. Once the workflow finishes, download **`RPDF-Editor-v0.2.5-APK`** from the **Artifacts** section and extract `RPDF-Editor-v0.2.5-debug.apk` to install on Android.

## Local Development & Android Build

```bash
npm install
npm run dev          # Run web app locally on port 3000
npm run android:sync # Build dist/ and sync Capacitor android/ assets
npm run android:apk  # Build debug APK (requires JDK 21 & Android SDK)
```
