import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { createElement, Trophy, Users } from "lucide";
import { logger } from "@/utils/logger";
import { getCachedUser } from "@/utils/api";
import { showWaitingQueue } from "@/components/WaitingQueue";
import {
  Tournament,
  getActiveTournaments,
  getUpcomingTournaments,
  getCompletedTournaments,
  createTournament,
  joinTournament,
  leaveTournament,
  startTournament,
  cancelTournament,
  getTournamentParticipants,
  getTournamentBracket,
  checkParticipation,
  sendMatchInvite,
} from "@/utils/tournamentApi";

export function Tournaments() {
  let activeTournaments: Tournament[] = [];
  let upcomingTournaments: Tournament[] = [];
  let completedTournaments: Tournament[] = [];
  const currentUser = getCachedUser();

  const container = (
    <div class="flex min-h-screen relative bg-black">
      {/* Animated Grid Background */}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 0;"
      >
        <div
          class="absolute inset-0 animate-grid"
          style="background-image: linear-gradient(to right, rgba(139, 92, 246, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.5) 1px, transparent 1px); background-size: 80px 80px; opacity: 0.4; height: 200%;"
        ></div>
      </div>

      {/* Background Effects */}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 1;"
      >
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute top-1/3 right-1/4 w-72 h-72 bg-pink-500/5 rounded-full blur-[140px]"></div>
      </div>

      {/* Sidebar */}
      <div style="position: relative; z-index: 10;">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div
        class="flex-1 flex flex-col"
        style="position: relative; z-index: 10;"
      >
        <Header />

        <main class="flex-1 p-8">
          <div class="max-w-7xl mx-auto">
            {/* Page Title */}
            <div class="mb-8">
              <h1 class="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                <span id="trophy-icon"></span>
                Tournaments
              </h1>
              <p class="text-secondary-text text-sm">
                Join competitive tournaments and prove your skills
              </p>
            </div>

            {/* Create Tournament Button */}
            <div class="mb-6">
              <button
                id="create-tournament-btn"
                class="px-6 py-3 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-bold rounded-xl transition-all duration-200 shadow-lg shadow-primary/20 flex items-center gap-2"
              >
                <span id="add-icon"></span>
                Create Tournament
              </button>
            </div>

            {/* Tournament Tabs */}
            <div class="mb-6">
              <div class="flex gap-2 border-b border-white/10">
                <button
                  class="tournament-tab px-6 py-3 text-white font-semibold border-b-2 border-primary transition-all"
                  data-tab="active"
                >
                  Active Tournaments
                </button>
                <button
                  class="tournament-tab px-6 py-3 text-secondary-text font-semibold border-b-2 border-transparent hover:text-white transition-all"
                  data-tab="upcoming"
                >
                  Registration Open
                </button>
                <button
                  class="tournament-tab px-6 py-3 text-secondary-text font-semibold border-b-2 border-transparent hover:text-white transition-all"
                  data-tab="completed"
                >
                  Completed
                </button>
              </div>
            </div>

            {/* Tournament Content */}
            <div id="tournament-content" class="space-y-6">
              {/* Active Tournaments Tab */}
              <div id="active-tab" class="tournament-tab-content">
                <div
                  class="grid grid-cols-1 lg:grid-cols-2 gap-6"
                  id="active-tournaments-list"
                >
                  <div class="col-span-full text-center py-12">
                    <div class="text-secondary-text text-sm">
                      Loading tournaments...
                    </div>
                  </div>
                </div>
              </div>

              {/* Upcoming Tournaments Tab */}
              <div id="upcoming-tab" class="tournament-tab-content hidden">
                <div
                  class="grid grid-cols-1 lg:grid-cols-2 gap-6"
                  id="upcoming-tournaments-list"
                >
                  <div class="col-span-full text-center py-12">
                    <div class="text-secondary-text text-sm">
                      Loading tournaments...
                    </div>
                  </div>
                </div>
              </div>

              {/* Completed Tournaments Tab */}
              <div id="completed-tab" class="tournament-tab-content hidden">
                <div
                  class="grid grid-cols-1 gap-6"
                  id="completed-tournaments-list"
                >
                  <div class="col-span-full text-center py-12">
                    <div class="text-secondary-text text-sm">
                      Loading tournaments...
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  ) as HTMLElement;

  // Add icons
  const trophyIcon = container.querySelector("#trophy-icon");
  if (trophyIcon) {
    const icon = createElement(Trophy, {
      size: 32,
      strokeWidth: 2.5,
      color: "#8b5cf6",
    });
    trophyIcon.appendChild(icon);
  }

  const addIcon = container.querySelector("#add-icon");
  if (addIcon) {
    const icon = createElement(Users, { size: 20, strokeWidth: 2 });
    addIcon.appendChild(icon);
  }

  // Tab switching
  const tabs = container.querySelectorAll(".tournament-tab");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const tabName = (tab as HTMLElement).dataset.tab;

      // Update tab styles
      tabs.forEach((t) => {
        t.classList.remove("border-primary", "text-white");
        t.classList.add("border-transparent", "text-secondary-text");
      });
      tab.classList.add("border-primary", "text-white");
      tab.classList.remove("border-transparent", "text-secondary-text");

      // Show/hide tab content
      container
        .querySelectorAll(".tournament-tab-content")
        .forEach((content) => {
          content.classList.add("hidden");
        });
      container.querySelector(`#${tabName}-tab`)?.classList.remove("hidden");
    });
  });

  // Format date helper
  function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Get status badge
  function getStatusBadge(status: string): string {
    const badges: Record<string, string> = {
      registration: "bg-blue-500/20 text-blue-400 border border-blue-500/30",
      in_progress: "bg-green-500/20 text-green-400 border border-green-500/30",
      completed: "bg-gray-500/20 text-gray-400 border border-gray-500/30",
      cancelled: "bg-red-500/20 text-red-400 border border-red-500/30",
    };
    const labels: Record<string, string> = {
      registration: "Registration Open",
      in_progress: "In Progress",
      completed: "Completed",
      cancelled: "Cancelled",
    };
    return `<span class="px-3 py-1 text-xs font-semibold rounded-full ${
      badges[status] || badges.registration
    }">${labels[status] || status}</span>`;
  }

  // Render tournament card
  function renderTournamentCard(
    tournament: Tournament,
    isParticipant: boolean
  ): string {
    const isCreator = currentUser?.id === tournament.creator_id;
    const canJoin =
      tournament.status === "registration" &&
      !isParticipant &&
      tournament.current_participants < tournament.max_participants;
    const canLeave =
      tournament.status === "registration" && isParticipant && !isCreator;
    const canStart =
      isCreator &&
      tournament.status === "registration" &&
      tournament.current_participants >= 2;
    const canCancel = isCreator && tournament.status === "registration";

    return `
      <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6 hover:border-primary/40 transition-all">
        <div class="flex justify-between items-start mb-4">
          <div>
            <h3 class="text-xl font-bold text-white mb-2">${
              tournament.name
            }</h3>
            <div class="flex items-center gap-2 flex-wrap">
              ${getStatusBadge(tournament.status)}
              ${
                tournament.status === "in_progress"
                  ? `<span class="text-secondary-text text-xs">Round ${tournament.current_round}/${tournament.total_rounds}</span>`
                  : ""
              }
              ${
                isParticipant
                  ? '<span class="px-2 py-0.5 text-xs font-semibold rounded-full bg-primary/20 text-primary border border-primary/30">Joined</span>'
                  : ""
              }
              ${
                isCreator
                  ? '<span class="px-2 py-0.5 text-xs font-semibold rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">Creator</span>'
                  : ""
              }
            </div>
          </div>
          <div class="text-right">
            ${
              tournament.prize
                ? `<div class="text-primary font-bold text-lg">${tournament.prize}</div><div class="text-secondary-text text-xs">Prize Pool</div>`
                : ""
            }
          </div>
        </div>

        ${
          tournament.description
            ? `<p class="text-secondary-text text-sm mb-4">${tournament.description}</p>`
            : ""
        }

        <div class="grid grid-cols-2 gap-4 mb-4">
          <div class="bg-black/30 rounded-lg p-3">
            <div class="text-secondary-text text-xs mb-1">Participants</div>
            <div class="text-white font-bold">${
              tournament.current_participants
            }/${tournament.max_participants}</div>
          </div>
          <div class="bg-black/30 rounded-lg p-3">
            <div class="text-secondary-text text-xs mb-1">Start Date</div>
            <div class="text-white font-bold text-sm">${formatDate(
              tournament.start_date
            )}</div>
          </div>
        </div>

        <div class="text-secondary-text text-xs mb-4">
          Created by <span class="text-white">${
            tournament.creator_username
          }</span>
        </div>

        <div class="flex gap-3 flex-wrap">
          ${
            tournament.status === "in_progress" ||
            tournament.status === "completed"
              ? `
            <button class="view-bracket-btn flex-1 px-4 py-2 bg-primary/20 text-primary border border-primary/40 rounded-lg font-semibold text-sm hover:bg-primary/30 transition-all" data-id="${tournament.id}">
              View Bracket
            </button>
          `
              : ""
          }

          ${
            canJoin
              ? `
            <button class="join-btn flex-1 px-4 py-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-semibold text-sm rounded-lg transition-all shadow-lg shadow-primary/20" data-id="${tournament.id}">
              Join Tournament
            </button>
          `
              : ""
          }

          ${
            canLeave
              ? `
            <button class="leave-btn px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/40 rounded-lg font-semibold text-sm transition-all" data-id="${tournament.id}">
              Leave
            </button>
          `
              : ""
          }

          ${
            canStart
              ? `
            <button class="start-btn px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-500/90 hover:to-green-600/90 text-white font-semibold text-sm rounded-lg transition-all shadow-lg shadow-green-500/20" data-id="${tournament.id}">
              Start Tournament
            </button>
          `
              : ""
          }

          ${
            canCancel
              ? `
            <button class="cancel-btn px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/40 rounded-lg font-semibold text-sm transition-all" data-id="${tournament.id}">
              Cancel
            </button>
          `
              : ""
          }

          <button class="details-btn px-4 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg font-semibold text-sm transition-all" data-id="${
            tournament.id
          }">
            Details
          </button>
        </div>
      </div>
    `;
  }

  // Render completed tournament card
  function renderCompletedCard(tournament: Tournament): string {
    return `
      <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6 hover:border-primary/40 transition-all">
        <div class="flex justify-between items-center">
          <div>
            <h3 class="text-xl font-bold text-white mb-2">${
              tournament.name
            }</h3>
            <div class="flex items-center gap-4 text-sm text-secondary-text">
              <span>${tournament.max_participants} players</span>
              <span>•</span>
              <span>Completed ${formatDate(
                tournament.completed_at || tournament.created_at
              )}</span>
            </div>
          </div>
          <div class="text-right">
            ${
              tournament.winner_username
                ? `
              <div class="text-secondary-text text-xs mb-1">Winner</div>
              <div class="text-primary font-bold text-lg flex items-center gap-2">
                <span>🏆</span>
                ${tournament.winner_username}
              </div>
            `
                : ""
            }
          </div>
        </div>
        <div class="mt-4">
          <button class="view-bracket-btn px-4 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg font-semibold text-sm transition-all" data-id="${
            tournament.id
          }">
            View Bracket
          </button>
        </div>
      </div>
    `;
  }

  // Attach event listeners to tournament cards
  function attachCardListeners() {
    // Join buttons
    container.querySelectorAll(".join-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = parseInt((btn as HTMLElement).dataset.id!);
        try {
          await joinTournament(id);
          loadTournaments();
        } catch (error: any) {
          alert(error.message || "Failed to join tournament");
        }
      });
    });

    // Leave buttons
    container.querySelectorAll(".leave-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = parseInt((btn as HTMLElement).dataset.id!);
        if (confirm("Are you sure you want to leave this tournament?")) {
          try {
            await leaveTournament(id);
            loadTournaments();
          } catch (error: any) {
            alert(error.message || "Failed to leave tournament");
          }
        }
      });
    });

    // Start buttons
    container.querySelectorAll(".start-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = parseInt((btn as HTMLElement).dataset.id!);
        if (
          confirm(
            "Are you sure you want to start the tournament? Registration will be closed."
          )
        ) {
          try {
            await startTournament(id);
            loadTournaments();
          } catch (error: any) {
            alert(error.message || "Failed to start tournament");
          }
        }
      });
    });

    // Cancel buttons
    container.querySelectorAll(".cancel-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = parseInt((btn as HTMLElement).dataset.id!);
        if (confirm("Are you sure you want to cancel this tournament?")) {
          try {
            await cancelTournament(id);
            loadTournaments();
          } catch (error: any) {
            alert(error.message || "Failed to cancel tournament");
          }
        }
      });
    });

    // View Bracket buttons
    container.querySelectorAll(".view-bracket-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = parseInt((btn as HTMLElement).dataset.id!);
        showBracketModal(id);
      });
    });

    // Details buttons
    container.querySelectorAll(".details-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = parseInt((btn as HTMLElement).dataset.id!);
        showDetailsModal(id);
      });
    });
  }

  // Render tournaments
  async function renderTournaments(
    tournaments: Tournament[],
    listId: string,
    emptyMessage: string,
    isCompleted = false
  ) {
    const list = container.querySelector(`#${listId}`);
    if (!list) return;

    if (tournaments.length === 0) {
      list.innerHTML = `
        <div class="col-span-full text-center py-12">
          <div class="text-secondary-text text-sm">${emptyMessage}</div>
        </div>
      `;
      return;
    }

    // Check participation for each tournament
    const cards = await Promise.all(
      tournaments.map(async (tournament) => {
        if (isCompleted) {
          return renderCompletedCard(tournament);
        }
        let isParticipant = false;
        try {
          isParticipant = await checkParticipation(tournament.id);
        } catch (e) {
          logger.error("Failed to check participation:", e);
        }
        return renderTournamentCard(tournament, isParticipant);
      })
    );

    list.innerHTML = cards.join("");
    attachCardListeners();
  }

  // Load all tournaments
  async function loadTournaments() {
    try {
      // Load active (in_progress) tournaments
      activeTournaments = await getActiveTournaments();
      const inProgress = activeTournaments.filter(
        (t) => t.status === "in_progress"
      );
      renderTournaments(
        inProgress,
        "active-tournaments-list",
        "No active tournaments"
      );

      // Load upcoming (registration) tournaments
      upcomingTournaments = await getUpcomingTournaments();
      renderTournaments(
        upcomingTournaments,
        "upcoming-tournaments-list",
        "No tournaments open for registration"
      );

      // Load completed tournaments
      completedTournaments = await getCompletedTournaments();
      renderTournaments(
        completedTournaments,
        "completed-tournaments-list",
        "No completed tournaments yet",
        true
      );
    } catch (error) {
      logger.error("Failed to load tournaments:", error);
    }
  }

  // Show bracket modal
  async function showBracketModal(tournamentId: number) {
    try {
      const data = await getTournamentBracket(tournamentId);
      const { tournament, bracket, totalRounds } = data;

      const modal = document.createElement("div");
      modal.id = "tournament-bracket-modal";
      modal.className =
        "fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4";

      // Check if current user is in any pending match
      const isUserInMatch = (match: any) => {
        return (
          currentUser &&
          (match.player1_id === currentUser.id ||
            match.player2_id === currentUser.id)
        );
      };

      // Generate bracket HTML
      let bracketHTML = "";
      for (let round = 1; round <= totalRounds; round++) {
        const matches = bracket[round] || [];
        const roundName =
          round === totalRounds
            ? "Final"
            : round === totalRounds - 1
            ? "Semi-Finals"
            : `Round ${round}`;

        bracketHTML += `
          <div class="flex flex-col gap-4">
            <h4 class="text-white font-semibold text-center mb-2">${roundName}</h4>
            ${matches
              .map((match) => {
                const canPlay =
                  match.status === "pending" &&
                  match.player1_id &&
                  match.player2_id &&
                  isUserInMatch(match);
                return `
              <div class="bg-black/40 border border-white/10 rounded-lg p-3 min-w-[200px]" data-match-id="${
                match.id
              }">
                <div class="flex justify-between items-center mb-2 ${
                  match.winner_id === match.player1_id
                    ? "text-green-400"
                    : "text-white"
                }">
                  <span class="text-sm">${
                    match.player1_username || "TBD"
                  }</span>
                  <span class="font-bold">${match.player1_score}</span>
                </div>
                <div class="border-t border-white/10"></div>
                <div class="flex justify-between items-center mt-2 ${
                  match.winner_id === match.player2_id
                    ? "text-green-400"
                    : "text-white"
                }">
                  <span class="text-sm">${
                    match.player2_username || "TBD"
                  }</span>
                  <span class="font-bold">${match.player2_score}</span>
                </div>
                ${
                  match.status === "completed"
                    ? '<div class="text-xs text-green-400 text-center mt-2">✓ Complete</div>'
                    : match.status === "pending" &&
                      match.player1_id &&
                      match.player2_id
                    ? `<div class="mt-3">
                        ${
                          canPlay
                            ? `<button class="play-match-btn w-full px-3 py-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-semibold text-xs rounded-lg transition-all" data-match-id="${
                                match.id
                              }" data-tournament-id="${tournamentId}" data-tournament-name="${
                                tournament.name
                              }" data-opponent-id="${
                                match.player1_id === currentUser?.id
                                  ? match.player2_id
                                  : match.player1_id
                              }" data-opponent-name="${
                                match.player1_id === currentUser?.id
                                  ? match.player2_username
                                  : match.player1_username
                              }" data-is-player1="${
                                match.player1_id === currentUser?.id
                              }">
                              🎮 Play Match
                            </button>`
                            : '<div class="text-xs text-yellow-400 text-center">Awaiting players</div>'
                        }
                      </div>`
                    : ""
                }
              </div>
            `;
              })
              .join("")}
          </div>
        `;
      }

      modal.innerHTML = `
        <div class="bg-black/95 border border-white/10 rounded-2xl max-w-6xl w-full max-h-[90vh] overflow-auto shadow-2xl">
          <div class="sticky top-0 bg-black/95 border-b border-white/10 p-6 flex justify-between items-center">
            <div>
              <h2 class="text-2xl font-bold text-white">${tournament.name}</h2>
              <p class="text-secondary-text text-sm mt-1">Tournament Bracket</p>
            </div>
            <button id="close-bracket-modal" class="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
          <div class="p-6">
            <div class="flex gap-8 overflow-x-auto pb-4">
              ${bracketHTML}
            </div>
            ${
              tournament.winner_username
                ? `
              <div class="mt-6 text-center">
                <div class="text-2xl mb-2">🏆</div>
                <div class="text-primary font-bold text-xl">Winner: ${tournament.winner_username}</div>
              </div>
            `
                : ""
            }
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      modal
        .querySelector("#close-bracket-modal")
        ?.addEventListener("click", () => modal.remove());
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.remove();
      });

      // Add Play Match button handlers
      modal.querySelectorAll(".play-match-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const matchId = parseInt((btn as HTMLElement).dataset.matchId!);
          const opponentName =
            (btn as HTMLElement).dataset.opponentName || "Opponent";
          const tournamentIdAttr = (btn as HTMLElement).dataset.tournamentId;
          const tournamentNameAttr = (btn as HTMLElement).dataset
            .tournamentName;
          const isPlayer1Attr =
            (btn as HTMLElement).dataset.isPlayer1 === "true";

          // Update button to show sending state
          const originalHTML = btn.innerHTML;
          btn.innerHTML = `<span class="animate-pulse">Sending invitation...</span>`;
          (btn as HTMLButtonElement).disabled = true;

          try {
            // Send invitation to opponent
            await sendMatchInvite(matchId);

            // Close the bracket modal
            modal.remove();

            // Show waiting queue modal
            showWaitingQueue({
              matchId: matchId,
              tournamentId: tournamentIdAttr ? parseInt(tournamentIdAttr) : 0,
              tournamentName: tournamentNameAttr || "Tournament",
              opponentName: opponentName,
              isPlayer1: isPlayer1Attr,
            });
          } catch (error: any) {
            // Restore button on error
            btn.innerHTML = originalHTML;
            (btn as HTMLButtonElement).disabled = false;
            alert(error.message || "Failed to send invitation");
          }
        });
      });
    } catch (error: any) {
      alert(error.message || "Failed to load bracket");
    }
  }

  // Show details modal
  async function showDetailsModal(tournamentId: number) {
    try {
      const participants = await getTournamentParticipants(tournamentId);
      const tournament = [
        ...activeTournaments,
        ...upcomingTournaments,
        ...completedTournaments,
      ].find((t) => t.id === tournamentId);

      if (!tournament) {
        alert("Tournament not found");
        return;
      }

      const modal = document.createElement("div");
      modal.className =
        "fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4";

      modal.innerHTML = `
        <div class="bg-black/95 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-auto shadow-2xl">
          <div class="sticky top-0 bg-black/95 border-b border-white/10 p-6 flex justify-between items-center">
            <div>
              <h2 class="text-2xl font-bold text-white">${tournament.name}</h2>
              <p class="text-secondary-text text-sm mt-1">Tournament Details</p>
            </div>
            <button id="close-details-modal" class="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>
          <div class="p-6 space-y-6">
            <div class="grid grid-cols-2 gap-4">
              <div class="bg-black/30 rounded-lg p-4">
                <div class="text-secondary-text text-xs mb-1">Status</div>
                ${getStatusBadge(tournament.status)}
              </div>
              <div class="bg-black/30 rounded-lg p-4">
                <div class="text-secondary-text text-xs mb-1">Participants</div>
                <div class="text-white font-bold">${
                  tournament.current_participants
                }/${tournament.max_participants}</div>
              </div>
              <div class="bg-black/30 rounded-lg p-4">
                <div class="text-secondary-text text-xs mb-1">Start Date</div>
                <div class="text-white font-bold text-sm">${formatDate(
                  tournament.start_date
                )}</div>
              </div>
              <div class="bg-black/30 rounded-lg p-4">
                <div class="text-secondary-text text-xs mb-1">Prize</div>
                <div class="text-primary font-bold">${
                  tournament.prize || "None"
                }</div>
              </div>
            </div>

            ${
              tournament.description
                ? `
              <div>
                <h3 class="text-white font-semibold mb-2">Description</h3>
                <p class="text-secondary-text text-sm">${tournament.description}</p>
              </div>
            `
                : ""
            }

            <div>
              <h3 class="text-white font-semibold mb-3">Participants (${
                participants.length
              })</h3>
              <div class="space-y-2 max-h-60 overflow-y-auto">
                ${
                  participants.length > 0
                    ? participants
                        .map(
                          (p, i) => `
                  <div class="flex items-center gap-3 bg-black/30 rounded-lg p-3">
                    <span class="text-secondary-text text-sm w-6">#${
                      i + 1
                    }</span>
                    ${
                      p.image_url
                        ? `<img src="${p.image_url}" class="w-8 h-8 rounded-full object-cover" onerror="this.outerHTML='<div class=\\"w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm\\">${p.username.charAt(0).toUpperCase()}</div>'" />`
                        : `<div class="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">${p.username.charAt(0).toUpperCase()}</div>`
                    }
                    <span class="text-white font-medium">${p.username}</span>
                    ${
                      p.eliminated
                        ? '<span class="ml-auto text-red-400 text-xs">Eliminated (Round ' +
                          p.eliminated_round +
                          ")</span>"
                        : ""
                    }
                    ${
                      tournament.winner_id === p.user_id
                        ? '<span class="ml-auto text-primary text-xs">🏆 Winner</span>'
                        : ""
                    }
                  </div>
                `
                        )
                        .join("")
                    : '<div class="text-secondary-text text-sm text-center py-4">No participants yet</div>'
                }
              </div>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      modal
        .querySelector("#close-details-modal")
        ?.addEventListener("click", () => modal.remove());
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.remove();
      });
    } catch (error: any) {
      alert(error.message || "Failed to load details");
    }
  }

  // Create Tournament Modal
  const createTournamentBtn = container.querySelector("#create-tournament-btn");
  if (createTournamentBtn) {
    createTournamentBtn.addEventListener("click", () => {
      showCreateTournamentModal();
    });
  }

  function showCreateTournamentModal() {
    const modal = document.createElement("div");
    modal.className =
      "fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4";
    modal.innerHTML = `
      <div class="bg-black/95 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div class="sticky top-0 bg-black/95 border-b border-white/10 p-6">
          <h2 class="text-2xl font-bold text-white">Create Tournament</h2>
          <p class="text-secondary-text text-sm mt-1">Set up a new tournament</p>
        </div>

        <form id="create-tournament-form" class="p-6 space-y-4">
          <div>
            <label class="block text-white text-sm font-medium mb-2">Tournament Name *</label>
            <input
              type="text"
              name="name"
              required
              class="w-full bg-black/40 border border-primary/20 rounded-lg px-4 py-3 text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              placeholder="Enter tournament name"
            />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-white text-sm font-medium mb-2">Max Participants *</label>
              <select
                name="maxParticipants"
                required
                class="w-full bg-black/40 border border-primary/20 rounded-lg px-4 py-3 text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              >
                <option value="4">4 Players</option>
                <option value="8" selected>8 Players</option>
                <option value="16">16 Players</option>
                <option value="32">32 Players</option>
              </select>
            </div>

            <div>
              <label class="block text-white text-sm font-medium mb-2">Start Date *</label>
              <input
                type="datetime-local"
                name="startDate"
                required
                class="w-full bg-black/40 border border-primary/20 rounded-lg px-4 py-3 text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              />
            </div>
          </div>

          <div>
            <label class="block text-white text-sm font-medium mb-2">Prize Pool</label>
            <input
              type="text"
              name="prize"
              placeholder="e.g., 1000 Points"
              class="w-full bg-black/40 border border-primary/20 rounded-lg px-4 py-3 text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
            />
          </div>

          <div>
            <label class="block text-white text-sm font-medium mb-2">Description</label>
            <textarea
              name="description"
              rows="4"
              class="w-full bg-black/40 border border-primary/20 rounded-lg px-4 py-3 text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all resize-none"
              placeholder="Enter tournament description..."
            ></textarea>
          </div>

          <div class="flex gap-3 pt-4">
            <button
              type="submit"
              class="flex-1 px-6 py-3 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary/20"
            >
              Create Tournament
            </button>
            <button
              type="button"
              id="cancel-create-tournament"
              class="px-6 py-3 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl font-semibold transition-all"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    `;

    document.body.appendChild(modal);

    // Close modal
    const cancelBtn = modal.querySelector("#cancel-create-tournament");
    cancelBtn?.addEventListener("click", () => modal.remove());

    // Backdrop click
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.remove();
    });

    // Form submit
    const form = modal.querySelector(
      "#create-tournament-form"
    ) as HTMLFormElement;
    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const formData = new FormData(form);

      try {
        await createTournament(
          formData.get("name") as string,
          parseInt(formData.get("maxParticipants") as string),
          formData.get("startDate") as string,
          (formData.get("prize") as string) || undefined,
          (formData.get("description") as string) || undefined
        );

        modal.remove();
        loadTournaments();
      } catch (error: any) {
        alert(error.message || "Failed to create tournament");
      }
    });
  }

  // Initialize
  loadTournaments();

  // Auth check
  (async () => {
    const { requireAuth } = await import("@/requiredAuth");
    await requireAuth();
  })();

  return container;
}
