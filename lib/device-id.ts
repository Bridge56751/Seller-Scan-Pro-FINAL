import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { randomUUID } from "expo-crypto";

const DEVICE_ID_KEY = "seller_scan_device_id";
const DEVICE_SECRET_KEY = "seller_scan_device_credential";
const BUNDLE_KEY = "seller_scan_device_identity_v2";
let pending: Promise<{deviceId:string;key:string}> | undefined;
const read = (key:string) => Platform.OS === "web" ? AsyncStorage.getItem(key) : SecureStore.getItemAsync(key);
const write = (key:string,value:string) => Platform.OS === "web" ? AsyncStorage.setItem(key,value) : SecureStore.setItemAsync(key,value);

export function getDeviceCredentials() {
  if (!pending) pending = (async () => {
    const bundled = await read(BUNDLE_KEY);
    if (bundled) {
      const value = JSON.parse(bundled);
      if (typeof value.deviceId !== "string" || !/^[a-f0-9]{64}$/.test(value.key))
        throw new Error("Stored identity is invalid.");
      return value as {deviceId:string;key:string};
    }
    let deviceId = await read(DEVICE_ID_KEY);
    let key = await read(DEVICE_SECRET_KEY);
    if (!!deviceId !== !!key) {
      // Never overwrite a registered credential or silently reset a free allowance.
      throw new Error("Device credentials are incomplete. Restore the device's secure storage or contact support to recover access.");
    }
    if (!deviceId || !key) {
      deviceId = `dev-${randomUUID()}`;
      key = randomUUID().replace(/-/g,"") + randomUUID().replace(/-/g,"");
    }
    // Atomic bundle is authoritative; intact legacy keys remain a recovery backup.
    await write(BUNDLE_KEY,JSON.stringify({deviceId,key}));
    return {deviceId,key};
  })().catch(error => {pending=undefined;throw new Error(error instanceof Error ? error.message : "Could not securely save this device’s identity. Please enable device storage and retry.");});
  return pending;
}
export async function getDeviceId() {
  return (await getDeviceCredentials()).deviceId;
}
