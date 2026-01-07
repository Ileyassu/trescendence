import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { logger } from "@/utils/logger";
import {
  getCachedUser,
  loadUserAvatar,
  getFollowers,
  getFollowing,
  getUserFollowers,
  getUserFollowing,
  getUserById,
  followUser,
  unfollowUser,
  isFollowing,
} from "@/utils/api";
import { createChat } from "@/utils/chatApi";
import {
  createElement,
  Github,
  Linkedin,
  Instagram,
  Edit2,
  Users,
  Trophy,
  Target,
  UserPlus,
  UserMinus,
  MessageCircle,
} from "lucide";

export function Profile() {
  const currentUser = getCachedUser();

  if (!currentUser) {
    window.location.href = "/login";
    return document.createElement("div");
  }


  const urlParams = new URLSearchParams(window.location.search);
  const viewingUserId = urlParams.get("id");
  const isOwnProfile =
    !viewingUserId || parseInt(viewingUserId) === currentUser.id;

  const defaultImg = "/media/avatar/avatar.png";


  let displayUser = currentUser;

  const container = (
    <div class="flex min-h-screen relative bg-black">
      {}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 0;"
      >
        <div
          class="absolute inset-0 animate-grid"
          style="background-image: linear-gradient(to right, rgba(139, 92, 246, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.5) 1px, transparent 1px); background-size: 80px 80px; opacity: 0.4; height: 200%;"
        ></div>
      </div>

      {}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 1;"
      >
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute top-1/3 right-1/4 w-72 h-72 bg-pink-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/2 left-1/3 w-64 h-64 bg-purple-500/4 rounded-full blur-[120px]"></div>
      </div>

      {}
      <div style="position: relative; z-index: 10;">
        <Sidebar />
      </div>

      {}
      <div
        class="flex-1 flex flex-col"
        style="position: relative; z-index: 10;"
      >
        <Header />

        <main class="flex-1 p-8 overflow-y-auto">
          <div class="max-w-5xl mx-auto space-y-6">
            {}
            <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
              <div class="flex items-start gap-6">
                {}
                <div class="relative">
                  <img
                    id="profile-page-avatar"
                    src={defaultImg}
                    alt="Profile"
                    class="w-32 h-32 rounded-full border-4 border-primary/30 object-cover"
                  />
                  <div
                    class="absolute -bottom-2 -right-2 bg-primary rounded-full p-2"
                    id="trophy-badge"
                  ></div>
                </div>

                {}
                <div class="flex-1">
                  <div class="flex items-center justify-between mb-2">
                    <h1
                      id="profile-username"
                      class="text-3xl font-bold text-white"
                    >
                      Loading...
                    </h1>
                    <div class="flex items-center gap-3">
                      {}
                      <button
                        id="message-user-btn"
                        class="hidden items-center gap-2 px-4 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-400 rounded-lg transition-all duration-300"
                      >
                        <span id="message-icon"></span>
                        <span class="text-sm font-medium">Message</span>
                      </button>

                      {}
                      <button
                        id="profile-action-btn"
                        class="flex items-center gap-2 px-4 py-2 bg-primary/20 hover:bg-primary/30 border border-primary/40 text-white rounded-lg transition-all duration-300"
                      >
                        <span id="action-icon"></span>
                        <span class="text-sm font-medium" id="action-text">
                          Loading...
                        </span>
                      </button>
                    </div>
                  </div>

                  <p id="profile-email" class="text-secondary-text mb-4">
                    Loading...
                  </p>

                  <p id="user-bio" class="text-white/80 text-sm mb-4">
                    Loading...
                  </p>

                  {}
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

            {}
            <div class="grid grid-cols-2 gap-6">
              {}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
                <div class="flex items-center gap-2 mb-4">
                  <span id="trophy-icon"></span>
                  <h2 class="text-xl font-bold text-white">Game Stats</h2>
                </div>

                {}
                <div class="flex gap-2 mb-4 border-b border-primary/20">
                  <button
                    id="pong-tab"
                    class="px-4 py-2 text-sm font-medium text-primary border-b-2 border-primary transition-colors"
                  >
                    Pong
                  </button>
                </div>

                {}
                <div id="pong-stats" class="space-y-4">
                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Matches Played</span>
                    <span
                      id="pong-matches-played"
                      class="text-white font-bold text-lg"
                    >
                      0
                    </span>
                  </div>

                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Matches Won</span>
                    <span
                      id="pong-matches-won"
                      class="text-primary font-bold text-lg"
                    >
                      0
                    </span>
                  </div>

                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Win Rate</span>
                    <span
                      class="text-cyan-500 font-bold text-lg"
                      id="pong-win-rate"
                    >
                      0%
                    </span>
                  </div>

                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Total Score</span>
                    <span
                      id="pong-total-score"
                      class="text-pink-500 font-bold text-lg"
                    >
                      0
                    </span>
                  </div>

                  <div class="flex justify-between items-center p-3 bg-black/30 rounded-lg">
                    <span class="text-secondary-text">Tournament Wins</span>
                    <span
                      id="pong-tournament-wins"
                      class="text-yellow-500 font-bold text-lg"
                    >
                      0
                    </span>
                  </div>
                </div>
              </div>

              {}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
                <div class="flex items-center gap-2 mb-4">
                  <span id="target-icon"></span>
                  <h2 class="text-xl font-bold text-white">Social Links</h2>
                </div>

                <div id="social-links-container" class="space-y-3">
                  {}
                  <div class="text-secondary-text text-sm text-center py-4">
                    No social links added yet
                  </div>
                </div>
              </div>
            </div>

            {}
            <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
              <h2 class="text-xl font-bold text-white mb-4">Followers</h2>
              <div id="followers-list" class="flex flex-col gap-3 max-h-[258px] overflow-y-auto">
                <div class="text-secondary-text text-sm p-4 text-center">
                  Loading followers...
                </div>
              </div>
            </div>

            {}
            <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
              <h2 class="text-xl font-bold text-white mb-4">Recent Matches</h2>
              <div id="match-history-list" class="space-y-3 max-h-[330px] overflow-y-auto">
                <div class="text-secondary-text text-sm p-4 text-center">
                  Loading match history...
                </div>
              </div>
            </div>

            {}
            <div id="message-container" class="hidden"></div>
          </div>
        </main>
      </div>
    </div>
  ) as HTMLElement;


  const trophyBadge = container.querySelector("#trophy-badge");
  if (trophyBadge) {
    const trophyIcon = createElement(Trophy, {
      size: 20,
      strokeWidth: 2,
      color: "black",
    });
    trophyBadge.appendChild(trophyIcon);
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

  const messageIcon = container.querySelector("#message-icon");
  if (messageIcon) {
    const icon = createElement(MessageCircle, {
      size: 16,
      strokeWidth: 2,
    });
    messageIcon.appendChild(icon);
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


  async function updateProfileUI(user: any) {
    displayUser = user;


    const usernameEl = container.querySelector("#profile-username");
    if (usernameEl) usernameEl.textContent = user.username;

    const emailEl = container.querySelector("#profile-email");
    if (emailEl) emailEl.textContent = user.email;

    const bioEl = container.querySelector("#user-bio");
    if (bioEl) {
      bioEl.textContent =
        user.bio ||
        (isOwnProfile
          ? "No bio yet. Click Edit Profile to add one."
          : "No bio available.");
    }


    const pongMatchesPlayedEl = container.querySelector("#pong-matches-played");
    if (pongMatchesPlayedEl)
      pongMatchesPlayedEl.textContent = (user.pong_matches_played || 0).toString();

    const pongMatchesWonEl = container.querySelector("#pong-matches-won");
    if (pongMatchesWonEl)
      pongMatchesWonEl.textContent = (user.pong_matches_won || 0).toString();

    const pongTotalScoreEl = container.querySelector("#pong-total-score");
    if (pongTotalScoreEl)
      pongTotalScoreEl.textContent = (user.scores_count || 0).toString();

    const pongTournamentWinsEl = container.querySelector(
      "#pong-tournament-wins"
    );
    if (pongTournamentWinsEl)
      pongTournamentWinsEl.textContent = (user.tournament_wins || 0).toString();


    const pongMatchesPlayed = user.pong_matches_played || 0;
    const pongMatchesWon = user.pong_matches_won || 0;
    const pongWinRate =
      pongMatchesPlayed > 0
        ? Math.round((pongMatchesWon / pongMatchesPlayed) * 100)
        : 0;
    const pongWinRateElement = container.querySelector("#pong-win-rate");
    if (pongWinRateElement) {
      pongWinRateElement.textContent = `${pongWinRate}%`;
    }


    loadUserAvatar(user)
      .then((avatarUrl) => {
        const profileAvatar = container.querySelector(
          "#profile-page-avatar"
        ) as HTMLImageElement;
        if (profileAvatar) {
          // Add onerror handler to the avatar image
          profileAvatar.onerror = () => {
            const parent = profileAvatar.parentElement;
            if (parent) {
              const avatarDiv = document.createElement("div");
              avatarDiv.className = "w-32 h-32 rounded-full border-4 border-primary/30 bg-primary/20 flex items-center justify-center text-primary font-bold text-5xl";
              avatarDiv.textContent = user.username.charAt(0).toUpperCase();

              // Preserve the trophy badge
              const badge = parent.querySelector("#trophy-badge");
              parent.replaceChild(avatarDiv, profileAvatar);
              if (badge && !parent.contains(badge)) {
                parent.appendChild(badge);
              }
            }
          };

          if (avatarUrl) {
            profileAvatar.src = avatarUrl;
          } else {

            const parent = profileAvatar.parentElement;
            if (parent) {
              const avatarDiv = document.createElement("div");
              avatarDiv.className = "w-32 h-32 rounded-full border-4 border-primary/30 bg-primary/20 flex items-center justify-center text-primary font-bold text-5xl";
              avatarDiv.textContent = user.username.charAt(0).toUpperCase();
              parent.replaceChild(avatarDiv, profileAvatar);
            }
          }
        }
      })
      .catch((err) => {
        logger.error("Failed to load profile avatar:", err);
        // Handle error case - show fallback
        const profileAvatar = container.querySelector("#profile-page-avatar");
        if (profileAvatar && profileAvatar.tagName === 'IMG') {
          const parent = profileAvatar.parentElement;
          if (parent) {
            const avatarDiv = document.createElement("div");
            avatarDiv.className = "w-32 h-32 rounded-full border-4 border-primary/30 bg-primary/20 flex items-center justify-center text-primary font-bold text-5xl";
            avatarDiv.textContent = user.username.charAt(0).toUpperCase();
            parent.replaceChild(avatarDiv, profileAvatar);
          }
        }
      });


    const actionBtn = container.querySelector("#profile-action-btn");
    const actionIcon = container.querySelector("#action-icon");
    const actionText = container.querySelector("#action-text");
    const messageBtn = container.querySelector("#message-user-btn");

    if (isOwnProfile) {

      if (actionText) actionText.textContent = "Edit Profile";
      if (actionIcon) {
        actionIcon.innerHTML = "";
        const icon = createElement(Edit2, { size: 16, strokeWidth: 2 });
        actionIcon.appendChild(icon);
      }

      if (messageBtn) {
        messageBtn.classList.add("hidden");
      }
    } else {

      if (messageBtn) {
        messageBtn.classList.remove("hidden");
        messageBtn.classList.add("flex");
      }


      const following = await isFollowing(user.id);

      if (actionText)
        actionText.textContent = following ? "Following" : "Follow";
      if (actionIcon) {
        actionIcon.innerHTML = "";
        const icon = createElement(following ? UserMinus : UserPlus, {
          size: 16,
          strokeWidth: 2,
        });
        actionIcon.appendChild(icon);
      }


      if (actionBtn) {
        (actionBtn as any).__isFollowing = following;
      }
    }
  }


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


  async function loadFollowersData() {
    try {

      const followers = isOwnProfile
        ? await getFollowers()
        : await getUserFollowers(displayUser.id);

      const followersCount = container.querySelector("#followers-count");
      const followersList = container.querySelector("#followers-list");


      const totalFollowerCount = followers.length;

      if (followersCount) {
        followersCount.textContent = totalFollowerCount.toString();
      }

      if (followersList) {
        if (followers.length === 0) {
          followersList.innerHTML = `
            <div class="text-secondary-text text-sm p-4 text-center">
              No followers yet
            </div>
          `;
        } else {

          followersList.innerHTML = "";


          followers.forEach(async (follower) => {
            const card = document.createElement("div");
            card.className = "flex items-center gap-3 p-3 bg-black/30 rounded-lg hover:bg-black/40 transition-all";

            const avatarWrapper = document.createElement("div");
            avatarWrapper.className = "w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center";

            const avatarInitial = document.createElement("span");
            avatarInitial.className = "text-primary font-bold";
            avatarInitial.textContent = follower.username[0].toUpperCase();
            avatarWrapper.appendChild(avatarInitial);

            const nameSpan = document.createElement("span");
            nameSpan.className = "text-white font-medium truncate";
            nameSpan.textContent = follower.username;

            card.appendChild(avatarWrapper);
            card.appendChild(nameSpan);
            followersList.appendChild(card);


            try {
              const avatarUrl = await loadUserAvatar(follower);
              if (avatarUrl) {
                const img = document.createElement("img");
                img.src = avatarUrl;
                img.alt = follower.username;
                img.className = "w-full h-full rounded-full object-cover";
                img.onerror = () => {

                  avatarWrapper.innerHTML = "";
                  avatarWrapper.appendChild(avatarInitial);
                };
                avatarWrapper.innerHTML = "";
                avatarWrapper.className = "rounded-full w-10 h-10 border-2 border-primary/30 group-hover:border-primary transition-all duration-300 bg-primary/20 flex items-center justify-center text-primary font-bold";
                avatarWrapper.appendChild(img);
              }
            } catch (error) {

              logger.warn("Failed to load avatar for follower", follower.username, error);
            }
          });
        }
      }
    } catch (error) {
      logger.error("Error loading followers:", error);
      const followersList = container.querySelector("#followers-list");
      if (followersList) {
        followersList.innerHTML = `
          <div class="col-span-2 text-red-400 text-sm p-4 text-center">
            ${
              error instanceof Error && error.message.includes("throttled")
                ? "Loading... please wait"
                : "Failed to load followers"
            }
          </div>
        `;
      }
    }
  }


  async function loadFollowingCount() {
    try {
      const following = isOwnProfile
        ? await getFollowing()
        : await getUserFollowing(displayUser.id);

      const followingCountElement = container.querySelector("#following-count");
      if (followingCountElement) {
        followingCountElement.textContent = following.length.toString();
      }
    } catch (error) {
      logger.error("Error loading following count:", error);
      const followingCountElement = container.querySelector("#following-count");
      if (followingCountElement) {
        followingCountElement.textContent = "0";
      }
    }
  }


  async function loadMatchHistory() {
    const matchHistoryList = container.querySelector("#match-history-list");
    if (!matchHistoryList) return;

    try {
      const { getUserPongMatches, getUserById } = await import("@/utils/api");
      const matches = await getUserPongMatches(displayUser.id);

      if (matches.length === 0) {
        matchHistoryList.innerHTML = `
          <div class="text-secondary-text text-sm p-4 text-center">
            No matches played yet
          </div>
        `;
        return;
      }


      const recentMatches = matches.slice(-10).reverse();

      matchHistoryList.innerHTML = recentMatches
        .map((match: any) => {
          const isPlayer1 = match.player1_id === displayUser.id;
          const opponentId = isPlayer1 ? match.player2_id : match.player1_id;
          const playerScore = isPlayer1
            ? match.player1_score
            : match.player2_score;
          const opponentScore = isPlayer1
            ? match.player2_score
            : match.player1_score;
          const won = match.winner_id === displayUser.id;
          const isDraw = !match.winner_id;


          const date = new Date(match.time);
          const dateStr = date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });

          const resultColor = won
            ? "text-green-400"
            : isDraw
            ? "text-yellow-400"
            : "text-red-400";
          const resultText = won ? "Won" : isDraw ? "Draw" : "Lost";

          return `
            <div class="flex items-center justify-between p-3 bg-black/30 rounded-lg hover:bg-black/40 transition-colors">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-cyan-500 flex items-center justify-center">
                  <span class="text-white font-bold text-sm">🏓</span>
                </div>
                <div>
                  <div class="text-white font-medium">Pong Match</div>
                  <div class="text-secondary-text text-xs">${dateStr}</div>
                </div>
              </div>
              <div class="flex items-center gap-4">
                <div class="text-right">
                  <div class="text-white font-bold">${playerScore} - ${opponentScore}</div>
                  <div class="${resultColor} text-xs font-medium">${resultText}</div>
                </div>
              </div>
            </div>
          `;
        })
        .join("");
    } catch (error) {
      logger.error("Error loading match history:", error);
      matchHistoryList.innerHTML = `
        <div class="text-red-400 text-sm p-4 text-center">
          Failed to load match history
        </div>
      `;
    }
  }


  const actionBtn = container.querySelector("#profile-action-btn");
  if (actionBtn) {
    actionBtn.addEventListener("click", async () => {
      if (isOwnProfile) {

        window.location.href = "/settings";
      } else {

        const isFollowing = (actionBtn as any).__isFollowing;
        const actionText = container.querySelector("#action-text");
        const actionIcon = container.querySelector("#action-icon");

        try {

          (actionBtn as HTMLButtonElement).disabled = true;
          actionBtn.classList.add("opacity-50", "cursor-not-allowed");

          if (isFollowing) {
            await unfollowUser(currentUser.id, displayUser.id);


            (actionBtn as any).__isFollowing = false;
            if (actionText) actionText.textContent = "Follow";
            if (actionIcon) {
              actionIcon.innerHTML = "";
              const icon = createElement(UserPlus, {
                size: 16,
                strokeWidth: 2,
              });
              actionIcon.appendChild(icon);
            }

            showMessage("Unfollowed successfully", false);


            const followersCountEl =
              container.querySelector("#followers-count");
            if (followersCountEl) {
              const currentCount = parseInt(
                followersCountEl.textContent || "0"
              );
              followersCountEl.textContent = Math.max(
                0,
                currentCount - 1
              ).toString();
            }


            loadFollowingCount();
          } else {
            await followUser(currentUser.id, displayUser.id);


            (actionBtn as any).__isFollowing = true;
            if (actionText) actionText.textContent = "Following";
            if (actionIcon) {
              actionIcon.innerHTML = "";
              const icon = createElement(UserMinus, {
                size: 16,
                strokeWidth: 2,
              });
              actionIcon.appendChild(icon);
            }

            showMessage("Followed successfully", false);


            const followersCountEl =
              container.querySelector("#followers-count");
            if (followersCountEl) {
              const currentCount = parseInt(
                followersCountEl.textContent || "0"
              );
              followersCountEl.textContent = (currentCount + 1).toString();
            }


            loadFollowingCount();


            window.dispatchEvent(new CustomEvent("friendAdded"));
          }


          loadFollowersData();
        } catch (error) {
          logger.error("Error following/unfollowing user:", error);
          showMessage("Failed to update follow status", true);
        } finally {

          (actionBtn as HTMLButtonElement).disabled = false;
          actionBtn.classList.remove("opacity-50", "cursor-not-allowed");
        }
      }
    });
  }


  function displaySocialLinks() {
    const socialLinksContainer = container.querySelector(
      "#social-links-container"
    );
    if (!socialLinksContainer) return;

    const savedLinks = localStorage.getItem(`socialLinks_${displayUser.id}`);
    if (!savedLinks) return;

    try {
      const links = JSON.parse(savedLinks);
      const hasLinks = links.github || links.linkedin || links.instagram;

      if (!hasLinks) return;


      socialLinksContainer.innerHTML = "";


      const createLinkItem = (url: string, iconCreator: () => Element) => {
        if (!url) return null;


        let fullUrl = url;
        if (!url.startsWith("http://") && !url.startsWith("https://")) {
          fullUrl = "https://" + url;
        }

        const linkItem = document.createElement("a");
        linkItem.href = fullUrl;
        linkItem.target = "_blank";
        linkItem.rel = "noopener noreferrer";
        linkItem.className =
          "flex items-center gap-3 p-3 bg-black/30 rounded-lg hover:bg-black/50 transition-colors group";

        const iconSpan = document.createElement("span");
        iconSpan.appendChild(iconCreator());

        const textSpan = document.createElement("span");
        textSpan.className =
          "text-white text-sm group-hover:text-primary transition-colors";
        textSpan.textContent = url;

        linkItem.appendChild(iconSpan);
        linkItem.appendChild(textSpan);

        return linkItem;
      };


      if (links.github) {
        const githubItem = createLinkItem(links.github, () => {
          const icon = createElement(Github, { size: 20, strokeWidth: 2 });
          icon.classList.add("text-white", "group-hover:text-primary");
          return icon;
        });
        if (githubItem) socialLinksContainer.appendChild(githubItem);
      }


      if (links.linkedin) {
        const linkedinItem = createLinkItem(links.linkedin, () => {
          const icon = createElement(Linkedin, { size: 20, strokeWidth: 2 });
          icon.classList.add("text-[#0077b5]");
          return icon;
        });
        if (linkedinItem) socialLinksContainer.appendChild(linkedinItem);
      }


      if (links.instagram) {
        const instagramItem = createLinkItem(links.instagram, () => {
          const icon = createElement(Instagram, { size: 20, strokeWidth: 2 });
          icon.classList.add("text-pink-500");
          return icon;
        });
        if (instagramItem) socialLinksContainer.appendChild(instagramItem);
      }
    } catch (error) {
      logger.error("Error loading social links:", error);
    }
  }


  const handleFriendUpdate = async () => {

    await loadFollowersData();
    await loadFollowingCount();


    if (!isOwnProfile && displayUser) {
      const actionBtn = container.querySelector("#profile-action-btn");
      const actionIcon = container.querySelector("#action-icon");
      const actionText = container.querySelector("#action-text");

      try {
        const following = await isFollowing(displayUser.id);

        if (actionText) {
          actionText.textContent = following ? "Following" : "Follow";
        }
        if (actionIcon) {
          actionIcon.innerHTML = "";
          const icon = createElement(following ? UserMinus : UserPlus, {
            size: 16,
            strokeWidth: 2,
          });
          actionIcon.appendChild(icon);
        }


        if (actionBtn) {
          (actionBtn as any).__isFollowing = following;
        }
      } catch (error) {
        logger.error("Failed to update follow button state:", error);
      }
    }
  };

  window.addEventListener("friendAdded", handleFriendUpdate);


  window.addEventListener("followStateChanged", ((event: CustomEvent) => {
    const { userId, isFollowing: nowFollowing } = event.detail;


    if (userId === displayUser.id && !isOwnProfile) {
      const followBtn = container.querySelector(
        "#profile-action-btn"
      ) as HTMLButtonElement;
      const actionText = container.querySelector("#action-text");
      const actionIcon = container.querySelector("#action-icon");

      if (followBtn) {
        (followBtn as any).__isFollowing = nowFollowing;
      }

      if (actionText) {
        actionText.textContent = nowFollowing ? "Following" : "Follow";
      }

      if (actionIcon) {
        actionIcon.innerHTML = "";
        const icon = createElement(nowFollowing ? UserMinus : UserPlus, {
          size: 16,
          strokeWidth: 2,
        });
        actionIcon.appendChild(icon);
      }
    }


    loadFollowersData();
    loadFollowingCount();
  }) as EventListener);


  const messageUserBtn = container.querySelector("#message-user-btn");
  if (messageUserBtn) {
    messageUserBtn.addEventListener("click", async () => {
      if (!displayUser || isOwnProfile) return;

      try {

        (messageUserBtn as HTMLButtonElement).disabled = true;
        messageUserBtn.classList.add("opacity-50", "cursor-not-allowed");


        const chatId = await createChat(currentUser.id, displayUser.id);



        localStorage.setItem("selectedChatId", chatId.toString());
        window.location.href = "/chat";
      } catch (error) {
        logger.error("Failed to create chat:", error);
        showMessage(
          error instanceof Error ? error.message : "Failed to start chat",
          true
        );


        (messageUserBtn as HTMLButtonElement).disabled = false;
        messageUserBtn.classList.remove("opacity-50", "cursor-not-allowed");
      }
    });
  }


  const cleanup = () => {
    window.removeEventListener("friendAdded", handleFriendUpdate);
  };


  (container as any).__cleanup = cleanup;


  async function initializeProfile() {
    try {
      if (isOwnProfile) {

        const freshUser = await getUserById(currentUser.id);
        updateProfileUI(freshUser);
      } else {

        const userId = parseInt(viewingUserId!);
        const user = await getUserById(userId);
        updateProfileUI(user);
      }


      loadFollowersData();
      loadFollowingCount();
      loadMatchHistory();
      displaySocialLinks();
    } catch (error) {
      logger.error("Error loading profile:", error);
      showMessage("Failed to load profile data", true);
    }
  }

  initializeProfile();

  return container;
}
