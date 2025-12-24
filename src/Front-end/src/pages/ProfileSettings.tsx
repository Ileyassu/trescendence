import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { createElement, Github, Linkedin, Instagram } from "lucide";
import { logger } from "@/utils/logger";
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

export function ProfileSettings() {
  const user = getCachedUser();
  const username = user?.username;
  const email = user?.email;

  // Use placeholder initially
  let profileImg = "/media/avatar/avatar.png";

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

      {/* Multi-colored Background Effects - Darker Space Theme */}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 1;"
      >
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute top-1/3 right-1/4 w-72 h-72 bg-pink-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/2 left-1/3 w-64 h-64 bg-purple-500/4 rounded-full blur-[120px]"></div>
      </div>

      {/* Decorative Colorful Circles - Non-blurry */}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 2;"
      >
        {/* Top Right Circle - Gradient */}
        <div class="absolute top-20 right-20 w-40 h-40 bg-linear-to-br from-cyan-500/30 via-blue-500/25 to-purple-500/20 rounded-full border-2 border-cyan-400/40"></div>

        {/* Bottom Left Circle - Gradient */}
        <div class="absolute bottom-20 left-20 w-40 h-40 bg-linear-to-tr from-pink-500/30 via-purple-500/25 to-orange-500/20 rounded-full border-2 border-pink-400/40"></div>
      </div>

      {/* Sidebar on the LEFT */}
      <div style="position: relative; z-index: 10;">
        <Sidebar />
      </div>

      {/* Main content area on the RIGHT */}
      <div
        class="flex-1 flex flex-col"
        style="position: relative; z-index: 10;"
      >
        {/* Header at the TOP of main area */}
        <Header />

        {/* Page content below header */}
        <main class="flex-1 p-8">
          <div class="max-w-6xl mx-auto">
            {/* Page Title */}
            <div class="mb-6">
              <h1 class="text-2xl font-bold text-white mb-1">
                Profile Settings
              </h1>
              <p class="text-secondary-text text-sm">
                Manage your account settings and preferences
              </p>
            </div>

            {/* Settings Content */}
            <div class="space-y-5">
              {/* Profile Information & Account Security - Side by Side */}
              <div class="grid grid-cols-2 gap-5">
                {/* Profile Information Card */}
                <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                  <h2 class="text-lg font-bold text-white mb-4">
                    Profile Information
                  </h2>

                  <div class="space-y-4">
                    {/* Avatar Section */}
                    <div class="flex items-center gap-4">
                      <div class="relative group">
                        <img
                          id="settings-avatar"
                          src={profileImg}
                          alt="Profile"
                          class="w-20 h-20 rounded-full border-3 border-primary/30 object-cover"
                        />
                        <label
                          for="avatar-upload"
                          class="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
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
                        <p class="text-primary/60 text-xs mt-1">
                          Click on avatar to upload new photo
                        </p>
                      </div>
                    </div>

                    {/* Username Field */}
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

                    {/* Email Field */}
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

                    {/* Bio Field */}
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

                {/* Account Security Card */}
                <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                  <h2 class="text-lg font-bold text-white mb-4">
                    Account Security
                  </h2>

                  <div class="space-y-4">
                    {/* Current Password */}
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

                    {/* New Password */}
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

                    {/* Confirm Password */}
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
                </div>
              </div>

              {/* Social Links Card - Full Width */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                <h2 class="text-lg font-bold text-white mb-4">Social Links</h2>

                <div class="space-y-3">
                  {/* GitHub */}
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

                  {/* LinkedIn */}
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

                  {/* Instagram */}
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

              {/* Action Buttons */}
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

  // Populate form fields with current user data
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

  // Cancel button - reset to original values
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

        // Update username if provided
        if (usernameInput && usernameInput !== user.username) {
          if (!currentPassword) {
            const confirmUpdate = confirm(
              "You need to enter your current password to update your username.\n\n" +
                "Note: If you signed up with Google/GitHub/42, you don't have a password yet. " +
                "You can set one by using the 'Change Password' section below first."
            );
            if (!confirmUpdate) return;
            alert(
              "Please enter your current password in the 'Account Security' section."
            );
            return;
          }
          await updateUsername(user.id, usernameInput, currentPassword);
          updatesMade = true;
          messages.push("Username updated");
        }

        // Update email if provided
        if (emailInput && emailInput !== user.email) {
          if (!currentPassword) {
            const confirmUpdate = confirm(
              "You need to enter your current password to update your email.\n\n" +
                "Note: If you signed up with Google/GitHub/42, you don't have a password yet. " +
                "You can set one by using the 'Change Password' section below first."
            );
            if (!confirmUpdate) return;
            alert(
              "Please enter your current password in the 'Account Security' section."
            );
            return;
          }
          await updateEmail(user.id, emailInput, currentPassword);
          updatesMade = true;
          messages.push("Email updated");
        }

        // Update bio if provided
        if (bio && bio !== (user.bio || "")) {
          await updateUserBio(user.id, bio);
          updatesMade = true;
          messages.push("Bio updated");
        }

        // Update password if provided
        if (newPassword && newPassword.trim() !== "") {
          if (newPassword !== confirmPassword) {
            alert("New passwords do not match!");
            return;
          }
          if (newPassword.length < 8) {
            alert("New password must be at least 8 characters");
            return;
          }

          // For OAuth users setting password for first time
          if (!currentPassword) {
            const isFirstTimePassword = confirm(
              "Did you sign up with Google/GitHub/42 and want to set a password for the first time?\n\n" +
                "If yes, please enter any placeholder text in 'Current Password' field (e.g., 'oauth') and try again."
            );
            if (isFirstTimePassword) {
              alert(
                "Please enter 'oauth' or any text in the 'Current Password' field and try again."
              );
            }
            return;
          }

          await updateUserPassword(user.id, currentPassword, newPassword);
          updatesMade = true;
          messages.push("Password updated");

          // Clear password fields
          (
            container.querySelector("#current-password") as HTMLInputElement
          ).value = "";
          (container.querySelector("#new-password") as HTMLInputElement).value =
            "";
          (
            container.querySelector("#confirm-password") as HTMLInputElement
          ).value = "";
        }

        // Save social links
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
          // Refresh cached user data
          const updatedUser = await getCurrentUser();
          if (updatedUser) {
            cacheUser(updatedUser);
          }

          alert("Settings updated successfully!\n" + messages.join(", "));

          // Reload page to reflect changes
          window.location.reload();
        } else {
          alert("No changes to save");
        }
      } catch (error: any) {
        logger.error("Failed to update settings:", error);
        alert("Failed to update settings: " + error.message);
      }
    });
  }

  // Fetch authenticated profile image
  const fetchProfileImage = async () => {
    if (!user) return;

    try {
      const avatarUrl = await loadUserAvatar(user);
      const profileAvatar = container.querySelector(
        "#settings-avatar"
      ) as HTMLImageElement;
      if (profileAvatar) {
        profileAvatar.src = avatarUrl;
      }
    } catch (error) {
      logger.error("Failed to load profile image:", error);
    }
  };

  // Fetch image after DOM is ready
  fetchProfileImage();

  // Add social link icons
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

  // Load saved social links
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

  // Handle avatar upload
  const avatarUpload = container.querySelector(
    "#avatar-upload"
  ) as HTMLInputElement;
  const profileAvatar = container.querySelector(
    "#settings-avatar"
  ) as HTMLImageElement;

  if (avatarUpload && profileAvatar) {
    avatarUpload.addEventListener("change", async (event) => {
      if (!user) return;

      const target = event.target as HTMLInputElement;
      const file = target.files?.[0];

      if (file && file.type.startsWith("image/")) {
        // Show preview immediately
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result;
          if (typeof result === "string") {
            profileAvatar.src = result;
          }
        };
        reader.readAsDataURL(file);

        // Upload to backend
        try {
          const response = await updateUserImage(user.id, file);
          logger.log("Image uploaded successfully:", response);

          // Clear the image cache for this user so fresh image is fetched
          clearUserImageCache(user.id);

          // Refresh cached user data
          const updatedUser = await getCurrentUser();
          if (updatedUser) {
            cacheUser(updatedUser);
          }

          alert("Profile image updated successfully!");
        } catch (error: any) {
          logger.error("Failed to upload image:", error);
          alert("Failed to upload image: " + error.message);
          // Reload original image on error
          fetchProfileImage();
        }
      }
    });
  }

  return container;
}
