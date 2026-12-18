import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signInAnonymously,
  linkWithPopup,
  signOut,
  User
} from 'firebase/auth';
import {
  initializeFirestore,
  doc,
  getDocFromServer
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true
  },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('public_profile');
facebookProvider.addScope('email');

export async function signInOrLinkWithGoogle(): Promise<User> {
  if (auth.currentUser?.isAnonymous) {
    try {
      const linked = await linkWithPopup(auth.currentUser, googleProvider);
      return linked.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
        const result = await signInWithPopup(auth, googleProvider);
        return result.user;
      }
      throw err;
    }
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInOrLinkWithFacebook(): Promise<User> {
  if (auth.currentUser?.isAnonymous) {
    try {
      const linked = await linkWithPopup(auth.currentUser, facebookProvider);
      return linked.user;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/credential-already-in-use' || code === 'auth/email-already-in-use') {
        const result = await signInWithPopup(auth, facebookProvider);
        return result.user;
      }
      throw err;
    }
  }
  const result = await signInWithPopup(auth, facebookProvider);
  return result.user;
}

export async function signInAsGuestSession(): Promise<{ mode: 'firebase_anonymous' | 'local_guest'; user: User | null }> {
  try {
    const res = await signInAnonymously(auth);
    return { mode: 'firebase_anonymous', user: res.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code || '';
    if (
      code === 'auth/operation-not-allowed' ||
      code === 'auth/admin-restricted-operation'
    ) {
      // Allow seamless local Guest access even if Anonymous provider isn't enabled in Firebase Console yet
      return { mode: 'local_guest', user: null };
    }
    return { mode: 'local_guest', user: null };
  }
}

export async function signOutFirebaseUser(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth);
  }
}
