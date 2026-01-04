import { AboutUs } from "./AboutUs";

export function Footer (hideAboutUs = false){
    const footer = (
        <div class="absolute bottom-13 left-0 right-0 flex justify-between items-center px-40">
            <p class="text-secondary-text text-sm">
                © 2026 VOID SPACE<br/>
                Made By 26TOXIC26 & Nero
            </p>
        </div>
    ) as HTMLElement;

    if (!hideAboutUs) {
        footer.appendChild(AboutUs());
    }

    return footer;
}
