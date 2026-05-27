import { createContext, useContext } from "react";

const TournamentContext = createContext(null);

export function useTournament() {
  const ctx = useContext(TournamentContext);
  if (!ctx) throw new Error("useTournament must be used inside TournamentProvider");
  return ctx;
}

export default TournamentContext;
