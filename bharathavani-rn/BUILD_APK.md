# 📦 Bharathavani Build & Installation Guide

This guide explains how to generate the fully self-contained Android APK for the **Bharathavani** app.

## 🛠️ Prerequisites

1.  **Node.js**: v18 or later.
2.  **Android Studio**: Properly configured with SDK, Platform Tools, and Build Tools.
3.  **Java (JDK)**: Version 17 is recommended.
4.  **Environment Variables**: `ANDROID_HOME` and `JAVA_HOME` must be set.

## 🚀 Building the APK

Follow these steps to generate the production-ready APK:

### 1. Install Dependencies
Open your terminal in the `bharathavani-rn` directory and run:
```bash
npm install
```

### 2. Clean Build Cache (Recommended)
```bash
cd android
./gradlew clean
cd ..
```

### 3. Generate the Release APK
Run the following command to build the self-contained APK:
```bash
npm run build:android:release
```

### 4. Locate the APK
Once the build completes successfully, you can find the APK file here:
`android/app/build/outputs/apk/release/app-release.apk`

---

## 📱 Installation on Android

1.  **Transfer**: Copy the `app-release.apk` to your Android phone via USB, Drive, or WhatsApp.
2.  **Allow Unknown Sources**: If this is your first time, your phone will ask for permission to install apps from "File Manager" or "Browser". Enable it.
3.  **Install**: Open the APK file on your phone and tap **Install**.
4.  **Launch**: Open **Bharathavani** from your app drawer.

---

## 🌟 Key Features (Offline & Self-Contained)

-   **Internal Backend**: All database operations use `AsyncStorage`. No external server is required.
-   **Offline AI (Vaani)**: The assistant works without internet using local logic for vehicle issues and first aid.
-   **Local SOS**: Emergency triggers are handled locally and stored in the internal DB.
-   **Premium UI**: Custom animations and professional Saffron theme.
-   **Local Storage**: Your profile and settings are saved securely on the device.

---

## 🔧 Troubleshooting

-   **Build Fails**: Ensure you have at least 8GB of RAM available and your Android SDK is up to date.
-   **Permission Denied**: Run terminal as Administrator (Windows) or use `sudo` (macOS/Linux).
-   **Map not showing**: React Native Maps requires a Google Maps API Key in `AndroidManifest.xml`. If not provided, a fallback UI will be shown.

---
**Proudly built for India's Highways.**
