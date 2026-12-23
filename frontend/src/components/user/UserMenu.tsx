import { EllipsisVerticalIcon, LogOutIcon } from 'lucide-react';

import { useAuthStore } from '@/features/user/auth/authStore';
import { useLogout } from '@/features/user/auth/useLogout';
import { ThemeToggle } from '@/components/site/ThemeToggle';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

export function UserMenu() {
    const user = useAuthStore((s) => s.user);
    const logout = useLogout('/');

    if (!user) {
        return null;
    }

    return (
        <DropdownMenu>
            <div className="flex items-center gap-1">
                <DropdownMenuTrigger className="grid min-w-0 flex-1 cursor-pointer rounded-lg p-2 text-left leading-tight hover:bg-muted">
                    <span className="truncate text-sm font-medium">{user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                </DropdownMenuTrigger>
                <ThemeToggle />
                <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon-sm" className="cursor-pointer" aria-label="Account menu" />}>
                    <EllipsisVerticalIcon />
                </DropdownMenuTrigger>
            </div>
            <DropdownMenuContent className="min-w-56" side="top" align="end">
                <DropdownMenuItem onClick={logout} className="cursor-pointer">
                    <LogOutIcon />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
