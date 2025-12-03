import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { getCachedUser } from "@/utils/api";
import { API_URL } from "@/config";
import {
  createElement,
  Github,
  Linkedin,
  Instagram,
  Edit2,
  Users,
  Trophy,
  Target,
} from "lucide";

export function Profile() {
  const currentUser = getCachedUser();

  if (!currentUser) {
    window.location.href = "/login";
    return document.createElement("div");
  }

  // At this point, user is guaranteed to be non-null
  const user = currentUser;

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

      {/* Multi-colored Background Effects */}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 1;"
      >
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute top-1/3 right-1/4 w-72 h-72 bg-pink-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/2 left-1/3 w-64 h-64 bg-purple-500/4 rounded-full blur-[120px]"></div>
      </div>

      {/* Sidebar */}
      <div style="position: relative; z-index: 10;">
        <Sidebar />
      </div>

      {/* Main content */}
      <div
        class="flex-1 flex flex-col"
        style="position: relative; z-index: 10;"
      >
        <Header />

        <main class="flex-1 p-8 overflow-y-auto">
          <div class="max-w-5xl mx-auto space-y-6">
            {/* Profile Header Card */}
            <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
              <div class="flex items-start gap-6">
                {/* Profile Image */}
                <div class="relative">
                  <img
                    id="profile-avatar"
                    src={user.image_url || "/media/avatar/default-avatar.png"}
                    alt={user.username}
                    class="w-32 h-32 rounded-full border-4 border-primary/30 object-cover"
                  />
                  <div
                    class="absolute -bottom-2 -right-2 bg-primary rounded-full p-2"
                    id="trophy-badge"
                  ></div>
                </div>

                {/* Profile Info */}
                <div class="flex-1">
                  <div class="flex items-center justify-between mb-2">
                    <h1 class="text-3xl font-bold text-white">
                      {user.username}
                    </h1>
                    <button
                      id="edit-profile-btn"
                      class="flex items-center gap-2 px-4 py-2 bg-primary/20 hover:bg-primary/30 border border-primary/40 text-white rounded-lg transition-all duration-300"
                    >
                      <span id="edit-icon"></span>
                      <span class="text-sm font-medium">Edit Profile</span>
                    </button>
                  </div>

                  <p class="text-secondary-text mb-4">{user.email}</p>

                  <p id="user-bio" class="text-white/80 text-sm mb-4">
                    {user.bio || "No bio yet. Click Edit Profile to add one."}
                  </p>

                  {/* Stats Row */}
                  <div class="flex gap-6">
                    <div class="flex items-center gap-2">
                      <span id="followers-icon"></span>
                      <div>
                        <div class="text-white font-bold" id="followers-count">
                          0
                        </div>
                        <div class="text-secondary-text text-xs">Followers</div>
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      <span id="following-icon"></span>
                      <div>
                        <div class="text-white font-bold" id="following-count">
                          0
                        </div>
                        <div class="text-secondary-text text-xs">Following</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats & Social Links Grid */}
            <div class="grid grid-cols-2 gap-6">
              {/* Game Stats Card */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
                <div class="flex items-center gap-2 mb-4">
                  <span id="trophy-icon"></span>
                  <h2 class="text-xl font-bold text-white">Game Stats</h2>
                </div>

                <div class="space-y-4">
                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Matches Played</span>
                    <span class="text-white font-bold text-lg">
                      {user.matches_played || 0}
                    </span>
                  </div>

                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Matches Won</span>
                    <span class="text-primary font-bold text-lg">
                      {user.matches_won || 0}
                    </span>
                  </div>

                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Win Rate</span>
                    <span class="text-cyan-500 font-bold text-lg" id="win-rate">
                      0%
                    </span>
                  </div>

                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Total Score</span>
                    <span class="text-pink-500 font-bold text-lg">
                      {user.scores_count || 0}
                    </span>
                  </div>
                </div>
              </div>

              {/* Social Links Card */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
                <div class="flex items-center gap-2 mb-4">
                  <span id="target-icon"></span>
                  <h2 class="text-xl font-bold text-white">Social Links</h2>
                </div>

                <div class="space-y-3">
                  {/* GitHub */}
                  <div class="flex items-center gap-3 p-3 bg-black/30 rounded-lg">
                    <span id="github-icon"></span>
                    <input
                      id="github-link"
                      type="text"
                      placeholder="github.com/username"
                      class="flex-1 bg-transparent border-none text-white text-sm placeholder:text-secondary-text focus:outline-none"
                    />
                  </div>

                  {/* LinkedIn */}
                  <div class="flex items-center gap-3 p-3 bg-black/30 rounded-lg">
                    <span id="linkedin-icon"></span>
                    <input
                      id="linkedin-link"
                      type="text"
                      placeholder="linkedin.com/in/username"
                      class="flex-1 bg-transparent border-none text-white text-sm placeholder:text-secondary-text focus:outline-none"
                    />
                  </div>

                  {/* Instagram */}
                  <div class="flex items-center gap-3 p-3 bg-black/30 rounded-lg">
                    <span id="instagram-icon"></span>
                    <input
                      id="instagram-link"
                      type="text"
                      placeholder="instagram.com/username"
                      class="flex-1 bg-transparent border-none text-white text-sm placeholder:text-secondary-text focus:outline-none"
                    />
                  </div>

                  <button
                    id="save-social-links"
                    class="w-full mt-3 px-4 py-2 bg-primary hover:bg-primary/90 text-black font-bold rounded-lg transition-all duration-300 hover:scale-[1.02]"
                  >
                    Save Social Links
                  </button>
                </div>
              </div>
            </div>

            {/* Followers List Card */}
            <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
              <h2 class="text-xl font-bold text-white mb-4">Followers</h2>
              <div id="followers-list" class="grid grid-cols-2 gap-3">
                <div class="text-secondary-text text-sm p-4 text-center">
                  Loading followers...
                </div>
              </div>
            </div>

            {/* Success/Error Message */}
            <div id="message-container" class="hidden"></div>
          </div>
        </main>
      </div>
    </div>
  ) as HTMLElement;

  // Add icons using createElement
  const trophyBadge = container.querySelector("#trophy-badge");
  if (trophyBadge) {
    const trophyIcon = createElement(Trophy, {
      size: 20,
      strokeWidth: 2,
      color: "black",
    });
    trophyBadge.appendChild(trophyIcon);
  }

  const editIcon = container.querySelector("#edit-icon");
  if (editIcon) {
    const icon = createElement(Edit2, { size: 16, strokeWidth: 2 });
    editIcon.appendChild(icon);
  }

  const followersIcon = container.querySelector("#followers-icon");
  if (followersIcon) {
    const icon = createElement(Users, {
      size: 20,
      strokeWidth: 2,
      color: "#8b5cf6",
    });
    followersIcon.appendChild(icon);
  }

  const followingIcon = container.querySelector("#following-icon");
  if (followingIcon) {
    const icon = createElement(Users, {
      size: 20,
      strokeWidth: 2,
      color: "#06b6d4",
    });
    followingIcon.appendChild(icon);
  }

  const trophyIconHeader = container.querySelector("#trophy-icon");
  if (trophyIconHeader) {
    const icon = createElement(Trophy, {
      size: 20,
      strokeWidth: 2,
      color: "#8b5cf6",
    });
    trophyIconHeader.appendChild(icon);
  }

  const targetIcon = container.querySelector("#target-icon");
  if (targetIcon) {
    const icon = createElement(Target, {
      size: 20,
      strokeWidth: 2,
      color: "#8b5cf6",
    });
    targetIcon.appendChild(icon);
  }

  const githubIcon = container.querySelector("#github-icon");
  if (githubIcon) {
    const icon = createElement(Github, {
      size: 20,
      strokeWidth: 2,
      color: "white",
    });
    githubIcon.appendChild(icon);
  }

  const linkedinIcon = container.querySelector("#linkedin-icon");
  if (linkedinIcon) {
    const icon = createElement(Linkedin, {
      size: 20,
      strokeWidth: 2,
      color: "#3b82f6",
    });
    linkedinIcon.appendChild(icon);
  }

  const instagramIcon = container.querySelector("#instagram-icon");
  if (instagramIcon) {
    const icon = createElement(Instagram, {
      size: 20,
      strokeWidth: 2,
      color: "#ec4899",
    });
    instagramIcon.appendChild(icon);
  }

  // Calculate win rate
  const matchesPlayed = user.matches_played || 0;
  const matchesWon = user.matches_won || 0;
  const winRate =
    matchesPlayed > 0 ? Math.round((matchesWon / matchesPlayed) * 100) : 0;
  const winRateElement = container.querySelector("#win-rate");
  if (winRateElement) {
    winRateElement.textContent = `${winRate}%`;
  }

  // Show message function
  function showMessage(text: string, isError: boolean = false) {
    const messageContainer = container.querySelector(
      "#message-container"
    ) as HTMLDivElement;
    if (messageContainer) {
      messageContainer.textContent = text;
      messageContainer.className = `p-4 rounded-lg text-sm font-medium ${
        isError
          ? "bg-red-500/20 border border-red-500/40 text-red-300"
          : "bg-green-500/20 border border-green-500/40 text-green-300"
      }`;
      messageContainer.classList.remove("hidden");

      setTimeout(() => {
        messageContainer.classList.add("hidden");
      }, 5000);
    }
  }

  // Load followers
  async function loadFollowers() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch(`${API_URL}/users/${user.id}/followers`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const followers = await response.json();
        const followersCount = container.querySelector("#followers-count");
        const followersList = container.querySelector("#followers-list");

        if (followersCount) {
          followersCount.textContent = followers.length.toString();
        }

        if (followersList) {
          if (followers.length === 0) {
            followersList.innerHTML = `
              <div class="col-span-2 text-secondary-text text-sm p-4 text-center">
                No followers yet
              </div>
            `;
          } else {
            followersList.innerHTML = followers
              .map(
                (follower: any) => `
              <div class="flex items-center gap-3 p-3 bg-black/30 rounded-lg hover:bg-black/40 transition-all">
                <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                  <span class="text-primary font-bold">${follower.username[0].toUpperCase()}</span>
                </div>
                <span class="text-white font-medium">${follower.username}</span>
              </div>
            `
              )
              .join("");
          }
        }
      }
    } catch (error) {
      console.error("Error loading followers:", error);
    }
  }

  // Load following count (we need to count users where current user is the follower)
  async function loadFollowingCount() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      // Get all users and check who the current user follows
      const response = await fetch(`${API_URL}/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const allUsers = await response.json();
        let followingCount = 0;

        // For each user, check if current user follows them
        for (const otherUser of allUsers) {
          if (otherUser.id === user.id) continue;

          const followersResponse = await fetch(
            `${API_URL}/users/${otherUser.id}/followers`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (followersResponse.ok) {
            const followers = await followersResponse.json();
            if (followers.some((f: any) => f.id === user.id)) {
              followingCount++;
            }
          }
        }

        const followingCountElement =
          container.querySelector("#following-count");
        if (followingCountElement) {
          followingCountElement.textContent = followingCount.toString();
        }
      }
    } catch (error) {
      console.error("Error loading following count:", error);
    }
  }

  // Edit profile button
  const editProfileBtn = container.querySelector("#edit-profile-btn");
  if (editProfileBtn) {
    editProfileBtn.addEventListener("click", () => {
      window.location.href = "/settings";
    });
  }

  // Save social links button
  const saveSocialLinksBtn = container.querySelector("#save-social-links");
  if (saveSocialLinksBtn) {
    saveSocialLinksBtn.addEventListener("click", () => {
      const githubLink = (
        container.querySelector("#github-link") as HTMLInputElement
      )?.value;
      const linkedinLink = (
        container.querySelector("#linkedin-link") as HTMLInputElement
      )?.value;
      const instagramLink = (
        container.querySelector("#instagram-link") as HTMLInputElement
      )?.value;

      // Store in localStorage for now (backend doesn't have social links fields)
      const socialLinks = {
        github: githubLink,
        linkedin: linkedinLink,
        instagram: instagramLink,
      };

      localStorage.setItem(
        `socialLinks_${user.id}`,
        JSON.stringify(socialLinks)
      );
      showMessage("Social links saved successfully!", false);
    });
  }

  // Load saved social links
  function loadSocialLinks() {
    const savedLinks = localStorage.getItem(`socialLinks_${user.id}`);
    if (savedLinks) {
      try {
        const links = JSON.parse(savedLinks);
        const githubInput = container.querySelector(
          "#github-link"
        ) as HTMLInputElement;
        const linkedinInput = container.querySelector(
          "#linkedin-link"
        ) as HTMLInputElement;
        const instagramInput = container.querySelector(
          "#instagram-link"
        ) as HTMLInputElement;

        if (githubInput) githubInput.value = links.github || "";
        if (linkedinInput) linkedinInput.value = links.linkedin || "";
        if (instagramInput) instagramInput.value = links.instagram || "";
      } catch (error) {
        console.error("Error loading social links:", error);
      }
    }
  }

  // Initialize
  loadFollowers();
  loadFollowingCount();
  loadSocialLinks();

  return container;
}
