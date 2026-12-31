import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { Colors, Typography, Shadows } from '../theme';
import { supabase } from '../services/supabase';
import { requestCameraPermission, requestPhotoPermission } from '../services/permissions';
import { useAuth } from '../hooks/useAuth';

export default function KYCScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, submitIdVerification } = useAuth();
  
  const [idType, setIdType] = useState('Aadhaar Redacted');
  const [image, setImage] = useState(null);
  const [uploading, setUploading] = useState(false);

  const ID_TYPES = ['Aadhaar Redacted', 'Driving License', 'Passport', 'Voter ID'];

  const handlePickImage = () => {
    Alert.alert('Upload ID', 'Choose a source', [
      { text: 'Camera', onPress: () => captureImage() },
      { text: 'Library', onPress: () => pickFromGallery() },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const captureImage = async () => {
    const ok = await requestCameraPermission();
    if (!ok) {
      Alert.alert('Permission Required', 'Camera access is needed to capture your ID document.');
      return;
    }
    const result = await launchCamera({ mediaType: 'photo', quality: 0.8 });
    if (result.assets) setImage(result.assets[0]);
  };

  const pickFromGallery = async () => {
    const ok = await requestPhotoPermission();
    if (!ok) {
      Alert.alert('Permission Required', 'Photo access is needed to upload your ID document.');
      return;
    }
    const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
    if (result.assets) setImage(result.assets[0]);
  };

  const handleSubmit = async () => {
    if (!image) {
      Alert.alert('Required', 'Please capture or select an image of your ID.');
      return;
    }

    setUploading(true);
    try {
      const fileName = `${user.uid}/${Date.now()}.jpg`;
      
      // Highly compatible React Native binary blob fetch from local URI
      const response = await fetch(image.uri);
      const blob = await response.blob();

      // Upload to Supabase Storage (Identity-docs bucket)
      const { data, error: uploadError } = await supabase.storage
        .from('identity-docs')
        .upload(fileName, blob, { contentType: 'image/jpeg', cacheControl: '3600', upsert: true });

      if (uploadError) throw uploadError;

      // Update user metadata in Supabase
      await submitIdVerification(idType);

      Alert.alert('Submitted', 'Your ID has been uploaded. Our team will verify it within 24 hours.');
      navigation.goBack();
    } catch (e) {
      console.warn('Upload failed', e);
      Alert.alert('Error', 'Failed to upload document. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>IDENTITY VERIFICATION</Text>
      </View>

      <View style={styles.content}>
        {/* Card 1: ID Type */}
        <View style={styles.brutalistCard}>
          <View style={styles.brutalistCardHeader}>
            <Text style={styles.brutalistCardHeaderTitle}>✳ CHOOSE ID TYPE</Text>
          </View>
          <View style={styles.brutalistCardBody}>
            <View style={styles.chipRow}>
              {ID_TYPES.map(t => (
                <TouchableOpacity 
                  key={t} 
                  style={[styles.chip, idType === t && styles.activeChip]} 
                  onPress={() => setIdType(t)}
                >
                  <Text style={[styles.chipText, idType === t && styles.activeChipText]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        {/* Card 2: Document Photo */}
        <View style={styles.brutalistCard}>
          <View style={styles.brutalistCardHeader}>
            <Text style={styles.brutalistCardHeaderTitle}>📸 DOCUMENT PHOTO</Text>
          </View>
          <View style={styles.brutalistCardBody}>
            {image ? (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: image.uri }} style={styles.preview} />
                <TouchableOpacity style={styles.retakeBtn} onPress={handlePickImage}>
                  <Text style={styles.retakeBtnText}>RE-TAKE PHOTO ↺</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity style={styles.dashedUploadBox} onPress={handlePickImage}>
                <Text style={{ fontSize: 24, marginBottom: 4 }}>📸</Text>
                <Text style={styles.uploadBoxText}>UPLOAD DOCUMENT</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Card 3: Privacy Notice */}
        <View style={styles.brutalistCard}>
          <View style={[styles.brutalistCardHeader, { backgroundColor: '#FFEFA6' }]}>
            <Text style={styles.brutalistCardHeaderTitle}>⚠️ PRIVACY NOTICE</Text>
          </View>
          <View style={styles.brutalistCardBody}>
            <Text style={styles.infoText}>
              Your data is encrypted. For Aadhaar, please redact (hide) the first 8 digits as per UIDAI guidelines.
            </Text>
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.submitBtn, (!image || uploading) && styles.disabledBtn]} 
          onPress={handleSubmit}
          disabled={!image || uploading}
        >
          {uploading ? (
            <ActivityIndicator color="#FFC700" />
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%', paddingHorizontal: 10 }}>
              <Text style={styles.submitText}>SUBMIT FOR VERIFICATION</Text>
              <Text style={styles.submitArrow}>➔</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFC700', // Yellow background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFBE0', // Cream header
    borderBottomWidth: 1.5,
    borderBottomColor: '#000000',
  },
  backBtn: {
    marginRight: 15,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 22,
    fontWeight: '900',
    color: '#000000',
  },
  headerTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 14,
    fontWeight: '900',
    color: '#000000',
    letterSpacing: 1,
  },
  content: {
    padding: 16,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
  },
  activeChip: {
    backgroundColor: '#000000',
  },
  chipText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    fontWeight: '900',
    color: '#000000',
  },
  activeChipText: {
    color: '#FFC700',
  },
  imagePreviewContainer: {
    width: '100%',
    height: 220,
    position: 'relative',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 4,
    overflow: 'hidden',
  },
  preview: {
    width: '100%',
    height: '100%',
  },
  retakeBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: '#000000',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  retakeBtnText: {
    fontFamily: Typography.displayBold,
    fontSize: 9.5,
    color: '#FFC700',
    fontWeight: 'bold',
  },
  dashedUploadBox: {
    borderWidth: 1.5,
    borderColor: '#000000',
    borderStyle: 'dashed',
    borderRadius: 4,
    paddingVertical: 32,
    backgroundColor: '#FFF9F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBoxText: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: '900',
  },
  infoText: {
    fontFamily: Typography.body,
    fontSize: 12,
    color: '#000000',
    lineHeight: 16,
  },
  submitBtn: {
    backgroundColor: '#1E1E1E',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderRadius: 4,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    ...Shadows.card,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  submitText: {
    fontFamily: Typography.displayBold,
    fontSize: 11,
    color: '#FFC700',
    fontWeight: '900',
    flex: 1,
    textAlign: 'center',
  },
  submitArrow: {
    fontSize: 14,
    color: '#FFC700',
    fontWeight: 'bold',
  },

  // Brutalist Card styles
  brutalistCard: {
    marginBottom: 16,
    ...Shadows.card,
  },
  brutalistCardHeader: {
    backgroundColor: '#FFC700',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  brutalistCardHeaderTitle: {
    fontFamily: Typography.displayBold,
    fontSize: 10,
    color: '#000000',
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  brutalistCardBody: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#000000',
    borderTopWidth: 0,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    padding: 16,
  },
});
