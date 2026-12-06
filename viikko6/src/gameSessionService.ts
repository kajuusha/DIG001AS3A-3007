

import {
  collection,
  addDoc,
  doc,
  runTransaction,
  onSnapshot
} from "firebase/firestore";

import { db } from "./firestoreService";
import type { Session } from "./types/Session";
import type { Player } from "./types/Player";

// Luo uuden pelisession

export async function createSession(
  userId: string
): Promise<Session> {
  const sessionData = {
    sessionName: "Hintavisa",
    createdBy: userId,
    status: "waiting" as const,
    players: [] as Player[],
    currentRound: 0,
    maxRounds: 3,
    currentProduct: null,
    correctPrice: null,
    winnerCodename: null
  };

  const docRef = await addDoc(
    collection(db, "sessions"),
    sessionData
  );

  return {
    id: docRef.id,
    ...sessionData
  };
}


// Liittää pelaajan pelisessioon
export async function joinSession(
  sessionId: string,
  player: Player
): Promise<void> {
  const sessionRef = doc(db, "sessions", sessionId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);

    if (!snapshot.exists()) {
      throw new Error("Pelisessiota ei löytynyt");
    }

    const session = snapshot.data() as Session;

    if (session.status !== "waiting") {
      throw new Error("Peli on jo alkanut");
    }

    // Tarkistetaan, onko pelaaja jo mukana
    if (session.players.some((p) => p.uid === player.uid)) {
      return;
    }

    // Pelissä voi olla enintään 4 pelaajaa
    if (session.players.length >= 4) {
      throw new Error("Peli on täynnä");
    }

    // Lisätään uusi pelaaja
    transaction.update(sessionRef, {
      players: [...session.players, player]
    });
  });
}


export function subscribeToSession(
  sessionId: string,
  onUpdate: (session: Session | null) => void
) {
  const sessionRef = doc(db, "sessions", sessionId);

  return onSnapshot(sessionRef, (snapshot) => {
    if (snapshot.exists()) {
      const session = {
        id: snapshot.id,
        ...snapshot.data()
      } as Session;

      onUpdate(session);
    } else {
      onUpdate(null);
    }
  });
}

