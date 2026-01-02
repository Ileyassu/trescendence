interface GameSettings {
    variant: 'american' | 'international' | 'turkish';
    timerMinutes?: number;
}
interface MatchFoundData {
    roomId: string;
    color: 'red' | 'blue';
    opponent: {
        socketId: string;
    };
    settings: GameSettings;
    initialState: GameState;
    gameState?: GameState;
}
interface GameState {
    pieces: any[];
    currentPlayer: 'red' | 'blue';
    mustCaptureAgain: boolean;
    score: {
        red: number;
        blue: number;
    };
    timers?: {
        red: number;
        blue: number;
    };
    lastMoveAt: number;
}
interface MoveData {
    from: {
        x: number;
        z: number;
    };
    to: {
        x: number;
        z: number;
    };
}
interface MoveEvent {
    move: MoveData;
    gameState: GameState;
    by: 'red' | 'blue';
    moveId?: string;
}
interface GameEndEvent {
    winner: 'red' | 'blue';
    reason: string;
    finalScore: {
        red: number;
        blue: number;
    };
}
interface TimerUpdateEvent {
    timers: {
        red: number;
        blue: number;
    };
    currentPlayer: 'red' | 'blue';
}
export declare class MatchmakingAPI {
    private static instance;
    private socket;
    private serverUrl;
    private connected;
    private currentRoomId;
    private myColor;
    private isConnecting;
    private userId;
    private listenersSetup;
    private hasRejoined;
    private onMatchFoundCallback?;
    private onGameStartCallback?;
    private onMoveCallback?;
    private onMoveRejectedCallback?;
    private onGameEndCallback?;
    private onOpponentDisconnectedCallback?;
    private onOpponentReconnectedCallback?;
    private onTimerUpdateCallback?;
    private onErrorCallback?;
    constructor(serverUrl?: string);
    private getOrCreateUserId;
    static resetInstance(): void;
    connect(): Promise<void>;
    disconnect(): void;
    searchForMatch(settings: GameSettings): void;
    cancelSearch(): void;
    sendMove(move: MoveData): void;
    resign(): void;
    private setupEventListeners;
    private clearRoomData;
    onMatchFound(callback: (data: MatchFoundData) => void): void;
    onGameStart(callback: (data: any) => void): void;
    onMove(callback: (data: MoveEvent) => void): void;
    onMoveRejected(callback: (data: {
        reason: string;
    }) => void): void;
    onGameEnd(callback: (data: GameEndEvent) => void): void;
    onOpponentDisconnected(callback: (data: {
        waitTime: number;
    }) => void): void;
    onOpponentReconnected(callback: (data: any) => void): void;
    onTimerUpdate(callback: (data: TimerUpdateEvent) => void): void;
    onError(callback: (error: any) => void): void;
    isConnected(): boolean;
    getCurrentRoomId(): string | null;
    getMyColor(): 'red' | 'blue' | null;
    startKeepalive(): void;
}
export {};
//# sourceMappingURL=MatchmakingAPI.d.ts.map