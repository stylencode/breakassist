import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { readServiceAccount } from "./service-account";

function init(): App {
  if (getApps().length) return getApp();
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-breakassist";
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`;
  if (process.env.NEXT_PUBLIC_USE_EMULATORS === "true") {
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";
    process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
    process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= "127.0.0.1:9199";
    return initializeApp({ projectId, storageBucket });
  }
  const sa = readServiceAccount();
  if (!sa.clientEmail || !sa.privateKey) {
    throw new Error("FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT) must be set (see .env.example).");
  }
  const pid = sa.projectId ?? projectId;
  return initializeApp({ credential: cert({ projectId: pid, clientEmail: sa.clientEmail, privateKey: sa.privateKey }), projectId: pid, storageBucket });
}

export const adminApp = () => init();
export const adminAuth = () => getAuth(init());
export const adminDb = () => getFirestore(init());
export const adminStorage = () => getStorage(init());
