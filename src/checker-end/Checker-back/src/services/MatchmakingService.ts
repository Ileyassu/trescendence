import { Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
interface GameSettings {
  variant: 'american' | 'international' | 'turkish';
  timerMinutes?: number;
}
interface PlayerInQueue {
  socketId: string;
  userId: string;
  socket: Socket;
  settings: GameSettings;
  joinedAt: number;
}
export class MatchmakingService {
  private matchmakingQueue: Map<string, PlayerInQueue[]> = new Map();
  private getSettingsHash(settings: GameSettings): string {
    const timerKey = settings.timerMinutes === undefined
      ? 'notimer'
      : `timer${settings.timerMinutes}`;
    return `${settings.variant}_${timerKey}`;
  }
  public addToQueue(
    socket: Socket,
    userId: string,
    settings: GameSettings
  ): { position: number; hash: string } {
    const hash = this.getSettingsHash(settings);
    if (!this.matchmakingQueue.has(hash)) {
      this.matchmakingQueue.set(hash, []);
    }
    const queue = this.matchmakingQueue.get(hash)!;
    const existingIndex = queue.findIndex(p => p.userId === userId);
    if (existingIndex !== -1) {
      queue.splice(existingIndex, 1);
      console.log(`🔄 Removed ${userId} from existing position`);
    }
    queue.push({
      socketId: socket.id,
      userId,
      socket,
      settings,
      joinedAt: Date.now()
    });
    console.log(` Added ${userId} to queue [${hash}] - Position: ${queue.length}`);
    return { position: queue.length, hash };
  }
  public removeFromQueue(userId: string): boolean {
    for (const [hash, queue] of this.matchmakingQueue.entries()) {
      const index = queue.findIndex(p => p.userId === userId);
      if (index !== -1) {
        queue.splice(index, 1);
        console.log(` Removed ${userId} from queue [${hash}]`);
        if (queue.length === 0) {
          this.matchmakingQueue.delete(hash);
        }
        return true;
      }
    }
    return false;
  }
  public hasEnoughPlayersForMatch(hash: string): boolean {
    const queue = this.matchmakingQueue.get(hash);
    return queue ? queue.length >= 2 : false;
  }
  public findMatchPair(hash: string): {
    player1: PlayerInQueue;
    player2: PlayerInQueue;
  } | null {
    const queue = this.matchmakingQueue.get(hash);
    if (!queue || queue.length < 2) {
      return null;
    }
    const player1 = queue.shift()!;
    const player2 = queue.shift()!;
    console.log(`🎮 Matched ${player1.userId} vs ${player2.userId} [${hash}]`);
    return { player1, player2 };
  }
  public getQueuesStatus(): Array<{
    settings: string;
    playerCount: number;
    players: Array<{ userId: string; waitTime: number }>;
  }> {
    const status: Array<{
      settings: string;
      playerCount: number;
      players: Array<{ userId: string; waitTime: number }>;
    }> = [];
    const now = Date.now();
    for (const [hash, queue] of this.matchmakingQueue.entries()) {
      status.push({
        settings: hash,
        playerCount: queue.length,
        players: queue.map(p => ({
          userId: p.userId,
          waitTime: Math.floor((now - p.joinedAt) / 1000)
        }))
      });
    }
    return status;
  }
  public getQueueStats(): {
    totalQueues: number;
    totalPlayersWaiting: number;
  } {
    const totalQueues = this.matchmakingQueue.size;
    const totalPlayersWaiting = Array.from(this.matchmakingQueue.values()).reduce(
      (sum, queue) => sum + queue.length,
      0
    );
    return { totalQueues, totalPlayersWaiting };
  }
}