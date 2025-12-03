export function checkAuth(): boolean {
    const token = localStorage.getItem('token');
    const userId = localStorage.getItem('userId')

    if (!token || !userId) {
        window.location.href = '/login';
        return false;
    }
    return true;
}