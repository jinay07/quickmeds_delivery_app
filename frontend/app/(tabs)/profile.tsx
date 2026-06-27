import { SafeAreaView } from 'react-native-safe-area-context';
import React from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    Platform,
    ScrollView,
    Alert
} from 'react-native';
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { doc, updateDoc } from "firebase/firestore";
import { deleteUser } from "firebase/auth";
import { db, auth } from '../../services/firebase';
import { useAuth } from "../../contexts/AuthContext";

const { width } = Dimensions.get("window");
// Scale factors based on screen size
const scale = width / 375; // Using iPhone 8 as base width
const normalize = (size: number) => Math.round(scale * size);

export default function ProfileMain() {
  const router = useRouter();
  const { currentUser, userData, signOutUser } = useAuth();
  
  const name = userData?.name || 'Partner';
  const mobile = userData?.mobile || 'No Mobile';

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Logout",
          onPress: async () => {
            const success = await signOutUser();
            if (success) {
              router.replace('/auth');
            }
          }
        }
      ]
    );
  };

  const handleDeleteProfile = () => {
    Alert.alert(
      "Delete Profile",
      "Are you absolutely sure you want to delete your profile? This action cannot be undone.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (currentUser) {
                const uid = currentUser.uid;
                
                // Anonymize user document instead of deleting it
                const userRef = doc(db, "deliveryPartners", uid);
                await updateDoc(userRef, {
                  isDeleted: true,
                  deletedAt: new Date().toISOString(),
                  name: "Deleted Partner",
                  email: null,
                  phone: null,
                  mobile: null,
                  approvalStatus: "deleted"
                });
                
                // Delete authentication profile
                if (auth.currentUser) {
                  await deleteUser(auth.currentUser);
                }
                
                // Sign out context
                await signOutUser();
                router.replace('/auth');
              }
            } catch (error) {
              console.error("Error deleting profile:", error);
              Alert.alert(
                "Error",
                "Could not delete profile. For security reasons, you may need to log out and log back in before deleting your account."
              );
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView 
      edges={['top', 'left', 'right']} 
      style={[styles.safeArea, Platform.OS === 'android' && { paddingTop: normalize(20) }]}
    >
      {/* Name Field Section */}
      <View style={[styles.header, Platform.OS === 'android' && styles.androidHeader]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", width: "100%" }}>
          <View>
            <Text style={styles.headerName}>{name}</Text>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ width: normalize(7), height: normalize(7), borderRadius: normalize(5), backgroundColor: "#2fd0a4", marginRight: normalize(8), marginTop: normalize(5) }}></View>
              <Text style={styles.headerMobile}>{mobile}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.navigate("/profile/EditProfile")}>
            <Text style={styles.headerEdit}>Edit</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Options List */}
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: 0 },
        ]}
      >
        <Option
          icon={<MaterialCommunityIcons name="wallet" size={normalize(27)} color="#2fd0a4" />}
          text="Partner Wallet"
          onPress={() => router.navigate("/profile/Wallet")}
        />
        <Option
          icon={<MaterialIcons name="two-wheeler" size={normalize(27)} color="#2fd0a4" />}
          text="Vehicle Information"
          onPress={() => router.navigate("/profile/VehicleInfo")}
        />
        <Option
          icon={<MaterialIcons name="star" size={normalize(28)} color="#2fd0a4" />}
          text="My Ratings"
          onPress={() => router.navigate("/profile/Ratings")}
        />
        <Option
          icon={<MaterialIcons name="notifications" size={normalize(29)} color="#2fd0a4" />}
          text="Notifications"
          onPress={() => router.navigate("/profile/Notifications")}
        />
        <Option
          icon={<MaterialIcons name="headset-mic" size={normalize(26)} color="#2fd0a4" />}
          text="Partner Support"
          onPress={() => router.navigate("/profile/Support")}
        />
        <Option
          icon={<FontAwesome name="file-text-o" size={normalize(24)} color="#2fd0a4" />}
          text="Legal & Terms"
          onPress={() => router.navigate("/profile/Legal")}
        />
        <Option
          icon={
            <View style={{ flexDirection: "row" }}>
              <MaterialIcons name="person" size={normalize(29)} color="#2fd0a4" />
              <MaterialIcons
                name="close"
                size={normalize(20)}
                color="#fc7f7b"
                style={{ position: "absolute", right: -4, bottom: -4 }}
              />
            </View>
          }
          text="Delete Profile"
          showArrow={false}
          onPress={handleDeleteProfile}
        />

        {/* Log Out Row */}
        <View style={styles.logoutRow}>
          <TouchableOpacity onPress={handleLogout}>
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <Text style={styles.versionText}>v 1.00.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Option({ icon, text, showArrow = true, onPress }: any) {
  return (
    <TouchableOpacity
      style={[styles.option, { paddingVertical: normalize(18) }]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      <View style={styles.optionContent}>
        <View style={styles.iconContainer}>{icon}</View>
        <Text style={styles.optionText}>{text}</Text>
      </View>
      {showArrow && (
        <MaterialIcons name="keyboard-arrow-right" size={normalize(24)} color="#646b70" />
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fff"
  },
  container: {
    backgroundColor: "#fff",
    flexGrow: 1
  },
  header: {
    flexDirection: "column",
    alignItems: "flex-start",
    paddingHorizontal: normalize(20),
    paddingVertical: normalize(15),
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    backgroundColor: "#fff"
  },
  androidHeader: {
    paddingTop: normalize(25),
    marginTop: normalize(10)
  },
  headerName: {
    fontSize: normalize(18),
    fontWeight: Platform.OS === 'android' ? '500' : '600',
    color: "#333"
  },
  headerMobile: {
    fontSize: normalize(16),
    color: "#333",
    fontWeight: Platform.OS === 'android' ? '400' : 'normal',
    marginTop: normalize(5)
  },
  headerEdit: {
    fontSize: normalize(16),
    color: "#646b70",
    fontWeight: Platform.OS === 'android' ? '400' : 'normal',
    marginTop: normalize(10),
    alignSelf: 'center'
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: normalize(15),
    paddingHorizontal: normalize(20),
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    backgroundColor: "#ffffff",
    minHeight: normalize(60)
  },
  optionContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  iconContainer: {
    width: normalize(32),
    alignItems: "center",
    justifyContent: "center"
  },
  optionText: {
    fontSize: normalize(16),
    color: "#646b70",
    fontWeight: Platform.OS === 'android' ? '400' : 'normal',
    marginLeft: normalize(12),
    flex: 1
  },
  logoutRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: normalize(20),
    paddingHorizontal: normalize(20),
    marginTop: 0,
    backgroundColor: "#FAFAFA"
  },
  logoutText: {
    color: "#b4b4b4",
    fontSize: normalize(16),
    fontWeight: Platform.OS === 'android' ? '500' : '600'
  },
  versionText: {
    color: "#b4b4b4",
    fontSize: normalize(12),
    fontWeight: Platform.OS === 'android' ? '500' : '600',
    flexShrink: 0,
    minWidth: normalize(60)
  }
});
