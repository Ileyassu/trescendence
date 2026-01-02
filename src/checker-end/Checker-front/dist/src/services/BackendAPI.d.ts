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
export declare class BackendAPI {
    private static instance;
    private baseUrl;
    private authToken;
    constructor(baseUrl?: string);
    private loadAuthToken;
    private makeRequest;
    createMatch(player1Id: number, player2Id: number, variant?: 'american' | 'international' | 'turkish', gameTimer?: number): Promise<ApiResponse<Match>>;
    updateMatchWinner(matchId: number, winnerId: number): Promise<ApiResponse<Match>>;
    getUserMatches(userId: number): Promise<ApiResponse<Match[]>>;
    static getInstance(baseUrl?: string): BackendAPI;
}
export {};
//# sourceMappingURL=BackendAPI.d.ts.map