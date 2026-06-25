/**
 * GSUploadField — Image / document upload for Aadhaar card and profile photo.
 *
 * For the selfie (front camera) flow we use expo-camera's CameraView directly
 * so we have full control over the mirror prop. This is the only reliable way
 * to ensure the captured image matches what the user saw in the preview on iOS.
 *
 * All other flows (photo library, document picker, back camera) continue to
 * use expo-image-picker as before.
 */

import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Image,
  InteractionManager,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat, type Action } from 'expo-image-manipulator';
import * as DocumentPicker from 'expo-document-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';

import Colors from '../../constants/Colors';

const GeoSenseColors = {
  primary: Colors.primary,
  danger: '#F44336',
  healthyBg: '#E8F5E9',
  textPrimary: '#333',
  textSecondary: '#666',
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const scale = SCREEN_WIDTH / 375;
const normalize = (size: number) => Math.round(scale * size);

function getDocumentPreviewSize(aspectRatio: number) {
  const maxWidth = SCREEN_WIDTH - normalize(72);
  const maxHeight = normalize(320);
  let height = maxWidth / aspectRatio;
  let width = maxWidth;

  if (height > maxHeight) {
    height = maxHeight;
    width = height * aspectRatio;
  }

  return { width: Math.round(width), height: Math.round(height) };
}

// ---------------------------------------------------------------------------
// ImagePreviewUI — Full-screen Instagram-style preview for any image.
// Extracted as a pure UI component to prevent Modal unmount glitches.
// ---------------------------------------------------------------------------
interface ImagePreviewUIProps {
  uri: string;
  onUsePhoto: (uri: string) => void;
  onRetake: () => void;
  onDiscard?: () => void;
  retakeText?: string;
}

function ImagePreviewUI({ uri, onUsePhoto, onRetake, onDiscard, retakeText = 'Retake' }: ImagePreviewUIProps) {
  const handleXPress = () => {
    Alert.alert(
      'Discard Photo?',
      'Are you sure you want to discard this photo?',
      [
        { text: 'Keep', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: onDiscard ?? onRetake },
      ]
    );
  };

  return (
    <View style={cameraStyles.container}>
      <StatusBar hidden />
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />

      {/* X icon at top left — asks to discard */}
      <TouchableOpacity style={cameraStyles.closeBtn} onPress={handleXPress} activeOpacity={0.7}>
        <Ionicons name="close" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Actions at bottom right */}
      <View style={cameraStyles.previewBottomBar}>
        <TouchableOpacity style={cameraStyles.retakeTextBtn} onPress={onRetake} activeOpacity={0.8}>
          <Text style={cameraStyles.previewBtnText}>{retakeText}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={cameraStyles.usePhotoPill} onPress={() => onUsePhoto(uri)} activeOpacity={0.8}>
          <Text style={cameraStyles.usePhotoPillText}>Use Photo</Text>
          <Ionicons name="chevron-forward" size={18} color="#000" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// SelfieCameraModal — Instagram-style full-screen camera using expo-camera.
// ---------------------------------------------------------------------------
interface SelfieCameraModalProps {
  visible: boolean;
  onCapture: (uri: string) => void;
  onClose: () => void;
}

function SelfieCameraModal({ visible, onCapture, onClose }: SelfieCameraModalProps) {
  const cameraRef = useRef<CameraView>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [capturing, setCapturing] = useState(false);
  const [capturedUri, setCapturedUri] = useState<string | null>(null);

  useEffect(() => {
    if (visible) setCapturedUri(null);
  }, [visible]);

  useEffect(() => {
    if (visible && cameraPermission && !cameraPermission.granted) {
      requestCameraPermission();
    }
  }, [visible, cameraPermission]);

  const handleCapture = async () => {
    if (!cameraRef.current || capturing) return;
    setCapturing(true);
    try {
      // removed fastMode as it causes crashes on some expo versions.
      // to avoid color shift, we rely on quality: 0.8 and flash="off"
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 } as any) as any;
      if (photo?.uri) setCapturedUri(photo.uri);
    } catch (e: any) {
      console.log('Camera capture error:', e);
      Alert.alert('Error', 'Failed to capture photo. Please try again.');
    } finally {
      setCapturing(false);
    }
  };

  const handleClose = () => { setCapturedUri(null); onClose(); };

  if (!cameraPermission?.granted) {
    return (
      <Modal visible={visible} animationType="fade" onRequestClose={handleClose}>
        <View style={cameraStyles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color="#ccc" />
          <Text style={cameraStyles.permissionText}>
            Camera permission is required to take a selfie.
          </Text>
          <TouchableOpacity style={cameraStyles.permissionBtn} onPress={requestCameraPermission}>
            <Text style={cameraStyles.permissionBtnText}>Grant Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[cameraStyles.permissionBtn, { backgroundColor: '#555', marginTop: 10 }]}
            onPress={handleClose}
          >
            <Text style={cameraStyles.permissionBtnText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent onRequestClose={handleClose}>
      {capturedUri ? (
        <ImagePreviewUI
          uri={capturedUri}
          onRetake={() => setCapturedUri(null)}
          onUsePhoto={(uri) => {
            setCapturedUri(null);
            onCapture(uri);
          }}
        />
      ) : (
        <View style={cameraStyles.container}>
          <StatusBar hidden />
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="front"
            mirror={true}
            flash="off"
            enableTorch={false}
          />

          {/* Close button — top left */}
          <TouchableOpacity style={cameraStyles.closeBtn} onPress={handleClose} activeOpacity={0.7}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>

          {/* Shutter bar — bottom */}
          <View style={cameraStyles.shutterBar}>
            <TouchableOpacity
              style={[cameraStyles.shutter, capturing && cameraStyles.shutterPressed]}
              onPress={handleCapture}
              disabled={capturing}
              activeOpacity={0.85}
            >
              <View style={cameraStyles.shutterRing} />
              <View style={[cameraStyles.shutterDisc, capturing && cameraStyles.shutterDiscPressed]} />
            </TouchableOpacity>
          </View>
        </View>
      )}
    </Modal>
  );
}

const CLOSE_TOP = Platform.OS === 'ios' ? 54 : 28;
const BOTTOM_SAFE = Platform.OS === 'ios' ? 48 : 32;

const cameraStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },

  permissionContainer: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  permissionText: { color: '#ccc', fontSize: 16, textAlign: 'center', lineHeight: 24 },
  permissionBtn: {
    backgroundColor: GeoSenseColors.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 50,
  },
  permissionBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // ── Close button (live camera & preview) ──
  closeBtn: {
    position: 'absolute',
    top: CLOSE_TOP,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Shutter ──
  shutterBar: {
    position: 'absolute',
    bottom: BOTTOM_SAFE,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  shutter: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterPressed: { opacity: 0.7 },
  shutterRing: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3.5,
    borderColor: '#fff',
  },
  shutterDisc: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#fff',
  },
  shutterDiscPressed: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },

  // ── Preview ──
  previewBottomBar: {
    position: 'absolute',
    bottom: BOTTOM_SAFE,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  retakeTextBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  previewBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  usePhotoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 50,
    backgroundColor: '#fff', // Clean white background for action (Instagram style)
  },
  usePhotoPillText: { 
    color: '#000', 
    fontSize: 16, 
    fontWeight: '700' 
  },
});



// ---------------------------------------------------------------------------
// Main GSUploadField component
// ---------------------------------------------------------------------------
interface GSUploadFieldProps {
  label: string;
  hint?: string;
  value: string | null;
  onChange: (uri: string | null) => void;
  error?: string;
  optional?: boolean;
  /** Full-size document preview without crop UI — for tall images like Aadhaar cards. */
  variant?: 'compact' | 'document';
}

export function GSUploadField({
  label,
  hint,
  value,
  onChange,
  error,
  optional = false,
  variant = 'compact',
  cameraType = 'back',
}: GSUploadFieldProps & { cameraType?: 'front' | 'back' }) {
  const [aspectRatio, setAspectRatio] = useState(1.586);
  const [selfieCameraVisible, setSelfieCameraVisible] = useState(false);
  const [pendingUri, setPendingUri] = useState<string | null>(null);
  const lastPickSourceRef = useRef<'camera' | 'library' | 'document' | null>(null);

  const isFrontCamera = cameraType === 'front';

  useEffect(() => {
    if (!value || variant !== 'document') return;
    if (value.toLowerCase().endsWith('.pdf')) {
      setAspectRatio(0.75);
      return;
    }

    Image.getSize(
      value,
      (width, height) => {
        if (width > 0 && height > 0) setAspectRatio(width / height);
      },
      () => setAspectRatio(1.586),
    );
  }, [value, variant]);

  // Front camera selfie — use our custom CameraView modal for correct mirroring
  const openSelfiCamera = () => {
    setSelfieCameraVisible(true);
  };

  const handleSelfieCapture = (uri: string) => {
    setSelfieCameraVisible(false);
    onChange(uri);
  };

  const pickImage = async (source: 'camera' | 'library') => {
    lastPickSourceRef.current = source;

    // For front camera captures, use our custom SelfieCameraModal
    if (source === 'camera' && isFrontCamera) {
      openSelfiCamera();
      return;
    }

    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow access to continue.');
      return;
    }

    const pickerOptions: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'] as any,
      allowsEditing: false,
      quality: 1, // High quality for library selections
      cameraType: ImagePicker.CameraType.back,
    };

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(pickerOptions)
        : await ImagePicker.launchImageLibraryAsync(pickerOptions);

    if (!result.canceled && result.assets[0]) {
      setPendingUri(result.assets[0].uri);
    }
  };

  const pickDocument = async () => {
    lastPickSourceRef.current = 'document';

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets[0]) {
        const uri = result.assets[0].uri;
        // PDFs skip preview, images go to preview
        if (uri.toLowerCase().endsWith('.pdf')) {
          onChange(uri);
        } else {
          setPendingUri(uri);
        }
      }
    } catch (err) {
      console.log('DocumentPicker Error: ', err);
    }
  };

  const reopenLastSource = () => {
    setPendingUri(null);
    
    // Use a solid 600ms timeout to ensure the React Native Modal has fully dismissed
    // natively on iOS before we attempt to present the native ImagePicker controller.
    setTimeout(() => {
      const source = lastPickSourceRef.current;
      if (source === 'document') pickDocument();
      else if (source === 'camera') pickImage('camera');
      else pickImage('library');
    }, 600);
  };

  const showPicker = () => {

    const options: any[] = [
      { text: 'Camera', onPress: () => pickImage('camera') },
      { text: 'Photo Library', onPress: () => pickImage('library') },
    ];
    if (variant === 'document') {
      options.push({ text: 'Files (PDF, Image)', onPress: pickDocument });
    }
    if (value) {
      options.push({ text: 'Remove', style: 'destructive', onPress: () => onChange(null) });
    }
    options.push({ text: 'Cancel', style: 'cancel' });

    Alert.alert(label, 'Choose a source', options);
  };

  if (variant === 'document') {
    const previewSize = getDocumentPreviewSize(aspectRatio);

    return (
      <View style={styles.wrapper}>
        {/* Render our custom preview modal if an image was picked from the library */}
        {pendingUri && (
          <Modal visible={true} animationType="fade" statusBarTranslucent onRequestClose={() => setPendingUri(null)}>
            <ImagePreviewUI
              uri={pendingUri}
              retakeText="Choose Another"
              onRetake={reopenLastSource}
              onDiscard={() => setPendingUri(null)}
              onUsePhoto={(uri) => {
                setPendingUri(null);
                onChange(uri);
              }}
            />
          </Modal>
        )}

        <Pressable
          onPress={showPicker}
          style={[styles.documentCard, !!error && styles.cardError]}
          accessibilityRole="button"
        >
          {value ? (
            <View style={styles.documentPreviewWrap}>
              {value.toLowerCase().endsWith('.pdf') ? (
                <View style={[styles.documentPreview, previewSize, styles.pdfPreview]}>
                  <Ionicons name="document-text" size={48} color={GeoSenseColors.danger} />
                  <Text style={styles.pdfText}>PDF Document</Text>
                </View>
              ) : (
                <Image
                  source={{ uri: value }}
                  style={[styles.documentPreview, previewSize]}
                  resizeMode="contain"
                />
              )}
            </View>
          ) : (
            <View style={styles.documentPlaceholder}>
              <View style={styles.iconCircle}>
                <Ionicons name="cloud-upload-outline" size={32} color={GeoSenseColors.primary} />
              </View>
              <Text style={styles.documentHint}>{hint || 'Tap to upload document'}</Text>
              {optional && <Text style={styles.optionalText}>(Optional)</Text>}
            </View>
          )}
          <View style={styles.documentInfo}>
            <Text style={styles.label}>
              {label}
              {optional ? ' (optional)' : ''}
            </Text>
            {hint && <Text style={styles.hint}>{hint}</Text>}
            <Text style={styles.action}>{value ? 'Tap to change' : 'Tap to upload'}</Text>
          </View>
        </Pressable>
        {error && <Text style={styles.errorText}>{error}</Text>}
      </View>
    );
  }

  // Compact variant (profile photo style)
  return (
    <View style={styles.wrapper}>
      <SelfieCameraModal
        visible={selfieCameraVisible}
        onCapture={handleSelfieCapture}
        onClose={() => setSelfieCameraVisible(false)}
      />

      {/* Render our custom preview modal if an image was picked from the library */}
      {pendingUri && (
        <Modal visible={true} animationType="fade" statusBarTranslucent onRequestClose={() => setPendingUri(null)}>
          <ImagePreviewUI
            uri={pendingUri}
            retakeText="Choose Another"
            onRetake={reopenLastSource}
            onDiscard={() => setPendingUri(null)}
            onUsePhoto={(uri) => {
              setPendingUri(null);
              onChange(uri);
            }}
          />
        </Modal>
      )}

      <Pressable
        onPress={showPicker}
        style={[styles.card, !!error && styles.cardError]}
        accessibilityRole="button"
      >
        {value ? (
          <Image source={{ uri: value }} style={styles.preview} resizeMode="cover" />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons name="cloud-upload-outline" size={28} color={GeoSenseColors.primary} />
          </View>
        )}
        <View style={styles.info}>
          <Text style={styles.label}>
            {label}
            {optional ? ' (optional)' : ''}
          </Text>
          {hint && <Text style={styles.hint}>{hint}</Text>}
          <Text style={styles.action}>{value ? 'Tap to change' : 'Tap to upload'}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={GeoSenseColors.textSecondary} />
      </Pressable>
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { width: '100%' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F5F7F6',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  documentCard: {
    backgroundColor: '#F5F7F6',
    borderRadius: normalize(20),
    padding: normalize(12),
    borderWidth: 1,
    borderColor: '#e0e0e0',
    gap: normalize(12),
  },
  cardError: { borderColor: GeoSenseColors.danger },
  preview: { width: 52, height: 52, borderRadius: 10 },
  documentPreviewWrap: {
    width: '100%',
    alignItems: 'center',
  },
  documentPreview: {
    borderRadius: normalize(12),
    backgroundColor: '#fff',
  },
  pdfPreview: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    backgroundColor: '#f9f9f9',
  },
  pdfText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: GeoSenseColors.healthyBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  documentPlaceholder: {
    width: '100%',
    minHeight: normalize(180),
    borderRadius: normalize(12),
    backgroundColor: GeoSenseColors.healthyBg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderStyle: 'dashed',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  optionalText: {
    fontSize: normalize(12),
    color: GeoSenseColors.textSecondary,
    fontStyle: 'italic',
  },
  documentHint: {
    fontSize: normalize(11),
    color: GeoSenseColors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: normalize(16),
    lineHeight: normalize(16),
  },
  info: { flex: 1, gap: 2 },
  documentInfo: { gap: 2 },
  label: { fontSize: 14, fontWeight: '600', color: GeoSenseColors.textPrimary },
  hint: { fontSize: 11, color: GeoSenseColors.textSecondary, lineHeight: 14 },
  action: { fontSize: 12, color: GeoSenseColors.primary, fontWeight: '600', marginTop: 2 },
  errorText: {
    color: GeoSenseColors.danger,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 5,
    marginLeft: 4,
  },
});
