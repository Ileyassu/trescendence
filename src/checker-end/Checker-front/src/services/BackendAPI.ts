interface CreateMatchRequest {
  player1Id: number;
  player2Id: number;
}
interface UpdateWinnerRequest {
  winnerId: number;
}
export interface Match {
  id: number;
  player1_id: number;
  player2_id: number;
  winner_id: number | null;
  variant?: string;
  game_timer?: number;
  created_at: string;
  time?: string;
}
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
export class BackendAPI {
  private static instance: BackendAPI | null = null;
  private baseUrl: string = "http://localhost:3001";
  private authToken: string | null = null;
  constructor(baseUrl?: string) {
    if (BackendAPI.instance) {
      console.log("Reusing existing BackendAPI instance");
      return BackendAPI.instance;
    }
    if (baseUrl) {
      this.baseUrl = baseUrl;
    }
    this.loadAuthToken();
    BackendAPI.instance = this;
    console.log("Created new BackendAPI instance");
  }
  private loadAuthToken(): void {
    this.authToken =
      localStorage.getItem("authToken") || localStorage.getItem("token");
    if (!this.authToken) {
      console.warn("No auth token found - API calls will fail");
    }
  }
  private async makeRequest<T>(
    endpoint: string,
    method: "GET" | "POST" | "DELETE" = "GET",
    body?: any
  ): Promise<ApiResponse<T>> {
    try {
      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };
      if (this.authToken) {
        headers["Authorization"] = `Bearer ${this.authToken}`;
      }
      const options: RequestInit = {
        method,
        headers,
      };
      if (body && method === "POST") {
        options.body = JSON.stringify(body);
      }
      const response = await fetch(`${this.baseUrl}${endpoint}`, options);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          error: errorData.message || `HTTP error ${response.status}`,
        };
      }
      const data = await response.json();
      return {
        success: true,
        data: data.match || data,
      };
    } catch (error) {
      console.error("API request failed:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }
  async createMatch(
    player1Id: number,
    player2Id: number,
    variant: "american" | "international" | "turkish" = "american",
    gameTimer: number = 0
  ): Promise<ApiResponse<Match>> {
    console.log(
      `Creating match: Player1=${player1Id}, Player2=${player2Id}, Variant=${variant}, Timer=${gameTimer}min`
    );
    const response = await this.makeRequest<Match>(
      "/checkers_matches/create",
      "POST",
      { player1Id, player2Id, variant, gameTimer }
    );
    if (response.success) {
      console.log(`Match created with ID: ${response.data?.id}`);
    } else {
      console.error(`Failed to create match: ${response.error}`);
    }
    return response;
  }
  async updateMatchWinner(
    matchId: number,
    winnerId: number
  ): Promise<ApiResponse<Match>> {
    console.log(`Updating match ${matchId} winner: ${winnerId}`);
    const response = await this.makeRequest<Match>(
      `/checkers_matches/${matchId}/update-winner`,
      "POST",
      { winnerId }
    );
    if (response.success) {
      console.log(`Match winner updated: ${winnerId}`);
    } else {
      console.error(`Failed to update winner: ${response.error}`);
    }
    return response;
  }
  async getUserMatches(userId: number): Promise<ApiResponse<Match[]>> {
    console.log(`Fetching matches for user: ${userId}`);
    const response = await this.makeRequest<Match[]>(
      `/users/${userId}/checkers_matches`,
      "GET"
    );
    if (response.success) {
      console.log(
        `Found ${response.data?.length || 0} matches for user ${userId}`
      );
    } else {
      console.error(`Failed to fetch matches: ${response.error}`);
    }
    return response;
  }
  static getInstance(baseUrl?: string): BackendAPI {
    if (!BackendAPI.instance) {
      new BackendAPI(baseUrl);
    }
    return BackendAPI.instance!;
  }
}
