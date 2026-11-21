import AsyncStorage from "@react-native-async-storage/async-storage";
import { deviceRequest } from "./device-client";

const key = "seller-scan:unfinished-barcode:v1";
let queue = Promise.resolve();
function serialize(work:()=>Promise<void>) {
  const task = queue.then(work);
  queue = task.catch(()=>{});
  return task;
}
export function rememberBarcodePermit(permit:string) {
  return serialize(()=>AsyncStorage.setItem(key,permit));
}
export function clearBarcodePermit(permit:string) {
  return serialize(async()=>{
    if (await AsyncStorage.getItem(key) === permit) await AsyncStorage.removeItem(key);
  });
}
export function recoverBarcodePermit() {
  return serialize(async()=>{
    const permit = await AsyncStorage.getItem(key);
    if (!permit) return;
    await deviceRequest("abandon-scan",permit);
    await AsyncStorage.removeItem(key);
  });
}
