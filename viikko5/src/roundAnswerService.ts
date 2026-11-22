
import { doc, setDoc } from "firebase/firestore";
import { db } from "./firestoreService";
import type { RoundAnswer } from "./types/RoundAnswer";

// Luo viittauksen kierroksen oikeaan vastaukseen
export function getRoundAnswerRef(
  sessionId: string,
  round: number
) {
  return doc(
    db,
    "sessions",
    sessionId,
    "roundAnswers",
    String(round)
  );
}

// Muodostaa kierroksen oikean vastauksen
export function createRoundAnswer(
  sessionId: string,
  round: number,
  productId: number,
  price: number
): RoundAnswer {
  return {
    sessionId,
    round,
    productId,
    price
  };
}

// Tallentaa kierroksen oikean vastauksen
export async function saveRoundAnswer(
  sessionId: string,
  round: number,
  productId: number,
  price: number
): Promise<void> {
  const answerRef = getRoundAnswerRef(sessionId, round);

  const answer = createRoundAnswer(
    sessionId,
    round,
    productId,
    price
  );

  await setDoc(answerRef, answer);
}
