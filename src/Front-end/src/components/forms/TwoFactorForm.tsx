import { API_URL } from "@/config";
import { logger } from "@/utils/logger";

interface TwoFactorFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  username?: string;
}

export function TwoFactorForm(props: TwoFactorFormProps = {}) {
  const showError = (message: string) => {
    const errorDiv = document.getElementById("2fa-error");
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = "block";
      setTimeout(() => {
        errorDiv.style.display = "none";
      }, 5000);
    }
  };

  const showSuccess = (message: string) => {
    const successDiv = document.getElementById("2fa-success");
    if (successDiv) {
      successDiv.textContent = message;
      successDiv.style.display = "block";
      setTimeout(() => {
        successDiv.style.display = "none";
      }, 3000);
    }
  };

  const handleInputChange = (e: Event) => {
    const input = e.target as HTMLInputElement;
    const value = input.value;

    // Only allow numbers
    if (!/^\d*$/.test(value)) {
      input.value = value.replace(/\D/g, "");
      return;
    }

    // Limit to 6 digits
    if (value.length > 6) {
      input.value = value.slice(0, 6);
      return;
    }

    // Auto-focus next input
    if (value.length === 1) {
      const nextInput = input.nextElementSibling as HTMLInputElement;
      if (nextInput && nextInput.tagName === "INPUT") {
        nextInput.focus();
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    const input = e.target as HTMLInputElement;

    // Handle backspace
    if (e.key === "Backspace" && !input.value) {
      const prevInput = input.previousElementSibling as HTMLInputElement;
      if (prevInput && prevInput.tagName === "INPUT") {
        prevInput.focus();
        prevInput.select();
      }
    }

    // Handle paste
    if (e.key === "v" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      navigator.clipboard.readText().then((text) => {
        const code = text.replace(/\D/g, "").slice(0, 6);
        const inputs = document.querySelectorAll(
          ".code-input"
        ) as NodeListOf<HTMLInputElement>;
        code.split("").forEach((digit, index) => {
          if (inputs[index]) {
            inputs[index].value = digit;
          }
        });
        if (inputs[code.length - 1]) {
          inputs[code.length - 1].focus();
        }
      });
    }
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();

    // Collect all digits
    const inputs = document.querySelectorAll(
      ".code-input"
    ) as NodeListOf<HTMLInputElement>;
    const code = Array.from(inputs)
      .map((input) => input.value)
      .join("");

    if (code.length !== 6) {
      showError("Please enter a 6-digit code");
      return;
    }

    try {
      const userId = localStorage.getItem("tempUserId");
      
      if (!userId) {
        throw new Error("Session expired. Please log in again.");
      }
      
      console.log("2FA Verify - userId:", userId, "code:", code);
      
      const response = await fetch(`${API_URL}/users/${userId}/2fa/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: code,
        }),
      });
      
      console.log("2FA Verify response status:", response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.log("2FA Verify error data:", errorData);
        throw new Error(errorData.message || "Verification failed");
      }

      const data = await response.json();

      // Store the token
      if (data.token) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("userId", userId);
        localStorage.removeItem("tempUserId");
      }

      showSuccess("Verification successful!");

      // Call success callback or redirect
      if (props.onSuccess) {
        setTimeout(() => props.onSuccess!(), 1000);
      } else {
        setTimeout(() => {
          window.location.href = "/dashboard";
        }, 1000);
      }
    } catch (error: any) {
      logger.error("2FA verification failed:", error);
      showError(error.message || "Verification failed. Please try again.");

      // Clear inputs on error
      inputs.forEach((input) => {
        input.value = "";
      });
      inputs[0]?.focus();
    }
  };

  const handleResendCode = async () => {
    try {
      // TODO: Replace with actual API call when backend is ready
      const response = await fetch(`${API_URL}/auth/resend-2fa`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: props.username || localStorage.getItem("temp_username"),
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to resend code");
      }

      showSuccess("A new code has been sent!");
    } catch (error: any) {
      logger.error("Resend 2FA code failed:", error);
      showError("Failed to resend code. Please try again.");
    }
  };

  const handleCancel = () => {
    if (props.onCancel) {
      props.onCancel();
    } else {
      window.location.href = "/login";
    }
  };

  return (
    <div class="pt-40 flex items-center justify-center py-10">
      <form
        onSubmit={handleSubmit}
        class="flex flex-col gap-4 items-center justify-center relative w-full max-w-md py-8 px-8 rounded-3xl"
        style="background: transparent; position: relative; z-index: 1;"
      >
        {/* Gradient Border */}
        <div style="position: absolute; inset: 0; border-radius: inherit; padding: 2px; background: linear-gradient(135deg, rgba(0, 217, 255, 0.8), rgba(0, 217, 255, 0.3), transparent); -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none; z-index: -1;"></div>

        {/* Icon and Title */}
        <div class="flex flex-col items-center gap-2 mb-2">
          <div class="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
            <svg
              class="w-8 h-8 text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h1 class="text-white text-2xl font-semibold">
            Two-Factor Authentication
          </h1>
          <p class="text-secondary-text text-sm text-center max-w-sm">
            Enter the 6-digit code from your authenticator app or email
          </p>
        </div>

        {/* Error Message Display */}
        <div
          id="2fa-error"
          class="w-full bg-red-500/20 border border-red-500 text-red-200 px-4 py-2 rounded-lg text-sm text-center"
          style="display: none;"
        ></div>

        {/* Success Message Display */}
        <div
          id="2fa-success"
          class="w-full bg-green-500/20 border border-green-500 text-green-200 px-4 py-2 rounded-lg text-sm text-center"
          style="display: none;"
        ></div>

        {/* Code Input Boxes */}
        <div class="flex gap-3 justify-center my-4">
          {[...Array(6)].map((_, index) => (
            <input
              key={index}
              type="text"
              inputmode="numeric"
              maxlength="1"
              class="code-input w-12 h-14 bg-white/10 backdrop-blur-sm border border-white/20 text-white text-2xl font-semibold rounded-lg text-center focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/50 transition-all"
              onInput={handleInputChange}
              onKeyDown={handleKeyDown}
              required
            />
          ))}
        </div>

        {/* Action Buttons */}
        <div class="w-full flex flex-col gap-3">
          <button
            type="submit"
            class="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
          >
            Verify Code
          </button>

          <button
            type="button"
            onClick={handleCancel}
            class="w-full bg-white/5 hover:bg-white/10 text-white font-semibold py-3 px-4 rounded-lg border border-white/10 transition-all duration-200"
          >
            Cancel
          </button>
        </div>

        {/* Resend Code */}
        <div class="text-center mt-2">
          <p class="text-secondary-text text-sm">
            Didn't receive a code?{" "}
            <button
              type="button"
              onClick={handleResendCode}
              class="text-primary hover:text-primary/80 font-semibold cursor-pointer underline"
            >
              Resend Code
            </button>
          </p>
        </div>

        {/* Help Text */}
        <div class="text-center mt-2">
          <p class="text-secondary-text text-xs">
            Having trouble? Contact support for assistance
          </p>
        </div>
      </form>
    </div>
  ) as HTMLElement;
}
