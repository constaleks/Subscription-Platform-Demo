import { Link, NavLink } from 'react-router-dom';
import {
    CommandIcon,
    LayoutDashboardIcon,
    LayersPlus,
    ChartNoAxesColumn,
    CreditCardIcon,
    GlobeIcon,
    HouseIcon,
    EyeIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/features/user/auth/authStore';
import { UserMenu } from './UserMenu';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Separator } from '../ui/separator';

const navItems = [
    { title: 'Dashboard', to: '/dashboard', icon: LayoutDashboardIcon },
    { title: 'Monitors', to: '/view', icon: ChartNoAxesColumn },
    { title: 'Status page', to: '/status-page', icon: GlobeIcon },
    { title: 'Billing', to: '/billing', icon: CreditCardIcon },
];

const linkClassName = 'flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted';

export function UserSidebar({ onNavigate }: { onNavigate?: () => void }) {
    const statusPage = useAuthStore((s) => s.user?.status_page);

    return (
        <div className="flex h-full flex-col gap-4 p-3">
            <Link to="/" onClick={onNavigate} className="flex items-center gap-2 rounded-lg px-2 py-1.5 font-semibold hover:bg-muted">
                <CommandIcon className="size-5" />
                Uptime Monitoring
            </Link>

            <nav className="flex flex-1 flex-col gap-1">
                <Button className="justify-start cursor-pointer">
                    <NavLink className="flex items-center gap-2 w-full" to="/create">
                        <LayersPlus /> Quick create
                    </NavLink>
                </Button>
                {navItems.map(({ title, to, icon: Icon }) => (
                    <NavLink
                        key={to}
                        to={to}
                        onClick={onNavigate}
                        className={({ isActive }) => cn(linkClassName, isActive && 'bg-muted font-medium')}>
                        <Icon className="size-4" />
                        {title}
                    </NavLink>
                ))}

                <Separator className="my-2" />
                <Link to="/" onClick={onNavigate} className={linkClassName}>
                    <HouseIcon className="size-4" />
                    Home page
                </Link>
                {statusPage && (
                    <Link to={`/status/${statusPage.slug}`} onClick={onNavigate} className={linkClassName}>
                        <EyeIcon className="size-4" />
                        Public page
                        {!statusPage.is_published && (
                            <Badge variant="outline" className="ml-auto">
                                Draft
                            </Badge>
                        )}
                    </Link>
                )}
            </nav>

            <UserMenu />
        </div>
    );
}
