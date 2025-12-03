import { checkAuth } from "./checkAuth";

export function requireAuth () {
    if(!checkAuth())
        return
}