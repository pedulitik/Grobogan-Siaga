import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// In a real app, you would load these from environment variables.
// The setup tool generated firebase-applet-config.json. We can inject the values here.
// But Next.js needs NEXT_PUBLIC_ prefixes to expose to client. 
// Since we don't have NEXT_PUBLIC vars set by the platform for firebase automatically,
// we will fetch the config from the generated json file or just require the user to configure.
// Actually, the firebase setup script injected firebase-applet-config.json, which we can import directly or fetch.
// It's safe to import a json file in Next.js client side if it's in the repo and doesn't contain sensitive server secrets. The API key in Firebase is public.

import firebaseConfig from '../firebase-applet-config.json';

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
