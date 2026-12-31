// ─────────────────────────────────────────────
//  BharatAgni – Runtime Permissions Service
//  (Location, Camera, Photos / Media Library)
// ─────────────────────────────────────────────

import { PermissionsAndroid, Platform, Alert, Linking } from 'react-native';

function getPhotoPermission() {
  // Android 13+ (API 33+) uses the System Photo Picker (no READ_MEDIA_IMAGES permission required)
  return Number(Platform.Version) >= 33
    ? null
    : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
}

export async function requestLocationPermission() {
  if (Platform.OS !== 'android') return true;
  try {
    const res = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    ]);
    return (
      res[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED ||
      res[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED
    );
  } catch (e) {
    console.warn('[Permissions] Location request error:', e);
    return false;
  }
}

export async function requestCameraPermission() {
  if (Platform.OS !== 'android') return true;
  try {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
      {
        title: 'Camera Access',
        message: 'BharatAgni needs camera access to capture verification photos, KYC documents, and partner premises photos.',
        buttonPositive: 'Allow',
        buttonNegative: 'Deny',
      }
    );
    if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      Alert.alert(
        'Camera Permission Disabled',
        'Please enable Camera access in App Settings to take photos.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
    }
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch (e) {
    console.warn('[Permissions] Camera request error:', e);
    return false;
  }
}

export async function requestPhotoPermission() {
  if (Platform.OS !== 'android') return true;
  const photoPerm = getPhotoPermission();
  if (!photoPerm) return true; // Android 13+ uses System Photo Picker
  try {
    const granted = await PermissionsAndroid.request(photoPerm, {
      title: 'Photo Access',
      message: 'BharatAgni needs access to your photos so you can upload KYC documents and business location photos.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    });
    if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      Alert.alert(
        'Photo Permission Disabled',
        'Please enable Photos/Media access in App Settings to upload images.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
    }
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch (e) {
    console.warn('[Permissions] Photo request error:', e);
    return false;
  }
}

export async function checkAllAppPermissions() {
  if (Platform.OS !== 'android') {
    return { location: true, camera: true, photos: true };
  }
  try {
    const photoPerm = getPhotoPermission();
    const [fineLoc, coarseLoc, camera, photos] = await Promise.all([
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION),
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION),
      PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA),
      photoPerm ? PermissionsAndroid.check(photoPerm) : Promise.resolve(true),
    ]);
    return {
      location: fineLoc || coarseLoc,
      camera,
      photos,
    };
  } catch (e) {
    console.warn('[Permissions] Check error:', e);
    return { location: false, camera: false, photos: false };
  }
}

export async function requestAllAppPermissions() {
  if (Platform.OS !== 'android') {
    return { location: true, camera: true, photos: true };
  }
  try {
    const apiLevel = Number(Platform.Version) || 0;
    const photoPerm = getPhotoPermission();
    const toRequest = [
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      PermissionsAndroid.PERMISSIONS.CAMERA,
    ];
    // Only request READ_EXTERNAL_STORAGE on Android 12 and below; Android 13+ uses System Photo Picker
    if (photoPerm) {
      toRequest.push(photoPerm);
    }
    // Only request POST_NOTIFICATIONS on Android 13+ (API 33+)
    if (apiLevel >= 33 && PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS) {
      toRequest.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    }
    const res = await PermissionsAndroid.requestMultiple(toRequest);
    return {
      location:
        res[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED ||
        res[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED,
      camera: res[PermissionsAndroid.PERMISSIONS.CAMERA] === PermissionsAndroid.RESULTS.GRANTED,
      photos: photoPerm
        ? res[photoPerm] === PermissionsAndroid.RESULTS.GRANTED
        : true,
    };
  } catch (e) {
    console.warn('[Permissions] Request all error:', e);
    return { location: false, camera: false, photos: false };
  }
}
