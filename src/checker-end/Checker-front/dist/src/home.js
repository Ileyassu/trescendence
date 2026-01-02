import { MatchmakingAPI } from "./matchmaking/MatchmakingAPI.js";
class HomeManager {
    settings = {
        mode: 'local',
        difficulty: 'easy',
        variant: 'american',
        timerEnabled: false,
        timerMinutes: 10,
        splitScreen: false
    };
    matchmakingAPI = null;
    isSearching = false;
    modeBtns;
    diffBtns;
    variantBtns;
    timerBtns;
    splitScreenBtn;
    startBtn;
    aiSection;
    timerSection;
    splitScreenSection;
    onlineSection;
    searchingStatus;
    cancelSearchBtn;
    constructor() {
        this.ensureGuestId();
        this.initializeDOM();
        this.setupEventListeners();
        this.connectToMatchmakingServer();
    }
    ensureGuestId() {
        let userId = localStorage.getItem('userId');
        if (!userId) {
            userId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            localStorage.setItem('userId', userId);
            console.log('🆕 Generated guest ID:', userId);
        }
        else {
            console.log(' Using existing guest ID:', userId);
        }
    }
    initializeDOM() {
        this.modeBtns = document.querySelectorAll('.mode-btn');
        this.diffBtns = document.querySelectorAll('.diff-btn');
        this.variantBtns = document.querySelectorAll('.variant-btn');
        this.timerBtns = document.querySelectorAll('.timer-btn');
        this.splitScreenBtn = document.querySelector('.split-screen-btn');
        this.startBtn = document.getElementById('start-game');
        this.aiSection = document.querySelector('.ai-section');
        this.timerSection = document.querySelector('.timer-section');
        this.splitScreenSection = document.querySelector('.split-screen-section');
        this.onlineSection = document.querySelector('.online-section');
        this.searchingStatus = document.getElementById('searching-status');
        this.cancelSearchBtn = document.getElementById('cancel-search-btn');
    }
    async connectToMatchmakingServer() {
        try {
            this.matchmakingAPI = new MatchmakingAPI();
            await this.matchmakingAPI.connect();
            this.matchmakingAPI.startKeepalive();
            console.log(' Connected to matchmaking server');
            this.updateConnectionStatus(true);
            this.setupMatchmakingEvents();
        }
        catch (error) {
            console.error('❌ Failed to connect to matchmaking server:', error);
            this.updateConnectionStatus(false);
        }
    }
    setupMatchmakingEvents() {
        if (!this.matchmakingAPI)
            return;
        this.matchmakingAPI.onMatchFound((data) => {
            console.log('🎮 Match found!', data);
            this.isSearching = false;
            let myUserId = localStorage.getItem('userId');
            if (!myUserId) {
                myUserId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
                localStorage.setItem('userId', myUserId);
                console.log('👤 Created guest user:', myUserId);
            }
            let myUserIdNum;
            if (myUserId.startsWith('guest_')) {
                myUserIdNum = parseInt(myUserId.split('_')[1]) % 100000;
            }
            else {
                myUserIdNum = parseInt(myUserId);
            }
            if (isNaN(myUserIdNum)) {
                console.error('❌ Invalid userId format:', myUserId);
                alert('❌ Invalid user session. Please refresh the page.');
                window.location.reload();
                return;
            }
            const opponentUserId = data.opponent?.userId;
            if (!opponentUserId) {
                console.warn('⚠️ No opponent userId found in match data');
            }
            const opponentUserIdNum = opponentUserId ? parseInt(opponentUserId) : null;
            const matchInfo = {
                ...data,
                socketId: this.matchmakingAPI.socket?.id,
                player1Id: data.color === 'red' ? myUserIdNum : opponentUserIdNum,
                player2Id: data.color === 'blue' ? myUserIdNum : opponentUserIdNum,
                myUserId: myUserIdNum,
                opponentUserId: opponentUserIdNum
            };
            console.log('📋 Match info:', {
                myColor: data.color,
                myUserId: myUserIdNum,
                opponentUserId: opponentUserIdNum,
                player1Id: matchInfo.player1Id,
                player2Id: matchInfo.player2Id
            });
            localStorage.setItem('onlineMatchData', JSON.stringify(matchInfo));
            console.log('🔄 Navigating to game page with online=true...');
            window.location.href = '/game.html?online=true';
        });
        this.matchmakingAPI.onError((error) => {
            console.error('⚠️ Matchmaking error:', error);
            alert(`Error: ${error.message || 'Failed to search for match'}`);
            this.isSearching = false;
            this.hideSearchingStatus();
        });
    }
    setupEventListeners() {
        this.modeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-mode');
                this.setMode(mode);
            });
        });
        this.diffBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const difficulty = btn.getAttribute('data-difficulty');
                this.setDifficulty(difficulty);
            });
        });
        this.variantBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const variant = btn.getAttribute('data-variant');
                this.setVariant(variant);
            });
        });
        this.timerBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                const timerValue = btn.getAttribute('data-timer');
                this.setTimer(timerValue);
            });
        });
        if (this.splitScreenBtn) {
            this.splitScreenBtn.addEventListener('click', () => {
                this.toggleSplitScreen();
            });
        }
        this.startBtn.addEventListener('click', () => {
            if (this.settings.mode === 'online') {
                this.handleOnlineSearch();
            }
            else {
                this.startGame();
            }
        });
        if (this.cancelSearchBtn) {
            this.cancelSearchBtn.addEventListener('click', () => {
                this.handleCancelSearch();
            });
        }
    }
    setMode(mode) {
        this.settings.mode = mode;
        this.modeBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-mode') === mode) {
                btn.classList.add('active');
            }
        });
        if (mode === 'ai') {
            this.aiSection.style.display = 'block';
            setTimeout(() => this.aiSection.classList.add('show'), 10);
            if (this.splitScreenSection) {
                this.splitScreenSection.classList.remove('show');
                setTimeout(() => this.splitScreenSection.style.display = 'none', 400);
            }
            if (this.timerSection) {
                this.timerSection.classList.remove('show');
                setTimeout(() => this.timerSection.style.display = 'none', 400);
            }
            if (this.onlineSection) {
                this.onlineSection.style.display = 'none';
            }
            this.settings.splitScreen = false;
            this.settings.timerEnabled = false;
        }
        else if (mode === 'online') {
            this.aiSection.classList.remove('show');
            setTimeout(() => this.aiSection.style.display = 'none', 400);
            if (this.splitScreenSection) {
                this.splitScreenSection.classList.remove('show');
                setTimeout(() => this.splitScreenSection.style.display = 'none', 400);
            }
            if (this.onlineSection) {
                this.onlineSection.style.display = 'block';
                setTimeout(() => this.onlineSection.classList.add('show'), 10);
            }
            if (this.timerSection) {
                this.timerSection.style.display = 'block';
                setTimeout(() => this.timerSection.classList.add('show'), 10);
            }
            delete this.settings.difficulty;
            this.settings.splitScreen = false;
            if (this.splitScreenBtn) {
                this.splitScreenBtn.classList.remove('active');
                this.splitScreenBtn.innerHTML = '<span class="icon">🖥️</span><span>Split Screen: OFF</span>';
            }
        }
        else {
            this.aiSection.classList.remove('show');
            setTimeout(() => this.aiSection.style.display = 'none', 400);
            if (this.splitScreenSection) {
                this.splitScreenSection.style.display = 'block';
                setTimeout(() => this.splitScreenSection.classList.add('show'), 10);
            }
            if (this.timerSection) {
                this.timerSection.style.display = 'block';
                setTimeout(() => this.timerSection.classList.add('show'), 10);
            }
            if (this.onlineSection) {
                this.onlineSection.style.display = 'none';
            }
            delete this.settings.difficulty;
        }
        this.updateStartButton();
    }
    handleOnlineSearch() {
        if (!this.matchmakingAPI?.isConnected()) {
            alert('❌ Not connected to server. Please refresh the page.');
            return;
        }
        if (this.isSearching) {
            this.handleCancelSearch();
            return;
        }
        this.isSearching = true;
        this.showSearchingStatus();
        localStorage.setItem('onlineMatchData', JSON.stringify({
            searching: true,
            settings: {
                variant: this.settings.variant,
                timerMinutes: this.settings.timerEnabled ? this.settings.timerMinutes : undefined
            }
        }));
        try {
            this.matchmakingAPI.searchForMatch({
                variant: this.settings.variant,
                timerMinutes: this.settings.timerEnabled ? this.settings.timerMinutes : undefined
            });
            console.log('🔍 Searching for match...');
        }
        catch (error) {
            console.error('Failed to start search:', error);
            alert(`Failed to search: ${error.message}`);
            this.isSearching = false;
            this.hideSearchingStatus();
        }
    }
    handleCancelSearch() {
        if (!this.matchmakingAPI)
            return;
        this.matchmakingAPI.cancelSearch();
        this.isSearching = false;
        this.hideSearchingStatus();
        console.log('❌ Search cancelled');
    }
    showSearchingStatus() {
        if (this.searchingStatus) {
            this.searchingStatus.style.display = 'block';
        }
        this.updateStartButton();
    }
    hideSearchingStatus() {
        if (this.searchingStatus) {
            this.searchingStatus.style.display = 'none';
        }
        this.updateStartButton();
    }
    setDifficulty(difficulty) {
        this.settings.difficulty = difficulty;
        this.diffBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-difficulty') === difficulty) {
                btn.classList.add('active');
            }
        });
    }
    setVariant(variant) {
        this.settings.variant = variant;
        this.variantBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-variant') === variant) {
                btn.classList.add('active');
            }
        });
    }
    setTimer(timerValue) {
        if (timerValue === 'off') {
            this.settings.timerEnabled = false;
            delete this.settings.timerMinutes;
        }
        else {
            this.settings.timerEnabled = true;
            this.settings.timerMinutes = parseInt(timerValue || '10');
        }
        this.timerBtns.forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-timer') === timerValue) {
                btn.classList.add('active');
            }
        });
    }
    toggleSplitScreen() {
        this.settings.splitScreen = !this.settings.splitScreen;
        if (this.splitScreenBtn) {
            if (this.settings.splitScreen) {
                this.splitScreenBtn.classList.add('active');
                this.splitScreenBtn.innerHTML = '<span class="icon">📺</span><span>Split Screen: ON</span>';
            }
            else {
                this.splitScreenBtn.classList.remove('active');
                this.splitScreenBtn.innerHTML = '<span class="icon">🖥️</span><span>Split Screen: OFF</span>';
            }
        }
    }
    startGame() {
        localStorage.setItem('gameSettings', JSON.stringify(this.settings));
        console.log('🎮 Starting', this.settings.mode, 'game');
        window.location.href = '/game.html';
    }
    updateStartButton() {
        if (this.settings.mode === 'online') {
            if (this.isSearching) {
                this.startBtn.textContent = '❌ Cancel Search';
                this.startBtn.style.background = 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)';
            }
            else {
                this.startBtn.textContent = '🔍 Search for Match';
                this.startBtn.style.background = 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';
            }
        }
        else {
            this.startBtn.innerHTML = '<span>Start Game 🚀</span>';
            this.startBtn.style.background = 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)';
        }
    }
    updateConnectionStatus(connected) {
        const statusIndicator = document.getElementById('server-status');
        if (statusIndicator) {
            statusIndicator.textContent = connected ? '🟢 Server Online' : '🔴 Server Offline';
            statusIndicator.style.color = connected ? '#4ade80' : '#f87171';
        }
    }
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new HomeManager();
    }, { once: true });
}
else {
    new HomeManager();
}
//# sourceMappingURL=home.js.map