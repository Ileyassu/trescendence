import { LoginBtn } from "./LoginBtn";
import { FotitoLogin } from "../social Login Icons/fotitoLogin";
import { clearCachedUser, cacheUser, getCurrentUser } from "@/utils/api";
const login = async (username: string, password: string) => {
  try {
    clearCachedUser();
    const response = await fetch("https://localhost:3000/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();
    console.log(data.id);

    if (data.two_factor_required) {
      alert("2FA verification required");
      // TODO: Redirect to 2FA page with userId
      localStorage.setItem("tempUserId", data.id);
      window.location.href = "/verify-2fa";
    } else if (data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("userId", data.id);
      const user = await getCurrentUser();
      if (user)
        cacheUser(user);
      // alert("Login successful!");
      window.location.href = "/dashboard";
    } else {
      alert("Error: " + data.error);
    }
  } catch (error) {
    console.error("Login failed:", error);
    alert("Failed to connect to server");
  }
};

export function LoginForm() {
  const handleSubmit = (e: Event) => {
    e.preventDefault();

    const username = (document.getElementById("username") as HTMLInputElement)
      .value;
    const password = (document.getElementById("Password") as HTMLInputElement)
      .value;

    // Validation
    if (!username || !password) {
      alert("Please fill in all fields");
      return;
    }

    login(username, password);
  };

  return (
    <div class="pt-40 flex items-center justify-center py-10">
      <form
        onSubmit={handleSubmit}
        class="flex flex-col gap-5 items-center justify-center relative w-full max-w-sm py-8 px-10 rounded-3xl"
        style="background: transparent; position: relative;"
      >
        <div style=" position: absolute; inset: 0; border-radius: inherit; padding: 2px; background: linear-gradient(135deg, rgba(0, 217, 255, 0.8), rgba(0, 217, 255, 0.3), transparent); -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none;"></div>
        <h1 class="text-white text-2xl font-semibold">Login</h1>

        <div class="w-full flex gap-2 flex-col text-white text-sm font-light">
          <label class="mt-1" htmlFor="Username">
            Username
          </label>
          <input
            class="bg-white text-black h-9 rounded-md px-3 text-sm"
            type="text"
            id="username"
            placeholder="Username"
            required
          />
          <label class="mt-1" htmlFor="Password">
            Password
          </label>
          <input
            class="bg-white text-black h-9 rounded-md px-3 text-sm"
            type="password"
            id="Password"
            placeholder="Password"
            required
          />
          <a href="forgotPassword" class="text-xs text-accent">
            Forgot Password
          </a>
          <LoginBtn text="Sign in" />
          <p class="mt-2 mb-2 w-full text-center text-xs">or continue with</p>
          <div class="flex justify-between gap-3 mb-3">
            <FotitoLogin
              path="/media/assets/social-icons/google-icon.svg"
              link="https://localhost:3000/login/auth/google"
            />
            <FotitoLogin
              path="/media/assets/social-icons/github-icon.svg"
              link="https://localhost:3000/login/auth/github"
            />
            <FotitoLogin
              path="/media/assets/social-icons/42icon.svg"
              link="https://localhost:3000/login/auth/42"
            />
          </div>
          <p class="text-xs text-center">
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
