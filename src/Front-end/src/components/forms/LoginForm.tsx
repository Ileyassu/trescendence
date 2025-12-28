import { LoginBtn } from "./LoginBtn";
import { FotitoLogin } from "../social Login Icons/fotitoLogin";
import { loginCallback } from "@/utils/api";
import { API_URL } from "@/config";

export function LoginForm() {
  const showError = (message: string) => {
    const errorDiv = document.getElementById("login-error");
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.style.display = "block";
      // Auto-hide after 5 seconds
      setTimeout(() => {
        errorDiv.style.display = "none";
      }, 5000);
    }
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();

    const username = (document.getElementById("username") as HTMLInputElement)
      .value;
    const password = (document.getElementById("Password") as HTMLInputElement)
      .value;

    // Validation
    if (!username || !password) {
      showError("Please fill in all fields");
      return;
    }

    try {
      await loginCallback(username, password, "login");
    } catch (error: any) {
      let errorMessage = "Login failed";

      if (error.message) {
        if (
          error.message.includes("Invalid") ||
          error.message.includes("incorrect")
        ) {
          errorMessage = "Invalid username or password";
        } else if (error.message.includes("not found")) {
          errorMessage = "Account not found. Please sign up first.";
        } else {
          errorMessage = error.message;
        }
      }

      showError(errorMessage);
    }
  };

  return (
    <div class="pt-40 flex items-center justify-center py-10">
      <form
        onSubmit={handleSubmit}
        class="flex flex-col gap-3 items-center justify-center relative w-full max-w-xs py-5 px-6 rounded-3xl"
        style="background: transparent; position: relative; z-index: 1;"
      >
        <div style="position: absolute; inset: 0; border-radius: inherit; padding: 2px; background: linear-gradient(135deg, rgba(0, 217, 255, 0.8), rgba(0, 217, 255, 0.3), transparent); -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none; z-index: -1;"></div>
        <h1 class="text-white text-2xl font-semibold">Login</h1>

        {/* Error Message Display */}
        <div
          id="login-error"
          class="w-full bg-red-500/20 border border-red-500 text-red-200 px-4 py-2 rounded-lg text-sm text-center"
          style="display: none;"
        ></div>

        <div class="w-full flex gap-2 flex-col text-white text-sm font-light">
          <label class="mt-1" htmlFor="Username">
            Username
          </label>
          <input
            class="bg-transparent text-white h-9 rounded-md px-3 text-sm border border-white/30 placeholder:text-gray-400 focus:border-cyan-400 focus:outline-none"
            type="text"
            id="username"
            placeholder="Username"
            required
          />
          <label class="mt-1" htmlFor="Password">
            Password
          </label>
          <input
            class="bg-transparent text-white h-9 rounded-md px-3 text-sm border border-white/30 placeholder:text-gray-400 focus:border-cyan-400 focus:outline-none"
            type="password"
            id="Password"
            placeholder="Password"
            required
          />

          <LoginBtn text="Sign in" />
          <p class="mt-2 mb-2 w-full text-center text-xs">or continue with</p>
          <div class="flex justify-between gap-2 mb-2">
            <FotitoLogin
              path="/media/assets/social-icons/google-icon.svg"
              link={`${API_URL}/login/auth/google`}
            />
            <FotitoLogin
              path="/media/assets/social-icons/github-icon.svg"
              link={`${API_URL}/login/auth/github`}
            />
            <FotitoLogin
              path="/media/assets/social-icons/42icon.svg"
              link={`${API_URL}/login/auth/42`}
            />
          </div>
          <p class="text-[10px] text-center">
            Don't have an account yet?{" "}
            <a class="text-primary cursor-pointer" href="/signup">
              Sign up Now!
            </a>
          </p>
        </div>
      </form>
    </div>
  ) as HTMLElement;
}
