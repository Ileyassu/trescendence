import { API_URL } from "@/config";
import { logger } from "@/utils/logger";

interface TwoFactorSetupProps {
  onClose?: () => void;
  onSuccess?: () => void;
}

export function TwoFactorSetup(props: TwoFactorSetupProps = {}) {
  let qrCodeUrl = "";
  let secret = "";
  let backupCodes: string[] = [];
  let isEnabled = false;

  const showError = (message: string) => {
    const errorDiv = document.getElementById("2fa-setup-error");
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = "block";
      setTimeout(() => {
        errorDiv.style.display = "none";
      }, 5000);
    }
  };

  const showSuccess = (message: string) => {
    const successDiv = document.getElementById("2fa-setup-success");
    if (successDiv) {
      successDiv.textContent = message;
      successDiv.style.display = "block";
      setTimeout(() => {
        successDiv.style.display = "none";
      }, 3000);
    }
  };

  const loadSetupData = async () => {
    try {
      // TODO: Replace with actual API call when backend is ready
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/auth/2fa/setup`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load 2FA setup data");
      }

      const data = await response.json();
      qrCodeUrl = data.qrCodeUrl;
      secret = data.secret;

      // Update the UI
      const qrCodeImg = document.getElementById(
        "qr-code-image"
      ) as HTMLImageElement;
      if (qrCodeImg) {
        qrCodeImg.src = qrCodeUrl;
      }

      const secretText = document.getElementById("secret-key");
      if (secretText) {
        secretText.textContent = secret;
      }
    } catch (error: any) {
      logger.error("Failed to load 2FA setup:", error);
      showError("Failed to load 2FA setup. Please try again.");
    }
  };

  const handleVerifyAndEnable = async (e: Event) => {
    e.preventDefault();

    const codeInput = document.getElementById(
      "verification-code"
    ) as HTMLInputElement;
    const code = codeInput.value;

    if (code.length !== 6) {
      showError("Please enter a 6-digit code");
      return;
    }

    try {
      // TODO: Replace with actual API call when backend is ready
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_URL}/auth/2fa/enable`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code: code,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Verification failed");
      }

      const data = await response.json();
      backupCodes = data.backupCodes || [];
      isEnabled = true;

      showSuccess("Two-Factor Authentication enabled successfully!");

      // Show backup codes section
      const setupSection = document.getElementById("setup-section");
      const backupSection = document.getElementById("backup-codes-section");
      if (setupSection && backupSection) {
        setupSection.style.display = "none";
        backupSection.style.display = "block";
      }

      // Populate backup codes
      const backupList = document.getElementById("backup-codes-list");
      if (backupList) {
        backupList.innerHTML = backupCodes
          .map(
            (code) =>
              `<div class="bg-white/5 border border-white/10 rounded-lg p-3 font-mono text-sm text-white">${code}</div>`
          )
          .join("");
      }
    } catch (error: any) {
      logger.error("2FA enable failed:", error);
      showError(error.message || "Verification failed. Please try again.");
    }
  };

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret).then(() => {
      showSuccess("Secret key copied to clipboard!");
    });
  };

  const handleDownloadBackupCodes = () => {
    const text = backupCodes.join("\n");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "2fa-backup-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
    showSuccess("Backup codes downloaded!");
  };

  const handleClose = () => {
    if (props.onClose) {
      props.onClose();
    }
  };

  const handleComplete = () => {
    if (props.onSuccess) {
      props.onSuccess();
    } else if (props.onClose) {
      props.onClose();
    }
  };

  // Load setup data on mount
  setTimeout(() => loadSetupData(), 100);

  return (
    <div class="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div class="bg-black/95 border border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div class="sticky top-0 bg-black/95 border-b border-white/10 p-6 flex justify-between items-center">
          <div>
            <h2 class="text-white text-2xl font-bold">
              Enable Two-Factor Authentication
            </h2>
            <p class="text-secondary-text text-sm mt-1">
              Add an extra layer of security to your account
            </p>
          </div>
          <button
            onClick={handleClose}
            class="text-secondary-text hover:text-white transition-colors"
          >
            <svg
              class="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Error and Success Messages */}
        <div class="p-6 pt-4">
          <div
            id="2fa-setup-error"
            class="mb-4 bg-red-500/20 border border-red-500 text-red-200 px-4 py-3 rounded-lg text-sm"
            style="display: none;"
          ></div>

          <div
            id="2fa-setup-success"
            class="mb-4 bg-green-500/20 border border-green-500 text-green-200 px-4 py-3 rounded-lg text-sm"
            style="display: none;"
          ></div>

          {/* Setup Section */}
          <div id="setup-section">
            {/* Step 1 */}
            <div class="mb-8">
              <div class="flex items-center gap-3 mb-4">
                <div class="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                  1
                </div>
                <h3 class="text-white text-lg font-semibold">
                  Install an Authenticator App
                </h3>
              </div>
              <p class="text-secondary-text text-sm ml-11">
                Download and install an authenticator app like Google
                Authenticator, Authy, or Microsoft Authenticator on your mobile
                device.
              </p>
            </div>

            {/* Step 2 */}
            <div class="mb-8">
              <div class="flex items-center gap-3 mb-4">
                <div class="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                  2
                </div>
                <h3 class="text-white text-lg font-semibold">
                  Scan QR Code or Enter Secret Key
                </h3>
              </div>

              <div class="ml-11">
                <div class="grid md:grid-cols-2 gap-6">
                  {/* QR Code */}
                  <div>
                    <p class="text-secondary-text text-sm mb-3">
                      Scan this QR code with your authenticator app:
                    </p>
                    <div class="bg-white p-4 rounded-lg inline-block">
                      <img
                        id="qr-code-image"
                        src=""
                        alt="QR Code"
                        class="w-48 h-48"
                      />
                    </div>
                  </div>

                  {/* Manual Entry */}
                  <div>
                    <p class="text-secondary-text text-sm mb-3">
                      Or manually enter this secret key:
                    </p>
                    <div class="bg-white/5 border border-white/10 rounded-lg p-4">
                      <p
                        id="secret-key"
                        class="text-white font-mono text-sm break-all"
                      ></p>
                      <button
                        type="button"
                        onClick={handleCopySecret}
                        class="mt-3 text-primary hover:text-primary/80 text-sm font-semibold flex items-center gap-2"
                      >
                        <svg
                          class="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                        Copy Secret Key
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3 */}
            <div class="mb-6">
              <div class="flex items-center gap-3 mb-4">
                <div class="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                  3
                </div>
                <h3 class="text-white text-lg font-semibold">
                  Verify Your Setup
                </h3>
              </div>

              <form onSubmit={handleVerifyAndEnable} class="ml-11">
                <p class="text-secondary-text text-sm mb-3">
                  Enter the 6-digit code from your authenticator app:
                </p>
                <div class="flex gap-3 items-center">
                  <input
                    id="verification-code"
                    type="text"
                    inputmode="numeric"
                    maxlength="6"
                    placeholder="000000"
                    class="bg-white/10 backdrop-blur-sm border border-white/20 text-white text-lg font-semibold rounded-lg px-4 py-3 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/50 transition-all w-40"
                    required
                  />
                  <button
                    type="submit"
                    class="bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Verify & Enable
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Backup Codes Section (Hidden by default) */}
          <div id="backup-codes-section" style="display: none;">
            <div class="text-center mb-6">
              <div class="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                <svg
                  class="w-8 h-8 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h3 class="text-white text-xl font-bold mb-2">
                2FA Successfully Enabled!
              </h3>
              <p class="text-secondary-text text-sm">
                Save these backup codes in a safe place
              </p>
            </div>

            <div class="bg-yellow-500/10 border border-yellow-500/50 rounded-lg p-4 mb-6">
              <div class="flex gap-3">
                <svg
                  class="w-6 h-6 text-yellow-500 flex-shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <div>
                  <p class="text-yellow-200 text-sm font-semibold mb-1">
                    Important: Save Your Backup Codes
                  </p>
                  <p class="text-yellow-200/80 text-xs">
                    These codes can be used to access your account if you lose
                    access to your authenticator app. Each code can only be used
                    once.
                  </p>
                </div>
              </div>
            </div>

            <div
              id="backup-codes-list"
              class="grid grid-cols-2 gap-3 mb-6"
            ></div>

            <div class="flex gap-3">
              <button
                onClick={handleDownloadBackupCodes}
                class="flex-1 bg-white/10 hover:bg-white/20 text-white font-semibold py-3 px-4 rounded-lg border border-white/10 transition-all duration-200 flex items-center justify-center gap-2"
              >
                <svg
                  class="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                Download Codes
              </button>
              <button
                onClick={handleComplete}
                class="flex-1 bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  ) as HTMLElement;
}
