"use client"

import * as React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export function UserEmailPrompt() {
  const [open, setOpen] = React.useState(false);
  const [email, setEmail] = React.useState('');

  React.useEffect(() => {
    const storedEmail = sessionStorage.getItem('userEmail');
    if (!storedEmail) {
      setOpen(true);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && email.includes('@')) {
      sessionStorage.setItem('userEmail', email);
      setOpen(false);
      window.dispatchEvent(new Event('storage'));
      window.location.reload(); // Refresh to ensure all components see the new email
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Welcome to FlagForge</DialogTitle>
          <DialogDescription>
            Please enter your work email to start managing feature flags.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              placeholder="you@company.com"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full">Get Started</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
