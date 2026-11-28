import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Platform } from "react-native";
import { createPhotoConsent } from "@/shared/photo-consent";

const key = "seller-scan:photo-sharing-consent:v1";
export const ensurePhotoConsent = createPhotoConsent({
  read: () => AsyncStorage.getItem(key),
  write: () => AsyncStorage.setItem(key, "accepted"),
  ask: () => {
    if (Platform.OS === "web") return Promise.resolve(false);
    return new Promise<boolean>(resolve => {
      Alert.alert(
        "Allow photo processing?",
        "To identify products and find shopping matches, Seller Scan temporarily stores your scan photos in Supabase and sends them to SearchAPI and Google Lens for processing.\n\nOnly share product photos—avoid faces, documents, and personal information. This choice applies to this and future photo scans. If you decline, this photo will not be uploaded.",
        [
          { text: "Don’t share", style: "cancel", onPress: () => resolve(false) },
          { text: "Allow processing", onPress: () => resolve(true) },
        ],
        { cancelable: true, onDismiss: () => resolve(false) },
      );
    });
  },
});

export async function hasPhotoConsent() {
  return await AsyncStorage.getItem(key) === "accepted";
}
// Withdrawing consent means the next photo scan asks again before anything is uploaded.
export async function revokePhotoConsent() {
  await AsyncStorage.removeItem(key);
}
