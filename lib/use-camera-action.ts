import { useRef } from "react";
import { Alert, Linking, Platform } from "react-native";
import { router } from "expo-router";
import { useScanSession } from "./scan-session";
import { useOutOfFreeScans } from "./auth-context";

/**
 * Results always sit on top of History, so leaving a scan (Back button or swipe)
 * lands on History instead of whichever tab started it.
 */
export function openScanResults() {
  router.navigate("/history");
  router.push("/scan-results");
}

/** A tab action, not a destination: cancellation leaves navigation untouched. */
export function useCameraAction() {
  const { capture, busy } = useScanSession();
  const opening = useRef(false);
  const outOfFreeScans = useOutOfFreeScans();
  return async () => {
    if (opening.current) return;
    if (Platform.OS === "web") {
      window.alert("Open the iPhone or Android app to use the native camera.");
      return;
    }
    if (busy) {
      openScanResults();
      return;
    }
    // Don't let someone take a photo only to be told afterwards that they need Pro.
    if (outOfFreeScans) {
      router.push("/paywall");
      return;
    }
    opening.current = true;
    try {
      const accepted = await capture((message, needsSettings) => {
        Alert.alert("Camera access", message, needsSettings ? [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => {
            void Linking.openSettings().catch(() => Alert.alert("Camera settings", "Open your phone’s Settings to allow camera access."));
          } },
        ] : [{ text: "OK" }]);
      });
      if (accepted) openScanResults();
    } finally { opening.current = false; }
  };
}
