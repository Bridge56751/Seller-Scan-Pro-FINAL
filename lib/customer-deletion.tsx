import React, { createContext, useContext, useEffect, useState } from "react";
import { View, Text, Pressable, ActivityIndicator, Linking, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { deviceRequest, clearRegisteredIdentity } from "./device-client";
import { disconnectForDeletion, allowBillingAfterDeletion } from "./revenuecat";
import { photoScanHistory } from "./photo-scan-history";
import Colors from "@/constants/colors";
import { queryClient } from "./query-client";

const KEY = "seller-scan:deletion-request:v1";
const Context = createContext<(() => Promise<void>) | null>(null);
export function useDeleteUserInformation() {
  const action = useContext(Context);
  if (!action) throw new Error("Deletion provider missing");
  return action;
}

// Lives outside auth/scanning: entering deletion unmounts camera, purchase, and
// history providers and keeps them unmounted on subsequent launches.
export function CustomerDeletionProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [requested, setRequested] = useState(false);
  const [status, setStatus] = useState<"pending" | "complete">("pending");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const working = React.useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(value => { setRequested(!!value); setReady(true); })
      .catch(()=>setError("Could not read device storage. Please reopen the app."));
  }, []);
  async function begin() {
    await AsyncStorage.setItem(KEY,"requested");
    setStatus("pending");
    setRequested(true);
  }
  async function finishResume() {
    await deviceRequest("resume-after-deletion");
    await AsyncStorage.removeItem(KEY);
    clearRegisteredIdentity();
    allowBillingAfterDeletion();
    setRequested(false);
  }
  async function check() {
    if (working.current) return;
    working.current=true;
    setBusy(true);
    try {
      if (await AsyncStorage.getItem(KEY)==="resuming") {
        await finishResume();
        return;
      }
      await disconnectForDeletion();
      // History operations are serialized so an already-started save cannot
      // restore history after clearing. Credentials remain only to prove ownership.
      await photoScanHistory.clear();
      queryClient.clear();
      await AsyncStorage.multiRemove(["scan_history","seller-scan:pending-purchase:v1",
        "seller-scan:photo-sharing-consent:v1","seller-scan:barcode-review:v1","seller-scan:unfinished-barcode:v1"]);
      const result = await deviceRequest<{status:"pending"|"complete"}>("delete-information");
      setStatus(result.status);
      setError(null);
      return result.status;
    } catch (e) { setError(e instanceof Error ? e.message : "Deletion could not be requested. Please retry."); }
    finally { working.current=false; setBusy(false); }
  }
  async function resume() {
    if (working.current) return;
    working.current=true; setBusy(true);
    try {
      // Persist intent before server state changes, so a lost response is recoverable.
      await AsyncStorage.setItem(KEY,"resuming");
      await finishResume();
    } catch(e) {setError(e instanceof Error ? e.message : "Could not start a new customer record.");}
    finally {working.current=false; setBusy(false);}
  }
  useEffect(() => {
    if (!requested) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      const result=await check();
      if (active && result!=="complete") timer=setTimeout(run,60000);
    };
    void run();
    return () => { active=false; clearTimeout(timer); };
  }, [requested]);
  if (!ready || requested) return <View style={styles.page}>
    <Text style={styles.title}>{!ready ? "Loading…" : status==="complete" ? "User information deleted" : "Deleting user information"}</Text>
    <Text style={styles.body}>{!ready ? "" : status==="complete"
      ? "Your customer record and RevenueCat profile have been deleted, and local scan history has been cleared. A hashed device credential and free-trial usage count remain solely to prevent trial resets and authenticate this deletion."
      : "Your local scan history is being cleared. Once the server accepts your request, scanning and purchases are disabled for this identity. Server deletion normally completes within 10 minutes; provider outages may delay it. You may close the app and check here later."}</Text>
    {requested && <Text style={styles.body}>Deleting information does not cancel Apple subscription billing. Manage your subscription separately. Apple and providers may retain transaction or processing records under their policies.</Text>}
    {error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {busy ? <ActivityIndicator color={Colors.light.accent}/> : requested && status!=="complete" &&
      <Pressable accessibilityRole="button" onPress={()=>void check()} style={styles.button}><Text style={styles.link}>Retry / check deletion</Text></Pressable>}
    {requested && <Pressable accessibilityRole="link" style={styles.button} onPress={()=>void Linking.openURL("https://apps.apple.com/account/subscriptions")}><Text style={styles.link}>Manage Apple subscription</Text></Pressable>}
    {requested && <Pressable accessibilityRole="link" style={styles.button} onPress={()=>void Linking.openURL("mailto:sellerscanpro@gmail.com")}><Text style={styles.link}>Contact support</Text></Pressable>}
    {requested && status==="complete" && <Pressable accessibilityRole="button" disabled={busy} style={styles.button} onPress={()=>void resume()}><Text style={styles.link}>Use the app again</Text><Text style={styles.body}>Creates a new customer record. Used free scans are not reset. Restore Purchases to reconnect an existing subscription.</Text></Pressable>}
  </View>;
  return <Context.Provider value={begin}>{children}</Context.Provider>;
}
const styles=StyleSheet.create({
  page:{flex:1,justifyContent:"center",padding:28,gap:20,backgroundColor:Colors.light.background},
  title:{fontSize:26,fontWeight:"700",color:Colors.light.text},
  body:{fontSize:15,lineHeight:23,color:Colors.light.textSecondary},
  error:{color:Colors.light.danger},button:{paddingVertical:12},
  link:{color:Colors.light.accent,fontSize:16,fontWeight:"600"},
});
