import { SignUpBtn } from "./SignUpBtn";
import { FotitoLogin } from "../social Login Icons/fotitoLogin";
import { register } from "@/utils/api";

// const register = async (username: string, email: string, password: string) => {
//   console.log("wewewewewe");
//   try {
//     const response = await fetch("https://localhost:3000/auth/register", {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//       },
//       body: JSON.stringify({ username, email, password }),
//     });

//     const data = await response.json();
//     console.log(data);

//     if (data.success) {
//       alert("Registration successful!");
//       window.location.href = "/login";
//     } else {
//       alert("Error: " + data.error);
//       console.log(data);
//     }
//   } catch (error) {
//     console.error("Registration failed:", error);
//     alert("Failed to connect to server");
//   }
// };

export function SignUpForm() {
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

    // Validation
    if (!username || !email || !password || !confirmPassword) {
      alert("Please fill in all fields");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      alert("Password must be at least 8 characters");
      return;
    }
    try {
      const data = await register(username, email, password);
      if (data.success){
          console.log("Successful");
          window.location.href = '/login';
        }
    } catch (error : any) {
      alert(error.message);
    }
  };

  return (
    <div class="pt-40 flex items-center justify-center py-6 mb-10">
      <form
        onSubmit={handleSubmit}
        class="flex flex-col gap-5 items-center justify-center relative w-full max-w-sm py-8 px-10 rounded-3xl"
        style="background: transparent; position: relative;"
      >
        <div style=" position: absolute; inset: 0; border-radius: inherit; padding: 2px; background: linear-gradient(135deg, rgba(0, 217, 255, 0.8), rgba(0, 217, 255, 0.3), transparent); -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0); -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none;"></div>
        <h1 class="text-white text-2xl font-semibold">Sign Up</h1>

        <div class="w-full flex gap-2 flex-col text-white text-sm font-light">
          <label class="mt-1" htmlFor="username">
            Username
          </label>
          <input
            class="bg-white text-black h-9 rounded-md px-3 text-sm"
            type="text"
            id="username"
            placeholder="Username"
            required
          />
          <label class="mt-1" htmlFor="email">
            Email
          </label>
          <input
            class="bg-white text-black h-9 rounded-md px-3 text-sm"
            type="email"
            id="email"
            placeholder="Email"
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
          <label class="mt-1" htmlFor="Confirm Password">
            Confirm Password
          </label>
          <input
            class="bg-white text-black h-9 rounded-md px-3 text-sm"
            type="password"
            id="Confirm Password"
            placeholder="Confirm Password"
            required
          />
          <a href="forgotPassword" class="text-xs text-accent">
            Forgot Password
          </a>
          <button
            type="submit"
            class="w-full text-center py-2 rounded-lg text-primary font-semibold text-[17px] my-5 border-primary border-solid border bg-transparent cursor-pointer"
          >
            Signup
          </button>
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
