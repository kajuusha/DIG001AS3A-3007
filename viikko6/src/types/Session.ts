import type { Player } from "./Player";
import type { Product } from "./Product";

export type SessionStatus = "waiting" | "playing" | "finished";

export type Session = {
  id: string;
  sessionName: string;
  createdBy: string;
  status: SessionStatus;
  players: Player[];
  currentRound: number;
  maxRounds: number;
  currentProduct: Omit<Product, "price"> | null;
  correctPrice: number | null;
  winnerCodename: string | null;
};
