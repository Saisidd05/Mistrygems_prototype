# Mistry Gems — Google Play Store Android App Guide

Your React + Vite web app now includes:
- Dedicated **native-style mobile Login & Signup bottom-sheet UI** (`< 768px`)
- Native **Android-style bottom navigation tab bar** with safe-area insets
- PWA `public/manifest.json` + `public/sw.js` (installable standalone app)
- `capacitor.config.ts` pre-configured for `in.mistrygems.app`

---

## Option A: Build Native Play Store `.aab` with Capacitor (Recommended)

1. **Install Capacitor & Android platform** (run once in project root):
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   ```

2. **Build the web app & sync into Android**:
   ```bash
   npm run build
   npx cap add android
   npx cap sync android
   ```

3. **Open in Android Studio**:
   ```bash
   npx cap open android
   ```

4. **Generate Play Store App Bundle (`.aab`) in Android Studio**:
   - Click **Build → Generate Signed Bundle / APK → Android App Bundle**
   - Create/select your release keystore (`.jks`) — **keep it backed up safely!**
   - Select **release** build variant → generates `android/app/release/app-release.aab`
   - Upload `app-release.aab` to **Google Play Console**.

---

## Option B: Publish Directly from `https://www.mistrygems.in` (Bubblewrap TWA — Zero Android Code)

Because `public/manifest.json` and `public/sw.js` are already set up:
```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://www.mistrygems.in/manifest.json
bubblewrap build
```
Upload the generated `app-release-bundle.aab` to Google Play Console and host the generated `assetlinks.json` at `https://www.mistrygems.in/.well-known/assetlinks.json`.
