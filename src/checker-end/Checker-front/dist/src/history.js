import { BackendAPI } from './services/BackendAPI.js';
function getCurrentUserId() {
    const userStr = localStorage.getItem('user');
    if (!userStr)
        return null;
    try {
        const user = JSON.parse(userStr);
        return user.id;
    }
    catch {
        return null;
    }
}
function formatDate(dateString) {
    if (!dateString)
        return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}
function getVariantEmoji(variant) {
    switch (variant) {
        case 'american': return '🇺🇸';
        case 'international': return '🌍';
        case 'turkish': return '🇹🇷';
        default: return '🎮';
    }
}
function renderMatchCard(match, currentUserId) {
    const card = document.createElement('div');
    card.className = 'bg-white/5 rounded-lg p-4 hover:bg-white/10 transition';
    card.dataset.variant = match.variant || 'american';
    const isPlayer1 = match.player1_id === currentUserId;
    const isPlayer2 = match.player2_id === currentUserId;
    const didWin = match.winner_id === currentUserId;
    const isDraw = match.winner_id === null;
    let resultClass = '';
    let resultText = '';
    if (isDraw) {
        resultClass = 'text-gray-400';
        resultText = '⚖️ Draw';
    }
    else if (didWin) {
        resultClass = 'text-green-400 font-semibold';
        resultText = '✓ Won';
    }
    else {
        resultClass = 'text-red-400';
        resultText = '✗ Lost';
    }
    const player1Display = isPlayer1 ? '<span class="text-blue-400 font-semibold">You</span>' : `<span class="text-gray-400">User ${match.player1_id}</span>`;
    const player2Display = isPlayer2 ? '<span class="text-blue-400 font-semibold">You</span>' : `<span class="text-gray-400">User ${match.player2_id}</span>`;
    const timerDisplay = match.game_timer && match.game_timer > 0
        ? `⏱️ ${match.game_timer}min`
        : 'No Timer';
    const dateDisplay = formatDate(match.time || match.created_at);
    card.innerHTML = `
    <div class="flex items-center justify-between gap-3">
      <!-- Left: Match Info -->
      <div class="flex-1">
        <div class="flex items-center gap-3 mb-2">
          <span class="px-2 py-0.5 bg-purple-600 rounded text-xs font-mono">#${match.id}</span>
          <span class="${resultClass}">${resultText}</span>
        </div>
        <div>
          ${player1Display} <span class="text-gray-500">vs</span> ${player2Display}
        </div>
      </div>
      <!-- Right: Details -->
      <div class="flex items-center gap-3 text-gray-400">
        <span>${getVariantEmoji(match.variant || 'american')} ${match.variant || 'American'}</span>
        <span>${timerDisplay}</span>
        <span>${dateDisplay}</span>
      </div>
    </div>
  `;
    return card;
}
function updateStats(matches, currentUserId) {
    const totalMatches = matches.length;
    const wins = matches.filter(m => m.winner_id === currentUserId).length;
    const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;
    document.getElementById('total-matches').textContent = totalMatches.toString();
    document.getElementById('total-wins').textContent = wins.toString();
    document.getElementById('win-rate').textContent = `${winRate}%`;
}
function showElement(id) {
    document.getElementById(id)?.classList.remove('hidden');
}
function hideElement(id) {
    document.getElementById(id)?.classList.add('hidden');
}
async function loadMatches() {
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error');
    const emptyEl = document.getElementById('empty');
    const matchesContainer = document.getElementById('matches-container');
    const matchesList = document.getElementById('matches-list');
    try {
        const userId = getCurrentUserId();
        if (!userId) {
            throw new Error('Please login first');
        }
        const api = BackendAPI.getInstance();
        const response = await api.getUserMatches(userId);
        hideElement('loading');
        if (!response.success) {
            throw new Error(response.error || 'Failed to load matches');
        }
        const matches = response.data || [];
        if (matches.length === 0) {
            showElement('empty');
            return;
        }
        updateStats(matches, userId);
        const sortedMatches = matches.sort((a, b) => new Date(b.time || b.created_at).getTime() - new Date(a.time || a.created_at).getTime());
        sortedMatches.forEach((match) => {
            const card = renderMatchCard(match, userId);
            matchesList?.appendChild(card);
        });
        showElement('matches-container');
    }
    catch (error) {
        hideElement('loading');
        const errorMessage = document.getElementById('error-message');
        if (errorMessage) {
            errorMessage.textContent = error instanceof Error ? error.message : 'Unknown error occurred';
        }
        showElement('error');
        console.error('Error loading matches:', error);
    }
}
document.addEventListener('DOMContentLoaded', () => {
    loadMatches();
    setupFilters();
});
function setupFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const variant = btn.getAttribute('data-variant');
            filterMatches(variant);
        });
    });
}
function filterMatches(variant) {
    const cards = document.querySelectorAll('#matches-list > div');
    cards.forEach(card => {
        const cardElement = card;
        if (variant === 'all') {
            cardElement.style.display = '';
        }
        else {
            const cardVariant = cardElement.dataset.variant;
            cardElement.style.display = cardVariant === variant ? '' : 'none';
        }
    });
    updateFilteredStats(variant);
}
function updateFilteredStats(variant) {
    const cards = document.querySelectorAll('#matches-list > div');
    let visibleMatches = 0;
    let visibleWins = 0;
    cards.forEach(card => {
        const cardElement = card;
        if (cardElement.style.display !== 'none') {
            visibleMatches++;
            const winElement = cardElement.querySelector('.text-green-400');
            if (winElement)
                visibleWins++;
        }
    });
    const winRate = visibleMatches > 0 ? Math.round((visibleWins / visibleMatches) * 100) : 0;
    document.getElementById('total-matches').textContent = visibleMatches.toString();
    document.getElementById('total-wins').textContent = visibleWins.toString();
    document.getElementById('win-rate').textContent = `${winRate}%`;
}
//# sourceMappingURL=history.js.map