import { AboutUs } from "./AboutUs";

export function Footer (){
    return (
        <div class="absolute bottom-15 left-0 right-0 flex justify-between items-center px-40">
            <p class="text-secondary-text text-sm">
                © 2026 VOID SPACE<br/>
                Made By 26TOXIC26 & Nero
            </p>
            <AboutUs/>
        </div>
    ) as HTMLElement;
}
