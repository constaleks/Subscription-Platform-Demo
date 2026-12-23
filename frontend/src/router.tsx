import { createBrowserRouter, Outlet, ScrollRestoration } from 'react-router-dom';
import { ProtectedRoute } from '@/features/user/auth/components/ProtectedRoute';
import { GuestRoute } from '@/features/user/auth/components/GuestRoute';
import { LoginPage } from '@/routes/user/auth/LoginPage';
import { RegisterPage } from '@/routes/user/auth/RegisterPage';
import { DashboardPage } from '@/routes/user/dashboard/DashboardPage';
import { CreateMonitorPage } from './routes/user/monitor/CreateMonitorPage';
import { IndexMonitorPage } from './routes/user/monitor/IndexMonitorPage';
import { EditMonitorPage } from './routes/user/monitor/EditMonitorPage';
import { ShowMonitorPage } from './routes/user/monitor/ShowMonitorPage';
import { BillingPage } from './routes/user/billing/BillingPage';
import { StatusPageSettingsPage } from './routes/user/status-page/StatusPageSettingsPage';
import { PublicStatusPage } from './routes/public/PublicStatusPage';
import { HomePage } from './routes/public/HomePage';
import { NotFoundPage } from './routes/public/NotFoundPage';

export const router = createBrowserRouter([
    {
        element: (
            <>
                <ScrollRestoration />
                <Outlet />
            </>
        ),
        children: [
            { path: '/', element: <HomePage /> }, // public
            { path: '/status/:slug', element: <PublicStatusPage /> }, // public
            {
                element: <GuestRoute />,
                children: [
                    { path: '/login', element: <LoginPage /> },
                    { path: '/register', element: <RegisterPage /> },
                ],
            },
            {
                element: <ProtectedRoute />,
                children: [
                    { path: '/dashboard', element: <DashboardPage /> },
                    { path: '/create', element: <CreateMonitorPage /> },
                    { path: '/view', element: <IndexMonitorPage /> },
                    { path: '/view/:id', element: <ShowMonitorPage /> },
                    { path: '/edit/:id', element: <EditMonitorPage /> },
                    { path: '/billing', element: <BillingPage /> },
                    { path: '/status-page', element: <StatusPageSettingsPage /> },
                ],
            },
            { path: '*', element: <NotFoundPage /> },
        ],
    },
]);
