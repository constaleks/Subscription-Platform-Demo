import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from './authStore';

export function useLogout(redirectTo?: string): () => Promise<void> {
    const navigate = useNavigate();
    const logout = useAuthStore((s) => s.logout);

    return async () => {
        if (redirectTo) navigate(redirectTo);
        try {
            await logout();
            toast.success("You're logged out");
        } catch {
            toast.error("Couldn't log out. Please try again.");
        }
    };
}
