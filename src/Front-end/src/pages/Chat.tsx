import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { createElement, Send, Users, MessageCircle } from "lucide";
import { logger } from "@/utils/logger";
import {
  getCachedUser,
  getUserById,
  loadUserAvatar,
  getFollowers,
  Follower,
  isBlocked,
  getBlockStatus,
  blockUser,
  unblockUser,
} from "@/utils/api";
import ChatService, { ChatMessage } from "@/utils/chatService";
import {
  getChatMessages,
  getChatById,
  getUserChats,
  Message,
  createChat,
} from "@/utils/chatApi";
import type { Chat } from "@/utils/chatApi";
import { getGlobalChatService } from "@/utils/globalChatService";
import { escapeHtml } from "@/utils/escapeHtml";

export function Chat() {
  const user = getCachedUser();
  if (!user) {
    window.location.href = "/login";
    return (<div></div>) as HTMLElement;
  }

  const globalChat = getGlobalChatService();
  if (globalChat) {
    globalChat.setNotificationsEnabled(false);
  }

  window.addEventListener("beforeunload", () => {
    if (globalChat) {
      globalChat.setNotificationsEnabled(true);
    }
  });

  let chatService: ChatService | null = null;
  let currentChatId: number | null = null;
  let currentOtherUserId: number | null = null;
  let messages: Message[] = [];
  let followers: Follower[] = [];
  let iBlockedThem: boolean = false;
  let theyBlockedMe: boolean = false;

  function showToast(
    message: string,
    type: "success" | "error" | "info" = "info"
  ) {
    const toast = document.createElement("div");
    const bgColor =
      type === "success"
        ? "bg-green-500/90"
        : type === "error"
        ? "bg-red-500/90"
        : "bg-blue-500/90";
    const icon = type === "success" ? "✓" : type === "error" ? "✕" : "ℹ";

    toast.className = `fixed top-6 right-6 ${bgColor} backdrop-blur-lg text-white px-6 py-4 rounded-xl shadow-2xl z-[9999] flex items-center gap-3`;
    toast.innerHTML = `
      <span class="text-xl font-bold">${icon}</span>
      <span class="font-medium">${escapeHtml(message)}</span>
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  function formatTime(timestamp: string): string {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const diffDays = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return date.toLocaleDateString("en-US", { weekday: "short" });
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  }

  function renderMessage(
    msg: Message | ChatMessage,
    isOwn: boolean
  ): HTMLElement {
    const content =
      "message_content" in msg ? msg.message_content : msg.content;
    const timestamp =
      "time" in msg ? msg.time : msg.timestamp || new Date().toISOString();
    const senderId = "sender_id" in msg ? msg.sender_id : msg.senderId;

    if (content && content.includes("CHALLENGE:")) {
      const gameType = "pong";
      const gameIcon = "🎮";
      const gameLabel = "Pong";

      const challengeId = `challenge_${senderId}_${currentChatId}`;

      return (
        <div class={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
          <div
            class={`max-w-[70%] px-4 py-4 rounded-2xl bg-gradient-to-r from-cyan-500/30 to-blue-500/30 text-white rounded-bl-sm border border-cyan-500/50`}
          >
            <p class="text-sm font-semibold mb-3">
              {gameIcon} {isOwn ? "You challenged" : "Challenge"} - {gameLabel}
            </p>
            <button
              id={`challenge-${gameType}-${isOwn ? "Awaiting" : "accept"}`}
              data-challenge-id={challengeId}
              data-challenger-id={String(senderId)}
              data-game-type={gameType}
              class="flex items-center gap-2 px-4 py-2 bg-primary/20 hover:bg-primary/30 border border-primary/40 text-white rounded-lg transition-all duration-300"
            >
              {isOwn ? "Awaiting response..." : "Accept Challenge"}
            </button>
            <span class="text-xs opacity-60 mt-2 block">
              {formatTime(timestamp)}
            </span>
          </div>
        </div>
      ) as HTMLElement;
    }

    return (
      <div class={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
        <div
          class={`max-w-[70%] px-4 py-3 rounded-2xl ${
            isOwn
              ? "bg-primary/20 hover:bg-primary/30 border border-primary/40 text-white rounded-br-sm"
              : "bg-white/10 text-white rounded-bl-sm"
          }`}
        >
          <p class="text-sm break-words">{content}</p>
          <span class="text-xs opacity-60 mt-1 block">
            {formatTime(timestamp)}
          </span>
        </div>
      </div>
    ) as HTMLElement;
  }

  const container = (
    <div class="flex min-h-screen bg-black">
      {}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 0;"
      >
        <div
          class="absolute inset-0"
          style="background-image: linear-gradient(to right, rgba(139, 92, 246, 0.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.3) 1px, transparent 1px); background-size: 80px 80px; opacity: 0.2;"
        ></div>
      </div>

      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 1;"
      >
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/8 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/6 rounded-full blur-[140px]"></div>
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

        <main class="flex-1 p-8 overflow-hidden">
          <div class="max-w-7xl mx-auto h-full flex flex-col">
            {}
            <div class="mb-6">
              <h1 class="text-white text-4xl font-bold mb-2 flex items-center gap-3">
                <div id="message-icon"></div>
                Messages
              </h1>
              <p class="text-secondary-text text-lg">
                Chat with your friends in real-time
              </p>
            </div>

            {}
            <div class="flex-1 grid grid-cols-12 gap-6 overflow-hidden">
              {}
              <div class="col-span-4 bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6 flex flex-col">
                <div class="flex items-center justify-between mb-6">
                  <h2
                    id="chat-list-title"
                    class="text-white text-xl font-bold flex items-center gap-2"
                  >
                    <div id="users-icon"></div>
                    Followers
                  </h2>
                </div>

                {}
                <div class="mb-4 flex gap-2 p-1 bg-black/40 rounded-lg">
                  <button
                    id="followers-btn"
                    class="flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all bg-primary/20 text-primary"
                  >
                    <div class="flex items-center justify-center gap-2">
                      <div id="followers-icon" class="inline-flex"></div>
                      Followers
                    </div>
                  </button>
                  <button
                    id="chats-btn"
                    class="flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all text-secondary-text"
                  >
                    <div class="flex items-center justify-center gap-2">
                      <div id="chats-icon" class="inline-flex"></div>
                      Chats
                    </div>
                  </button>
                </div>

                {}
                <div class="flex-1 overflow-y-auto space-y-2" id="chat-list">
                  <div class="text-center py-8 text-secondary-text">
                    <p class="text-sm">Loading...</p>
                  </div>
                </div>
              </div>

              {}
              <div class="col-span-8 bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl flex flex-col overflow-hidden">
                {}
                <div
                  id="empty-chat-state"
                  class="flex-1 flex items-center justify-center"
                >
                  <div class="text-center">
                    <div class="w-24 h-24 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                      <div id="empty-message-icon"></div>
                    </div>
                    <h3 class="text-white text-xl font-semibold mb-2">
                      No chat selected
                    </h3>
                    <p class="text-secondary-text">
                      Select a chat from the sidebar to start messaging
                    </p>
                  </div>
                </div>

                {}
                <div
                  id="chat-area"
                  class="flex-1 flex flex-col hidden overflow-hidden"
                >
                  {}
                  <div class="p-6 border-b border-white/10 flex items-center gap-4 flex-shrink-0">
                    <div id="chat-avatar">
                      <div class="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                        ?
                      </div>
                    </div>
                    <div class="flex-1">
                      <h2
                        id="chat-header-text"
                        class="text-white text-xl font-bold"
                      >
                        Chat
                      </h2>
                      <p id="chat-subtitle" class="text-secondary-text text-sm">
                        Offline
                      </p>
                    </div>
                    <button
                      id="block-toggle-btn"
                      class="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-300 hover:text-red-200 rounded-lg transition-all duration-300 font-medium text-sm"
                    >
                      Block
                    </button>
                  </div>

                  {}
                  <div
                    id="messages-container"
                    class="h-96 overflow-y-auto p-6 space-y-2 border border-primary/20 rounded-lg bg-black/30 scrollbar-thin scrollbar-track-black/40 scrollbar-thumb-primary/50 hover:scrollbar-thumb-primary"
                  ></div>

                  {}
                  <div class="p-6 border-t border-white/10">
                    <div
                      id="blocked-message"
                      class="hidden mb-4 p-4 bg-red-500/20 border border-red-500/40 rounded-lg text-center"
                    >
                      <p
                        id="blocked-message-text"
                        class="text-red-300 font-medium"
                      >
                        This user is unavailable to chat
                      </p>
                    </div>
                    <div id="chat-input-container" class="flex gap-3">
                      <button
                        id="challenge-btn"
                        class="flex items-center gap-2 px-4 py-2 bg-primary/20 hover:bg-primary/30 border border-primary/40 text-white rounded-lg transition-all duration-300"
                      >
                        <span
                          id="challenge-emoji"
                          class="group-hover:scale-125 group-hover:rotate-12 transition-transform duration-300"
                        >
                          ⚔️
                        </span>{" "}
                        CHALLENGE
                      </button>
                      <input
                        id="message-input"
                        type="text"
                        placeholder="Type a message..."
                        class="flex-1 px-4 py-3 bg-black/40 border border-white/10 rounded-xl text-white placeholder-secondary-text focus:outline-none focus:border-primary/50 transition-colors"
                        maxlength="500"
                      />
                      <button
                        id="send-btn"
                        class="flex items-center gap-2 px-4 py-2 bg-primary/20 hover:bg-primary/30 border border-primary/40 text-white rounded-lg transition-all duration-300"
                      >
                        <div id="send-icon"></div>
                        Send
                      </button>
                    </div>
                    <p
                      id="chat-help-text"
                      class="text-secondary-text text-xs mt-2"
                    >
                      Press Enter to send • Max 500 characters
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  ) as HTMLElement;

  async function loadMessages(chatId: number) {
    try {
      logger.log("Loading messages for chat:", chatId);
      const messagesContainer = container.querySelector(
        "#messages-container"
      ) as HTMLElement;
      if (!messagesContainer) {
        logger.error("Messages container not found in DOM");
        return;
      }

      currentChatId = chatId;

      const newUrl = `${window.location.pathname}?chatId=${chatId}`;
      window.history.replaceState({}, "", newUrl);

      const chat = await getChatById(chatId);
      logger.log("Chat details:", chat);
      const otherUserId =
        chat.user1_id === user!.id ? chat.user2_id : chat.user1_id;
      currentOtherUserId = otherUserId;

      const otherUser = await getUserById(otherUserId);
      logger.log("Other user:", otherUser);

      // Check block status
      const blockStatus = await getBlockStatus(otherUserId);
      iBlockedThem = blockStatus.iBlockedThem;
      theyBlockedMe = blockStatus.theyBlockedMe;
      logger.log("Block status:", blockStatus);

      // Update block button text based on who blocked whom
      const blockToggleBtn = container.querySelector(
        "#block-toggle-btn"
      ) as HTMLButtonElement;
      if (blockToggleBtn) {
        if (iBlockedThem) {
          blockToggleBtn.textContent = "Unblock";
        } else {
          blockToggleBtn.textContent = "Block";
        }
        blockToggleBtn.dataset.userId = String(otherUserId);
      }

      // Update UI based on block status
      const blockedMessage = container.querySelector(
        "#blocked-message"
      ) as HTMLElement;
      const blockedMessageText = container.querySelector(
        "#blocked-message-text"
      ) as HTMLElement;
      const chatInputContainer = container.querySelector(
        "#chat-input-container"
      ) as HTMLElement;
      const chatHelpText = container.querySelector(
        "#chat-help-text"
      ) as HTMLElement;
      const messageInput = container.querySelector(
        "#message-input"
      ) as HTMLInputElement;
      const sendBtn = container.querySelector("#send-btn") as HTMLButtonElement;
      const challengeBtn = container.querySelector(
        "#challenge-btn"
      ) as HTMLButtonElement;

      // Show appropriate message and disable chat if either user blocked the other
      if (theyBlockedMe || iBlockedThem) {
        // Show blocked message with appropriate text
        if (blockedMessage && blockedMessageText) {
          if (theyBlockedMe && iBlockedThem) {
            blockedMessageText.textContent = "You both have blocked each other";
          } else if (theyBlockedMe) {
            blockedMessageText.textContent = "This user has blocked you";
          } else {
            blockedMessageText.textContent = "You have blocked this user";
          }
          blockedMessage.classList.remove("hidden");
        }

        // Disable input and buttons if they blocked me
        if (theyBlockedMe) {
          if (messageInput) {
            messageInput.disabled = true;
            messageInput.placeholder = "Chat unavailable";
            messageInput.classList.add("opacity-50", "cursor-not-allowed");
          }
          if (sendBtn) {
            sendBtn.disabled = true;
            sendBtn.classList.add("opacity-50", "cursor-not-allowed");
          }
          if (challengeBtn) {
            challengeBtn.disabled = true;
            challengeBtn.classList.add("opacity-50", "cursor-not-allowed");
          }
          if (chatHelpText) chatHelpText.classList.add("hidden");
        }
      } else {
        // Hide blocked message and enable input
        if (blockedMessage) blockedMessage.classList.add("hidden");

        if (messageInput) {
          messageInput.disabled = false;
          messageInput.placeholder = "Type a message...";
          messageInput.classList.remove("opacity-50", "cursor-not-allowed");
        }
        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.classList.remove("opacity-50", "cursor-not-allowed");
        }
        if (challengeBtn) {
          challengeBtn.disabled = false;
          challengeBtn.classList.remove("opacity-50", "cursor-not-allowed");
        }
        if (chatHelpText) chatHelpText.classList.remove("hidden");
      }

      const chatHeader = container.querySelector(
        "#chat-header-text"
      ) as HTMLElement;
      const chatSubtitle = container.querySelector(
        "#chat-subtitle"
      ) as HTMLElement;
      const chatAvatar = container.querySelector("#chat-avatar") as HTMLElement;

      if (chatHeader && otherUser) {
        chatHeader.textContent = otherUser.username;
      }

      if (chatSubtitle) {
        chatSubtitle.textContent = "";
        chatSubtitle.className = "text-sm text-secondary-text";
      }

      if (chatAvatar && otherUser) {
        const avatarUrl = await loadUserAvatar(otherUser);
        if (avatarUrl) {
          chatAvatar.innerHTML = `<img src="${escapeHtml(
            avatarUrl
          )}" alt="${escapeHtml(
            otherUser.username
          )}" class="w-10 h-10 rounded-full object-cover" id="chat-header-avatar" />`;

          // Add onerror handler for fallback
          const imgElement = chatAvatar.querySelector(
            "#chat-header-avatar"
          ) as HTMLImageElement;
          if (imgElement) {
            imgElement.onerror = () => {
              chatAvatar.innerHTML = `
                <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold border-2 border-primary/30">
                  ${escapeHtml(otherUser.username[0].toUpperCase())}
                </div>
              `;
            };
          }
        } else {
          chatAvatar.innerHTML = `
            <div class="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold border-2 border-primary/30">
              ${escapeHtml(otherUser.username[0].toUpperCase())}
            </div>
          `;
        }
      }

      messages = await getChatMessages(chatId);
      logger.log("Messages loaded:", messages.length);

      messagesContainer.innerHTML = "";
      messages.forEach((msg) => {
        if (
          msg.message_content &&
          msg.message_content.includes("CHALLENGE_ACCEPTED:")
        ) {
          return;
        }

        const isOwn = msg.sender_id === user!.id;
        const messageEl = renderMessage(msg, isOwn);
        messagesContainer.appendChild(messageEl);

        if (msg.message_content && msg.message_content.includes("CHALLENGE:")) {
          setupChallengeButtonHandler(messageEl);
        }
      });

      messagesContainer.scrollTop = messagesContainer.scrollHeight;

      const emptyChatState = container.querySelector(
        "#empty-chat-state"
      ) as HTMLElement;
      const chatArea = container.querySelector("#chat-area") as HTMLElement;
      if (emptyChatState) emptyChatState.style.display = "none";
      if (chatArea) chatArea.style.display = "flex";

      logger.log("Chat loaded successfully");
    } catch (error) {
      logger.error("Failed to load messages:", error);
      showToast("Failed to load messages", "error");
    }
  }

  async function loadFollowers() {
    try {
      logger.log("Loading followers...");
      followers = await getFollowers();
      logger.log("Followers loaded:", followers.length, followers);
      renderFollowersList();
    } catch (error) {
      logger.error("Failed to load followers:", error);
      showToast("Failed to load followers", "error");
    }
  }

  async function renderFollowersList() {
    const chatList = container.querySelector("#chat-list") as HTMLElement;
    if (!chatList) {
      logger.error("Chat list element not found");
      return;
    }

    logger.log("Rendering followers list, count:", followers.length);

    if (followers.length === 0) {
      chatList.innerHTML = `
        <div class="text-center py-8 text-secondary-text">
          <p class="text-sm">No followers yet</p>
          <p class="text-xs mt-2">Follow people from the search bar to chat with them</p>
        </div>
      `;
      return;
    }

    chatList.innerHTML = "";

    for (const follower of followers) {
      const followerUser = await getUserById(follower.id);
      const avatarUrl = await loadUserAvatar(followerUser);

      const followerItem = document.createElement("div");
      followerItem.className =
        "p-4 rounded-lg bg-black/20 hover:bg-black/40 cursor-pointer transition-all border border-transparent hover:border-primary/30";
      followerItem.dataset.followerId = follower.id.toString();

      followerItem.innerHTML = `
        <div class="flex items-center gap-3">
          ${
            avatarUrl
              ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(
                  follower.username
                )}" class="w-12 h-12 rounded-full object-cover follower-avatar" data-username="${escapeHtml(
                  follower.username
                )}" />`
              : `<div class="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold border-2 border-primary/30">
                  ${escapeHtml(follower.username[0].toUpperCase())}
                </div>`
          }
          <div class="flex-1">
            <p class="text-white font-semibold">${escapeHtml(
              follower.username
            )}</p>
            <p class="text-secondary-text text-xs">Click to start chat</p>
          </div>
        </div>
      `;

      // Add onerror handler to avatar image if it exists
      if (avatarUrl) {
        const avatarImg = followerItem.querySelector(
          ".follower-avatar"
        ) as HTMLImageElement;
        if (avatarImg) {
          avatarImg.onerror = () => {
            const username = avatarImg.dataset.username || follower.username;
            avatarImg.outerHTML = `<div class="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold border-2 border-primary/30">
              ${escapeHtml(username[0].toUpperCase())}
            </div>`;
          };
        }
      }

      followerItem.addEventListener("click", async () => {
        await startChatWithUser(follower.id);
      });

      chatList.appendChild(followerItem);
    }
  }

  async function startChatWithUser(otherUserId: number) {
    try {
      logger.log("Starting chat with user:", otherUserId);
      const chatId = await createChat(user!.id, otherUserId);
      logger.log("Chat created with ID:", chatId);
      await loadMessages(chatId);
    } catch (error) {
      logger.error("Failed to create chat:", error);
    }
  }

  function toggleView(showFollowersView: boolean) {
    const followersBtn = container.querySelector(
      "#followers-btn"
    ) as HTMLElement;
    const chatsBtn = container.querySelector("#chats-btn") as HTMLElement;
    const chatListTitle = container.querySelector(
      "#chat-list-title"
    ) as HTMLElement;

    if (followersBtn && chatsBtn) {
      if (showFollowersView) {
        followersBtn.classList.add("bg-primary/20", "text-primary");
        followersBtn.classList.remove("text-secondary-text");
        chatsBtn.classList.remove("bg-primary/20", "text-primary");
        chatsBtn.classList.add("text-secondary-text");
        if (chatListTitle) chatListTitle.textContent = "Followers";
        loadFollowers();
      } else {
        chatsBtn.classList.add("bg-primary/20", "text-primary");
        chatsBtn.classList.remove("text-secondary-text");
        followersBtn.classList.remove("bg-primary/20", "text-primary");
        followersBtn.classList.add("text-secondary-text");
        if (chatListTitle) chatListTitle.textContent = "Chats";
        loadUserChats();
      }
    }
  }

  async function loadUserChats() {
    const chatList = container.querySelector("#chat-list") as HTMLElement;
    if (!chatList) return;

    try {
      logger.log("Loading user chats for user:", user!.id);
      const chats = await getUserChats(user!.id);
      logger.log("Loaded chats:", chats);

      if (chats.length === 0) {
        chatList.innerHTML = `
          <div class="text-center py-8 text-secondary-text">
            <p class="text-sm">No chats yet</p>
            <p class="text-xs mt-2">Start a conversation from the Followers tab</p>
          </div>
        `;
        return;
      }

      const chatsWithMessages = await Promise.all(
        chats.map(async (chat) => {
          const chatMessages = await getChatMessages(chat.id);
          const lastMessage =
            chatMessages.length > 0
              ? chatMessages[chatMessages.length - 1]
              : null;
          return { chat, lastMessage };
        })
      );

      chatsWithMessages.sort((a, b) => {
        const timeA = a.lastMessage?.time || 0;
        const timeB = b.lastMessage?.time || 0;
        return new Date(timeB).getTime() - new Date(timeA).getTime();
      });

      chatList.innerHTML = "";
      for (const { chat, lastMessage } of chatsWithMessages) {
        const otherUserId =
          chat.user1_id === user!.id ? chat.user2_id : chat.user1_id;
        const otherUser = await getUserById(otherUserId);
        const avatarUrl = await loadUserAvatar(otherUser);

        const chatItem = document.createElement("div");
        chatItem.className =
          "flex items-center gap-3 p-3 hover:bg-primary/10 transition-all cursor-pointer rounded-lg";
        chatItem.onclick = () => loadMessages(chat.id);

        chatItem.innerHTML = `
          <div class="flex-shrink-0">
            ${
              avatarUrl
                ? `<img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(
                    otherUser.username
                  )}" class="w-12 h-12 rounded-full object-cover chat-list-avatar" data-username="${escapeHtml(
                    otherUser.username
                  )}" />`
                : `<div class="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold border-2 border-primary/30">
                    ${escapeHtml(otherUser.username[0].toUpperCase())}
                  </div>`
            }
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex justify-between items-baseline">
              <p class="text-white font-medium truncate">${escapeHtml(
                otherUser.username
              )}</p>
              ${
                lastMessage
                  ? `<span class="text-xs text-secondary-text ml-2">${formatTime(
                      lastMessage.time
                    )}</span>`
                  : ""
              }
            </div>
            <p class="text-secondary-text text-sm truncate mt-0.5">
              ${
                lastMessage
                  ? escapeHtml(lastMessage.message_content)
                  : "Start a conversation"
              }
            </p>
          </div>
        `;

        chatList.appendChild(chatItem);

        // Add onerror handler to avatar image if it exists
        if (avatarUrl) {
          const chatAvatarImg = chatItem.querySelector(
            ".chat-list-avatar"
          ) as HTMLImageElement;
          if (chatAvatarImg) {
            chatAvatarImg.onerror = () => {
              const username =
                chatAvatarImg.dataset.username || otherUser.username;
              chatAvatarImg.outerHTML = `<div class="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold border-2 border-primary/30">
                ${escapeHtml(username[0].toUpperCase())}
              </div>`;
            };
          }
        }
      }
    } catch (error) {
      logger.error("Failed to load chats:", error);
      chatList.innerHTML = `
        <div class="text-center py-8 text-red-400">
          <p class="text-sm">Failed to load chats</p>
          <p class="text-xs mt-2">Please try refreshing the page</p>
        </div>
      `;
    }
  }

  function sendMessage() {
    if (!currentChatId || !chatService) {
      logger.error("Cannot send: no chat selected or service not ready");
      return;
    }

    // Prevent sending if they blocked me
    if (theyBlockedMe) {
      showToast("Cannot send message - user has blocked you", "error");
      return;
    }

    const input = container.querySelector("#message-input") as HTMLInputElement;
    if (!input) return;

    const messageText = input.value.trim();
    if (!messageText) return;

    if (messageText.length > 500) {
      showToast("Message too long (max 500 characters)", "error");
      return;
    }

    logger.log("Sending message:", messageText);

    const sent = chatService.sendMessage(currentChatId, messageText);
    if (sent) {
      input.value = "";

      const messagesContainer = container.querySelector(
        "#messages-container"
      ) as HTMLElement;
      if (messagesContainer) {
        const tempMessage: ChatMessage = {
          chatId: currentChatId,
          senderId: user!.id,
          content: messageText,
          timestamp: new Date().toISOString(),
        };
        const messageEl = renderMessage(tempMessage, true);
        messagesContainer.appendChild(messageEl);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      }
    }
  }

  function sendChallenge() {
    if (!currentChatId || !chatService) {
      showToast("Select a chat first", "error");
      return;
    }

    // Prevent sending challenge if they blocked me
    if (theyBlockedMe) {
      showToast("Cannot send challenge - user has blocked you", "error");
      return;
    }

    if (chatService && currentChatId) {
      const challengeMessage = "🎮 CHALLENGE:pong - Wanna play Pong?";
      chatService.sendMessage(currentChatId, challengeMessage);

      const messagesContainer = container.querySelector(
        "#messages-container"
      ) as HTMLElement;
      if (messagesContainer) {
        const tempMessage: ChatMessage = {
          chatId: currentChatId,
          senderId: user!.id,
          content: challengeMessage,
          timestamp: new Date().toISOString(),
        };
        const messageEl = renderMessage(tempMessage, true);
        messagesContainer.appendChild(messageEl);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        setupChallengeButtonHandler(messageEl);
      }

      showToast("Pong challenge sent!", "success");
    }
  }

  async function handleBlockToggle() {
    if (!currentOtherUserId || !user) {
      showToast("No user selected", "error");
      return;
    }

    try {
      const blockToggleBtn = container.querySelector(
        "#block-toggle-btn"
      ) as HTMLButtonElement;
      const blockedMessage = container.querySelector(
        "#blocked-message"
      ) as HTMLElement;
      const blockedMessageText = container.querySelector(
        "#blocked-message-text"
      ) as HTMLElement;
      const messageInput = container.querySelector(
        "#message-input"
      ) as HTMLInputElement;
      const sendBtn = container.querySelector("#send-btn") as HTMLButtonElement;
      const challengeBtn = container.querySelector(
        "#challenge-btn"
      ) as HTMLButtonElement;
      const chatHelpText = container.querySelector(
        "#chat-help-text"
      ) as HTMLElement;

      if (!blockToggleBtn) return;

      if (iBlockedThem) {
        // Unblock the user
        await unblockUser(user.id, currentOtherUserId);
        iBlockedThem = false;
        blockToggleBtn.textContent = "Block";
        showToast("User unblocked successfully", "success");

        // Update UI based on whether they still have us blocked
        if (theyBlockedMe) {
          // They still block us, so show that message
          if (blockedMessage && blockedMessageText) {
            blockedMessageText.textContent = "This user has blocked you";
            blockedMessage.classList.remove("hidden");
          }
          // Keep chat disabled because they blocked us
        } else {
          // Neither is blocking, enable chat
          if (blockedMessage) blockedMessage.classList.add("hidden");

          if (messageInput) {
            messageInput.disabled = false;
            messageInput.placeholder = "Type a message...";
            messageInput.classList.remove("opacity-50", "cursor-not-allowed");
          }
          if (sendBtn) {
            sendBtn.disabled = false;
            sendBtn.classList.remove("opacity-50", "cursor-not-allowed");
          }
          if (challengeBtn) {
            challengeBtn.disabled = false;
            challengeBtn.classList.remove("opacity-50", "cursor-not-allowed");
          }
          if (chatHelpText) chatHelpText.classList.remove("hidden");
        }
      } else {
        // Block the user
        await blockUser(user.id, currentOtherUserId);
        iBlockedThem = true;
        blockToggleBtn.textContent = "Unblock";
        showToast("User blocked successfully", "success");

        // Update blocked message
        if (blockedMessage && blockedMessageText) {
          if (theyBlockedMe) {
            blockedMessageText.textContent = "You both have blocked each other";
          } else {
            blockedMessageText.textContent = "You have blocked this user";
          }
          blockedMessage.classList.remove("hidden");
        }

        // Note: We don't disable input when I block them unless they also blocked me
        // Only disable if they blocked me
        if (!theyBlockedMe) {
          // Chat stays enabled, but messages won't be delivered
          // This allows the user to still see the interface
        }
      }
    } catch (error) {
      logger.error("Failed to toggle block status:", error);
      showToast("Failed to update block status", "error");
    }
  }

  function setupChallengeButtonHandler(messageEl: HTMLElement) {
    const btn = messageEl.querySelector("[id^='challenge-']");
    if (!btn) return;

    btn.addEventListener("click", async (e) => {
      const button = e.target as HTMLButtonElement;
      const buttonId = button.id;

      const challengeId = button.getAttribute("data-challenge-id");
      const challengerId = parseInt(
        button.getAttribute("data-challenger-id") || "0"
      );
      const gameType = button.getAttribute("data-game-type") || "pong";

      if (buttonId.includes("Awaiting")) {
        if (challengeId && currentOtherUserId) {
          const gameData = {
            mode: gameType,
            challengeId,
            challengerId: user!.id,
            challengedId: currentOtherUserId,
            isChallenger: true,
            timestamp: Date.now(),
          };

          sessionStorage.setItem(
            "pendingGameChallenge",
            JSON.stringify(gameData)
          );
          window.location.href = "/game";
        }
        return;
      }

      if (chatService && currentChatId) {
        chatService.sendMessage(
          currentChatId,
          `CHALLENGE_ACCEPTED:${gameType}:${challengeId}`
        );
      }

      if (challengeId && challengerId && user) {
        const gameData = {
          mode: gameType,
          challengeId,
          challengerId: challengerId,
          challengedId: user.id,
          isChallenger: false,
          timestamp: Date.now(),
        };

        sessionStorage.setItem(
          "pendingGameChallenge",
          JSON.stringify(gameData)
        );
        showToast("Challenge accepted! Starting game...", "success");

        setTimeout(() => {
          window.location.href = "/game";
        }, 300);
      }
    });
  }

  const messageIcon = container.querySelector("#message-icon");
  if (messageIcon) {
    messageIcon.appendChild(
      createElement(MessageCircle, { size: 36, strokeWidth: 2 })
    );
  }

  const usersIcon = container.querySelector("#users-icon");
  if (usersIcon) {
    usersIcon.appendChild(createElement(Users, { size: 20, strokeWidth: 2 }));
  }

  const emptyMessageIcon = container.querySelector("#empty-message-icon");
  if (emptyMessageIcon) {
    emptyMessageIcon.appendChild(
      createElement(MessageCircle, {
        size: 48,
        strokeWidth: 1.5,
        color: "#8b5cf6",
      })
    );
  }

  const sendIcon = container.querySelector("#send-icon");
  if (sendIcon) {
    sendIcon.appendChild(createElement(Send, { size: 18, strokeWidth: 2 }));
  }

  const followersIcon = container.querySelector("#followers-icon");
  if (followersIcon) {
    followersIcon.appendChild(
      createElement(Users, { size: 16, strokeWidth: 2 })
    );
  }

  const chatsIcon = container.querySelector("#chats-icon");
  if (chatsIcon) {
    chatsIcon.appendChild(
      createElement(MessageCircle, { size: 16, strokeWidth: 2 })
    );
  }

  chatService = new ChatService({
    onMessage: (message) => {
      logger.log("Received message via WebSocket:", message);
      logger.log(
        "Current chat ID:",
        currentChatId,
        "Message chat ID:",
        message.chatId
      );

      // Block messages if I blocked them (they can still send, but I won't see them)
      if (message.senderId !== user.id && iBlockedThem) {
        logger.log("Message blocked - I blocked this user:", message.senderId);
        return;
      }

      if (message.chatId !== currentChatId) {
        if (message.senderId !== user.id) {
          logger.log("No chat loaded - auto-loading chat", message.chatId);
          loadMessages(message.chatId);
        }
        return;
      }

      const messageContent =
        "message_content" in message
          ? (message.message_content as string)
          : (message.content as string);

      if (
        messageContent &&
        typeof messageContent === "string" &&
        messageContent.includes("CHALLENGE_ACCEPTED:")
      ) {
        if (message.senderId !== user.id) {
          logger.log("Challenge accepted! Message:", messageContent);

          const firstColon = messageContent.indexOf(":");
          const secondColon = messageContent.indexOf(":", firstColon + 1);
          const gameType =
            messageContent.substring(firstColon + 1, secondColon).trim() ||
            "pong";
          const challengeId =
            secondColon !== -1
              ? messageContent.substring(secondColon + 1).trim()
              : "";

          logger.log(
            "Parsed - gameType:",
            gameType,
            "challengeId:",
            challengeId
          );

          const messagesContainer = container.querySelector(
            "#messages-container"
          ) as HTMLElement;
          if (messagesContainer) {
            const buttons =
              messagesContainer.querySelectorAll("[id^='challenge-']");
            logger.log("Found buttons:", buttons.length);
            buttons.forEach((btn) => {
              const button = btn as HTMLButtonElement;
              const buttonChallengeId =
                button.getAttribute("data-challenge-id");
              const buttonId = button.id;

              logger.log(
                "Checking button - id:",
                buttonId,
                "challengeId:",
                buttonChallengeId
              );

              if (
                (challengeId && buttonChallengeId === challengeId) ||
                (!challengeId &&
                  buttonId.includes(gameType) &&
                  buttonId.includes("Awaiting"))
              ) {
                logger.log("Matched! Updating button");
                button.textContent = "Play Now!";
                button.id = `challenge-${gameType}-playnow`;
                button.classList.add(
                  "bg-green-500/50",
                  "hover:bg-green-500/70"
                );
                button.classList.remove("bg-white/20", "hover:bg-white/30");

                showToast(
                  "Challenge accepted! Click 'Play Now!' to start the game.",
                  "success"
                );

                button.onclick = () => {
                  if (currentOtherUserId) {
                    const gameData = {
                      mode: gameType,
                      challengeId: buttonChallengeId,
                      challengerId: user.id,
                      challengedId: currentOtherUserId,
                      isChallenger: true,
                      timestamp: Date.now(),
                    };

                    sessionStorage.setItem(
                      "pendingGameChallenge",
                      JSON.stringify(gameData)
                    );
                    window.location.href = "/game";
                  }
                };
              }
            });
          }
        }

        return;
      }

      if (message.senderId !== user.id) {
        logger.log("Adding received message to UI");

        const messagesContainer = container.querySelector(
          "#messages-container"
        ) as HTMLElement;
        if (messagesContainer) {
          const messageEl = renderMessage(message, false);
          messagesContainer.appendChild(messageEl);
          messagesContainer.scrollTop = messagesContainer.scrollHeight;

          if (messageContent && messageContent.includes("CHALLENGE:")) {
            setupChallengeButtonHandler(messageEl);
          }
        }
      }
    },
    onConnect: () => {
      logger.log("Chat WebSocket connected");
    },
    onDisconnect: () => {
      logger.log("Chat WebSocket disconnected");
    },
    onError: (error) => {
      logger.error("Chat WebSocket error:", error);
    },
  });

  chatService.setNotificationsEnabled(false);
  chatService.connect();

  const followersBtn = container.querySelector("#followers-btn");
  followersBtn?.addEventListener("click", () => toggleView(true));

  const chatsBtn = container.querySelector("#chats-btn");
  chatsBtn?.addEventListener("click", () => toggleView(false));

  const sendBtn = container.querySelector("#send-btn");
  sendBtn?.addEventListener("click", sendMessage);

  const messageInput = container.querySelector(
    "#message-input"
  ) as HTMLInputElement;
  messageInput?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      sendMessage();
    }
  });

  const challengeBtn = container.querySelector("#challenge-btn");
  if (challengeBtn) {
    challengeBtn.addEventListener("click", sendChallenge);
  }

  // Block/Unblock button event listener
  const blockToggleBtn = container.querySelector("#block-toggle-btn");
  if (blockToggleBtn) {
    blockToggleBtn.addEventListener("click", handleBlockToggle);
  }

  window.addEventListener("beforeunload", () => {
    chatService?.disconnect();
  });

  const urlParams = new URLSearchParams(window.location.search);
  const urlChatId = urlParams.get("chatId");
  const storedChatId = localStorage.getItem("selectedChatId");
  const initialChatId = urlChatId || storedChatId;

  logger.log("Chat page initializing, chatId from URL/storage:", initialChatId);

  loadFollowers();

  if (initialChatId) {
    const chatId = parseInt(initialChatId);
    if (chatId) {
      localStorage.removeItem("selectedChatId");

      if (!urlChatId) {
        const newUrl = `${window.location.pathname}?chatId=${chatId}`;
        window.history.replaceState({}, "", newUrl);
      }

      setTimeout(() => {
        loadMessages(chatId);
      }, 500);
    }
  }

  return container;
}
