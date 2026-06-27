/**
 * KYC Service — GeoSense
 * Mocks the Aadhaar QR extraction and Face Verification processes locally.
 * In a real application, this would interface with react-native-vision-camera,
 * vision-camera-code-scanner, InsightFace, or a backend verification API.
 */

import { Platform } from 'react-native';

import Constants from 'expo-constants';

export interface AadhaarDetails {
  name: string;
  dateOfBirth: string;
  gender: string;
  address: string;
  photoUri: string | null;
}

const debuggerHost = Constants.expoConfig?.hostUri;
const localhost = debuggerHost ? debuggerHost.split(':')[0] : (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');
export const BACKEND_URL = `http://${localhost}:8000`;

export const KYCService = {
  /**
   * Scan Aadhaar QR and extract + validate details via backend.
   * Sends enteredName and enteredDOB for server-side fuzzy name and DOB matching.
   */
  async scanAndExtractAadhaarQR(
    aadhaarImageUri: string,
    enteredName?: string,
    enteredDOB?: string
  ): Promise<AadhaarDetails & { nameMatch: boolean; nameScore: number; dobMatch: boolean | null }> {
    try {
      const formData = new FormData();
      if (enteredName) formData.append('enteredName', enteredName);
      if (enteredDOB)  formData.append('enteredDOB', enteredDOB);

      const filename = aadhaarImageUri.split('/').pop() || 'aadhaar.jpg';
      const ext = /\.(\w+)$/.exec(filename);
      const type = ext
        ? filename.toLowerCase().endsWith('.pdf') ? 'application/pdf' : `image/${ext[1]}`
        : 'image/jpeg';

      formData.append('file', { uri: aadhaarImageUri, name: filename, type } as any);

      const response = await fetch(`${BACKEND_URL}/api/kyc/extract-qr`, {
        method: 'POST',
        headers: { 'Content-Type': 'multipart/form-data' },
        body: formData,
      });

      const data = await response.json();
      if (!data.success || data.error) {
        throw new Error(data.error || 'Secure Aadhaar QR Code not detected. Please upload a clearer Aadhaar image.');
      }

      return {
        name: data.data?.name || '',
        dateOfBirth: data.data?.dob || '',
        gender: data.data?.gender || '',
        address: '',
        photoUri: aadhaarImageUri,
        nameMatch: data.data?.name_match ?? true,
        nameScore: data.data?.name_score ?? 100,
        dobMatch: data.data?.dob_match ?? null,
      };
    } catch (e: any) {
      console.warn('QR Extraction Error:', e);
      throw new Error(e.message || 'Failed to extract QR code. Please try again.');
    }
  },

  /**
   * Step 7 & 8: Verify Face using Real Python DeepFace Backend.
   */
  async verifyFaceMatch(aadhaarPhotoUri: string, liveSelfieUri: string): Promise<{ success: boolean; similarity: number }> {
    try {
      const formData = new FormData();
      
      const appendFile = (uri: string, fieldName: string) => {
        const filename = uri.split('/').pop() || 'image.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : 'image/jpeg';
        formData.append(fieldName, { uri, name: filename, type } as any);
      };

      appendFile(aadhaarPhotoUri, 'aadhaar_photo');
      appendFile(liveSelfieUri, 'live_selfie');

      const response = await fetch(`${BACKEND_URL}/api/kyc/verify-face`, {
        method: 'POST',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      const data = await response.json();
      if (data.error) {
        console.warn('DeepFace Error:', data.error);
        throw new Error(data.error);
      }
      return {
        success: data.success,
        similarity: data.similarity,
      };
    } catch (e: any) {
      console.warn('DeepFace Fetch Error:', e);
      throw e;
    }
  }
};
