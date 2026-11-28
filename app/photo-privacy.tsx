import { useEffect, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { hasPhotoConsent, revokePhotoConsent } from "@/lib/photo-consent";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { PHOTO_DISCLOSURE } from "@/shared/shopping";
import { shoppingStyles as styles } from "@/components/shopping/styles";
import Colors from "@/constants/colors";

function PhotoSharingControl() {
  const [sharing, setSharing] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    hasPhotoConsent().then(setSharing).catch(() => setError("Your photo sharing choice could not be read."));
  }, []);
  async function stopSharing() {
    try {
      await revokePhotoConsent();
      setSharing(false);
      setError(null);
    } catch {
      setError("Photo sharing could not be turned off. Please try again.");
    }
  }
  const confirm = () => Alert.alert("Stop sharing photos?",
    "Future photo scans won't be uploaded unless you allow processing again. Barcode scans are not affected.",
    [{ text: "Cancel", style: "cancel" }, { text: "Stop sharing", style: "destructive", onPress: () => void stopSharing() }]);
  return <View style={{ gap: 8, padding: 16, borderRadius: 12, backgroundColor: Colors.light.surface }}>
    <Text style={[styles.text, { fontWeight: "600" }]}>Photo processing</Text>
    <Text style={styles.text}>{sharing === null ? "Checking…" : sharing
      ? "On. Your photo scans are sent for product identification."
      : "Off. You'll be asked before any photo is uploaded."}</Text>
    {sharing && <Pressable accessibilityRole="button" testID="stop-photo-sharing" onPress={confirm}>
      <Text style={[styles.link, { color: Colors.light.danger }]}>Stop sharing photos</Text>
    </Pressable>}
    {error && <Text accessibilityRole="alert" style={[styles.text, { color: Colors.light.danger }]}>{error}</Text>}
  </View>;
}

export default function PhotoPrivacy() {
  return <SafeAreaView style={{ flex: 1, backgroundColor: Colors.light.background }}>
    <ScrollView contentContainerStyle={{ padding: 28, gap: 20 }}>
      <Text style={styles.title}>Photo & Shopping Privacy</Text>
      <Text style={styles.text}>{PHOTO_DISCLOSURE}</Text>
      <PhotoSharingControl />
      <Text style={styles.text}>This app automatically assigns this device a customer ID without asking for your name, email, or password. A device credential is stored on your phone; Supabase stores its hash and the customer mapping. RevenueCat receives the customer ID to manage purchases, and our server checks RevenueCat before marking paid access as verified. Test purchases use a separate customer ID and do not unlock real paid access.</Text>
      <Text style={styles.text}>Barcode numbers are read on your device and sent through our server to Barcode Lookup to identify products. Barcode camera frames are not uploaded. Product identities may be cached on our server for up to 24 hours to reduce repeat lookups; prices are not cached with them. Barcode lookups are subject to provider availability and request limits.</Text>
      <Text style={styles.text}>Product details and your selected country are sent to SearchApi and Google Shopping when you compare prices. No GPS location is requested. Your latest 50 photo and barcode scans, including barcode numbers and result snapshots, are saved on this device and can be deleted in History. Opening a listing sends you to a third-party site with its own privacy policy.</Text>
      <Text style={styles.text}>Provider retention is outside this app’s control. Our app does not log your photo, temporary image link, or search results. Infrastructure access logs may contain request URLs. This disclosure supplements the app’s general privacy policy.</Text>
      <Text style={styles.text}>Settings → Delete user information clears local history and requests deletion of your server customer record and RevenueCat profile. Server deletion normally completes within 10 minutes, but retries during provider outages can take longer. Temporary uploaded photos use short-lived links and automatic cleanup. Apple subscription billing is not cancelled by deletion; use Manage Apple subscription to cancel it.</Text>
      <Text style={styles.text}>To prevent deletion from resetting the five-scan trial, we retain only hashed device credentials, the number of free scans used, and deletion timestamps while the free-trial program operates. These records cannot authorize scanning and are not used for marketing. Using the app again creates a new customer record with the previously used free scans carried forward. Apple and external providers may retain records under their own policies. Contact support with privacy or retention questions.</Text>
      {[["Barcode Lookup service information", "https://www.barcodelookup.com/api"], ["SearchApi privacy policy", "https://www.searchapi.io/legal/privacy"], ["Google privacy policy", "https://policies.google.com/privacy"], ["General privacy policy", "https://sellerscanpro.com/privacy.html"]].map(([label, url]) =>
        <Pressable key={url} accessibilityRole="link" onPress={() => Linking.openURL(url)}><Text style={styles.link}>{label}</Text></Pressable>)}
      <Pressable accessibilityRole="button" style={styles.button} onPress={() => router.back()}><Text style={styles.buttonText}>Back</Text></Pressable>
    </ScrollView>
  </SafeAreaView>;
}
