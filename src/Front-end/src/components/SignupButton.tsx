import {createElement, ArrowUpRight} from "lucide"

export function SignupButton (){
    const linkE = (
    <a href="/signup" class="flex gap-1 font-semibold text-[15px] text-shadow-md border text-primary px-8 py-2 rounded-lg">
        <span class="text-primary drop-shadow-[0_12px_16px_rgba(0,0,0,0.55)]">
            Sign Up
        </span>
    </a>

    ) as HTMLElement;
    const iconElement = createElement(ArrowUpRight, { size: 16, strokeWidth: 5 , color:"primary"});
    linkE.appendChild(iconElement);
    return linkE;
}