import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { router } from './router';
import { useAuthStore } from './features/user/auth/authStore';
import { Toaster } from './components/ui/sonner';

function App() {
    const status = useAuthStore((s) => s.status);
    const fetchCurrentUser = useAuthStore((s) => s.fetchCurrentUser);

    useEffect(() => {
        if (status === 'idle') {
            fetchCurrentUser();
        }
    }, [status, fetchCurrentUser]);

    return (
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
            scriptProps={{ type: 'application/json' }}>
            <RouterProvider router={router} />
            <Toaster position="top-right" />
        </ThemeProvider>
    );
}

export default App;
