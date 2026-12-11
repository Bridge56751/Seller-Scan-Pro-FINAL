import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDeviceId } from "./device-id";
import { registerDevice, getVerifiedStatus, type DeviceStatus } from "./device-client";
import { configureRevenueCat, restorePurchases as rcRestorePurchases, purchaseSubscription as rcPurchaseSubscription } from "./revenuecat";
import { confirmPurchaseAccess, hasVerifiedScanAccess } from "@/shared/billing-confirmation";

type DeviceState = DeviceStatus & {deviceId:string};
const PENDING_PURCHASE_KEY = "seller-scan:pending-purchase:v1";
interface AuthContextValue {
  device: DeviceState|null;
  customerId: string|null;
  isLoading:boolean; isReady:boolean; isPaid:boolean; hasTestScanAccess:boolean;
  scanCount:number; freeScansLeft:number; freePhotoScansLeft:number; freeBarcodeScansLeft:number;
  rcReady:boolean; verificationError:string|null;
  /** Resolves with the latest verified status, or null if it could not be checked. */
  refreshDevice:()=>Promise<DeviceStatus|null>;
  purchasePending:boolean;
  verifyPurchase:()=>Promise<{success:boolean;error?:string}>;
  purchaseSubscription:(expectedProductId?:string)=>Promise<{success:boolean;error?:string}>;
  restorePurchases:()=>Promise<{success:boolean;isPro:boolean;error?:string}>;
}
const AuthContext=createContext<AuthContextValue|null>(null);
export function AuthProvider({children}:{children:ReactNode}) {
  const [device,setDevice]=useState<DeviceState|null>(null);
  const [customerId,setCustomerId]=useState<string|null>(null);
  const [isLoading,setIsLoading]=useState(true);
  const [rcReady,setRcReady]=useState(false);
  const [verificationError,setVerificationError]=useState<string|null>(null);
  const [purchasePending,setPurchasePending]=useState(false);
  const statusVersion=useRef(0);
  const confirmation=useRef<Promise<{success:boolean;error?:string}>|null>(null);
  const refreshDevice=useCallback(async():Promise<DeviceStatus|null>=>{
    if (confirmation.current) return null;
    const version=++statusVersion.current;
    try {
      const identity=await registerDevice();
      setCustomerId(identity.customerId);
      const pendingPurchase = await AsyncStorage.getItem(PENDING_PURCHASE_KEY);
      if (pendingPurchase === identity.customerId) setPurchasePending(true);
      // SDK setup is independent of device status; don't hold the app's loading
      // screen open while the purchase SDK contacts its service.
      void configureRevenueCat().then(setRcReady).catch(() => setRcReady(false));
      const data=await getVerifiedStatus(pendingPurchase === identity.customerId);
      const deviceId=await getDeviceId();
      if (version!==statusVersion.current) return null;
      setDevice({...data,deviceId});
      if (hasVerifiedScanAccess(data)) {
        await AsyncStorage.removeItem(PENDING_PURCHASE_KEY);
        setPurchasePending(false);
      }
      setVerificationError(null);
      return data;
    } catch(error) {
      if (version!==statusVersion.current) return null;
      // Unknown/unverified is not paid. Do not retain a stale paid flag on failure.
      setDevice(null);
      setVerificationError(error instanceof Error ? error.message : "Could not verify this device.");
      return null;
    } finally {if(version===statusVersion.current)setIsLoading(false);}
  },[]);
  useEffect(()=>{
    void refreshDevice();
    const listener=AppState.addEventListener("change",state=>{if(state==="active")void refreshDevice();});
    const timer=setInterval(()=>{if(AppState.currentState==="active")void refreshDevice();},300000);
    return ()=>{listener.remove();clearInterval(timer);};
  },[refreshDevice]);
  const verifyPurchase=useCallback(()=>{
    if (confirmation.current) return confirmation.current;
    const version=++statusVersion.current;
    const task=(async()=>{
      try {
        const verified=await confirmPurchaseAccess(()=>getVerifiedStatus(true));
        const deviceId=await getDeviceId();
        if(version===statusVersion.current) {
          setDevice({...verified,deviceId});
          setVerificationError(null);
        }
        const success=hasVerifiedScanAccess(verified);
        if(success) {
          await AsyncStorage.removeItem(PENDING_PURCHASE_KEY);
          setPurchasePending(false);
        }
        return success ? {success:true} : {success:false,error:"Your purchase is still being verified. Tap Check access to retry verification, or Restore purchases. You do not need to buy again."};
      } catch {
        const error="Could not verify purchase access right now. Tap Check access to retry. You do not need to buy again.";
        if(version===statusVersion.current) {
          setDevice(null);
          setVerificationError(error);
        }
        return {success:false,error};
      } finally {
        if(version===statusVersion.current)setIsLoading(false);
        confirmation.current=null;
      }
    })();
    confirmation.current=task;
    return task;
  },[]);
  const purchaseSubscription=useCallback(async(expectedProductId?:string)=>{
    const identity=await registerDevice();
    if(purchasePending || await AsyncStorage.getItem(PENDING_PURCHASE_KEY) === identity.customerId)return verifyPurchase();
    // Persist before opening Apple's sheet so termination cannot lose the transaction.
    await AsyncStorage.setItem(PENDING_PURCHASE_KEY,identity.customerId);
    const purchased=await rcPurchaseSubscription(expectedProductId);
    if(!purchased.success) {
      if (!purchased.pending) {
        await AsyncStorage.removeItem(PENDING_PURCHASE_KEY);
        return purchased;
      }
      setPurchasePending(true);
      // Apple may already have charged (e.g. a delayed sandbox receipt); unlock if the server confirms it.
      const verified=await verifyPurchase();
      return verified.success ? verified : purchased;
    }
    setPurchasePending(true);
    return verifyPurchase();
  },[purchasePending,verifyPurchase]);
  const restorePurchases=useCallback(async()=>{
    const restored=await rcRestorePurchases();
    if(!restored.success)return {...restored,isPro:false};
    if(restored.isPro)setPurchasePending(true);
    const result=await verifyPurchase();
    return {...result,isPro:result.success};
  },[verifyPurchase]);
  return <AuthContext.Provider value={{device,customerId,isLoading,isReady:!!device,isPaid:device?.isPaid===true,
    hasTestScanAccess:device?.hasTestScanAccess===true,
    scanCount:device?.scanCount??0,freeScansLeft:device?.freeScansLeft??0,
    freePhotoScansLeft:device?.freePhotoScansLeft??0,freeBarcodeScansLeft:device?.freeBarcodeScansLeft??0,
    rcReady,verificationError,refreshDevice,purchasePending,verifyPurchase,purchaseSubscription,restorePurchases}}>{children}</AuthContext.Provider>;
}
/** Signed-in status is known, no subscription or tester access, and all free scans are used. */
export function useOutOfFreeScans(){
  const {isReady,isPaid,hasTestScanAccess,freeScansLeft,purchasePending}=useAuth();
  return isReady && !isPaid && !hasTestScanAccess && !purchasePending && freeScansLeft===0;
}
export function useAuth(){
  const context=useContext(AuthContext);
  if(!context)throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
