import { FirebaseError, getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  UploadMetadata,
  UploadResult,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { EverpagesStore } from '../types/scrapbook';
import { validateImportedStore } from './storage';

// Firebase project configuration for Everpages Cloud Storage & Google Sign-In
export const firebaseConfig = {
  apiKey:
    (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim() ||
    'YOUR_API_KEY_FROM_CONSOLE',
  authDomain: 'everpages-88119.firebaseapp.com',
  projectId: 'everpages-88119',
  storageBucket: 'everpages-88119.firebasestorage.app',
  messagingSenderId: '1069070875007',
  appId:
    (import.meta.env.VITE_FIREBASE_APP_ID as string | undefined)?.trim() ||
    'YOUR_APP_ID_FROM_CONSOLE',
};

export interface CloudUploadSummary {
  fullPath: string;
  name: string;
  size: number;
  contentType?: string;
  downloadUrl: string;
  uploadResult: UploadResult;
}

let cachedServices: {
  app: ReturnType<typeof initializeApp>;
  auth: ReturnType<typeof getAuth>;
  storage: ReturnType<typeof getStorage>;
} | null = null;

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isFirebaseConfigured(): boolean {
  const apiKey = firebaseConfig.apiKey.trim();
  const appId = firebaseConfig.appId.trim();
  return (
    apiKey.length > 0 &&
    appId.length > 0 &&
    !apiKey.includes('YOUR_API_KEY') &&
    !appId.includes('YOUR_APP_ID')
  );
}

function getFirebaseServices() {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Firebase credentials are still placeholders. Replace apiKey and appId (or set VITE_FIREBASE_API_KEY and VITE_FIREBASE_APP_ID) to enable Google Sign-In and Cloud Storage.'
    );
  }
  if (!cachedServices) {
    const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    cachedServices = {
      app,
      auth: getAuth(app),
      storage: getStorage(app),
    };
  }
  return cachedServices;
}

function formatFirebaseError(err: unknown, fallbackMessage: string): Error {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case 'auth/popup-blocked':
        return new Error(
          'Google Sign-In popup was blocked by your browser. Allow popups for this site and try again.'
        );
      case 'auth/popup-closed-by-user':
        return new Error('Google Sign-In was closed before completing.');
      case 'auth/cancelled-popup-request':
        return new Error('Another Google Sign-In popup is already open.');
      case 'auth/operation-not-allowed':
        return new Error(
          'Google Sign-In is not enabled yet in Firebase Console > Authentication > Sign-in method.'
        );
      case 'auth/network-request-failed':
        return new Error('Network error while contacting Firebase. Check your connection and try again.');
      case 'auth/unauthorized-domain':
        return new Error(
          `This domain (${window.location.hostname}) is not yet listed under Firebase Console > Authentication > Settings > Authorized domains.`
        );
      case 'auth/api-key-not-valid':
      case 'auth/invalid-api-key':
        return new Error(
          'Firebase API key is missing or invalid. Set your real apiKey and appId from the Firebase Console.'
        );
      case 'storage/unauthenticated':
        return new Error('Your session expired. Please sign in with Google again.');
      case 'storage/unauthorized':
        return new Error(
          'Permission denied by Cloud Storage rules. Make sure you are signed in with Google and your Firebase Storage rules allow owner-only access under users/{uid}/.'
        );
      case 'storage/object-not-found':
        return new Error('No cloud file or backup was found at that storage path yet.');
      case 'storage/quota-exceeded':
        return new Error('Firebase Cloud Storage quota exceeded for this project.');
      case 'storage/retry-limit-exceeded':
        return new Error('Cloud Storage request timed out. Please check your internet connection and retry.');
      case 'storage/canceled':
        return new Error('Cloud upload was canceled.');
      default:
        return new Error(`${fallbackMessage} (${err.code})`);
    }
  }
  if (err instanceof Error) return err;
  return new Error(fallbackMessage);
}

function assertCloudReady(): { user: User; storage: ReturnType<typeof getStorage> } {
  const { auth, storage } = getFirebaseServices();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google first so your files stay private.');
  }
  return { user, storage };
}

function scopePrivateFilePath(uid: string, filePath: string): string {
  const segments = filePath
    .replace(/\\/g, '/')
    .split('/')
    .map((seg) => seg.trim())
    .filter((seg) => seg.length > 0 && seg !== '.' && seg !== '..');

  const cleaned = segments.join('/');
  const userPrefix = `users/${uid}/`;

  if (!cleaned || cleaned === `users/${uid}`) {
    throw new Error('A valid storage filePath is required.');
  }

  const scoped = cleaned.startsWith(userPrefix) ? cleaned : `${userPrefix}${cleaned}`;
  if (scoped.length <= userPrefix.length) {
    throw new Error('A valid storage filePath is required.');
  }
  return scoped;
}

/**
 * Signs the user in with Google using a popup (works reliably inside iframes and desktop browsers).
 */
export async function signInWithGoogle(): Promise<User> {
  const { auth } = getFirebaseServices();
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    return credential.user;
  } catch (err) {
    throw formatFirebaseError(err, 'Google Sign-In failed');
  }
}

/**
 * Signs out the active Google user.
 */
export async function signOutFromGoogle(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const { auth } = getFirebaseServices();
  try {
    await signOut(auth);
  } catch (err) {
    throw formatFirebaseError(err, 'Could not sign out of Google');
  }
}

/**
 * Subscribes to Firebase Authentication state changes.
 */
export function subscribeToAuthChanges(
  onChange: (user: User | null) => void
): () => void {
  if (!isFirebaseConfigured()) {
    onChange(null);
    return () => {};
  }
  const { auth } = getFirebaseServices();
  return onAuthStateChanged(auth, onChange);
}

export function getCurrentCloudUser(): User | null {
  if (!isFirebaseConfigured()) return null;
  return getFirebaseServices().auth.currentUser;
}

/**
 * Uploads a File/Blob to Cloud Storage at `filePath` (automatically scoped under `users/{uid}/` for privacy)
 * using modular `ref` and `uploadBytes` from `firebase/storage`.
 */
export async function uploadFileToCloud(
  file: Blob | Uint8Array | ArrayBuffer,
  filePath: string,
  metadata?: UploadMetadata
): Promise<CloudUploadSummary> {
  const { user, storage } = assertCloudReady();
  const scopedPath = scopePrivateFilePath(user.uid, filePath);

  try {
    const storageRef = ref(storage, scopedPath);
    const resolvedMetadata: UploadMetadata | undefined =
      metadata ??
      (file instanceof File && file.type ? { contentType: file.type } : undefined);

    const uploadResult = await uploadBytes(storageRef, file, resolvedMetadata);
    const downloadUrl = await getDownloadURL(uploadResult.ref);

    return {
      fullPath: uploadResult.ref.fullPath,
      name: uploadResult.ref.name,
      size: uploadResult.metadata.size,
      contentType: uploadResult.metadata.contentType,
      downloadUrl,
      uploadResult,
    };
  } catch (err) {
    throw formatFirebaseError(err, 'Failed to upload file to Cloud Storage');
  }
}

/**
 * Retrieves the secure download URL for a stored file in Cloud Storage using `getDownloadURL`
 * so the file can be accessed across devices by the signed-in owner.
 */
export async function getFileDownloadUrl(filePath: string): Promise<string> {
  const { user, storage } = assertCloudReady();
  const scopedPath = scopePrivateFilePath(user.uid, filePath);

  try {
    const storageRef = ref(storage, scopedPath);
    return await getDownloadURL(storageRef);
  } catch (err) {
    throw formatFirebaseError(err, 'Failed to get file download URL');
  }
}

const WORKSPACE_BACKUP_PATH = 'backups/everpages-workspace.json';

/**
 * Uploads the user's complete Everpages workspace JSON to their private Cloud Storage folder.
 */
export async function backupEverpagesStoreToCloud(
  store: EverpagesStore
): Promise<{ filePath: string; downloadUrl: string; savedAt: string }> {
  const savedAt = new Date().toISOString();
  const payload = JSON.stringify({ ...store, lastSavedAt: savedAt }, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const uploaded = await uploadFileToCloud(blob, WORKSPACE_BACKUP_PATH, {
    contentType: 'application/json',
  });
  return {
    filePath: uploaded.fullPath,
    downloadUrl: uploaded.downloadUrl,
    savedAt,
  };
}

/**
 * Downloads and validates the user's private Everpages workspace backup from Cloud Storage.
 */
export async function restoreEverpagesStoreFromCloud(): Promise<{
  store: EverpagesStore;
  downloadUrl: string;
}> {
  const downloadUrl = await getFileDownloadUrl(WORKSPACE_BACKUP_PATH);
  try {
    const response = await fetch(downloadUrl);
    if (!response.ok) {
      throw new Error(`Could not download backup file (HTTP ${response.status}).`);
    }
    const parsed: unknown = await response.json();
    const validated = validateImportedStore(parsed);
    if (!validated) {
      throw new Error('Cloud backup file is not a valid Everpages workspace JSON.');
    }
    return { store: validated, downloadUrl };
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(
        'Could not fetch your Cloud Storage backup. Check your network connection and Firebase Storage CORS configuration.'
      );
    }
    throw formatFirebaseError(err, 'Failed to restore workspace from Cloud Storage');
  }
}

/**
 * Uploads an individual photo or attachment to the user's private Cloud Storage folder.
 */
export async function uploadPrivateFileToCloud(
  file: File
): Promise<CloudUploadSummary> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'upload';
  const targetPath = `files/${Date.now()}-${safeName}`;
  return uploadFileToCloud(file, targetPath, {
    contentType: file.type || 'application/octet-stream',
  });
}

export { getFirebaseServices };
