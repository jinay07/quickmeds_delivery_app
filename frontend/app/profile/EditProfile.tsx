import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  Dimensions,
  KeyboardAvoidingView,
  Keyboard
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useNavigation } from 'expo-router';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { useAuth } from '../../contexts/AuthContext';
import BackButton from '../../components/BackButton';
import Colors from '../../constants/Colors';

const { width } = Dimensions.get('window');
const scale = width / 375;
const normalize = (size: number) => Math.round(scale * size);

const spacing = {
  xs: normalize(4),
  sm: normalize(8),
  md: normalize(16),
  lg: normalize(24),
  xl: normalize(32)
};

export default function EditProfile() {
  const router = useRouter();
  const navigation = useNavigation();
  const { currentUser, userData } = useAuth();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [aadhaar, setAadhaar] = useState('');
  const [hasInitialMobile, setHasInitialMobile] = useState(false);
  const [nameError, setNameError] = useState('');
  const [mobileError, setMobileError] = useState('');
  const nameInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (userData) {
      setName(userData.name || '');
      setEmail(userData.email || '');
      setMobile(userData.mobile || '');
      setAadhaar(userData.aadhaarNumber || '');
      setHasInitialMobile(!!userData.mobile);
    }
  }, [userData]);

  useEffect(() => {
    navigation.setOptions({
      headerTitle: 'Edit Profile',
      headerTitleAlign: 'center',
      headerShown: true,
      headerStyle: {
        backgroundColor: '#fff',
        ...(Platform.OS === 'ios' && {
          shadowColor: 'transparent',
          shadowOpacity: 0,
        }),
      },
      headerTitleStyle: {
        fontSize: 18,
        fontFamily: 'sora_sbold',
        color: Colors.primary
      },
      headerLeft: () => <BackButton customStyle={{ marginLeft: 0 }} />,
    });
  }, [navigation]);

  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardHeight(event.endCoordinates?.height ?? 0);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const validateName = (text = name) => {
    const regex = /^[a-zA-Z ]+$/;
    if (!regex.test(text)) {
      setNameError('Invalid name format');
      return false;
    } else {
      setNameError('');
      return true;
    }
  };

  const validateMobile = (text = mobile) => {
    if (hasInitialMobile) return true;
    if (!text) {
      setMobileError('');
      return true;
    }
    const regex = /^[6-9]\d{9}$/;
    if (!regex.test(text)) {
      setMobileError('Must be a valid 10-digit Indian mobile number');
      return false;
    }
    setMobileError('');
    return true;
  };

  const saveChanges = async () => {
    const isNameValid = validateName(name);
    const isMobileValid = validateMobile(mobile);
    if (!isNameValid || (!hasInitialMobile && mobile && !isMobileValid)) {
      Alert.alert('Error', 'Please fix the errors before saving');
      return;
    }

    if (!currentUser) return;
    const docRef = doc(db, "deliveryPartners", currentUser.uid);
    
    let finalMobile = mobile;
    if (!hasInitialMobile && mobile && !mobile.startsWith('+91')) {
        finalMobile = `+91 ${mobile}`;
    }

    const updates = {
      name: name,
      mobile: finalMobile
    };

    const updateData = Object.keys(updates).reduce<Record<string, string>>((acc, key) => {
      if (key in updates && updates[key as keyof typeof updates] !== '') {
        acc[key] = updates[key as keyof typeof updates];
      }
      return acc;
    }, {});

    try {
      await setDoc(docRef, updateData, { merge: true });
      Alert.alert(
        "Success",
        "Changes saved successfully",
        [{ text: "OK", onPress: () => router.back() }]
      );
    } catch (error) {
      Alert.alert("Error", "Failed to update profile.");
    }
  };

  return (
    <View style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Name</Text>
            <TextInput
              ref={nameInputRef}
              style={styles.input}
              placeholder="Name"
              placeholderTextColor="#666"
              value={name}
              onChangeText={(text) => {
                setName(text);
                validateName(text);
              }}
            />
            {nameError ? <Text style={styles.errorText}>{nameError}</Text> : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[styles.input, { color: '#999', backgroundColor: '#f9f9f9' }]}
              placeholder="Email"
              placeholderTextColor="#999"
              value={email}
              editable={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Mobile</Text>
            <View style={[styles.mobileInputContainer, hasInitialMobile ? { backgroundColor: '#f9f9f9' } : {}]}>
              <Text style={[styles.prefixText, hasInitialMobile ? { color: '#999' } : {}]}>+91</Text>
              <TextInput
                style={[styles.mobileInput, hasInitialMobile ? { color: '#999' } : {}]}
                value={hasInitialMobile ? (mobile ? mobile.replace('+91', '').trim() : '') : mobile}
                onChangeText={(text) => {
                  setMobile(text);
                  validateMobile(text);
                }}
                editable={!hasInitialMobile}
                keyboardType="phone-pad"
                placeholder="Enter Mobile Number"
                placeholderTextColor="#999"
                maxLength={10}
              />
            </View>
            {mobileError ? <Text style={styles.errorText}>{mobileError}</Text> : null}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Aadhaar Number (Verified)</Text>
            <TextInput
              style={[styles.input, { color: '#999', backgroundColor: '#f9f9f9' }]}
              placeholder="Aadhaar"
              placeholderTextColor="#999"
              value={aadhaar ? aadhaar.replace(/.(?=.{4})/g, 'x') : ''}
              editable={false}
            />
          </View>

        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              marginBottom: Platform.OS === 'android' && keyboardHeight > 0 ? keyboardHeight + 6 : 0,
              paddingBottom: Platform.OS === 'ios' ? insets.bottom + 10 : Math.max(insets.bottom, 10),
            }
          ]}
        >
          <TouchableOpacity style={styles.saveButton} onPress={saveChanges}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: spacing.md,
    paddingTop: 20,
    paddingBottom: 20
  },
  inputGroup: {
    marginBottom: normalize(24),
  },
  mobileInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 20,
    backgroundColor: '#fff',
    paddingHorizontal: spacing.md,
  },
  prefixText: {
    fontSize: normalize(17),
    color: '#333',
    marginRight: 8,
    fontFamily: 'sora_sbold',
  },
  mobileInput: {
    flex: 1,
    paddingVertical: spacing.md,
    fontSize: normalize(17),
    color: '#666',
    fontFamily: 'sora',
  },
  label: {
    fontSize: normalize(17),
    color: '#666',
    marginBottom: spacing.sm,
    fontFamily: 'sora_sbold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 20,
    padding: spacing.md,
    fontSize: normalize(17),
    color: '#666',
    backgroundColor: '#fff',
    fontFamily: 'sora',
  },
  errorText: {
    color: 'red',
    fontSize: normalize(12),
    marginTop: spacing.xs,
    fontFamily: 'sora',
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    backgroundColor: '#fff'
  },
  saveButton: {
    backgroundColor: Colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10
  },
  saveButtonText: {
    color: '#fff',
    fontSize: normalize(17),
    fontFamily: 'sora_sbold',
  }
});
