import type { User } from '@/types/models';

import { Link } from 'react-router-dom';
import { CreditCardIcon, LayoutDashboardIcon, LogOutIcon } from 'lucide-react';

import { useLogout } from '@/features/user/auth/useLogout';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function AccountMenu({ user }: { user: User }) {
    const logout = useLogout();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                className="cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label={`Account menu for ${user.name}`}>
                <Avatar>
                    <AvatarFallback>{initials(user.name)}</AvatarFallback>
                </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-56">
                <div className="flex items-start gap-2 px-1.5 py-1.5">
                    <div className="grid min-w-0 flex-1 leading-tight">
                        <span className="truncate text-sm font-medium">{user.name}</span>
                        <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                    </div>
                    <Badge variant={user.plan.key === 'pro' ? 'default' : 'secondary'} className="capitalize">
                        {user.plan.key}
                    </Badge>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer" render={<Link to="/dashboard" />}>
                    <LayoutDashboardIcon />
                    Dashboard
                </DropdownMenuItem>
                <DropdownMenuItem className="cursor-pointer" render={<Link to="/billing" />}>
                    <CreditCardIcon />
                    Billing
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer" onClick={logout}>
                    <LogOutIcon />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function initials(name: string): string {
    const parts = name.split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0]?.[0] ?? '?')).toUpperCase();
}
