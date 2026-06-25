import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  sendPasswordResetEmail,
  User
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';

export interface AuthContextType {
  currentUser: User | null;
  userData: any;
  login: (email: string, password: string) => Promise<{ success: boolean; user?: User; error?: string; code?: string }>;
  signup: (email: string, password: string, partnerData: any) => Promise<{ success: boolean; user?: User; error?: string }>;
  signOutUser: () => Promise<boolean>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  async function signup(email: string, password: string, partnerData: any) {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Create a user document in Firestore
      await setDoc(doc(db, "deliveryPartners", user.uid), {
        ...partnerData,
        email: email,
        role: "delivery_partner",
        approvalStatus: "pending",
        isOnline: false,
        totalDeliveries: 0,
        averageRating: 0,
        userId: user.uid,
        isDeleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      return { success: true, user };
    } catch (error: any) {
      let errorMessage = error.message;
      if (errorMessage.startsWith('Firebase: ')) {
        errorMessage = errorMessage.replace('Firebase: ', '').split(' (auth/')[0];
      }
      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already registered. Please use a different email or login.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Please use a stronger password.';
      }
      return { success: false, error: errorMessage };
    }
  }

  async function login(email: string, password: string) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      // Double check if user is actually a delivery partner
      const docRef = doc(db, "deliveryPartners", userCredential.user.uid);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        await signOut(auth);
        return { success: false, error: "Access denied. Not a partner account." };
      }
      return { success: true, user: userCredential.user };
    } catch (error: any) {
      let errorMessage = error.message;
      if (errorMessage.startsWith('Firebase: ')) {
        errorMessage = errorMessage.replace('Firebase: ', '').split(' (auth/')[0];
      }
      return { success: false, error: errorMessage, code: error.code };
    }
  }

  async function signOutUser() {
    try {
      await signOut(auth);
      return true;
    } catch (error) {
      console.error("Sign out error:", error);
      return false;
    }
  }

  async function resetPassword(email: string) {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;

      setCurrentUser(user);
      if (user) {
        try {
          const docRef = doc(db, "deliveryPartners", user.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setUserData(docSnap.data());
          } else {
            // Not a partner, sign them out
            await signOut(auth);
            setCurrentUser(null);
            setUserData(null);
          }
        } catch (err) {
          console.error("Error getting user data", err);
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const value = {
    currentUser,
    userData,
    login,
    signup,
    signOutUser,
    resetPassword,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
