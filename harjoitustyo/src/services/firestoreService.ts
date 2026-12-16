import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  onSnapshot
} from 'firebase/firestore'

import { db } from '../firebase'
import type { Wish } from '../types/Wish'

export function subscribeToWishes(
  userId: string,
  callback: (wishes: Wish[]) => void,
  onError: (error: Error) => void
) {
  const wishesRef = collection(
    db, 'users', userId, 'wishes'
  )

  return onSnapshot(wishesRef, snapshot => {
    const wishes = snapshot.docs.map(document => ({
      ...document.data(),
      id: document.id
    } as Wish))

    callback(wishes)
  }, onError)
}

export function saveWish(
  userId: string,
  wish: Omit<Wish, 'id'>
) {
  const wishesRef = collection(
    db, 'users', userId, 'wishes'
  )

  return addDoc(wishesRef, wish)
}

export function removeWish(
  userId: string,
  wishId: string
) {
  const wishRef = doc(
    db, 'users', userId, 'wishes', wishId
  )

  return deleteDoc(wishRef)
}