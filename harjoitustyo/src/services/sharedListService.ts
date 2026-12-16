import {
  doc,
  getDoc,
  setDoc
} from 'firebase/firestore'

import { db } from '../firebase'
import { OWNER_UID } from '../config'

const userRef = doc(db, 'users', OWNER_UID)

export async function getShared(): Promise<boolean> {
  const snapshot = await getDoc(userRef)

  return snapshot.data()?.shared === true
}

export async function publishList() {
  await setDoc(
    userRef,
    { shared: true },
    { merge: true }
  )
}

export async function unpublishList() {
  await setDoc(
    userRef,
    { shared: false },
    { merge: true }
  )
}