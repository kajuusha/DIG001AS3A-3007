import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";

import LoginForm from "./LoginForm";
import { auth, logout } from "./authService";
import { QuizForm } from "./components/QuizForm";
import ConsentBanner from "./components/ConsentBanner";

import {
  createSession,
  joinSession,
  subscribeToSession
} from "./gameSessionService";

import {
  startGameIfPossible,
  submitGuess,
  finishRound,
  nextRound,
  resetGame,
  clearPlayers
} from "./gameController";

import type { Session } from "./types/Session";
import "./App.css";

// Luodaan satunnainen koodinimi
function generateCodename(): string {
  const adjectives = [
    "Sneaky", "Happy", "Clever", "Sleepy",
    "Funny", "Mighty", "Fluffy", "Crazy"
  ];

  const animals = [
    "Panda", "Tiger", "Fox", "Koala",
    "Penguin", "Rabbit", "Cat", "Wolf"
  ];

  const adjective =
    adjectives[Math.floor(Math.random() * adjectives.length)];

  const animal =
    animals[Math.floor(Math.random() * animals.length)];

  const number = Math.floor(Math.random() * 90) + 10;

  return adjective + animal + number;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [codename, setCodename] = useState("");
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [sessionId, setSessionId] = useState("");
  const [joinId, setJoinId] = useState("");
  const [error, setError] = useState("");

  // Firebase Authentication
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        const key = firebaseUser.uid;
        let cachedName = localStorage.getItem(key);

        if (!cachedName) {
          cachedName = generateCodename();
          localStorage.setItem(key, cachedName);
        }

        setCodename(cachedName);
      } else {
        setCodename("");
        setSession(null);
        setSessionId("");
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Pelisession muutoksia
  useEffect(() => {
    if (!sessionId || !user) return;

    const unsubscribe = subscribeToSession(
      sessionId,
      (updatedSession) => {
        setSession(updatedSession);
      }
    );

    return () => unsubscribe();
  }, [sessionId, user]);

  // Virheiden käsittely
  async function runAction(action: () => Promise<void>) {
    try {
      setError("");
      await action();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Tapahtui virhe"
      );
    }
  }

  // Luodaan uusi peli
  async function handleCreateSession() {
    if (!user) return;

    await runAction(async () => {
      const newSession = await createSession(user.uid);

      await joinSession(newSession.id, {
        uid: user.uid,
        codename,
        score: 0,
        guess: null
      });

      setSessionId(newSession.id);
    });
  }

  // Liitytään olemassa olevaan peliin
  async function handleJoinSession() {
    if (!user || !joinId.trim()) return;

    await runAction(async () => {
      const id = joinId.trim();

      await joinSession(id, {
        uid: user.uid,
        codename,
        score: 0,
        guess: null
      });

      setSessionId(id);
    });
  }

  // Aloitetaan peli
  async function handleStartGame() {
    if (!session) return;

    await runAction(async () => {
      await startGameIfPossible(session);
    });
  }

  // Lähetetään arvaus
  async function handleSubmitGuess(guess: number) {
    if (!user || !session) return;

    await runAction(async () => {
      await submitGuess(session.id, user.uid, guess);
    });
  }

  // Ratkaistaan kierros
  async function handleFinishRound() {
    if (!session) return;

    await runAction(async () => {
      await finishRound(session.id);
    });
  }

  // Seuraava kierros
  async function handleNextRound() {
    if (!session) return;

    await runAction(async () => {
      await nextRound(session.id);
    });
  }

  // Aloitetaan peli alusta
  async function handleResetGame() {
    if (!session) return;

    await runAction(async () => {
      await resetGame(session.id);
    });
  }

  // Tyhjennetään pelaajat
  async function handleClearPlayers() {
    if (!session) return;

    if (!window.confirm("Poistetaanko kaikki pelaajat?")) {
      return;
    }

    await runAction(async () => {
      await clearPlayers(session.id);
    });
  }

  if (loading) {
    return <p>Ladataan...</p>;
  }

  const allPlayersGuessed =
    session !== null &&
    session.players.length >= 2 &&
    session.players.every((player) => player.guess !== null);

  return (
    <div className="app">
      <div className="container">
        <h1>Hintavisa</h1>

        {!user ? (
          <LoginForm />
        ) : (
          <>
            <p>Kirjautunut: {user.email}</p>
            <h2>Tervetuloa, {codename}!</h2>

            <button onClick={() => void logout()}>
              Kirjaudu ulos
            </button>

            {error && <p role="alert">{error}</p>}

            {!sessionId && (
              <div>
                <h2>Pelisessio</h2>

                <button onClick={handleCreateSession}>
                  Luo uusi peli
                </button>

                <h3>Liity peliin</h3>

                <input
                  type="text"
                  value={joinId}
                  onChange={(event) =>
                    setJoinId(event.target.value)
                  }
                  placeholder="Pelisession ID"
                />

                <button onClick={handleJoinSession}>
                  Liity peliin
                </button>
              </div>
            )}

            {sessionId && !session && (
              <p>Ladataan pelisessiota...</p>
            )}

            {session && (
              <div>
                <h2>Pelisessio: {session.sessionName}</h2>

                <p>Session ID: {session.id}</p>
                <p>Tila: {session.status}</p>
                <p>
                  Kierros: {session.currentRound} /
                  {session.maxRounds}
                </p>

                <h3>Pelaajat</h3>

                <ul>
                  {session.players.map((player) => (
                    <li key={player.uid}>
                      {player.codename} — pisteet: {player.score}
                    </li>
                  ))}
                </ul>

                {session.status === "waiting" && (
                  <div>
                    <p>
                      Odotetaan pelaajia. Peli alkaa,
                      kun mukana on vähintään 2 pelaajaa.
                    </p>

                    <p>
                      Pelaajia nyt: {session.players.length} / 4
                    </p>

                    <button
                      onClick={handleStartGame}
                      disabled={session.players.length < 2}
                    >
                      Aloita peli
                    </button>

                    <button onClick={handleClearPlayers}>
                      Tyhjennä pelaajat
                    </button>
                  </div>
                )}

                {session.status === "playing" && user && (
                  <div>
                    <QuizForm
                      players={session.players}
                      currentUserId={user.uid}
                      currentProduct={session.currentProduct}
                      correctPrice={session.correctPrice}
                      onSubmitGuess={handleSubmitGuess}
                      onNextRound={handleNextRound}
                    />

                    {allPlayersGuessed &&
                      session.correctPrice === null && (
                        <button onClick={handleFinishRound}>
                          Näytä kierroksen tulos
                        </button>
                      )}
                  </div>
                )}

                {session.status === "finished" && (
                  <div>
                    <h2>Peli päättyi!</h2>

                    <p>
                      Voittaja: {session.winnerCodename}
                    </p>

                    <button onClick={handleResetGame}>
                      Aloita alusta
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <ConsentBanner />
    </div>
  );
}

export default App;