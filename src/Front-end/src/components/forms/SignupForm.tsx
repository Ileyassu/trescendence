import { SignUpBtn } from "./SignUpBtn";
import { FotitoLogin } from "../social Login Icons/fotitoLogin";

import { register } from "@/utils/api";

import { API_URL } from "@/config";

import { logger } from "@/utils/logger";

export function SignUpForm() {
  const showError = (message: string) => {
    const errorDiv = document.getElementById("signup-error");
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.className = "w-full bg-red-500/20 border border-red-500 text-red-200 px-3 py-1.5 rounded-lg text-xs text-center";
      errorDiv.style.display = "block";

      setTimeout(() => {
        errorDiv.style.display = "none";
      }, 5000);
    }
  };

  const showSuccess = (message: string) => {
    const errorDiv = document.getElementById("signup-error");
    if (errorDiv) {
      errorDiv.textContent = message;
      errorDiv.className = "w-full bg-green-500/20 border border-green-500 text-green-200 px-3 py-1.5 rounded-lg text-xs text-center";
      errorDiv.style.display = "block";

      setTimeout(() => {
        errorDiv.style.display = "none";
      }, 5000);
    }
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();

    const username = (document.getElementById("username") as HTMLInputElement)
      .value;
    const email = (document.getElementById("email") as HTMLInputElement).value;
    const password = (document.getElementById("Password") as HTMLInputElement)
      .value;
    const confirmPassword = (
      document.getElementById("Confirm Password") as HTMLInputElement
    ).value;


    if (!username || !email || !password || !confirmPassword) {
      showError("Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      showError("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      showError("Password must be at least 8 characters");
      return;
    }

    try {
      const data = await register(username, email, password);
      if (data.success) {
        logger.log("Successful");

        showSuccess("✓ Account created! Redirecting to login...");
        setTimeout(() => {
          window.location.href = "/login";
        }, 1500);
      }
    } catch (error: any) {

      let errorMessage = "Failed to create account";

      if (error.message) {

        if (error.message.includes("Username already taken")) {
          errorMessage =
            "This username is already taken. Please choose another.";
        } else if (error.message.includes("Email already")) {
          errorMessage =
            "This email is already registered. Try logging in instead.";
        } else {
          errorMessage = error.message;
        }
      }

      showError(errorMessage);
    }
  };

  return (
    <div class="pt-40 flex items-center justify-center py-6 mb-10">
      <form
        onSubmit={handleSubmit}
        class="flex flex-col gap-3 items-center justify-center relative w-full max-w-xs py-5 px-6 rounded-3xl"
        style="background: transparent; position: relative; z-index: 1;"
      >
        <div style="position: absolute; inset: 0; border-radius: inherit; padding: 2px; background: linear-gradient(135deg, rgba(0, 217, 255, 1), rgba(0, 217, 255, 0.4), rgba(0, 217, 255, 0.2)); -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none; z-index: -1;"></div>
        <h1 class="text-white text-xl font-semibold">Sign Up</h1>

        {}
        <div
          id="signup-error"
          class="w-full bg-red-500/20 border border-red-500 text-red-200 px-3 py-1.5 rounded-lg text-xs text-center"
          style="display: none;"
        ></div>

        <div class="w-full flex gap-1.5 flex-col text-white text-xs font-light">
          <label class="mt-0.5" htmlFor="username">
            Username
          </label>
          <input
            class="bg-transparent text-white h-8 rounded-md px-2.5 text-xs border border-white/30 placeholder:text-gray-400 focus:border-cyan-400 focus:outline-none"
            type="text"
            id="username"
            placeholder="Username"
            required
          />
          <label class="mt-0.5" htmlFor="email">
            Email
          </label>
          <input
            class="bg-transparent text-white h-8 rounded-md px-2.5 text-xs border border-white/30 placeholder:text-gray-400 focus:border-cyan-400 focus:outline-none"
            type="email"
            id="email"
            placeholder="Email"
            required
          />
          <label class="mt-0.5" htmlFor="Password">
            Password
          </label>
          <input
            class="bg-transparent text-white h-8 rounded-md px-2.5 text-xs border border-white/30 placeholder:text-gray-400 focus:border-cyan-400 focus:outline-none"
            type="password"
            id="Password"
            placeholder="Password"
            required
          />
          <label class="mt-0.5" htmlFor="Confirm Password">
            Confirm Password
          </label>
          <input
            class="bg-transparent text-white h-8 rounded-md px-2.5 text-xs border border-white/30 placeholder:text-gray-400 focus:border-cyan-400 focus:outline-none"
            type="password"
            id="Confirm Password"
            placeholder="Confirm Password"
            required
          />
          <button
            type="submit"
            class="w-full text-center py-1.5 rounded-lg text-primary font-semibold text-sm my-3 border-primary border-solid border bg-transparent cursor-pointer"
          >
            Signup
          </button>
          <p class="mt-1.5 mb-1.5 w-full text-center text-sm">
            or continue with
          </p>
          <div class="flex justify-around gap-2 mb-2">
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
          <p class="text-xs text-center">
            Already have an account yet?{" "}
            <a class="text-primary cursor-pointer" href="/login">
              Login Now!
            </a>
          </p>
        </div>
      </form>
    </div>
  ) as HTMLElement;
}
