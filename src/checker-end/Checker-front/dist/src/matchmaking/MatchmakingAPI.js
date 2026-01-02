import { io, Socket } from 'socket.io-client';
export class MatchmakingAPI {
    static instance = null;
    socket = null;
    serverUrl;
    connected = false;
    currentRoomId = null;
    myColor = null;
    isConnecting = false;
    userId;
    listenersSetup = false;
    hasRejoined = false;
    onMatchFoundCallback;
    onGameStartCallback;
    onMoveCallback;
    onMoveRejectedCallback;
    onGameEndCallback;
    onOpponentDisconnectedCallback;
    onOpponentReconnectedCallback;
    onTimerUpdateCallback;
    onErrorCallback;
    constructor(serverUrl = 'http://localhost:3003') {
        this.serverUrl = serverUrl;
        this.userId = this.getOrCreateUserId();
        if (MatchmakingAPI.instance) {
            console.log('♻️ Reusing existing MatchmakingAPI instance');
            return MatchmakingAPI.instance;
        }
        MatchmakingAPI.instance = this;
        console.log('✨ Created new MatchmakingAPI instance with userId:', this.userId);
    }
    getOrCreateUserId() {
        let userId = localStorage.getItem('checkers_userId');
        if (!userId) {
            userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            localStorage.setItem('checkers_userId', userId);
            console.log('🆕 Generated new userId:', userId);
        }
        else {
            console.log('♻️ Loaded existing userId:', userId);
        }
        return userId;
    }
    static resetInstance() {
        if (MatchmakingAPI.instance) {
            MatchmakingAPI.instance.disconnect();
            MatchmakingAPI.instance = null;
        }
    }
    connect() {
        if (this.connected && this.socket?.connected) {
            console.log('✅ Already connected to server');
            return Promise.resolve();
        }
        if (this.isConnecting) {
            console.log('⏳ Connection already in progress...');
            return new Promise((resolve) => {
                const checkInterval = setInterval(() => {
                    if (this.connected) {
                        clearInterval(checkInterval);
                        resolve();
                    }
                }, 100);
                setTimeout(() => {
                    clearInterval(checkInterval);
                    resolve();
                }, 10000);
            });
        }
        return new Promise((resolve, reject) => {
            this.isConnecting = true;
            console.log('📡 Connecting to matchmaking server:', this.serverUrl);
            this.socket = io(this.serverUrl, {
                transports: ['websocket'],
                reconnection: true,
                reconnectionDelay: 1000,
                reconnectionDelayMax: 5000,
                reconnectionAttempts: 10,
                auth: {
                    userId: this.userId
                }
            });
            this.socket.on('connect', () => {
                console.log('✅ Connected to matchmaking server with userId:', this.userId);
                this.connected = true;
                this.isConnecting = false;
                if (!this.hasRejoined) {
                    const savedRoomId = localStorage.getItem('currentRoomId');
                    if (savedRoomId) {
                        console.log('🔄 Attempting to rejoin room:', savedRoomId);
                        this.currentRoomId = savedRoomId;
                        this.hasRejoined = true;
                        this.socket?.emit('rejoin_room', {
                            roomId: savedRoomId
                        });
                    }
                }
                resolve();
            });
            this.socket.on('disconnect', (reason) => {
                console.log('❌ Disconnected:', reason);
                this.connected = false;
                this.isConnecting = false;
            });
            this.socket.on('connect_error', (error) => {
                console.error('❌ Connection error:', error);
                this.isConnecting = false;
            });
            if (!this.listenersSetup) {
                this.setupEventListeners();
                this.listenersSetup = true;
            }
            setTimeout(() => {
                if (!this.connected) {
                    this.isConnecting = false;
                    reject(new Error('Connection timeout'));
                }
            }, 10000);
        });
    }
    disconnect() {
        if (this.socket) {
            console.log('👋 Disconnecting from server');
            localStorage.removeItem('currentRoomId');
            this.socket.disconnect();
            this.socket = null;
            this.connected = false;
            this.isConnecting = false;
            this.currentRoomId = null;
            this.myColor = null;
            this.hasRejoined = false;
            this.listenersSetup = false;
        }
    }
    searchForMatch(settings) {
        if (!this.socket || !this.connected) {
            throw new Error('Not connected to server');
        }
        console.log('🔍 Searching for match:', settings);
        this.socket.emit('search_match', settings);
    }
    cancelSearch() {
        if (!this.socket || !this.connected)
            return;
        console.log('❌ Cancelling search');
        this.socket.emit('cancel_search');
    }
    sendMove(move) {
        if (!this.socket || !this.connected) {
            console.error('❌ Cannot send move: Not connected');
            this.onErrorCallback?.({ message: 'Not connected to server' });
            return;
        }
        if (!this.currentRoomId) {
            console.error('❌ Cannot send move: Not in a room');
            this.onErrorCallback?.({ message: 'Not in a game room' });
            return;
        }
        console.log('📤 Sending move:', move);
        this.socket.emit('player_move', {
            roomId: this.currentRoomId,
            move
        });
    }
    resign() {
        if (!this.socket || !this.connected) {
            throw new Error('Not connected to server');
        }
        if (!this.currentRoomId) {
            throw new Error('Not in a game room');
        }
        console.log('🏳️ Resigning');
        this.socket.emit('resign', {
            roomId: this.currentRoomId
        });
        this.clearRoomData();
    }
    setupEventListeners() {
        if (!this.socket)
            return;
        console.log('🎧 Setting up event listeners (ONCE)');
        this.socket.on('match_found', (data) => {
            console.log('🎮 Match found!', data);
            this.currentRoomId = data.roomId;
            this.myColor = data.color;
            localStorage.setItem('currentRoomId', data.roomId);
            this.onMatchFoundCallback?.(data);
        });
        this.socket.on('queue_joined', (data) => {
            console.log('📋 Joined queue:', data);
        });
        this.socket.on('search_cancelled', () => {
            console.log('❌ Search cancelled');
        });
        this.socket.on('game_start', (data) => {
            console.log('🚀 Game start received!', data);
            if (data.color) {
                this.myColor = data.color;
            }
            this.onGameStartCallback?.(data);
        });
        this.socket.on('rejoin_success', (data) => {
            console.log('✅ Successfully rejoined room!', data);
            if (data.gameState) {
                this.onMatchFoundCallback?.({
                    roomId: data.roomId,
                    color: this.myColor,
                    opponent: data.opponent,
                    settings: data.settings,
                    initialState: data.gameState,
                    gameState: data.gameState
                });
            }
        });
        this.socket.on('rejoin_failed', (data) => {
            console.error('❌ Failed to rejoin:', data.reason);
            this.clearRoomData();
            alert('Failed to rejoin game: ' + data.reason);
            window.location.href = '/';
        });
        this.socket.on('move_made', (data) => {
            console.log('♟️ Move made:', {
                moveId: data.moveId,
                movedBy: data.movedBy,
                from: data.move.from,
                to: data.move.to
            });
            if (this.onMoveCallback) {
                this.onMoveCallback({
                    move: data.move,
                    gameState: data.gameState,
                    by: data.movedBy,
                    moveId: data.moveId
                });
            }
        });
        this.socket.on('move_rejected', (data) => {
            console.log('⚠️ Move rejected:', data.reason);
            this.onMoveRejectedCallback?.(data);
        });
        this.socket.on('game_end', (data) => {
            console.log('🏁 Game ended:', data);
            this.clearRoomData();
            this.onGameEndCallback?.(data);
        });
        this.socket.on('opponent_disconnected', (data) => {
            console.log('⚠️ Opponent disconnected:', data);
            this.onOpponentDisconnectedCallback?.(data);
        });
        this.socket.on('opponent_reconnected', (data) => {
            console.log('✅ Opponent reconnected:', data);
            if (this.onOpponentReconnectedCallback) {
                this.onOpponentReconnectedCallback(data);
            }
        });
        this.socket.on('timer_update', (data) => {
            this.onTimerUpdateCallback?.(data);
        });
        this.socket.on('error', (error) => {
            console.error('⚠️ Server error:', error);
            this.onErrorCallback?.(error);
        });
        this.socket.on('pong', () => {
        });
    }
    clearRoomData() {
        this.currentRoomId = null;
        this.myColor = null;
        this.hasRejoined = false;
        localStorage.removeItem('currentRoomId');
        console.log('🗑️ Room data cleared');
    }
    onMatchFound(callback) {
        this.onMatchFoundCallback = callback;
    }
    onGameStart(callback) {
        this.onGameStartCallback = callback;
    }
    onMove(callback) {
        this.onMoveCallback = callback;
    }
    onMoveRejected(callback) {
        this.onMoveRejectedCallback = callback;
    }
    onGameEnd(callback) {
        this.onGameEndCallback = callback;
    }
    onOpponentDisconnected(callback) {
        this.onOpponentDisconnectedCallback = callback;
    }
    onOpponentReconnected(callback) {
        this.onOpponentReconnectedCallback = callback;
    }
    onTimerUpdate(callback) {
        this.onTimerUpdateCallback = callback;
    }
    onError(callback) {
        this.onErrorCallback = callback;
    }
    isConnected() {
        return this.connected && (this.socket?.connected ?? false);
    }
    getCurrentRoomId() {
        return this.currentRoomId;
    }
    getMyColor() {
        return this.myColor;
    }
    startKeepalive() {
        if (!this.socket)
            return;
        console.log('💓 Starting keepalive');
        setInterval(() => {
            if (this.socket?.connected) {
                this.socket.emit('ping');
            }
        }, 25000);
    }
}
//# sourceMappingURL=MatchmakingAPI.js.map