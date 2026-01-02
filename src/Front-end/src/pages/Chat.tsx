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

export function Chat() {
  const user = getCachedUser();
  if (!user) {
    window.location.href = "/login";
    return (<div></div>) as HTMLElement;
  }

  // Disable notifications on global chat service while on chat page
  const globalChat = getGlobalChatService();
  if (globalChat) {
    globalChat.setNotificationsEnabled(false);
  }

  // Re-enable notifications when leaving chat page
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

  // Show toast notification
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
      <span class="font-medium">${message}</span>
    `;

    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  // Format timestamp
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

  // Render a message
  function renderMessage(
    msg: Message | ChatMessage,
    isOwn: boolean
  ): HTMLElement {
    const content =
      "message_content" in msg ? msg.message_content : msg.content;
    const timestamp =
      "time" in msg ? msg.time : msg.timestamp || new Date().toISOString();

    // Check if this is a challenge message
    if (content && content.includes("CHALLENGE:")) {
      const gameType = content.includes("CHALLENGE: pong") ? "pong" : "checkers";
      const gameIcon = gameType === "pong" ? "🎮" : "♟️";
      const gameLabel = gameType === "pong" ? "Pong" : "Checkers";

      return (
        <div class={`flex ${isOwn ? "justify-end" : "justify-start"} mb-4`}>
          <div
            class={`max-w-[70%] px-4 py-4 rounded-2xl ${
              isOwn
                ? "bg-gradient-to-r from-primary to-primary-light text-white rounded-br-sm"
                : "bg-gradient-to-r from-cyan-500/30 to-blue-500/30 text-white rounded-bl-sm border border-cyan-500/50"
            }`}
          >
            <p class="text-sm font-semibold mb-3">
              {gameIcon} {isOwn ? "You challenged" : "Challenge"} - {gameLabel}
            </p>
            <button
              id={`challenge-${gameType}-${timestamp}`}
              class="w-full px-3 py-2 bg-white/20 hover:bg-white/30 text-white rounded-lg font-semibold transition-all text-sm"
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
              ? "bg-primary text-white rounded-br-sm"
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

  // Build the container first
  const container = (
    <div class="flex min-h-screen bg-black">
      {/* Background effects */}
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

        <main class="flex-1 p-8 overflow-hidden">
          <div class="max-w-7xl mx-auto h-full flex flex-col">
            {/* Page Header */}
            <div class="mb-6">
              <h1 class="text-white text-4xl font-bold mb-2 flex items-center gap-3">
                <div id="message-icon"></div>
                Messages
              </h1>
              <p class="text-secondary-text text-lg">
                Chat with your friends in real-time
              </p>
            </div>

            {/* Chat Container */}
            <div class="flex-1 grid grid-cols-12 gap-6 overflow-hidden">
              {/* Chat List Sidebar */}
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

                {/* Toggle Buttons */}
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

                {/* Chat/Followers List */}
                <div class="flex-1 overflow-y-auto space-y-2" id="chat-list">
                  <div class="text-center py-8 text-secondary-text">
                    <p class="text-sm">Loading...</p>
                  </div>
                </div>
              </div>

              {/* Chat Area */}
              <div class="col-span-8 bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl flex flex-col overflow-hidden">
                {/* Empty State */}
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

                {/* Chat Area (hidden by default) */}
                <div id="chat-area" class="flex-1 flex flex-col hidden overflow-hidden">
                  {/* Chat Header */}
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
                  </div>

                  {/* Messages Container */}
                  <div
                    id="messages-container"
                    class="h-96 overflow-y-auto p-6 space-y-2 border border-primary/20 rounded-lg bg-black/30 scrollbar-thin scrollbar-track-black/40 scrollbar-thumb-primary/50 hover:scrollbar-thumb-primary"
                  ></div>

                  {/* Message Input */}
                  <div class="p-6 border-t border-white/10">
                    <div class="flex gap-3">
                        <button
                        id="challenge-btn"
                        class="px-4 py-3 bg-green-500 hover:bg-blue-400 text-white font-semibold rounded-xl transition-all duration-300 flex items-center gap-2 group"
                        style="background: linear-gradient(to right, rgba(175, 37, 210, 1), rgba(34, 170, 197, 1)); transition: all 0.3s ease;"
                        >
                        <span id="challenge-emoji" class="group-hover:scale-125 group-hover:rotate-12 transition-transform duration-300">⚔️</span> CHALLENGE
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
                        class="px-6 py-3 bg-primary hover:bg-primary-light rounded-xl text-white font-semibold transition-all flex items-center gap-2"
                      >
                        <div id="send-icon"></div>
                        Send
                      </button>
                    </div>
                    <p class="text-secondary-text text-xs mt-2">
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

  // Now define functions that use container.querySelector (container exists now)

  // Load messages for a chat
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

      // Update URL to persist chat selection
      const newUrl = `${window.location.pathname}?chatId=${chatId}`;
      window.history.replaceState({}, "", newUrl);

      // Fetch chat details to get other user's ID
      const chat = await getChatById(chatId);
      logger.log("Chat details:", chat);
      const otherUserId =
        chat.user1_id === user!.id ? chat.user2_id : chat.user1_id;
      currentOtherUserId = otherUserId;

      // Fetch other user's info
      const otherUser = await getUserById(otherUserId);
      logger.log("Other user:", otherUser);

      // Update header with user info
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

      // Load and display other user's avatar
      if (chatAvatar && otherUser) {
        const avatarUrl = await loadUserAvatar(otherUser);
        if (avatarUrl) {
          chatAvatar.innerHTML = `<img src="${avatarUrl}" alt="${otherUser.username}" class="w-10 h-10 rounded-full object-cover" />`;
        } else {
          chatAvatar.innerHTML = `
            <div class="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
              ${otherUser.username[0].toUpperCase()}
            </div>
          `;
        }
      }

      // Fetch messages
      messages = await getChatMessages(chatId);
      logger.log("Messages loaded:", messages.length);

      // Clear and render messages
      messagesContainer.innerHTML = "";
      messages.forEach((msg) => {
        const isOwn = msg.sender_id === user!.id;
        const messageEl = renderMessage(msg, isOwn);
        messagesContainer.appendChild(messageEl);
      });

      // Set up challenge button listeners
      messagesContainer.querySelectorAll("[id^='challenge-']").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          const button = e.target as HTMLButtonElement;
          const buttonId = button.id;
          const [, gameType] = buttonId.split("-");

          if (buttonId.includes("Awaiting")) {
            // Own challenge - do nothing
            return;
          }

          // Accept challenge - send acceptance notification
          if (chatService && currentChatId) {
            chatService.sendMessage(currentChatId, `CHALLENGE_ACCEPTED:${gameType}`);
          }

          // Update receiver's button
          button.textContent = "Play Now!";
          button.classList.add("bg-green-500/50", "hover:bg-green-500/70");
          button.classList.remove("bg-white/20", "hover:bg-white/30");

          button.addEventListener("click", () => {
            // Store game info and start immediately
            if (currentOtherUserId) {
              const gameData = {
                mode: gameType,
                opponent: currentOtherUserId,
                startImmediately: true,
                timestamp: Date.now(),
              };
              
              // Store game data and navigate
              sessionStorage.setItem("pendingGameChallenge", JSON.stringify(gameData));
              
              if (gameType === "pong") {
                window.location.href = "/game";
              } else if (gameType === "checkers") {
                window.location.href = "/game?mode=checkers";
              }
            }
          }, { once: true });
        });
      });

      // Scroll to bottom
      messagesContainer.scrollTop = messagesContainer.scrollHeight;

      // Show chat area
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

  // Load followers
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

  // Render followers list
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

    // Clear the list first
    chatList.innerHTML = "";

    // Load each follower with their avatar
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
              ? `<img src="${avatarUrl}" alt="${follower.username}" class="w-12 h-12 rounded-full object-cover" />`
              : `<div class="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                  ${follower.username[0].toUpperCase()}
                </div>`
          }
          <div class="flex-1">
            <p class="text-white font-semibold">${follower.username}</p>
            <p class="text-secondary-text text-xs">Click to start chat</p>
          </div>
        </div>
      `;

      // Add click handler to start chat
      followerItem.addEventListener("click", async () => {
        await startChatWithUser(follower.id);
      });

      chatList.appendChild(followerItem);
    }
  }

  // Start a chat with a user
  async function startChatWithUser(otherUserId: number) {
    try {
      logger.log("Starting chat with user:", otherUserId);
      showToast("Creating chat...", "info");
      const chatId = await createChat(user!.id, otherUserId);
      logger.log("Chat created with ID:", chatId);
      await loadMessages(chatId);
      showToast("Chat ready!", "success");
    } catch (error) {
      logger.error("Failed to create chat:", error);
      showToast("Failed to create chat", "error");
    }
  }

  // Toggle between followers and chats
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

  // Load user's existing chats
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

      // Render each chat
      chatList.innerHTML = "";
      for (const chat of chats) {
        const otherUserId =
          chat.user1_id === user!.id ? chat.user2_id : chat.user1_id;
        const otherUser = await getUserById(otherUserId);
        const avatarUrl = await loadUserAvatar(otherUser);

        // Get last message for preview
        const chatMessages = await getChatMessages(chat.id);
        const lastMessage =
          chatMessages.length > 0
            ? chatMessages[chatMessages.length - 1]
            : null;

        const chatItem = document.createElement("div");
        chatItem.className =
          "flex items-center gap-3 p-3 hover:bg-primary/10 transition-all cursor-pointer rounded-lg";
        chatItem.onclick = () => loadMessages(chat.id);

        chatItem.innerHTML = `
          <div class="flex-shrink-0">
            ${
              avatarUrl
                ? `<img src="${avatarUrl}" alt="${otherUser.username}" class="w-12 h-12 rounded-full object-cover" />`
                : `<div class="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                    ${otherUser.username[0].toUpperCase()}
                  </div>`
            }
          </div>
          <div class="flex-1 min-w-0">
            <div class="flex justify-between items-baseline">
              <p class="text-white font-medium truncate">${
                otherUser.username
              }</p>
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
                  ? lastMessage.message_content
                  : "Start a conversation"
              }
            </p>
          </div>
        `;

        chatList.appendChild(chatItem);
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

  // Send message
  function sendMessage() {
    if (!currentChatId || !chatService) {
      logger.error("Cannot send: no chat selected or service not ready");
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

    // Send via WebSocket
    const sent = chatService.sendMessage(currentChatId, messageText);
    if (sent) {
      // Clear input
      input.value = "";

      // Add message to UI immediately (optimistic update)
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

  // Send a game challenge
  function sendChallenge() {
    if (!currentChatId || !chatService) {
      showToast("Select a chat first", "error");
      return;
    }

    // Create modal to select game type
    const modal = document.createElement("div");
    modal.className = "fixed inset-0 bg-black/50 backdrop-blur-md flex items-center justify-center z-[10000]";
    modal.innerHTML = `
      <div class="bg-primary-dark border border-primary/20 rounded-xl p-8 max-w-sm">
        <h3 class="text-white text-xl font-bold mb-6">Select Game</h3>
        <div class="space-y-3">
          <button id="challenge-pong" class="w-full px-4 py-3 bg-primary hover:bg-primary-light rounded-lg text-white font-semibold transition-all">
            🎮 Pong
          </button>
          <button id="challenge-checkers" class="w-full px-4 py-3 bg-secondary hover:bg-secondary-light rounded-lg text-white font-semibold transition-all">
            ♟️ Checkers
          </button>
          <button id="challenge-cancel" class="w-full px-4 py-3 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-300 font-semibold transition-all">
            Cancel
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const pongBtn = modal.querySelector("#challenge-pong");
    const checkersBtn = modal.querySelector("#challenge-checkers");
    const cancelBtn = modal.querySelector("#challenge-cancel");

    pongBtn?.addEventListener("click", () => {
      if (chatService && currentChatId) {
        chatService.sendMessage(currentChatId, "🎮 CHALLENGE:pong - Wanna play Pong?");
        showToast("Pong challenge sent!", "success");
        modal.remove();
      }
    });

    checkersBtn?.addEventListener("click", () => {
      if (chatService && currentChatId) {
        chatService.sendMessage(currentChatId, "♟️ CHALLENGE:checkers - Wanna play Checkers?");
        showToast("Checkers challenge sent!", "success");
        modal.remove();
      }
    });

    cancelBtn?.addEventListener("click", () => {
      modal.remove();
    });
  }

  // Add icons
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

  // Initialize chat service
  chatService = new ChatService({
    onMessage: (message) => {
      logger.log("Received message via WebSocket:", message);
      logger.log(
        "Current chat ID:",
        currentChatId,
        "Message chat ID:",
        message.chatId
      );

      // Only add if it's for the current chat AND from another user
      if (message.chatId === currentChatId && message.senderId !== user.id) {
        logger.log("Adding received message to UI");
        const messageContent = "message_content" in message ? (message.message_content as string) : (message.content as string);
        
        // Check if this is a challenge acceptance message
        if (messageContent && typeof messageContent === "string" && messageContent.includes("CHALLENGE_ACCEPTED:")) {
          logger.log("Challenge accepted!");
          const gameType = messageContent.includes("CHALLENGE_ACCEPTED:pong") ? "pong" : "checkers";
          
          // Find and update the corresponding challenge button on sender's side
          const messagesContainer = container.querySelector(
            "#messages-container"
          ) as HTMLElement;
          if (messagesContainer) {
            const buttons = messagesContainer.querySelectorAll("[id^='challenge-']");
            buttons.forEach((btn) => {
              const buttonId = (btn as HTMLElement).id;
              if (buttonId.includes(gameType) && buttonId.includes("Awaiting")) {
                const button = btn as HTMLButtonElement;
                button.textContent = "Play Now!";
                button.classList.add("bg-green-500/50", "hover:bg-green-500/70");
                button.classList.remove("bg-white/20", "hover:bg-white/30");
              }
            });
          }
          return; // Don't display acceptance message
        }
        
        const messagesContainer = container.querySelector(
          "#messages-container"
        ) as HTMLElement;
        if (messagesContainer) {
          const messageEl = renderMessage(message, false);
          messagesContainer.appendChild(messageEl);
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
      } else if (message.senderId !== user.id && currentChatId === null) {
        logger.log("No chat loaded - auto-loading chat", message.chatId);
        loadMessages(message.chatId);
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

  // Event listeners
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

  // Wire up challenge button
  const challengeBtn = container.querySelector("#challenge-btn");
  if (challengeBtn) {
    challengeBtn.addEventListener("click", sendChallenge);
  }

  // Cleanup on page unload
  window.addEventListener("beforeunload", () => {
    chatService?.disconnect();
  });

  // Check for chatId in URL or localStorage (from Profile page redirect)
  const urlParams = new URLSearchParams(window.location.search);
  const urlChatId = urlParams.get("chatId");
  const storedChatId = localStorage.getItem("selectedChatId");
  const initialChatId = urlChatId || storedChatId;

  // Initialize the page
  logger.log("Chat page initializing, chatId from URL/storage:", initialChatId);

  // Load followers immediately (container exists in memory)
  loadFollowers();

  // If there's a chat to load, do it after a brief delay
  if (initialChatId) {
    const chatId = parseInt(initialChatId);
    if (chatId) {
      localStorage.removeItem("selectedChatId");
      // Update URL
      if (!urlChatId) {
        const newUrl = `${window.location.pathname}?chatId=${chatId}`;
        window.history.replaceState({}, "", newUrl);
      }
      // Load the chat after WebSocket connects
      setTimeout(() => {
        loadMessages(chatId);
      }, 500);
    }
  }

  return container;
}
