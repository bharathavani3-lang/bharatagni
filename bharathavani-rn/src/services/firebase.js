import firebase from '@react-native-firebase/app';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import messaging from '@react-native-firebase/messaging';

// Note: Config is handled natively via google-services.json (Android) 
// and GoogleService-Info.plist (iOS).

export const fbAuth = auth;
export const db = firestore;
export const fbMessaging = messaging;
export default firebase;
