import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import Colors from '../../constants/Colors';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import BackButton from '../../components/BackButton';
import { GSUploadField } from '../../components/ui/GSUploadField';
import { KYCService } from '../../services/kyc';

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    mobile: '',
    aadhaarNumber: '',
    vehicleType: 'Bike', // default
    vehicleNumber: '',
  });
  const [aadhaarCardUri, setAadhaarCardUri] = useState<string | null>(null);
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
      case 'mobile':
        if (!value) error = 'Mobile Number is required.';
        else if (/[^0-9]/.test(value)) error = 'Mobile must contain numbers only.';
        else if (value.trim().length !== 10) error = 'Mobile must be exactly 10 digits.';
        break;
      case 'aadhaarNumber':
        if (!value) error = 'Aadhaar Number is required.';
        else if (/[^0-9]/.test(value)) error = 'Aadhaar must contain numbers only.';
        else if (value.trim().length !== 12) error = 'Aadhaar must be exactly 12 digits.';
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
    const keysToValidate = ['name', 'mobile', 'aadhaarNumber', 'email', 'password', 'confirmPassword'];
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
        formData.name.trim()
      );

      if (!aadhaarDetails.nameMatch) {
        throw new Error('Aadhaar Name Match Failed. Make sure the name exactly matches the Aadhaar card.');
      }

      setKycStatus('Verifying Face Match...');
      const faceMatch = await KYCService.verifyFaceMatch(aadhaarCardUri!, profileImageUri!);
      if (!faceMatch.success) {
        throw new Error('Face Verification Failed. Make sure the selfie matches the Aadhaar photo.');
      }

      setKycStatus('Saving Registration...');
      
      // Destructure email and password for auth, pass the rest as partner data
      const { email, password, confirmPassword, ...partnerData } = formData;
      const finalData = { ...partnerData, aadhaarCardUri, profileImageUri };
      
      const result = await signup(email, password, finalData);
      setLoading(false);
      setKycStatus(null);

      if (!result.success) {
        Alert.alert('Registration Failed', result.error);
      } else {
        Alert.alert('Application Submitted', 'Your application is under review. You will be notified once approved.', [
          { text: 'OK', onPress: () => router.replace('/auth/pending') }
        ]);
      }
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

          <View style={[styles.inputContainer, errors.aadhaarNumber ? styles.inputError : null]}>
            <Ionicons name="card-outline" size={20} color={errors.aadhaarNumber ? 'red' : Colors.grey2} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Aadhaar Number"
              value={formData.aadhaarNumber}
              onChangeText={(text) => updateForm('aadhaarNumber', text)}
              onBlur={() => validateField('aadhaarNumber', formData.aadhaarNumber)}
              keyboardType="numeric"
              maxLength={12}
              placeholderTextColor={Colors.grey2}
            />
          </View>
          {errors.aadhaarNumber ? <Text style={styles.errorText}>{errors.aadhaarNumber}</Text> : null}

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
