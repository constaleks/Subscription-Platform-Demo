import { Link, NavLink } from 'react-router-dom';
import { ChartNoAxesColumn, CreditCardIcon, EyeIcon, GlobeIcon, HouseIcon, LayersPlus, LayoutDashboardIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/features/user/auth/authStore';
import { LogoMark } from '@/components/site/LogoMark';
import { StatusBadge } from './StatusBadge';
import { UserMenu } from './UserMenu';
import { Button } from '../ui/button';
import { Separator } from '../ui/separator';

const navItems = [
    { title: 'Dashboard', to: '/dashboard', icon: LayoutDashboardIcon },
    { title: 'Monitors', to: '/view', icon: ChartNoAxesColumn },
    { title: 'Status page', to: '/status-page', icon: GlobeIcon },
    { title: 'Billing', to: '/billing', icon: CreditCardIcon },
];

const LINK = 'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors';
const IDLE = 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground';
const ACTIVE = 'bg-primary/10 text-emerald-700 dark:text-emerald-400';

export function UserSidebar({ onNavigate }: { onNavigate?: () => void }) {
    const statusPage = useAuthStore((s) => s.user?.status_page);

    return (
        <div className="flex h-full flex-col gap-5 p-3">
            <Link to="/" onClick={onNavigate} className="flex items-center gap-2.5 px-2 pt-2 font-semibold tracking-tight">
                <LogoMark />
                Uptime Monitoring
            </Link>

            <Button
                className="cursor-pointer justify-start shadow-md shadow-primary/25"
                render={<NavLink to="/create" onClick={onNavigate} />}
                nativeButton={false}>
                <LayersPlus />
                Quick create
            </Button>

            <nav className="flex flex-1 flex-col gap-1">
                {navItems.map(({ title, to, icon: Icon }) => (
                    <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => cn(LINK, isActive ? ACTIVE : IDLE)}>
                        <Icon className="size-4" />
                        {title}
                    </NavLink>
                ))}

                <Separator className="my-2" />
                <Link to="/" onClick={onNavigate} className={cn(LINK, IDLE)}>
                    <HouseIcon className="size-4" />
                    Home page
                </Link>
                {statusPage && (
                    <Link to={`/status/${statusPage.slug}`} onClick={onNavigate} className={cn(LINK, IDLE)}>
                        <EyeIcon className="size-4" />
                        Public page
                        {!statusPage.is_published && (
                            <StatusBadge tone="warning" className="ml-auto">
                                Draft
                            </StatusBadge>
                        )}
                    </Link>
                )}
            </nav>

            <div className="border-t border-sidebar-border pt-3">
                <UserMenu />
            </div>
        </div>
    );
}
