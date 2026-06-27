import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, Modal, TouchableWithoutFeedback } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import Colors from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import BackButton from '../../components/BackButton';
import { GSUploadField } from '../../components/ui/GSUploadField';
import { KYCService, BACKEND_URL } from '../../services/kyc';
import DateTimePicker from '@react-native-community/datetimepicker';
import { db } from '../../services/firebase';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    mobile: '',
    dob: '',
    gender: 'Male', // default
    vehicleType: 'Bike', // default
    vehicleNumber: '',
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pendingDate, setPendingDate] = useState<Date>(new Date(2000, 0, 1));
  const [aadhaarCardUri, setAadhaarCardUri] = useState<string | null>(null);
  const [drivingLicenseUri, setDrivingLicenseUri] = useState<string | null>(null);
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);
  const [kycStatus, setKycStatus] = useState<string | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<any>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { signup } = useAuth();
  const router = useRouter();

  const validateField = (key: string, value: string) => {
    let error = '';
    switch (key) {
      case 'name':
        if (!value) error = 'Full Name is required.';
        else if (/[^a-zA-Z\s]/.test(value)) error = 'Name can only contain alphabetic characters and spaces.';
        else if (value.trim().length < 2) error = 'Name must be at least 2 characters long.';
        break;
      case 'dob':
        if (!value) {
          error = 'Date of Birth is required.';
        } else if (!/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[012])\/(19|20)\d\d$/.test(value)) {
          error = 'Please enter DOB in DD/MM/YYYY format.';
        } else {
          const parts = value.split('/');
          const dobDate = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
          const today = new Date();
          let age = today.getFullYear() - dobDate.getFullYear();
          const m = today.getMonth() - dobDate.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < dobDate.getDate())) {
            age--;
          }
          if (age < 18) {
            error = 'You must be at least 18 years old to apply.';
          }
        }
        break;
      case 'mobile':
        if (!value) error = 'Mobile Number is required.';
        else if (/[^0-9]/.test(value)) error = 'Mobile must contain numbers only.';
        else if (value.trim().length !== 10) error = 'Mobile must be exactly 10 digits.';
        break;

      case 'email':
        if (!value) error = 'Email is required.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) error = 'Please enter a valid email address.';
        break;
      case 'password':
        if (!value) error = 'Password is required.';
        else if (value.length < 6) error = 'Password must be at least 6 characters long.';
        else if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value)) error = 'Must contain uppercase, lowercase, and number.';
        break;
      case 'confirmPassword':
        if (!value) error = 'Please confirm your password.';
        else if (value !== formData.password) error = 'Passwords do not match.';
        break;
      case 'vehicleNumber':
        if (formData.vehicleType !== 'Bicycle' && !value) error = 'Vehicle Registration Number is required.';
        break;
    }
    setErrors((prev: any) => ({ ...prev, [key]: error }));
    return !error;
  };

  const updateForm = (key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    validateField(key, value);
    if (key === 'password' && formData.confirmPassword) {
      if (value !== formData.confirmPassword) {
        setErrors((prev: any) => ({ ...prev, confirmPassword: 'Passwords do not match.' }));
      } else {
        setErrors((prev: any) => ({ ...prev, confirmPassword: '' }));
      }
    }
  };

  const handleRegister = async () => {
    let isValid = true;
    const keysToValidate = ['name', 'dob', 'mobile', 'email', 'password', 'confirmPassword'];
    if (formData.vehicleType !== 'Bicycle') {
      keysToValidate.push('vehicleNumber');
    }
    
    keysToValidate.forEach(key => {
      const isFieldValid = validateField(key, (formData as any)[key]);
      if (!isFieldValid) isValid = false;
    });

    if (!aadhaarCardUri) {
      setErrors((prev: any) => ({ ...prev, aadhaarCardUri: 'Aadhaar Card Photo is required.' }));
      isValid = false;
    }
    if (formData.vehicleType !== 'Bicycle' && !drivingLicenseUri) {
      setErrors((prev: any) => ({ ...prev, drivingLicenseUri: 'Driving License is required for motorized vehicles.' }));
      isValid = false;
    }
    if (!profileImageUri) {
      setErrors((prev: any) => ({ ...prev, profileImageUri: 'Selfie is required for verification.' }));
      isValid = false;
    }

    if (!isValid) return;

    setLoading(true);
    
    try {
      setKycStatus('Verifying Aadhaar QR...');
      const aadhaarDetails = await KYCService.scanAndExtractAadhaarQR(
        aadhaarCardUri!,
        formData.name.trim(),
        formData.dob.trim()
      );

      if (!aadhaarDetails.nameMatch) {
        throw new Error('Aadhaar Name Match Failed. Make sure the name exactly matches the Aadhaar card.');
      }
      
      if (aadhaarDetails.dobMatch === false) {
        throw new Error(`Aadhaar DOB Match Failed. Make sure the DOB exactly matches the Aadhaar card (Aadhaar has: ${aadhaarDetails.dateOfBirth || 'not found'}).`);
      }
      
      const aadhaarGender = (aadhaarDetails.gender || '').toLowerCase().trim();
      const userGender = formData.gender.toLowerCase();
      if (aadhaarGender && !aadhaarGender.startsWith(userGender.charAt(0))) {
        throw new Error(`Aadhaar Gender Match Failed. Aadhaar indicates ${aadhaarDetails.gender || 'Unknown'}, but you selected ${formData.gender}.`);
      }

      setKycStatus('Verifying Face Match...');
      const faceMatch = await KYCService.verifyFaceMatch(aadhaarCardUri!, profileImageUri!);
      if (!faceMatch.success) {
        throw new Error('Face Verification Failed. Make sure the selfie matches the Aadhaar photo.');
      }

      setKycStatus('Saving Registration & Uploading Documents...');
      
      // Upload images via our Python backend → Cloudinary (free, no Firebase paid plan needed)
      const uploadImageToStorage = async (uri: string, folder: string = 'delivery_kyc') => {
        if (!uri) return null;
        if (!uri.startsWith('file://') && !uri.startsWith('content://')) return uri; // Already a URL

        const filename = uri.split('/').pop() || 'image.jpg';
        const match = /\.([a-zA-Z]+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';

        const formData = new FormData();
        formData.append('file', { uri, name: filename, type } as any);
        formData.append('folder', folder);

        const response = await fetch(`${BACKEND_URL}/api/upload-image`, {
          method: 'POST',
          headers: { 'Content-Type': 'multipart/form-data' },
          body: formData,
        });

        const data = await response.json();
        if (!data.success || !data.url) {
          throw new Error(data.detail || 'Image upload to server failed.');
        }
        return data.url;
      };

      const { email, password, confirmPassword, ...partnerData } = formData;
      const initialData = { 
        ...partnerData, 
      };
      
      setKycStatus('Creating Account...');
      const result = await signup(email, password, initialData);

      if (!result.success) {
        setLoading(false);
        setKycStatus(null);
        Alert.alert('Registration Failed', result.error);
        return;
      }

      setKycStatus('Uploading Documents...');
      const uid = result.user!.uid;
      
      const uploadedAadhaar = await uploadImageToStorage(aadhaarCardUri!, `delivery_kyc/${uid}_aadhaar.jpg`);
      const uploadedProfile = await uploadImageToStorage(profileImageUri!, `delivery_kyc/${uid}_profile.jpg`);
      let uploadedLicense = null;
      if (drivingLicenseUri) {
        uploadedLicense = await uploadImageToStorage(drivingLicenseUri, `delivery_kyc/${uid}_license.jpg`);
      }

      // Update the partner document with the uploaded URLs
      await updateDoc(doc(db, 'deliveryPartners', uid), {
        aadhaarCardUri: uploadedAadhaar,
        profileImageUri: uploadedProfile,
        drivingLicenseUri: uploadedLicense
      });

      setLoading(false);
      setKycStatus(null);

      // Create admin notification
      try {
        await addDoc(collection(db, 'admin_notifications'), {
          title: 'New Delivery Partner Application',
          message: `${formData.name} has submitted a new delivery partner application and is pending approval.`,
          type: 'partner_registration',
          isRead: false,
          timestamp: new Date().toISOString(),
          partnerId: uid,
        });
      } catch (notifErr) {
        console.warn("Failed to create admin notification:", notifErr);
      }

      Alert.alert('Application Submitted', 'Your application is under review. You will be notified once approved.', [
        { text: 'OK', onPress: () => router.replace('/auth/pending') }
      ]);
    } catch (err: any) {
      setLoading(false);
      setKycStatus(null);
      Alert.alert('KYC Verification Failed', err.message || 'An error occurred during verification.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton />
        <Text style={styles.headerTitle}>Partner Application</Text>
      </View>
      
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          
          <View style={[styles.inputContainer, errors.name ? styles.inputError : null]}>
            <Ionicons name="person-outline" size={20} color={errors.name ? 'red' : Colors.grey2} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              value={formData.name}
              onChangeText={(text) => updateForm('name', text)}
              onBlur={() => validateField('name', formData.name)}
              placeholderTextColor={Colors.grey2}
            />
          </View>
          {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}

          <TouchableOpacity 
            style={[styles.inputContainer, errors.dob ? styles.inputError : null]}
            onPress={() => {
              const defaultDate = formData.dob 
                ? new Date(Number(formData.dob.split('/')[2]), Number(formData.dob.split('/')[1]) - 1, Number(formData.dob.split('/')[0]))
                : new Date(2000, 0, 1);
              setPendingDate(defaultDate);
              setShowDatePicker(true);
            }}
          >
            <Ionicons name="calendar-outline" size={20} color={errors.dob ? 'red' : Colors.grey2} style={styles.inputIcon} />
            <View pointerEvents="none" style={{ flex: 1 }}>
              <TextInput
                style={styles.input}
                placeholder="Date of Birth (DD/MM/YYYY)"
                value={formData.dob}
                editable={false}
                placeholderTextColor={Colors.grey2}
              />
            </View>
          </TouchableOpacity>
          {errors.dob ? <Text style={styles.errorText}>{errors.dob}</Text> : null}

          {showDatePicker && Platform.OS === 'android' && (
            <DateTimePicker
              value={formData.dob ? new Date(Number(formData.dob.split('/')[2]), Number(formData.dob.split('/')[1]) - 1, Number(formData.dob.split('/')[0])) : new Date(2000, 0, 1)}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  const day = String(selectedDate.getDate()).padStart(2, '0');
                  const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                  const year = selectedDate.getFullYear();
                  updateForm('dob', `${day}/${month}/${year}`);
                }
              }}
            />
          )}

          {showDatePicker && Platform.OS === 'ios' && (
            <Modal transparent={true} animationType="none">
              <TouchableWithoutFeedback onPress={() => setShowDatePicker(false)}>
                <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
                  <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
                    <View style={{ backgroundColor: 'white', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
                      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 10 }}>
                        <TouchableOpacity onPress={() => {
                          setShowDatePicker(false);
                          const day = String(pendingDate.getDate()).padStart(2, '0');
                          const month = String(pendingDate.getMonth() + 1).padStart(2, '0');
                          const year = pendingDate.getFullYear();
                          updateForm('dob', `${day}/${month}/${year}`);
                        }}>
                          <Text style={{ color: Colors.primary, fontFamily: 'sora_sbold', fontSize: 16 }}>Done</Text>
                        </TouchableOpacity>
                      </View>
                      <DateTimePicker
                        value={pendingDate}
                        mode="date"
                        display="spinner"
                        themeVariant="light"
                        style={{ height: 200 }}
                        onChange={(event, selectedDate) => {
                          if (selectedDate) {
                            setPendingDate(selectedDate);
                          }
                        }}
                      />
                    </View>
                  </TouchableWithoutFeedback>
                </View>
              </TouchableWithoutFeedback>
            </Modal>
          )}

          <View style={styles.vehicleTypeContainer}>
            {['Male', 'Female', 'Other'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeSelector,
                  formData.gender === type && styles.typeSelectorActive
                ]}
                onPress={() => updateForm('gender', type)}
              >
                <Text style={[
                  styles.typeText,
                  formData.gender === type && styles.typeTextActive
                ]}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={[styles.inputContainer, errors.mobile ? styles.inputError : null]}>
            <Ionicons name="call-outline" size={20} color={errors.mobile ? 'red' : Colors.grey2} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Mobile Number"
              value={formData.mobile}
              onChangeText={(text) => updateForm('mobile', text)}
              onBlur={() => validateField('mobile', formData.mobile)}
              keyboardType="phone-pad"
              maxLength={10}
              placeholderTextColor={Colors.grey2}
            />
          </View>
          {errors.mobile ? <Text style={styles.errorText}>{errors.mobile}</Text> : null}


          <Text style={styles.sectionTitle}>KYC Documents</Text>

          <GSUploadField
            label="Aadhaar Card Upload"
            hint="Upload a clear photo of your Aadhaar QR Code"
            value={aadhaarCardUri}
            onChange={(uri) => {
              setAadhaarCardUri(uri);
              setErrors((prev: any) => ({ ...prev, aadhaarCardUri: '' }));
            }}
            error={errors.aadhaarCardUri}
            variant="document"
          />

          {formData.vehicleType !== 'Bicycle' && (
            <>
              <View style={{ height: 20 }} />
              <GSUploadField
                label="Driving License Upload"
                hint="Upload a clear photo of your Driving License"
                value={drivingLicenseUri}
                onChange={(uri) => {
                  setDrivingLicenseUri(uri);
                  setErrors((prev: any) => ({ ...prev, drivingLicenseUri: '' }));
                }}
                error={errors.drivingLicenseUri}
                variant="document"
              />
            </>
          )}

          <View style={{ height: 20 }} />

          <GSUploadField
            label="Selfie Verification"
            hint="Take a clear selfie for face verification"
            value={profileImageUri}
            onChange={(uri) => {
              setProfileImageUri(uri);
              setErrors((prev: any) => ({ ...prev, profileImageUri: '' }));
            }}
            error={errors.profileImageUri}
            cameraType="front"
          />

          <Text style={styles.sectionTitle}>Account Details</Text>

          <View style={[styles.inputContainer, errors.email ? styles.inputError : null]}>
            <Ionicons name="mail-outline" size={20} color={errors.email ? 'red' : Colors.grey2} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              value={formData.email}
              onChangeText={(text) => updateForm('email', text)}
              onBlur={() => validateField('email', formData.email)}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor={Colors.grey2}
            />
          </View>
          {errors.email ? <Text style={styles.errorText}>{errors.email}</Text> : null}

          <View style={[styles.inputContainer, errors.password ? styles.inputError : null]}>
            <Ionicons name="lock-closed-outline" size={20} color={errors.password ? 'red' : Colors.grey2} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Create Password"
              value={formData.password}
              onChangeText={(text) => updateForm('password', text)}
              onBlur={() => validateField('password', formData.password)}
              secureTextEntry={!showPassword}
              maxLength={20}
              placeholderTextColor={Colors.grey2}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
              <Ionicons name={showPassword ? "eye-outline" : "eye-off-outline"} size={20} color={Colors.grey2} />
            </TouchableOpacity>
          </View>
          {errors.password ? <Text style={styles.errorText}>{errors.password}</Text> : null}

          <View style={[styles.inputContainer, errors.confirmPassword ? styles.inputError : null]}>
            <Ionicons name="lock-closed-outline" size={20} color={errors.confirmPassword ? 'red' : Colors.grey2} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChangeText={(text) => updateForm('confirmPassword', text)}
              onBlur={() => validateField('confirmPassword', formData.confirmPassword)}
              secureTextEntry={!showConfirmPassword}
              maxLength={20}
              placeholderTextColor={Colors.grey2}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} style={styles.eyeIcon}>
              <Ionicons name={showConfirmPassword ? "eye-outline" : "eye-off-outline"} size={20} color={Colors.grey2} />
            </TouchableOpacity>
          </View>
          {errors.confirmPassword ? <Text style={styles.errorText}>{errors.confirmPassword}</Text> : null}

          <Text style={styles.sectionTitle}>Vehicle Details</Text>

          <View style={styles.vehicleTypeContainer}>
            {['Bike', 'Scooter', 'Bicycle'].map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeSelector,
                  formData.vehicleType === type && styles.typeSelectorActive
                ]}
                onPress={() => updateForm('vehicleType', type)}
              >
                <Text style={[
                  styles.typeText,
                  formData.vehicleType === type && styles.typeTextActive
                ]}>{type}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {formData.vehicleType !== 'Bicycle' && (
            <>
              <View style={[styles.inputContainer, errors.vehicleNumber ? styles.inputError : null]}>
                <Ionicons name="car-outline" size={20} color={errors.vehicleNumber ? 'red' : Colors.grey2} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Vehicle Registration Number"
                  value={formData.vehicleNumber}
                  onChangeText={(text) => updateForm('vehicleNumber', text.toUpperCase())}
                  onBlur={() => validateField('vehicleNumber', formData.vehicleNumber)}
                  autoCapitalize="characters"
                  placeholderTextColor={Colors.grey2}
                />
              </View>
              {errors.vehicleNumber ? <Text style={styles.errorText}>{errors.vehicleNumber}</Text> : null}
            </>
          )}

          <TouchableOpacity 
            style={[styles.submitButton, loading && styles.submitButtonDisabled]} 
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ActivityIndicator color="white" style={{ marginRight: 10 }} />
                <Text style={styles.submitButtonText}>{kycStatus || 'Submitting...'}</Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>Submit Application</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: Colors.grey,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'sora_sbold',
    marginLeft: 15,
    color: Colors.primary,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'sora_sbold',
    color: Colors.textDark,
    marginTop: 10,
    marginBottom: 15,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.grey,
    borderRadius: 20,
    marginBottom: 16,
    paddingHorizontal: 12,
    height: 56,
    backgroundColor: '#FAFAFA',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: 'sora',
    fontSize: 16,
    color: Colors.text,
  },
  eyeIcon: {
    padding: 10,
  },
  vehicleTypeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  typeSelector: {
    flex: 1,
    height: 45,
    borderWidth: 1,
    borderColor: Colors.grey,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
    backgroundColor: '#FAFAFA',
  },
  typeSelectorActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '10',
  },
  typeText: {
    fontFamily: 'sora_sbold',
    color: Colors.textLight,
    fontSize: 14,
  },
  typeTextActive: {
    color: Colors.primary,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    height: 56,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: 'white',
    fontFamily: 'sora_sbold',
    fontSize: 16,
  },
  inputError: {
    borderColor: 'red',
  },
  errorText: {
    color: 'red',
    fontSize: 12,
    fontFamily: 'sora',
    marginTop: -12,
    marginBottom: 12,
    marginLeft: 12,
  },
});
