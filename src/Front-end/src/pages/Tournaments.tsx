import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { createElement, Trophy, Users, Calendar, Clock, Award, Swords } from "lucide";
import { logger } from "@/utils/logger";

export function Tournaments() {
  const container = (
    <div class="flex min-h-screen relative bg-black">
      {/* Animated Grid Background */}
      <div class="fixed inset-0 overflow-hidden pointer-events-none" style="z-index: 0;">
        <div
          class="absolute inset-0 animate-grid"
          style="background-image: linear-gradient(to right, rgba(139, 92, 246, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.5) 1px, transparent 1px); background-size: 80px 80px; opacity: 0.4; height: 200%;"
        ></div>
      </div>

      {/* Background Effects */}
      <div class="fixed inset-0 overflow-hidden pointer-events-none" style="z-index: 1;">
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute top-1/3 right-1/4 w-72 h-72 bg-pink-500/5 rounded-full blur-[140px]"></div>
      </div>

      {/* Sidebar */}
      <div style="position: relative; z-index: 10;">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div class="flex-1 flex flex-col" style="position: relative; z-index: 10;">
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
                  Upcoming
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
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6" id="active-tournaments-list">
                  {/* Tournament cards will be dynamically inserted here */}
                  <div class="col-span-full text-center py-12">
                    <div class="text-secondary-text text-sm">Loading tournaments...</div>
                  </div>
                </div>
              </div>

              {/* Upcoming Tournaments Tab */}
              <div id="upcoming-tab" class="tournament-tab-content hidden">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6" id="upcoming-tournaments-list">
                  <div class="col-span-full text-center py-12">
                    <div class="text-secondary-text text-sm">No upcoming tournaments</div>
                  </div>
                </div>
              </div>

              {/* Completed Tournaments Tab */}
              <div id="completed-tab" class="tournament-tab-content hidden">
                <div class="grid grid-cols-1 gap-6" id="completed-tournaments-list">
                  <div class="col-span-full text-center py-12">
                    <div class="text-secondary-text text-sm">No completed tournaments yet</div>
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
    const icon = createElement(Trophy, { size: 32, strokeWidth: 2.5, color: "#8b5cf6" });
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
      container.querySelectorAll(".tournament-tab-content").forEach((content) => {
        content.classList.add("hidden");
      });
      container.querySelector(`#${tabName}-tab`)?.classList.remove("hidden");
    });
  });

  // Mock tournament data (replace with API calls later)
  const mockActiveTournaments = [
    {
      id: 1,
      name: "Spring Championship 2025",
      status: "In Progress",
      participants: 16,
      maxParticipants: 16,
      startDate: "Dec 20, 2025",
      prize: "1000 Points",
      currentRound: "Quarter Finals",
      registered: true,
    },
    {
      id: 2,
      name: "Weekly Blitz Tournament",
      status: "Registration Open",
      participants: 8,
      maxParticipants: 16,
      startDate: "Dec 30, 2025",
      prize: "500 Points",
      currentRound: "Registration",
      registered: false,
    },
  ];

  // Render active tournaments
  function renderActiveTournaments() {
    const list = container.querySelector("#active-tournaments-list");
    if (!list) return;

    if (mockActiveTournaments.length === 0) {
      list.innerHTML = `
        <div class="col-span-full text-center py-12">
          <div class="text-secondary-text text-sm">No active tournaments</div>
        </div>
      `;
      return;
    }

    list.innerHTML = mockActiveTournaments
      .map(
        (tournament) => `
      <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6 hover:border-primary/40 transition-all">
        <div class="flex justify-between items-start mb-4">
          <div>
            <h3 class="text-xl font-bold text-white mb-2">${tournament.name}</h3>
            <div class="flex items-center gap-2">
              <span class="px-3 py-1 text-xs font-semibold rounded-full ${
                tournament.status === "In Progress"
                  ? "bg-green-500/20 text-green-400 border border-green-500/30"
                  : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
              }">
                ${tournament.status}
              </span>
              <span class="text-secondary-text text-xs">${tournament.currentRound}</span>
            </div>
          </div>
          <div class="text-right">
            <div class="text-primary font-bold text-lg">${tournament.prize}</div>
            <div class="text-secondary-text text-xs">Prize Pool</div>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4 mb-4">
          <div class="bg-black/30 rounded-lg p-3">
            <div class="text-secondary-text text-xs mb-1">Participants</div>
            <div class="text-white font-bold">${tournament.participants}/${tournament.maxParticipants}</div>
          </div>
          <div class="bg-black/30 rounded-lg p-3">
            <div class="text-secondary-text text-xs mb-1">Start Date</div>
            <div class="text-white font-bold text-sm">${tournament.startDate}</div>
          </div>
        </div>

        <div class="flex gap-3">
          ${
            tournament.registered
              ? `
            <button class="flex-1 px-4 py-2 bg-primary/20 text-primary border border-primary/40 rounded-lg font-semibold text-sm hover:bg-primary/30 transition-all">
              View Bracket
            </button>
          `
              : `
            <button class="flex-1 px-4 py-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-semibold text-sm rounded-lg transition-all shadow-lg shadow-primary/20">
              Join Tournament
            </button>
          `
          }
          <button class="px-4 py-2 bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg font-semibold text-sm transition-all">
            Details
          </button>
        </div>
      </div>
    `
      )
      .join("");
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
    modal.className = "fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4";
    modal.innerHTML = `
      <div class="bg-black/95 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div class="sticky top-0 bg-black/95 border-b border-white/10 p-6">
          <h2 class="text-2xl font-bold text-white">Create Tournament</h2>
          <p class="text-secondary-text text-sm mt-1">Set up a new tournament</p>
        </div>

        <form id="create-tournament-form" class="p-6 space-y-4">
          <div>
            <label class="block text-white text-sm font-medium mb-2">Tournament Name</label>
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
              <label class="block text-white text-sm font-medium mb-2">Max Participants</label>
              <select
                name="maxParticipants"
                class="w-full bg-black/40 border border-primary/20 rounded-lg px-4 py-3 text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
              >
                <option value="8">8 Players</option>
                <option value="16">16 Players</option>
                <option value="32">32 Players</option>
              </select>
            </div>

            <div>
              <label class="block text-white text-sm font-medium mb-2">Start Date</label>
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
    const form = modal.querySelector("#create-tournament-form") as HTMLFormElement;
    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      console.log("Tournament data:", Object.fromEntries(formData));
      // TODO: Send to backend API
      modal.remove();
      alert("Tournament created successfully! (This will be connected to backend)");
    });
  }

  // Initialize
  renderActiveTournaments();

  return container;
}
