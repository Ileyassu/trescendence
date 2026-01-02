export class BackendAPI {
    static instance = null;
    baseUrl = 'http://localhost:3003';
    authToken = null;
    constructor(baseUrl) {
        if (BackendAPI.instance) {
            console.log('Reusing existing BackendAPI instance');
            return BackendAPI.instance;
        }
        if (baseUrl) {
            this.baseUrl = baseUrl;
        }
        this.loadAuthToken();
        BackendAPI.instance = this;
        console.log('Created new BackendAPI instance');
    }
    loadAuthToken() {
        this.authToken = localStorage.getItem('authToken') || localStorage.getItem('token');
        if (!this.authToken) {
            console.warn('No auth token found - API calls will fail');
        }
    }
    async makeRequest(endpoint, method = 'GET', body) {
        try {
            const headers = {
                'Content-Type': 'application/json',
            };
            if (this.authToken) {
                headers['Authorization'] = `Bearer ${this.authToken}`;
            }
            const options = {
                method,
                headers,
            };
            if (body && method === 'POST') {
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
        }
        catch (error) {
            console.error('API request failed:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }
    async createMatch(player1Id, player2Id, variant = 'american', gameTimer = 0) {
        console.log(`Creating match: Player1=${player1Id}, Player2=${player2Id}, Variant=${variant}, Timer=${gameTimer}min`);
        const response = await this.makeRequest('/checkers_matches/create', 'POST', { player1Id, player2Id, variant, gameTimer });
        if (response.success) {
            console.log(`Match created with ID: ${response.data?.id}`);
        }
        else {
            console.error(`Failed to create match: ${response.error}`);
        }
        return response;
    }
    async updateMatchWinner(matchId, winnerId) {
        console.log(`Updating match ${matchId} winner: ${winnerId}`);
        const response = await this.makeRequest(`/checkers_matches/${matchId}/update-winner`, 'POST', { winnerId });
        if (response.success) {
            console.log(`Match winner updated: ${winnerId}`);
        }
        else {
            console.error(`Failed to update winner: ${response.error}`);
        }
        return response;
    }
    async getUserMatches(userId) {
        console.log(`Fetching matches for user: ${userId}`);
        const response = await this.makeRequest(`/users/${userId}/checkers_matches`, 'GET');
        if (response.success) {
            console.log(`Found ${response.data?.length || 0} matches for user ${userId}`);
        }
        else {
            console.error(`Failed to fetch matches: ${response.error}`);
        }
        return response;
    }
    static getInstance(baseUrl) {
        if (!BackendAPI.instance) {
            new BackendAPI(baseUrl);
        }
        return BackendAPI.instance;
    }
}
//# sourceMappingURL=BackendAPI.js.map