import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import {
  createElement,
  Github,
  Linkedin,
  Instagram,
  Shield,
  AlertTriangle,
  X,
} from "lucide";
import { logger } from "@/utils/logger";
import { TwoFactorSetup } from "@/components/afterLogin/TwoFactorSetup";
import {
  getCachedUser,
  updateUserImage,
  updateUserBio,
  updateUserPassword,
  updateUsername,
  updateEmail,
  cacheUser,
  getCurrentUser,
  clearUserImageCache,
  loadUserAvatar,
} from "@/utils/api";
import { API_URL } from "@/config";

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

  toast.className = `fixed top-6 right-6 ${bgColor} backdrop-blur-lg text-white px-6 py-4 rounded-xl shadow-2xl z-[9999] flex items-center gap-3 animate-slide-in-right border border-white/20`;
  toast.innerHTML = `
    <span class="text-xl font-bold">${icon}</span>
    <span class="font-medium">${message}</span>
  `;

  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = "slide-out-right 0.3s ease-in";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function createDisable2FAModal(
  onConfirm: (password: string) => void,
  onCancel: () => void,
  isOAuthUser: boolean = false
): HTMLElement {
  const modal = (
    <div class="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[10000] animate-fade-in">
      <div class="bg-primary-dark/95 backdrop-blur-xl border border-red-500/30 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl animate-scale-in">
        {}
        <div class="flex items-start justify-between mb-6">
          <div class="flex items-center gap-3">
            <div
              id="alert-icon"
              class="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center"
            ></div>
            <div>
              <h2 class="text-2xl font-bold text-white">Disable 2FA</h2>
              <p class="text-sm text-secondary-text">
                Are you sure you want to proceed?
              </p>
            </div>
          </div>
          <button
            id="close-disable-modal"
            class="text-secondary-text hover:text-white transition-colors"
          >
            <div id="close-icon"></div>
          </button>
        </div>

        {}
        <div class="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
          <p class="text-red-300 text-sm">
            ⚠️ Disabling Two-Factor Authentication will make your account less
            secure. Anyone with your{" "}
            {isOAuthUser ? "OAuth credentials" : "password"} will be able to
            access your account.
          </p>
        </div>

        {}
        {!isOAuthUser && (
          <div class="mb-6">
            <label class="block text-sm font-medium text-secondary-text mb-2">
              Enter your password to confirm
            </label>
            <input
              type="password"
              id="disable-2fa-password"
              placeholder="Enter password"
              class="w-full px-4 py-3 bg-black/40 border border-white/10 rounded-lg text-white placeholder-secondary-text focus:outline-none focus:border-red-500/50 transition-colors"
            />
            <p id="password-error" class="text-red-400 text-sm mt-2 hidden"></p>
          </div>
        )}

        {}
        {isOAuthUser && (
          <div class="mb-6">
            <div class="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
              <p class="text-blue-300 text-sm">
                ℹ️ You signed in with a social account. No password required.
              </p>
            </div>
          </div>
        )}

        {}
        <div class="flex gap-3">
          <button
            id="cancel-disable-btn"
            class="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg font-semibold transition-all"
          >
            Cancel
          </button>
          <button
            id="confirm-disable-btn"
            class="flex-1 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-all"
          >
            Disable 2FA
          </button>
        </div>
      </div>
    </div>
  ) as HTMLElement;


  const alertIcon = modal.querySelector("#alert-icon");
  if (alertIcon) {
    const icon = createElement(AlertTriangle, {
      size: 24,
      strokeWidth: 2,
      color: "#ef4444",
    });
    alertIcon.appendChild(icon);
  }

  const closeIcon = modal.querySelector("#close-icon");
  if (closeIcon) {
    const icon = createElement(X, { size: 20, strokeWidth: 2 });
    closeIcon.appendChild(icon);
  }


  const passwordInput = modal.querySelector(
    "#disable-2fa-password"
  ) as HTMLInputElement;
  const passwordError = modal.querySelector("#password-error") as HTMLElement;
  const confirmBtn = modal.querySelector("#confirm-disable-btn");
  const cancelBtn = modal.querySelector("#cancel-disable-btn");
  const closeBtn = modal.querySelector("#close-disable-modal");

  const handleConfirm = () => {

    if (isOAuthUser) {
      onConfirm("");
      return;
    }


    const password = passwordInput?.value?.trim() || "";
    if (!password) {
      if (passwordError) {
        passwordError.textContent = "Password is required";
        passwordError.classList.remove("hidden");
      }
      if (passwordInput) {
        passwordInput.classList.add("border-red-500");
      }
      return;
    }
    onConfirm(password);
  };

  const handleCancel = () => {
    modal.remove();
    onCancel();
  };

  confirmBtn?.addEventListener("click", handleConfirm);
  cancelBtn?.addEventListener("click", handleCancel);
  closeBtn?.addEventListener("click", handleCancel);


  passwordInput?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      handleConfirm();
    }
  });


  passwordInput?.addEventListener("input", () => {
    passwordError.classList.add("hidden");
    passwordInput.classList.remove("border-red-500");
  });


  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      handleCancel();
    }
  });

  return modal;
}

export function ProfileSettings() {
  const user = getCachedUser();
  const username = user?.username;
  const email = user?.email;


  let profileImg = "/media/avatar/avatar.png";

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
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 2;"
      >
        {}
        <div class="absolute top-20 right-20 w-40 h-40 bg-linear-to-br from-cyan-500/30 via-blue-500/25 to-purple-500/20 rounded-full border-2 border-cyan-400/40"></div>

        {}
        <div class="absolute bottom-20 left-20 w-40 h-40 bg-linear-to-tr from-pink-500/30 via-purple-500/25 to-orange-500/20 rounded-full border-2 border-pink-400/40"></div>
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
        {}
        <Header />

        {}
        <main class="flex-1 p-8">
          <div class="max-w-6xl mx-auto">
            {}
            <div class="mb-6">
              <h1 class="text-2xl font-bold text-white mb-1">
                Profile Settings
              </h1>
              <p class="text-secondary-text text-sm">
                Manage your account settings and preferences
              </p>
            </div>

            {}
            <div class="space-y-5">
              {}
              <div class="grid grid-cols-2 gap-5">
                {}
                <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                  <h2 class="text-lg font-bold text-white mb-4">
                    Profile Information
                  </h2>

                  <div class="space-y-4">
                    {}
                    <div class="flex items-center gap-4">
                      <div class="relative group">
                        <img
                          id="settings-avatar"
                          src={profileImg}
                          alt={username || "Profile"}
                          class="w-20 h-20 rounded-full border-3 border-primary/30 object-cover relative z-0"
                        />
                        <label
                          for="avatar-upload"
                          class="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer z-20"
                        >
                          <span class="text-white text-sm font-medium">
                            Change
                          </span>
                        </label>
                        <input
                          type="file"
                          id="avatar-upload"
                          accept="image/*"
                          class="hidden"
                        />
                      </div>
                      <div>
                        <h3 class="text-white font-semibold text-lg">
                          {username}
                        </h3>
                        <p class="text-secondary-text text-sm">{email}</p>
                      </div>
                    </div>

                    {}
                    <div>
                      <label class="block text-white text-sm font-medium mb-1.5">
                        Username
                      </label>
                      <input
                        id="username"
                        type="text"
                        placeholder="New username"
                        class="w-full bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                      />
                    </div>

                    {}
                    <div>
                      <label class="block text-white text-sm font-medium mb-1.5">
                        Email
                      </label>
                      <input
                        id="email-address"
                        placeholder="New email"
                        type="email"
                        class="w-full bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                      />
                    </div>

                    {}
                    <div>
                      <label class="block text-white text-sm font-medium mb-1.5">
                        Bio
                      </label>
                      <textarea
                        id="bio"
                        rows="3"
                        placeholder="Tell us about yourself..."
                        class="w-full bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all resize-none"
                      ></textarea>
                    </div>
                  </div>
                </div>

                {}
                <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                  <h2 class="text-lg font-bold text-white mb-4">
                    Account Security
                  </h2>

                  <div class="space-y-4">
                    {!user?.oauth_user && (
                      <div class="space-y-4">
                        {}
                        <div>
                          <label class="block text-white text-sm font-medium mb-1.5">
                            Current Password
                          </label>
                          <input
                            id="current-password"
                            type="password"
                            placeholder="Enter current password"
                            class="w-full bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                          />
                        </div>

                        {}
                        <div>
                          <label class="block text-white text-sm font-medium mb-1.5">
                            New Password
                          </label>
                          <input
                            id="new-password"
                            type="password"
                            placeholder="Enter new password"
                            class="w-full bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                          />
                        </div>

                        {}
                        <div>
                          <label class="block text-white text-sm font-medium mb-1.5">
                            Confirm New Password
                          </label>
                          <input
                            id="confirm-password"
                            type="password"
                            placeholder="Confirm new password"
                            class="w-full bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                          />
                        </div>
                      </div>
                    )}

                    {}
                    <div class={`pt-4 ${!user?.oauth_user ? 'mt-4 border-t border-primary/10' : ''}`}>
                      <div class="bg-black/30 border border-primary/10 rounded-lg p-4">
                        <div class="flex items-start justify-between gap-3">
                          <div class="flex items-start gap-3 flex-1">
                            <span
                              id="shield-icon"
                              class="text-primary mt-0.5"
                            ></span>
                            <div class="flex-1">
                              <h3 class="text-white font-semibold text-sm mb-1">
                                Two-Factor Authentication
                              </h3>
                              <p class="text-secondary-text text-xs mb-3">
                                Add an extra layer of security to your account
                              </p>
                              <div class="flex items-center gap-2">
                                <label
                                  for="twofa-toggle"
                                  class="relative inline-block cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    id="twofa-toggle"
                                    class="sr-only peer"
                                  />
                                  <div class="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                </label>
                                <span
                                  id="twofa-status"
                                  class="text-xs text-secondary-text"
                                >
                                  Disabled
                                </span>
                              </div>
                            </div>
                          </div>
                          <button
                            id="setup-twofa-btn"
                            class="px-4 py-2 bg-primary/20 hover:bg-primary/30 text-primary text-xs font-semibold rounded-lg transition-all duration-200 border border-primary/30"
                            style="display: none;"
                          >
                            Setup 2FA
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                <h2 class="text-lg font-bold text-white mb-4">Social Links</h2>

                <div class="space-y-3">
                  {}
                  <div>
                    <label class="block text-white text-sm font-medium mb-1.5">
                      GitHub
                    </label>
                    <div class="flex items-center gap-3">
                      <span id="github-icon" class="text-white"></span>
                      <input
                        id="github-link"
                        type="text"
                        placeholder="github.com/username"
                        class="flex-1 bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                      />
                    </div>
                  </div>

                  {}
                  <div>
                    <label class="block text-white text-sm font-medium mb-1.5">
                      LinkedIn
                    </label>
                    <div class="flex items-center gap-3">
                      <span id="linkedin-icon" class="text-white"></span>
                      <input
                        id="linkedin-link"
                        type="text"
                        placeholder="linkedin.com/in/username"
                        class="flex-1 bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                      />
                    </div>
                  </div>

                  {}
                  <div>
                    <label class="block text-white text-sm font-medium mb-1.5">
                      Instagram
                    </label>
                    <div class="flex items-center gap-3">
                      <span id="instagram-icon" class="text-white"></span>
                      <input
                        id="instagram-link"
                        type="text"
                        placeholder="instagram.com/username"
                        class="flex-1 bg-black/40 border border-primary/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-secondary-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {}
              <div class="flex gap-3 justify-end">
                <button
                  id="cancel-btn"
                  class="px-5 py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-medium rounded-lg transition-all duration-300"
                >
                  Cancel
                </button>
                <button
                  id="save-changes"
                  class="px-5 py-2 bg-primary hover:bg-primary/90 text-black text-sm font-bold rounded-lg transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-primary/40"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  ) as HTMLElement;


  if (user) {
    const usernameInput = container.querySelector(
      "#username"
    ) as HTMLInputElement;
    const emailInput = container.querySelector(
      "#email-address"
    ) as HTMLInputElement;
    const bioInput = container.querySelector("#bio") as HTMLTextAreaElement;

    if (usernameInput) usernameInput.value = user.username || "";
    if (emailInput) emailInput.value = user.email || "";
    if (bioInput) bioInput.value = user.bio || "";
  }

  const saveChanges = container.querySelector(
    "#save-changes"
  ) as HTMLButtonElement;
  const cancelBtn = container.querySelector("#cancel-btn") as HTMLButtonElement;


  if (cancelBtn && user) {
    cancelBtn.addEventListener("click", () => {
      const usernameInput = container.querySelector(
        "#username"
      ) as HTMLInputElement;
      const emailInput = container.querySelector(
        "#email-address"
      ) as HTMLInputElement;
      const bioInput = container.querySelector("#bio") as HTMLTextAreaElement;
      const currentPasswordInput = container.querySelector(
        "#current-password"
      ) as HTMLInputElement;
      const newPasswordInput = container.querySelector(
        "#new-password"
      ) as HTMLInputElement;
      const confirmPasswordInput = container.querySelector(
        "#confirm-password"
      ) as HTMLInputElement;

      if (usernameInput) usernameInput.value = user.username || "";
      if (emailInput) emailInput.value = user.email || "";
      if (bioInput) bioInput.value = user.bio || "";
      if (currentPasswordInput) currentPasswordInput.value = "";
      if (newPasswordInput) newPasswordInput.value = "";
      if (confirmPasswordInput) confirmPasswordInput.value = "";
    });
  }

  const TmpNewPassword = (
    container.querySelector("#new-password") as HTMLInputElement
  )?.value;
  const TmpConfirmPassword = container.querySelector(
    "#confirm-password"
  ) as HTMLInputElement;

  if (TmpConfirmPassword) {
    TmpConfirmPassword.addEventListener("click", () => {
      logger.log("wewe");
    });
  }

  if (saveChanges) {
    saveChanges.addEventListener("click", async () => {
      if (!user) return;

      const usernameInput = (
        container.querySelector("#username") as HTMLInputElement
      )?.value.trim();
      const emailInput = (
        container.querySelector("#email-address") as HTMLInputElement
      )?.value.trim();
      const currentPassword = (
        container.querySelector("#current-password") as HTMLInputElement
      )?.value.trim();
      const newPassword = (
        container.querySelector("#new-password") as HTMLInputElement
      )?.value.trim();
      const confirmPassword = (
        container.querySelector("#confirm-password") as HTMLInputElement
      )?.value.trim();
      const bio = (
        container.querySelector("#bio") as HTMLTextAreaElement
      )?.value.trim();

      try {
        let updatesMade = false;
        const messages: string[] = [];


        if (usernameInput && usernameInput !== user.username) {
          await updateUsername(user.id, usernameInput, currentPassword || "");
          updatesMade = true;
          messages.push("Username updated");
        }


        if (emailInput && emailInput !== user.email) {
          await updateEmail(user.id, emailInput, currentPassword || "");
          updatesMade = true;
          messages.push("Email updated");
        }


        if (bio && bio !== (user.bio || "")) {
          await updateUserBio(user.id, bio);
          updatesMade = true;
          messages.push("Bio updated");
        }


        if (newPassword && newPassword.trim() !== "") {
          if (newPassword !== confirmPassword) {
            showToast("New passwords do not match!", "error");
            return;
          }
          if (newPassword.length < 8) {
            showToast("New password must be at least 8 characters", "error");
            return;
          }

          await updateUserPassword(user.id, currentPassword || "", newPassword);
          updatesMade = true;
          messages.push("Password updated");


          (
            container.querySelector("#current-password") as HTMLInputElement
          ).value = "";
          (container.querySelector("#new-password") as HTMLInputElement).value =
            "";
          (
            container.querySelector("#confirm-password") as HTMLInputElement
          ).value = "";
        }


        const githubLink = (
          container.querySelector("#github-link") as HTMLInputElement
        )?.value.trim();
        const linkedinLink = (
          container.querySelector("#linkedin-link") as HTMLInputElement
        )?.value.trim();
        const instagramLink = (
          container.querySelector("#instagram-link") as HTMLInputElement
        )?.value.trim();

        const savedLinks = localStorage.getItem(`socialLinks_${user.id}`);
        const currentLinks = savedLinks ? JSON.parse(savedLinks) : {};

        if (
          githubLink !== (currentLinks.github || "") ||
          linkedinLink !== (currentLinks.linkedin || "") ||
          instagramLink !== (currentLinks.instagram || "")
        ) {
          const socialLinks = {
            github: githubLink,
            linkedin: linkedinLink,
            instagram: instagramLink,
          };
          localStorage.setItem(
            `socialLinks_${user.id}`,
            JSON.stringify(socialLinks)
          );
          updatesMade = true;
          messages.push("Social links updated");
        }

        if (updatesMade) {

          const updatedUser = await getCurrentUser();
          if (updatedUser) {
            cacheUser(updatedUser);
          }

          showToast(
            "Settings updated successfully! " + messages.join(", "),
            "success"
          );


          setTimeout(() => window.location.reload(), 1500);
        } else {
          showToast("No changes to save", "info");
        }
      } catch (error: any) {
        logger.error("Failed to update settings:", error);
        showToast("Failed to update settings: " + error.message, "error");
      }
    });
  }


  const fetchProfileImage = async () => {
    if (!user) return;

    try {
      const avatarUrl = await loadUserAvatar(user);
      const profileAvatar = container.querySelector(
        "#settings-avatar"
      ) as HTMLImageElement;

      if (profileAvatar) {
        // Add onerror handler to the avatar image
        profileAvatar.onerror = () => {
          const parent = profileAvatar.parentElement;
          if (parent) {
            const avatarDiv = document.createElement("div");
            avatarDiv.id = "settings-avatar";
            avatarDiv.className = "w-20 h-20 rounded-full border-3 border-primary/30 bg-primary/20 flex items-center justify-center text-primary font-bold text-2xl relative z-10";
            avatarDiv.textContent = user.username.charAt(0).toUpperCase();

            // Replace the image
            parent.replaceChild(avatarDiv, profileAvatar);
          }
        };

        if (avatarUrl) {
          profileAvatar.src = avatarUrl;
        } else {
          // No avatar - create fallback immediately
          const parent = profileAvatar.parentElement;
          if (parent) {
            const avatarDiv = document.createElement("div");
            avatarDiv.id = "settings-avatar";
            avatarDiv.className = "w-20 h-20 rounded-full border-3 border-primary/30 bg-primary/20 flex items-center justify-center text-primary font-bold text-2xl relative z-10";
            avatarDiv.textContent = user.username.charAt(0).toUpperCase();
            parent.replaceChild(avatarDiv, profileAvatar);
          }
        }
      }
    } catch (error) {
      logger.error("Failed to load profile image:", error);
      // Also handle error case
      const profileAvatar = container.querySelector("#settings-avatar");
      if (profileAvatar && profileAvatar.tagName === 'IMG') {
        const parent = profileAvatar.parentElement;
        if (parent) {
          const avatarDiv = document.createElement("div");
          avatarDiv.id = "settings-avatar";
          avatarDiv.className = "w-20 h-20 rounded-full border-3 border-primary/30 bg-primary/20 flex items-center justify-center text-primary font-bold text-2xl relative z-10";
          avatarDiv.textContent = user.username.charAt(0).toUpperCase();
          parent.replaceChild(avatarDiv, profileAvatar);
        }
      }
    }
  };


  fetchProfileImage();


  const githubIcon = container.querySelector("#github-icon");
  if (githubIcon) {
    const icon = createElement(Github, { size: 20, strokeWidth: 2 });
    githubIcon.appendChild(icon);
  }

  const linkedinIcon = container.querySelector("#linkedin-icon");
  if (linkedinIcon) {
    const icon = createElement(Linkedin, {
      size: 20,
      strokeWidth: 2,
      color: "#0077b5",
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


  function loadSocialLinks() {
    if (!user) return;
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
        logger.error("Error loading social links:", error);
      }
    }
  }

  loadSocialLinks();


  const shieldIcon = container.querySelector("#shield-icon");
  if (shieldIcon) {
    const icon = createElement(Shield, { size: 20, strokeWidth: 2 });
    shieldIcon.appendChild(icon);
  }


  const twoFactorToggle = container.querySelector(
    "#twofa-toggle"
  ) as HTMLInputElement;
  const twoFactorStatus = container.querySelector(
    "#twofa-status"
  ) as HTMLSpanElement;
  const setup2FABtn = container.querySelector(
    "#setup-twofa-btn"
  ) as HTMLButtonElement;
  let twoFactorSetupModal: HTMLElement | null = null;


  const check2FAStatus = async () => {
    try {

      const currentUser = await getCurrentUser();
      if (currentUser && currentUser.two_factor_enabled !== undefined) {

        if (currentUser.two_factor_enabled) {
          localStorage.setItem(`2fa_enabled_${user?.id}`, "true");
        } else {
          localStorage.removeItem(`2fa_enabled_${user?.id}`);
        }
        return currentUser.two_factor_enabled;
      }


      const is2FAEnabled =
        localStorage.getItem(`2fa_enabled_${user?.id}`) === "true";
      return is2FAEnabled;
    } catch (error) {
      logger.error("Failed to check 2FA status:", error);

      return localStorage.getItem(`2fa_enabled_${user?.id}`) === "true";
    }
  };


  (async () => {
    const isEnabled = await check2FAStatus();
    if (twoFactorToggle) twoFactorToggle.checked = isEnabled;
    if (twoFactorStatus) {
      twoFactorStatus.textContent = isEnabled ? "Enabled" : "Disabled";
      twoFactorStatus.classList.toggle("text-green-500", isEnabled);
      twoFactorStatus.classList.toggle("text-secondary-text", !isEnabled);
    }
  })();


  if (twoFactorToggle) {
    twoFactorToggle.addEventListener("change", async (e) => {
      const target = e.target as HTMLInputElement;
      const isEnabled = target.checked;

      if (isEnabled) {

        if (!twoFactorSetupModal) {
          twoFactorSetupModal = TwoFactorSetup({
            onClose: () => {
              twoFactorSetupModal?.remove();
              twoFactorSetupModal = null;

              target.checked = false;
              if (twoFactorStatus) {
                twoFactorStatus.textContent = "Disabled";
                twoFactorStatus.classList.remove("text-green-500");
                twoFactorStatus.classList.add("text-secondary-text");
              }
            },
            onSuccess: () => {
              twoFactorSetupModal?.remove();
              twoFactorSetupModal = null;

              if (twoFactorStatus) {
                twoFactorStatus.textContent = "Enabled";
                twoFactorStatus.classList.add("text-green-500");
                twoFactorStatus.classList.remove("text-secondary-text");
              }

              localStorage.setItem(`2fa_enabled_${user?.id}`, "true");
              showToast(
                "Two-Factor Authentication enabled successfully!",
                "success"
              );
            },
          });
          document.body.appendChild(twoFactorSetupModal);
        }
      } else {


        const freshUser = await getCurrentUser();
        const isOAuthUser = freshUser?.oauth_user || false;

        const disableModal = createDisable2FAModal(
          async (password) => {
            try {
              const token = localStorage.getItem("token");
              const userId = localStorage.getItem("userId");

              if (!userId) {
                throw new Error("User ID not found. Please log in again.");
              }



              const requestBody: any = {};
              if (password) {
                requestBody.password = password;
              }

              const response = await fetch(
                `${API_URL}/users/${userId}/2fa/disable`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(requestBody),
                }
              );

              if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || "Failed to disable 2FA");
              }


              disableModal.remove();

              localStorage.removeItem(`2fa_enabled_${user?.id}`);
              if (twoFactorStatus) {
                twoFactorStatus.textContent = "Disabled";
                twoFactorStatus.classList.remove("text-green-500");
                twoFactorStatus.classList.add("text-secondary-text");
              }
              showToast("Two-Factor Authentication disabled", "info");
            } catch (error: any) {
              logger.error("Failed to disable 2FA:", error);


              const passwordError = disableModal.querySelector(
                "#password-error"
              ) as HTMLElement;
              if (passwordError) {
                passwordError.textContent =
                  error.message || "Failed to disable 2FA";
                passwordError.classList.remove("hidden");
              }


              target.checked = true;
            }
          },
          () => {

            target.checked = true;
          },
          isOAuthUser
        );
        document.body.appendChild(disableModal);
      }
    });
  }


  if (setup2FABtn) {
    setup2FABtn.addEventListener("click", () => {
      if (!twoFactorSetupModal) {
        twoFactorSetupModal = TwoFactorSetup({
          onClose: () => {
            twoFactorSetupModal?.remove();
            twoFactorSetupModal = null;
          },
          onSuccess: () => {
            twoFactorSetupModal?.remove();
            twoFactorSetupModal = null;
            if (twoFactorToggle) twoFactorToggle.checked = true;
            if (twoFactorStatus) {
              twoFactorStatus.textContent = "Enabled";
              twoFactorStatus.classList.add("text-green-500");
              twoFactorStatus.classList.remove("text-secondary-text");
            }
            localStorage.setItem(`2fa_enabled_${user?.id}`, "true");
            showToast(
              "Two-Factor Authentication enabled successfully!",
              "success"
            );
          },
        });
        document.body.appendChild(twoFactorSetupModal);
      }
    });
  }


  const avatarUpload = container.querySelector(
    "#avatar-upload"
  ) as HTMLInputElement;
  let profileAvatar = container.querySelector(
    "#settings-avatar"
  );

  if (avatarUpload && profileAvatar) {
    avatarUpload.addEventListener("change", async (event) => {
      if (!user) return;

      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];

      if (file && file.type.startsWith("image/")) {

        profileAvatar = container.querySelector("#settings-avatar");


        if (profileAvatar && profileAvatar.tagName === 'DIV') {
          const parent = profileAvatar.parentElement;
          if (parent) {
            const imgElement = document.createElement("img");
            imgElement.id = "settings-avatar";
            imgElement.alt = "Profile";
            imgElement.className = "w-20 h-20 rounded-full border-3 border-primary/30 object-cover relative z-0";
            parent.replaceChild(imgElement, profileAvatar);
            profileAvatar = imgElement;
          }
        }


        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result;
          if (typeof result === "string" && profileAvatar && profileAvatar.tagName === 'IMG') {
            (profileAvatar as HTMLImageElement).src = result;
          }
        };
        reader.readAsDataURL(file);


        try {
          const response = await updateUserImage(user.id, file);
          logger.log("Image uploaded successfully:", response);


          clearUserImageCache(user.id);


          const updatedUser = await getCurrentUser();
          if (updatedUser) {
            cacheUser(updatedUser);
          }

          showToast("Profile image updated successfully!", "success");
        } catch (error: any) {
          logger.error("Failed to upload image:", error);
          showToast("Failed to upload image: " + error.message, "error");

          fetchProfileImage();
        }
      }
    });
  }

  return container;
}
