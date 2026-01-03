import { io, Socket } from "socket.io-client";
interface GameSettings {
  variant: "american" | "international" | "turkish";
  timerMinutes?: number;
}
interface MatchFoundData {
  roomId: string;
  color: "red" | "blue";
  opponent: {
    socketId: string;
  };
  settings: GameSettings;
  initialState: GameState;
  gameState?: GameState;
}
interface GameState {
  pieces: any[];
  currentPlayer: "red" | "blue";
  mustCaptureAgain: boolean;
  score: { red: number; blue: number };
  timers?: { red: number; blue: number };
  lastMoveAt: number;
}
interface MoveData {
  from: { x: number; z: number };
  to: { x: number; z: number };
}
interface MoveEvent {
  move: MoveData;
  gameState: GameState;
  by: "red" | "blue";
  moveId?: string;
}
interface GameEndEvent {
  winner: "red" | "blue";
  reason: string;
  finalScore: { red: number; blue: number };
}
interface TimerUpdateEvent {
  timers: { red: number; blue: number };
  currentPlayer: "red" | "blue";
}
export class MatchmakingAPI {
  private static instance: MatchmakingAPI | null = null;
  private socket: Socket | null = null;
  private serverUrl: string;
  private connected: boolean = false;
  private currentRoomId: string | null = null;
  private myColor: "red" | "blue" | null = null;
  private isConnecting: boolean = false;
  private userId: string;
  private listenersSetup: boolean = false;
  private hasRejoined: boolean = false;
  private onMatchFoundCallback?: (data: MatchFoundData) => void;
  private onGameStartCallback?: (data: any) => void;
  private onMoveCallback?: (data: MoveEvent) => void;
  private onMoveRejectedCallback?: (data: { reason: string }) => void;
  private onGameEndCallback?: (data: GameEndEvent) => void;
  private onOpponentDisconnectedCallback?: (data: { waitTime: number }) => void;
  private onOpponentReconnectedCallback?: (data: any) => void;
  private onTimerUpdateCallback?: (data: TimerUpdateEvent) => void;
  private onErrorCallback?: (error: any) => void;
  constructor(serverUrl: string = "http://localhost:3003") {
    this.serverUrl = serverUrl;
    this.userId = this.getOrCreateUserId();
    if (MatchmakingAPI.instance) {
      console.log("♻️ Reusing existing MatchmakingAPI instance");
      return MatchmakingAPI.instance;
    }
    MatchmakingAPI.instance = this;
    console.log(
      "✨ Created new MatchmakingAPI instance with userId:",
      this.userId
    );
  }
  private getOrCreateUserId(): string {
    // First check if user is logged into main app (has currentUser in localStorage)
    const currentUserStr = localStorage.getItem("currentUser");
    if (currentUserStr) {
      try {
        const currentUser = JSON.parse(currentUserStr);
        if (currentUser.id) {
          console.log("✅ Using main app user ID:", currentUser.id);
          return String(currentUser.id);
        }
      } catch (e) {
        console.warn("Could not parse currentUser:", e);
      }
    }

    // Fall back to checkers-specific userId or create guest
    let userId =
      localStorage.getItem("checkers_userId") || localStorage.getItem("userId");
    if (!userId) {
      userId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem("checkers_userId", userId);
      console.log("🆕 Generated new guest userId:", userId);
    } else {
      console.log("♻️ Loaded existing userId:", userId);
    }
    return userId;
  }
  public static resetInstance(): void {
    if (MatchmakingAPI.instance) {
      MatchmakingAPI.instance.disconnect();
      MatchmakingAPI.instance = null;
    }
  }
  connect(): Promise<void> {
    if (this.connected && this.socket?.connected) {
      console.log("✅ Already connected to server");
      return Promise.resolve();
    }
    if (this.isConnecting) {
      console.log("⏳ Connection already in progress...");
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
      console.log("📡 Connecting to matchmaking server:", this.serverUrl);
      this.socket = io(this.serverUrl, {
        transports: ["websocket"],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 10,
        auth: {
          userId: this.userId,
        },
      });
      this.socket.on("connect", () => {
        console.log(
          "✅ Connected to matchmaking server with userId:",
          this.userId
        );
        this.connected = true;
        this.isConnecting = false;
        if (!this.hasRejoined) {
          const savedRoomId = localStorage.getItem("currentRoomId");
          if (savedRoomId) {
            console.log("🔄 Attempting to rejoin room:", savedRoomId);
            this.currentRoomId = savedRoomId;
            this.hasRejoined = true;
            this.socket?.emit("rejoin_room", {
              roomId: savedRoomId,
            });
          }
        }
        resolve();
      });
      this.socket.on("disconnect", (reason) => {
        console.log("❌ Disconnected:", reason);
        this.connected = false;
        this.isConnecting = false;
      });
      this.socket.on("connect_error", (error) => {
        console.error("❌ Connection error:", error);
        this.isConnecting = false;
      });
      if (!this.listenersSetup) {
        this.setupEventListeners();
        this.listenersSetup = true;
      }
      setTimeout(() => {
        if (!this.connected) {
          this.isConnecting = false;
          reject(new Error("Connection timeout"));
        }
      }, 10000);
    });
  }
  disconnect(): void {
    if (this.socket) {
      console.log("👋 Disconnecting from server");
      localStorage.removeItem("currentRoomId");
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
  searchForMatch(settings: GameSettings): void {
    if (!this.socket || !this.connected) {
      throw new Error("Not connected to server");
    }
    console.log("🔍 Searching for match:", settings);
    this.socket.emit("search_match", settings);
  }
  cancelSearch(): void {
    if (!this.socket || !this.connected) return;
    console.log("❌ Cancelling search");
    this.socket.emit("cancel_search");
  }
  sendMove(move: MoveData): void {
    if (!this.socket || !this.connected) {
      console.error("❌ Cannot send move: Not connected");
      this.onErrorCallback?.({ message: "Not connected to server" });
      return;
    }
    if (!this.currentRoomId) {
      console.error("❌ Cannot send move: Not in a room");
      this.onErrorCallback?.({ message: "Not in a game room" });
      return;
    }
    console.log("📤 Sending move:", move);
    this.socket.emit("player_move", {
      roomId: this.currentRoomId,
      move,
    });
  }
  resign(): void {
    if (!this.socket || !this.connected) {
      throw new Error("Not connected to server");
    }
    if (!this.currentRoomId) {
      throw new Error("Not in a game room");
    }
    console.log("🏳️ Resigning");
    this.socket.emit("resign", {
      roomId: this.currentRoomId,
    });
    this.clearRoomData();
  }
  private setupEventListeners(): void {
    if (!this.socket) return;
    console.log("🎧 Setting up event listeners (ONCE)");
    this.socket.on("match_found", (data: MatchFoundData) => {
      console.log("🎮 Match found!", data);
      this.currentRoomId = data.roomId;
      this.myColor = data.color;
      localStorage.setItem("currentRoomId", data.roomId);
      this.onMatchFoundCallback?.(data);
    });
    this.socket.on("queue_joined", (data) => {
      console.log("📋 Joined queue:", data);
    });
    this.socket.on("search_cancelled", () => {
      console.log("❌ Search cancelled");
    });
    this.socket.on("game_start", (data: any) => {
      console.log("🚀 Game start received!", data);
      if (data.color) {
        this.myColor = data.color;
      }
      this.onGameStartCallback?.(data);
    });
    this.socket.on("rejoin_success", (data: any) => {
      console.log("✅ Successfully rejoined room!", data);
      if (data.gameState) {
        this.onMatchFoundCallback?.({
          roomId: data.roomId,
          color: this.myColor!,
          opponent: data.opponent,
          settings: data.settings,
          initialState: data.gameState,
          gameState: data.gameState,
        });
      }
    });
    this.socket.on("rejoin_failed", (data: any) => {
      console.error("❌ Failed to rejoin:", data.reason);
      this.clearRoomData();
      alert("Failed to rejoin game: " + data.reason);
      window.location.href = "http://localhost:5173/dashboard";
    });
    this.socket.on("move_made", (data: any) => {
      console.log("♟️ Move made:", {
        moveId: data.moveId,
        movedBy: data.movedBy,
        from: data.move.from,
        to: data.move.to,
      });
      if (this.onMoveCallback) {
        this.onMoveCallback({
          move: data.move,
          gameState: data.gameState,
          by: data.movedBy,
          moveId: data.moveId,
        });
      }
    });
    this.socket.on("move_rejected", (data: { reason: string }) => {
      console.log("⚠️ Move rejected:", data.reason);
      this.onMoveRejectedCallback?.(data);
    });
    this.socket.on("game_end", (data: GameEndEvent) => {
      console.log("🏁 Game ended:", data);
      this.clearRoomData();
      this.onGameEndCallback?.(data);
    });
    this.socket.on("opponent_disconnected", (data: { waitTime: number }) => {
      console.log("⚠️ Opponent disconnected:", data);
      this.onOpponentDisconnectedCallback?.(data);
    });
    this.socket.on("opponent_reconnected", (data: { color: string }) => {
      console.log("✅ Opponent reconnected:", data);
      if (this.onOpponentReconnectedCallback) {
        this.onOpponentReconnectedCallback(data);
      }
    });
    this.socket.on("timer_update", (data: TimerUpdateEvent) => {
      this.onTimerUpdateCallback?.(data);
    });
    this.socket.on("error", (error) => {
      console.error("⚠️ Server error:", error);
      this.onErrorCallback?.(error);
    });
    this.socket.on("pong", () => {});
  }
  private clearRoomData(): void {
    this.currentRoomId = null;
    this.myColor = null;
    this.hasRejoined = false;
    localStorage.removeItem("currentRoomId");
    console.log("🗑️ Room data cleared");
  }
  onMatchFound(callback: (data: MatchFoundData) => void): void {
    this.onMatchFoundCallback = callback;
  }
  onGameStart(callback: (data: any) => void): void {
    this.onGameStartCallback = callback;
  }
  onMove(callback: (data: MoveEvent) => void): void {
    this.onMoveCallback = callback;
  }
  onMoveRejected(callback: (data: { reason: string }) => void): void {
    this.onMoveRejectedCallback = callback;
  }
  onGameEnd(callback: (data: GameEndEvent) => void): void {
    this.onGameEndCallback = callback;
  }
  onOpponentDisconnected(callback: (data: { waitTime: number }) => void): void {
    this.onOpponentDisconnectedCallback = callback;
  }
  onOpponentReconnected(callback: (data: any) => void): void {
    this.onOpponentReconnectedCallback = callback;
  }
  onTimerUpdate(callback: (data: TimerUpdateEvent) => void): void {
    this.onTimerUpdateCallback = callback;
  }
  onError(callback: (error: any) => void): void {
    this.onErrorCallback = callback;
  }
  isConnected(): boolean {
    return this.connected && (this.socket?.connected ?? false);
  }
  getCurrentRoomId(): string | null {
    return this.currentRoomId;
  }
  getMyColor(): "red" | "blue" | null {
    return this.myColor;
  }
  startKeepalive(): void {
    if (!this.socket) return;
    console.log("💓 Starting keepalive");
    setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit("ping");
      }
    }, 25000);
  }
}
