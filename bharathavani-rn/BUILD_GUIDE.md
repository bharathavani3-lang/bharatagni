# Bharathavani – Android & iOS Build Guide

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 18 | nodejs.org |
| Java JDK | 17 | adoptium.net |
| Android Studio | Latest | developer.android.com |
| Xcode | ≥ 15 (Mac only) | App Store |
| CocoaPods | Latest | `sudo gem install cocoapods` |

---

## Step 1 — Firebase Project Setup

1. Go to **console.firebase.google.com** → Create project `bharathavani-app`
2. Enable **Authentication → Phone Number**
3. Enable **Firestore Database** (Production mode)
4. Enable **Realtime Database** (Asia region)
5. Enable **Storage** and **Cloud Messaging**

### For Android:
- Add Android app → package name: `in.bharathavani.app`
- Download `google-services.json`
- Place it at: `android/app/google-services.json`

### For iOS:
- Add iOS app → bundle ID: `in.bharathavani.app`
- Download `GoogleService-Info.plist`
- Place it at: `ios/Bharathavani/GoogleService-Info.plist`
- Open Xcode → drag the plist into the project navigator

---

## Step 2 — Install Dependencies

```bash
# Clone / unzip the project
cd bharathavani-rn

# Install JS dependencies
npm install

# iOS only — install native pods
cd ios && pod install && cd ..
```

---

## Step 3 — Android Setup

### 3a. Configure signing (for release builds)

```bash
# Generate a keystore (do this once, save it safely)
keytool -genkey -v -keystore bharathavani.keystore \
  -alias bharathavani -keyalg RSA -keysize 2048 -validity 10000

# Place it at: android/app/bharathavani.keystore
```

### 3b. Add signing config to `android/gradle.properties`:

```properties
MYAPP_UPLOAD_STORE_FILE=bharathavani.keystore
MYAPP_UPLOAD_KEY_ALIAS=bharathavani
MYAPP_UPLOAD_STORE_PASSWORD=your_keystore_password
MYAPP_UPLOAD_KEY_PASSWORD=your_key_password
```

### 3c. Add to `android/app/build.gradle` — inside `android { }`:

```gradle
signingConfigs {
    release {
        storeFile file(MYAPP_UPLOAD_STORE_FILE)
        storePassword MYAPP_UPLOAD_STORE_PASSWORD
        keyAlias MYAPP_UPLOAD_KEY_ALIAS
        keyPassword MYAPP_UPLOAD_KEY_PASSWORD
    }
}
buildTypes {
    release {
        signingConfig signingConfigs.release
        minifyEnabled true
        shrinkResources true
    }
}
```

### 3d. Run on Android:

```bash
# Debug (development)
npx react-native run-android

# Release APK
cd android && ./gradlew assembleRelease
# Output: android/app/build/outputs/apk/release/app-release.apk

# Release AAB (for Play Store)
cd android && ./gradlew bundleRelease
# Output: android/app/build/outputs/bundle/release/app-release.aab
```

---

## Step 4 — iOS Setup (Mac required)

### 4a. Configure bundle identifier

Open `ios/Bharathavani.xcworkspace` in Xcode:
- Select project → Signing & Capabilities
- Set Bundle Identifier: `in.bharathavani.app`
- Select your Apple Developer Team

### 4b. Add capabilities in Xcode:
- Push Notifications
- Background Modes → Location updates, Remote notifications

### 4c. Run on iOS:

```bash
# Simulator
npx react-native run-ios

# Specific device
npx react-native run-ios --device "Your iPhone Name"

# Release build
cd ios && xcodebuild \
  -workspace Bharathavani.xcworkspace \
  -scheme Bharathavani \
  -configuration Release \
  -archivePath build/Bharathavani.xcarchive \
  archive
```

---

## Step 5 — Google Maps API Keys

1. Go to **console.cloud.google.com**
2. Enable: Maps SDK for Android, Maps SDK for iOS
3. Create API key (restrict to your app)

### Android — add to `android/app/src/main/AndroidManifest.xml`:
```xml
<meta-data
    android:name="com.google.android.geo.API_KEY"
    android:value="YOUR_ANDROID_MAPS_KEY"/>
```

### iOS — add to `ios/Bharathavani/AppDelegate.mm`:
```objc
#import <GoogleMaps/GoogleMaps.h>
// Inside didFinishLaunchingWithOptions:
[GMSServices provideAPIKey:@"YOUR_IOS_MAPS_KEY"];
```

---

## Step 6 — Razorpay

1. Register at **razorpay.com** → Complete KYC
2. Test keys for development, Live keys for production
3. Replace `rzp_live_XXXXXXXXXXXXXXXX` in `src/services/payment.js`

---

## Step 7 — Backend Server (Required for Payments + Vaani AI)

```bash
# On your server (AWS / GCP / Heroku / Railway)
cd backend   # separate Node.js project
npm install express razorpay @anthropic-ai/sdk firebase-admin

# Set environment variables:
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=your_secret
ANTHROPIC_API_KEY=sk-ant-...

node server.js  # runs on port 3000
```

Update `API_BASE` in:
- `src/services/payment.js`
- `src/services/vaani.js`

---

## Step 8 — Play Store Upload

1. Go to **play.google.com/console** → Create app
2. Fill in store listing (name, description, screenshots, icon)
3. Upload the AAB: `android/app/build/outputs/bundle/release/app-release.aab`
4. Set content rating, pricing (Free)
5. Submit for review (~3 days)

## Step 9 — App Store Upload

1. Archive in Xcode (Product → Archive)
2. Open Organizer → Distribute App → App Store Connect
3. Go to **appstoreconnect.apple.com**
4. Fill in metadata, screenshots, description
5. Submit for review (~1–2 days)

---

## App IDs to Use

| Field | Value |
|---|---|
| Android Package | `in.bharathavani.app` |
| iOS Bundle ID | `in.bharathavani.app` |
| App Name | Bharathavani |
| Version | 1.0.0 |
| Min Android SDK | 24 (Android 7) |
| Min iOS | 13.0 |

---

## File Structure

```
bharathavani-rn/
├── App.js                          ← Root entry
├── package.json                    ← All dependencies
├── android/                        ← Android native project
│   └── app/
│       ├── google-services.json    ← Add this from Firebase
│       └── build.gradle
├── ios/                            ← iOS native project
│   └── Bharathavani/
│       └── GoogleService-Info.plist ← Add this from Firebase
└── src/
    ├── theme/index.js              ← Saffron color system
    ├── hooks/useAuth.js            ← Firebase auth state
    ├── services/
    │   ├── firebase.js             ← Auth + Firestore + RTDB
    │   ├── location.js             ← GPS + SOS + nearby search
    │   ├── booking.js              ← All 5 service types
    │   ├── payment.js              ← Razorpay full flow
    │   └── vaani.js               ← Claude AI assistant
    ├── components/index.js         ← Shared UI components
    ├── navigation/AppNavigator.js  ← Role-based routing
    └── screens/
        ├── auth/AuthScreens.js     ← Splash + OTP Login
        ├── customer/
        │   ├── HomeScreen.js       ← Map + services + SOS
        │   └── ServiceScreens.js   ← SOS + Vaani + Garage
        └── partner/
            └── PartnerDashboard.js ← Live requests + earnings
```

---

## Estimated Timeline

| Task | Time |
|---|---|
| Firebase setup | 30 min |
| Android debug build | 1 hour |
| iOS debug build (Mac) | 1.5 hours |
| Play Store submission | 2 hours |
| App Store submission | 2 hours |
| Review & approval | 1–5 days |

---

*Questions? All service files are self-documented. Start with `src/services/firebase.js` for config.*
