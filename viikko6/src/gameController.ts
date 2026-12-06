

import {
  doc,
  getDoc,
  runTransaction
} from "firebase/firestore";

import { db } from "./firestoreService";
import type { Session } from "./types/Session";
import type { Product } from "./types/Product";
import { getRoundAnswerRef } from "./roundAnswerService";

// Haetaan satunnainen tuote
async function fetchRandomProduct(): Promise<Product> {
  const response = await fetch(
    "https://dummyjson.com/products"
  );

  if (!response.ok) {
    throw new Error("Tuotteiden haku epäonnistui");
  }

  const data = await response.json();
  const products: Product[] = data.products;

  return products[
    Math.floor(Math.random() * products.length)
  ];
}

// Aloitetaan peli
export async function startGameIfPossible(
  session: Session
): Promise<void> {
  if (session.status !== "waiting") {
    throw new Error("Peli ei ole odotustilassa");
  }

  if (session.players.length < 2) {
    throw new Error("Tarvitaan vähintään kaksi pelaajaa");
  }

  const product = await fetchRandomProduct();

  const sessionRef = doc(db, "sessions", session.id);
  const answerRef = getRoundAnswerRef(session.id, 1);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);

    if (!snapshot.exists()) {
      throw new Error("Peliä ei löytynyt");
    }

    const currentSession = snapshot.data() as Session;

    if (
      currentSession.status !== "waiting" ||
      currentSession.players.length < 2
    ) {
      throw new Error("Peliä ei voida aloittaa");
    }

    transaction.set(answerRef, {
      sessionId: session.id,
      round: 1,
      productId: product.id,
      price: product.price
    });

    transaction.update(sessionRef, {
      status: "playing",
      currentRound: 1,
      currentProduct: {
        id: product.id,
        title: product.title,
        thumbnail: product.thumbnail
      },
      correctPrice: null
    });
  });
}

// Tallennetaan pelaajan arvaus
export async function submitGuess(
  sessionId: string,
  userId: string,
  guess: number
): Promise<void> {
  if (!Number.isFinite(guess) || guess < 0) {
    throw new Error("Virheellinen hinta");
  }

  const sessionRef = doc(db, "sessions", sessionId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);

    if (!snapshot.exists()) {
      throw new Error("Peliä ei löytynyt");
    }

    const session = snapshot.data() as Session;

    if (
      session.status !== "playing" ||
      session.correctPrice !== null
    ) {
      throw new Error("Arvaaminen ei ole mahdollista");
    }

    const player = session.players.find(
      (p) => p.uid === userId
    );

    if (!player || player.guess !== null) {
      throw new Error("Pelaaja on jo arvannut");
    }

    const updatedPlayers = session.players.map((p) =>
      p.uid === userId ? { ...p, guess } : p
    );

    transaction.update(sessionRef, {
      players: updatedPlayers
    });
  });
}

// Lasketaan kierroksen pisteet
export async function finishRound(
  sessionId: string
): Promise<void> {
  const sessionRef = doc(db, "sessions", sessionId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);

    if (!snapshot.exists()) {
      throw new Error("Peliä ei löytynyt");
    }

    const session = snapshot.data() as Session;

    if (
      session.status !== "playing" ||
      session.correctPrice !== null ||
      !session.currentProduct
    ) {
      throw new Error("Kierrosta ei voida ratkaista");
    }

    if (
      !session.players.every(
        (player) => player.guess !== null
      )
    ) {
      throw new Error("Odotetaan kaikkien arvauksia");
    }

    const answerRef = getRoundAnswerRef(
      sessionId,
      session.currentRound
    );

    const answerSnapshot = await transaction.get(answerRef);

    if (!answerSnapshot.exists()) {
      throw new Error("Oikeaa hintaa ei löytynyt");
    }

    const answer = answerSnapshot.data();

    if (
      answer.productId !== session.currentProduct.id ||
      typeof answer.price !== "number"
    ) {
      throw new Error("Virheellinen vastaus");
    }

    const correctPrice: number = answer.price;

    const updatedPlayers = session.players.map((player) => {
      const difference = Math.abs(
        player.guess! - correctPrice
      );

      const points = Math.max(0, 100 - difference);

      return {
        ...player,
        score: Math.round(
          (player.score + points) * 100
        ) / 100
      };
    });

    transaction.update(sessionRef, {
      players: updatedPlayers,
      correctPrice
    });
  });
}

// Siirrytään seuraavalle kierrokselle
export async function nextRound(
  sessionId: string
): Promise<void> {
  const sessionRef = doc(db, "sessions", sessionId);
  const snapshot = await getDoc(sessionRef);

  if (!snapshot.exists()) {
    throw new Error("Peliä ei löytynyt");
  }

  const session = snapshot.data() as Session;

  if (
    session.status !== "playing" ||
    session.correctPrice === null
  ) {
    throw new Error("Kierros ei ole päättynyt");
  }

  // Päätetään peli kolmannen kierroksen jälkeen
  if (session.currentRound >= session.maxRounds) {
    await runTransaction(db, async (transaction) => {
      const currentSnapshot = await transaction.get(sessionRef);

      if (!currentSnapshot.exists()) {
        throw new Error("Peliä ei löytynyt");
      }

      const currentSession = currentSnapshot.data() as Session;

      if (
        currentSession.status !== "playing" ||
        currentSession.correctPrice === null ||
        currentSession.currentRound < currentSession.maxRounds
      ) {
        throw new Error("Peliä ei voida päättää");
      }

      const winner = [...currentSession.players].sort(
        (a, b) => b.score - a.score
      )[0];

      transaction.update(sessionRef, {
        status: "finished",
        winnerCodename: winner?.codename ?? null
      });
    });

    return;
  }

  const product = await fetchRandomProduct();

  await runTransaction(db, async (transaction) => {
    const currentSnapshot = await transaction.get(sessionRef);

    if (!currentSnapshot.exists()) {
      throw new Error("Peliä ei löytynyt");
    }

    const currentSession = currentSnapshot.data() as Session;

    if (
      currentSession.status !== "playing" ||
      currentSession.correctPrice === null ||
      currentSession.currentRound >= currentSession.maxRounds
    ) {
      throw new Error("Seuraavaa kierrosta ei voida aloittaa");
    }

    const newRound = currentSession.currentRound + 1;
    const answerRef = getRoundAnswerRef(sessionId, newRound);

    transaction.set(answerRef, {
      sessionId,
      round: newRound,
      productId: product.id,
      price: product.price
    });

    transaction.update(sessionRef, {
      currentRound: newRound,
      currentProduct: {
        id: product.id,
        title: product.title,
        thumbnail: product.thumbnail
      },
      correctPrice: null,
      players: currentSession.players.map((player) => ({
        ...player,
        guess: null
      }))
    });
  });
}

// Aloitetaan uusi peli samoilla pelaajilla
export async function resetGame(
  sessionId: string
): Promise<void> {
  const sessionRef = doc(db, "sessions", sessionId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);

    if (!snapshot.exists()) {
      throw new Error("Peliä ei löytynyt");
    }

    const session = snapshot.data() as Session;

    if (session.status !== "finished") {
      throw new Error("Peli ei ole päättynyt");
    }

    transaction.update(sessionRef, {
      status: "waiting",
      currentRound: 0,
      currentProduct: null,
      correctPrice: null,
      winnerCodename: null,
      players: session.players.map((player) => ({
        ...player,
        score: 0,
        guess: null
      }))
    });
  });
}

// Tyhjennetään pelaajalista
export async function clearPlayers(
  sessionId: string
): Promise<void> {
  const sessionRef = doc(db, "sessions", sessionId);

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sessionRef);

    if (!snapshot.exists()) {
      throw new Error("Peliä ei löytynyt");
    }

    const session = snapshot.data() as Session;

    if (session.status !== "waiting") {
      throw new Error("Pelaajia ei voi poistaa");
    }

    transaction.update(sessionRef, {
      players: []
    });
  });
}
