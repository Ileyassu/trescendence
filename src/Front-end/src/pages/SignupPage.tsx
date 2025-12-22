import { Header } from "@/components/Header";
import { HeroBackground } from "@/components/BgContainer";
import { Footer } from "@/components/footer";
import { SignUpForm } from "@/components/forms/SignupForm";
import { getCachedUser } from "@/utils/api";

const header = Header({
    title: "Ft_Trescendence",
    links : [
      {name : "Login", url: "login"}
        ]
    })


export function SignupPage (){
    // Redirect if already logged in
    const currentUser = getCachedUser();
    if (currentUser) {
        window.location.href = "/dashboard";
        return document.createElement("div");
    }

    const container = (
        <div >
            <HeroBackground/>
        </div>
    ) as HTMLElement;
    container.append(header)
    container.append(SignUpForm());
    container.append(Footer())

    return container;
}