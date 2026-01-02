import { OnlineCheckersGame } from './OnlineGame.js';
let gameInstance = null;
let isInitializing = false;
function initializeGame() {
    if (gameInstance) {
        console.warn('⚠️ Game already initialized, skipping...');
        return;
    }
    if (isInitializing) {
        console.warn('⚠️ Game initialization in progress, skipping...');
        return;
    }
    isInitializing = true;
    console.log('🚀 Initializing game (ONCE)...');
    try {
        gameInstance = new OnlineCheckersGame();
        console.log('✅ Game instance created successfully');
    }
    catch (error) {
        console.error('❌ Failed to create game instance:', error);
        isInitializing = false;
    }
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        console.log('📄 DOM loaded, initializing game...');
        initializeGame();
    }, { once: true });
}
else {
    console.log('📄 DOM already loaded, initializing game...');
    initializeGame();
}
window.__gameInstance = gameInstance;
//# sourceMappingURL=main.js.map