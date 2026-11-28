import { View, Text, StyleSheet, Pressable, ScrollView, Platform, Linking, Alert, ActivityIndicator } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useState } from "react";
import { useCallback } from "react";
import Colors from "@/constants/colors";
import { useAuth } from "@/lib/auth-context";
import { useDeleteUserInformation } from "@/lib/customer-deletion";
import Constants from "expo-constants";

const appVersion = Constants.expoConfig?.version ?? "1.0.0";
const buildNumber = Platform.OS === "ios" ? Constants.expoConfig?.ios?.buildNumber : undefined;

const PRIVACY_POLICY_URL = "https://sellerscanpro.com/privacy.html";
const TERMS_OF_SERVICE_URL = "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";

export default function SettingsScreen() {
  const deleteInformation = useDeleteUserInformation();
  const [deleting, setDeleting] = useState(false);
  const confirmDeletion = () => {
    const message = "Delete your customer information and local scan history? This cannot be undone. Your RevenueCat profile will also be deleted. A hashed device credential and free-trial usage count are retained only to prevent resetting the five free scans and authenticate deletion. This does NOT cancel your Apple subscription. Server deletion normally takes up to 10 minutes, or longer during provider outages.";
    const perform = async () => {
      setDeleting(true);
      try { await deleteInformation(); }
      catch { setDeleting(false); if (Platform.OS==="web") alert("Could not start deletion. Please retry."); else Alert.alert("Deletion unavailable","Could not start deletion. Please retry."); }
    };
    if (Platform.OS==="web") { if (confirm(message)) void perform(); }
    else Alert.alert("Delete user information?", message, [
      {text:"Cancel",style:"cancel"},
      {text:"Manage subscription",onPress:()=>void Linking.openURL("https://apps.apple.com/account/subscriptions")},
      {text:"Delete information",style:"destructive",onPress:()=>void perform()},
    ]);
  };
  const insets = useSafeAreaInsets();
  const { isPaid, hasTestScanAccess, isLoading, purchasePending, scanCount, freeScansLeft, restorePurchases, verificationError, refreshDevice } = useAuth();
  useFocusEffect(useCallback(() => { void refreshDevice(); },[refreshDevice]));
  const [restoring, setRestoring] = useState(false);
  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const handleOpenLink = (url: string) => {
    Linking.openURL(url);
  };

  const accountType = isPaid ? "Pro" : hasTestScanAccess ? "Tester" : "Free";
  const subscriptionUnconfirmed = isLoading || purchasePending || !!verificationError;
  const subscriptionTitle = isPaid ? "Manage subscription"
    : hasTestScanAccess ? "Test subscription active"
    : subscriptionUnconfirmed ? "Check subscription status"
    : "Upgrade to Seller Scan Pro";
  const openSubscription = () => {
    if (isPaid) {
      void Linking.openURL("https://apps.apple.com/account/subscriptions").catch(() =>
        Alert.alert("Could not open subscriptions", "Please open Settings on your iPhone, tap your Apple Account, then Subscriptions."),
      );
    } else if (hasTestScanAccess) {
      router.push("/billing-test");
    } else if (subscriptionUnconfirmed) {
      void refreshDevice();
    } else {
      router.push("/paywall");
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + webTopInset + 12 }]}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + webBottomInset + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Subscription</Text>
          <View style={styles.card}>
            <View style={styles.avatarRow}>
              <View style={styles.avatar}>
                <Feather name={isPaid ? "star" : "user"} size={22} color={Colors.light.accent} />
              </View>
              <View style={styles.avatarInfo}>
                <Text style={styles.userName}>Seller Scan {accountType}</Text>
                <Text style={styles.userEmail}>Photo and barcode price comparisons</Text>
              </View>
              <View style={[styles.badge, isPaid && styles.badgePro]}>
                <Text style={[styles.badgeText, isPaid && styles.badgeTextPro]}>{accountType}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={{ padding: 16, gap: 8 }}>
              {verificationError && <Text accessibilityRole="alert" style={{ color: Colors.light.danger }}>{verificationError}</Text>}
              <Pressable accessibilityRole="button" onPress={() => void refreshDevice()}>
                <Text style={{ color: Colors.light.accent }}>Refresh purchase status</Text>
              </Pressable>
            </View>
            <View style={styles.divider} />

            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Free scans · photo or barcode</Text>
              <Text style={styles.statValue}>{isLoading ? "Checking…" : verificationError ? "Unavailable" : `${freeScansLeft} of 5 left`}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Total scans</Text>
              <Text style={styles.statValue}>{scanCount}</Text>
            </View>
          </View>
        </View>

          <View style={styles.section}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={subscriptionTitle}
              disabled={isLoading}
              style={({ pressed }) => [styles.upgradeCard, pressed && { opacity: 0.9 }]}
              onPress={openSubscription}
            >
              <View style={styles.upgradeLeft}>
                <Feather name={isPaid || hasTestScanAccess ? "settings" : "zap"} size={20} color="#FFFFFF" />
                <View style={styles.upgradeTextContainer}>
                  <Text style={styles.upgradeTitle}>{subscriptionTitle}</Text>
                  <Text style={styles.upgradeSubtitle}>{isPaid ? "View or cancel your plan in the App Store" : hasTestScanAccess ? "Manage your test purchase" : subscriptionUnconfirmed ? "Confirming your purchase status" : "Get more photo and barcode scans"}</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={20} color="rgba(255,255,255,0.7)" />
            </Pressable>
          </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          <View style={styles.card}>
            <Pressable
              style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
              onPress={() => Linking.openURL("mailto:sellerscanpro@gmail.com")}
            >
              <View style={styles.menuLeft}>
                <Feather name="mail" size={18} color={Colors.light.textSecondary} />
                <Text style={styles.menuText}>Email Support</Text>
              </View>
              <Text style={styles.supportEmail}>sellerscanpro@gmail.com</Text>
            </Pressable>
            <View style={styles.menuDivider} />
            <Pressable
              style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
              onPress={() => Linking.openURL("https://sellerscanpro.com/support.html")}
            >
              <View style={styles.menuLeft}>
                <Feather name="globe" size={18} color={Colors.light.textSecondary} />
                <Text style={styles.menuText}>Support Page</Text>
              </View>
              <Feather name="external-link" size={16} color={Colors.light.textTertiary} />
            </Pressable>
            <View style={styles.menuDivider} />
            <Pressable
              style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
              onPress={() => Linking.openURL("https://sellerscanpro.com")}
            >
              <View style={styles.menuLeft}>
                <Feather name="globe" size={18} color={Colors.light.textSecondary} />
                <Text style={styles.menuText}>Website</Text>
              </View>
              <Feather name="external-link" size={16} color={Colors.light.textTertiary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal</Text>
          <View style={styles.card}>
            <Pressable style={styles.menuRow} onPress={() => router.push("/photo-privacy")}>
              <Text style={styles.menuText}>Photo & Shopping Privacy</Text>
              <Feather name="chevron-right" size={16} color={Colors.light.textTertiary} />
            </Pressable>
            <View style={styles.menuDivider} />
            <Pressable
              style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
              onPress={() => handleOpenLink(PRIVACY_POLICY_URL)}
            >
              <View style={styles.menuLeft}>
                <Feather name="shield" size={18} color={Colors.light.textSecondary} />
                <Text style={styles.menuText}>Privacy Policy</Text>
              </View>
              <Feather name="external-link" size={16} color={Colors.light.textTertiary} />
            </Pressable>
            <View style={styles.menuDivider} />
            <Pressable
              style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
              onPress={() => handleOpenLink(TERMS_OF_SERVICE_URL)}
            >
              <View style={styles.menuLeft}>
                <Feather name="file-text" size={18} color={Colors.light.textSecondary} />
                <Text style={styles.menuText}>Terms of Service</Text>
              </View>
              <Feather name="external-link" size={16} color={Colors.light.textTertiary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{isPaid ? "Manage Subscription" : "Purchases"}</Text>
          <View style={styles.card}>
            <Pressable
              style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
              onPress={async () => {
                if (restoring) return;
                setRestoring(true);
                try {
                  const result = await restorePurchases();
                  if (result.isPro) {
                    if (Platform.OS === "web") {
                      alert("Your Pro subscription has been restored!");
                    } else {
                      Alert.alert("Restored!", "Your Pro subscription has been restored.");
                    }
                  } else if (result.error) {
                    if (Platform.OS === "web") alert(result.error);
                    else Alert.alert("Restore unavailable",result.error);
                  } else {
                    if (Platform.OS === "web") {
                      alert("No active subscription found.");
                    } else {
                      Alert.alert(
                        "No Subscription Found",
                        "No active subscription was found for this device. If you believe this is an error, please contact sellerscanpro@gmail.com.",
                      );
                    }
                  }
                } finally {
                  setRestoring(false);
                }
              }}
              disabled={restoring}
            >
              <View style={styles.menuLeft}>
                {restoring ? (
                  <ActivityIndicator size={18} color={Colors.light.textSecondary} />
                ) : (
                  <Feather name="refresh-cw" size={18} color={Colors.light.textSecondary} />
                )}
                <Text style={styles.menuText}>{restoring ? "Restoring..." : "Restore Purchases"}</Text>
              </View>
              <Feather name="chevron-right" size={16} color={Colors.light.textTertiary} />
            </Pressable>
            {isPaid && (
              <>
                <View style={styles.menuDivider} />
                <Pressable
                  style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
                  onPress={() => {
                    if (Platform.OS === "ios") {
                      Linking.openURL("https://apps.apple.com/account/subscriptions");
                    } else {
                      Linking.openURL("https://play.google.com/store/account/subscriptions");
                    }
                  }}
                >
                  <View style={styles.menuLeft}>
                    <Feather name="settings" size={18} color={Colors.light.textSecondary} />
                    <Text style={styles.menuText}>Manage in App Store</Text>
                  </View>
                  <Feather name="external-link" size={16} color={Colors.light.textTertiary} />
                </Pressable>
              </>
            )}
          </View>
        </View>

        {__DEV__ && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Development</Text>
            <View style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Billing Test"
                accessibilityHint="Opens RevenueCat Test Store testing. No real charges."
                style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: Colors.light.background }]}
                onPress={() => router.push("/billing-test")}
              >
                <View style={styles.menuLeft}>
                  <Feather name="tool" size={18} color={Colors.light.textSecondary} />
                  <Text style={styles.menuText}>Billing Test</Text>
                </View>
                <Feather name="chevron-right" size={16} color={Colors.light.textTertiary} />
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your data</Text>
          <View style={styles.card}>
            <Pressable accessibilityRole="button" disabled={deleting} onPress={confirmDeletion} style={styles.menuRow}>
              <View style={styles.menuLeft}>
                <Feather name="trash-2" size={18} color={Colors.light.danger} />
                <Text style={[styles.menuText,{color:Colors.light.danger}]}>{deleting ? "Starting deletion…" : "Delete user information"}</Text>
              </View>
            </Pressable>
          </View>
        </View>
        <Text style={styles.versionText}>Seller Scan v{appVersion}{buildNumber ? ` (${buildNumber})` : ""}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    backgroundColor: Colors.light.accent,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "600" as const,
    color: Colors.light.textTertiary,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginLeft: 4,
  },
  card: {
    backgroundColor: Colors.light.surface,
    borderRadius: 12,
    overflow: "hidden",
  },
  avatarRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.light.accentDim,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  userEmail: {
    fontSize: 13,
    color: Colors.light.textTertiary,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: Colors.light.background,
  },
  badgePro: {
    backgroundColor: Colors.light.accentDim,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: Colors.light.textSecondary,
  },
  badgeTextPro: {
    color: Colors.light.accent,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginHorizontal: 16,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  statLabel: {
    fontSize: 14,
    color: Colors.light.textSecondary,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: Colors.light.text,
  },
  upgradeCard: {
    backgroundColor: Colors.light.accent,
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  upgradeLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  upgradeTextContainer: {
    flex: 1,
  },
  upgradeTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#FFFFFF",
  },
  upgradeSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  menuRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuText: {
    fontSize: 15,
    color: Colors.light.text,
  },
  supportEmail: {
    fontSize: 12,
    color: Colors.light.textTertiary,
  },
  menuDivider: {
    height: 1,
    backgroundColor: Colors.light.border,
    marginLeft: 46,
  },
  versionText: {
    fontSize: 12,
    color: Colors.light.textTertiary,
    textAlign: "center",
    marginTop: 8,
  },
});
