'use client';

import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export function SignOutButton() {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => void signOut({ callbackUrl: '/' })}
      leftIcon={<LogOut className="h-4 w-4" />}
    >
      Sign Out
    </Button>
  );
}
