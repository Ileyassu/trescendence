import { API_URL } from "@/config";

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

export interface Tournament {
  id: number;
  name: string;
  creator_id: number;
  creator_username: string;
  max_participants: number;
  current_participants: number;
  status: "registration" | "in_progress" | "completed" | "cancelled";
  current_round: number;
  total_rounds: number;
  prize: string | null;
  description: string | null;
  start_date: string;
  created_at: string;
  completed_at: string | null;
  winner_id: number | null;
  winner_username?: string;
}

export interface TournamentParticipant {
  id: number;
  tournament_id: number;
  user_id: number;
  username: string;
  image_url: string;
  seed: number | null;
  eliminated: boolean;
  eliminated_round: number | null;
  joined_at: string;
}

export interface TournamentMatch {
  id: number;
  tournament_id: number;
  round: number;
  match_position: number;
  player1_id: number | null;
  player2_id: number | null;
  player1_username?: string;
  player2_username?: string;
  player1_image?: string;
  player2_image?: string;
  player1_score: number;
  player2_score: number;
  winner_id: number | null;
  winner_username?: string;
  status: "pending" | "in_progress" | "completed";
  scheduled_time: string | null;
  completed_at: string | null;
  next_match_id: number | null;
}

export interface TournamentBracket {
  tournament: Tournament;
  bracket: Record<number, TournamentMatch[]>;
  totalRounds: number;
}

// Get all tournaments
export async function getAllTournaments(
  status?: string
): Promise<Tournament[]> {
  const url = status
    ? `${API_URL}/tournaments?status=${status}`
    : `${API_URL}/tournaments`;

  const response = await fetch(url, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch tournaments");
  }

  const data = await response.json();
  return data.tournaments;
}

// Get active tournaments
export async function getActiveTournaments(): Promise<Tournament[]> {
  const response = await fetch(`${API_URL}/tournaments/active`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch active tournaments");
  }

  const data = await response.json();
  return data.tournaments;
}

// Get upcoming tournaments
export async function getUpcomingTournaments(): Promise<Tournament[]> {
  const response = await fetch(`${API_URL}/tournaments/upcoming`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch upcoming tournaments");
  }

  const data = await response.json();
  return data.tournaments;
}

// Get completed tournaments
export async function getCompletedTournaments(): Promise<Tournament[]> {
  const response = await fetch(`${API_URL}/tournaments/completed`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch completed tournaments");
  }

  const data = await response.json();
  return data.tournaments;
}

// Get tournament by ID
export async function getTournamentById(id: number): Promise<Tournament> {
  const response = await fetch(`${API_URL}/tournaments/${id}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch tournament");
  }

  const data = await response.json();
  return data.tournament;
}

// Get tournament bracket
export async function getTournamentBracket(
  id: number
): Promise<TournamentBracket> {
  const response = await fetch(`${API_URL}/tournaments/${id}/bracket`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch tournament bracket");
  }

  return response.json();
}

// Get tournament participants
export async function getTournamentParticipants(
  id: number
): Promise<TournamentParticipant[]> {
  const response = await fetch(`${API_URL}/tournaments/${id}/participants`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch tournament participants");
  }

  const data = await response.json();
  return data.participants;
}

// Create tournament
export async function createTournament(
  name: string,
  maxParticipants: number,
  startDate: string,
  prize?: string,
  description?: string
): Promise<Tournament> {
  const response = await fetch(`${API_URL}/tournaments`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify({
      name,
      maxParticipants,
      startDate,
      prize,
      description,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || errorData.message || "Failed to create tournament"
    );
  }

  const data = await response.json();
  return data.tournament;
}

// Join tournament
export async function joinTournament(id: number): Promise<void> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/tournaments/${id}/join`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || errorData.message || "Failed to join tournament"
    );
  }
}

// Leave tournament
export async function leaveTournament(id: number): Promise<void> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/tournaments/${id}/leave`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || errorData.message || "Failed to leave tournament"
    );
  }
}

// Start tournament
export async function startTournament(id: number): Promise<TournamentBracket> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/tournaments/${id}/start`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || errorData.message || "Failed to start tournament"
    );
  }

  return response.json();
}

// Cancel tournament
export async function cancelTournament(id: number): Promise<void> {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_URL}/tournaments/${id}/cancel`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || errorData.message || "Failed to cancel tournament"
    );
  }
}

// Check if user is participant
export async function checkParticipation(id: number): Promise<boolean> {
  const response = await fetch(`${API_URL}/tournaments/${id}/is-participant`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to check participation");
  }

  const data = await response.json();
  return data.isParticipant;
}

// Get match by ID
export async function getMatch(matchId: number): Promise<TournamentMatch> {
  const response = await fetch(`${API_URL}/tournaments/matches/${matchId}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch match");
  }

  const data = await response.json();
  return data.match;
}

// Update match result
export async function updateMatchResult(
  matchId: number,
  player1Score: number,
  player2Score: number
): Promise<TournamentMatch> {
  const response = await fetch(
    `${API_URL}/tournaments/matches/${matchId}/result`,
    {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        player1Score,
        player2Score,
      }),
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || errorData.message || "Failed to update match result"
    );
  }

  const data = await response.json();
  return data.match;
}

// Get user's tournaments
export async function getUserTournaments(
  userId: number
): Promise<Tournament[]> {
  const response = await fetch(`${API_URL}/tournaments/user/${userId}`, {
    headers: getAuthHeaders(),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch user tournaments");
  }

  const data = await response.json();
  return data.tournaments;
}

// Get user's pending matches
export async function getUserPendingMatches(
  userId: number
): Promise<TournamentMatch[]> {
  const response = await fetch(
    `${API_URL}/tournaments/user/${userId}/pending-matches`,
    {
      headers: getAuthHeaders(),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch pending matches");
  }

  const data = await response.json();
  return data.matches;
}

// Send match invitation to opponent
export async function sendMatchInvite(matchId: number): Promise<void> {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_URL}/tournaments/matches/${matchId}/invite`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error || errorData.message || "Failed to send match invitation"
    );
  }
}

// Accept match invitation
export async function acceptMatchInvite(matchId: number): Promise<{
  success: boolean;
  matchId: number;
  tournamentId: number;
  isPlayer1: boolean;
}> {
  const token = localStorage.getItem("token");
  const response = await fetch(
    `${API_URL}/tournaments/matches/${matchId}/accept`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(
      errorData.error ||
        errorData.message ||
        "Failed to accept match invitation"
    );
  }

  return response.json();
}
