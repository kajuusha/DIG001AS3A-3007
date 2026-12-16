import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyASZcnqY8luMEtk3Ul2VNGpUIGwpZZb3d8",
  authDomain: "ostoslista-c12e8.firebaseapp.com",
  projectId: "ostoslista-c12e8",
  storageBucket: "ostoslista-c12e8.firebasestorage.app",
  messagingSenderId: "56061445362",
  appId: "1:56061445362:web:1a4cb26d9d9dbbe3b0fc6b"
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)