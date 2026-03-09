"use client"

import * as React from 'react';
import { UserEmailPrompt } from '@/components/UserEmailPrompt';
import { EnvironmentPanel } from '@/components/EnvironmentPanel';
import { FlagList } from '@/components/FlagList';
import { ChangeTracker } from '@/components/ChangeTracker';
import { TrackedChange } from '@/lib/types';
import { 
  Database, 
  User, 
  ShieldCheck, 
  Sun,
  Moon,
  Laptop
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuPortal
} from '@/components/ui/dropdown-menu';
import { useTheme } from 'next-themes';

export default function FlagForgeApp() {
  const [selectedEnv, setSelectedEnv] = React.useState<string | null>(null);
  const [changes, setChanges] = React.useState<TrackedChange[]>([]);
  const [userEmail, setUserEmail] = React.useState<string | null>(null);
  const { setTheme } = useTheme();

  React.useEffect(() => {
    // Load email
    const email = sessionStorage.getItem('userEmail');
    setUserEmail(email);

    // Load changes from session storage
    const savedChanges = sessionStorage.getItem('pendingChanges');
    if (savedChanges) {
      try {
        const parsed = JSON.parse(savedChanges);
        if (Array.isArray(parsed)) setChanges(parsed);
      } catch (e) {
        console.error('Failed to parse saved changes');
      }
    }
  }, []);

  // Persist changes to session storage
  React.useEffect(() => {
    sessionStorage.setItem('pendingChanges', JSON.stringify(changes));
  }, [changes]);

  const handleAddChange = (change: TrackedChange) => {
    setChanges(prev => [change, ...prev]);
  };

  const handleUpdateEmail = () => {
    sessionStorage.removeItem('userEmail');
    window.location.reload();
  };

  const handleEnvDeleted = () => {
    setChanges([]);
  };

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      <UserEmailPrompt />
      
      {/* Sidebar (Environments) */}
      <aside className="w-64 border-r bg-card/20 flex flex-col hidden md:flex">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <ShieldCheck className="text-white h-5 w-5" />
          </div>
          <span className="font-headline font-bold text-lg tracking-tight">FlagForge</span>
        </div>
        
        <div className="flex-1 px-3 py-2 overflow-y-auto">
          <EnvironmentPanel 
            selectedEnv={selectedEnv} 
            onSelectEnv={setSelectedEnv} 
            onEnvDeleted={handleEnvDeleted}
          />
        </div>

        <div className="p-4 border-t bg-card/40">
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start p-2 hover:bg-secondary">
                <Avatar className="h-8 w-8 mr-2 border">
                  <AvatarFallback className="bg-primary/10 text-primary text-xs">
                    {userEmail?.charAt(0).toUpperCase() || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-left min-w-0">
                  <p className="text-sm font-medium truncate">{userEmail?.split('@')[0] || 'User'}</p>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleUpdateEmail}>
                <User className="mr-2 h-4 w-4" /> Change Email
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <Sun className="mr-2 h-4 w-4 dark:hidden" />
                  <Moon className="mr-2 h-4 w-4 hidden dark:block" />
                  <span>Theme</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem onClick={() => setTheme("light")}>
                      <Sun className="mr-2 h-4 w-4" />
                      <span>Light</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setTheme("dark")}>
                      <Moon className="mr-2 h-4 w-4" />
                      <span>Dark</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setTheme("system")}>
                      <Laptop className="mr-2 h-4 w-4" />
                      <span>System</span>
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background transition-all duration-300">
        {selectedEnv ? (
          <FlagList 
            envLabel={selectedEnv} 
            onTrackChange={handleAddChange}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center p-8 text-center">
            <div className="max-w-md space-y-4">
              <div className="w-16 h-16 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-6">
                <Database className="h-8 w-8" />
              </div>
              <h2 className="text-2xl font-headline font-semibold">Select an environment</h2>
              <p className="text-muted-foreground">
                Choose a database environment from the left sidebar to start managing feature flags and generating deployment scripts.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Right Sidebar (Change Tracking) */}
      <aside className="w-80 border-l bg-card/20 flex flex-col hidden lg:flex">
        <ChangeTracker 
          changes={changes} 
          setChanges={setChanges} 
          selectedEnv={selectedEnv}
        />
      </aside>
    </div>
  );
}
