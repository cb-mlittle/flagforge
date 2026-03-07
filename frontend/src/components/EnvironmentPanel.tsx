"use client"

import * as React from 'react';
import { Plus, Settings2, Trash2, Database, MoreVertical, Edit2, AlertTriangle } from 'lucide-react';
import { Environment } from '@/lib/types';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface EnvironmentPanelProps {
  selectedEnv: string | null;
  onSelectEnv: (label: string) => void;
  onEnvDeleted?: () => void;
}

export function EnvironmentPanel({ selectedEnv, onSelectEnv, onEnvDeleted }: EnvironmentPanelProps) {
  const [envs, setEnvs] = React.useState<Environment[]>([]);
  const [isAdding, setIsAdding] = React.useState(false);
  const [editingEnv, setEditingEnv] = React.useState<{ oldLabel: string, data: Environment } | null>(null);
  const [envToDelete, setEnvToDelete] = React.useState<Environment | null>(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = React.useState('');
  const [newEnv, setNewEnv] = React.useState<Environment>({ label: '', db_host: '', db_name: '', db_user: '', db_pass: '' });

  React.useEffect(() => {
    api.getEnvironments().then(setEnvs);
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.addEnvironment(newEnv);
    const updated = await api.getEnvironments();
    setEnvs(updated);
    setIsAdding(false);
    setNewEnv({ label: '', db_host: '', db_name: '', db_user: '', db_pass: '' });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnv) return;
    
    await api.updateEnvironment(editingEnv.oldLabel, editingEnv.data);
    const updated = await api.getEnvironments();
    setEnvs(updated);
    
    if (selectedEnv === editingEnv.oldLabel) {
      onSelectEnv(editingEnv.data.label);
    }
    
    setEditingEnv(null);
  };

  const handleDelete = async () => {
    if (!envToDelete || deleteConfirmInput !== envToDelete.label) return;
    
    await api.deleteEnvironment(envToDelete.label);
    const updated = await api.getEnvironments();
    setEnvs(updated);
    
    if (selectedEnv === envToDelete.label) onSelectEnv('');
    
    if (onEnvDeleted) {
      onEnvDeleted();
    }
    
    setEnvToDelete(null);
    setDeleteConfirmInput('');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-2">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Environments</h2>
        <Dialog open={isAdding} onOpenChange={setIsAdding}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Plus className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Environment</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="label">Label</Label>
                <Input id="label" required value={newEnv.label} onChange={e => setNewEnv({...newEnv, label: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="host">DB Host</Label>
                <Input id="host" required value={newEnv.db_host} onChange={e => setNewEnv({...newEnv, db_host: e.target.value})} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="name">DB Name</Label>
                <Input id="name" required value={newEnv.db_name} onChange={e => setNewEnv({...newEnv, db_name: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="user">User</Label>
                  <Input id="user" required value={newEnv.db_user} onChange={e => setNewEnv({...newEnv, db_user: e.target.value})} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="pass">Password</Label>
                  <Input id="pass" type="password" required value={newEnv.db_pass} onChange={e => setNewEnv({...newEnv, db_pass: e.target.value})} />
                </div>
              </div>
              <Button type="submit" className="w-full">Connect to Environment</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-1">
        {envs.map((env) => (
          <div key={env.label} className="group relative">
            <Button
              variant="ghost"
              className={cn(
                "w-full justify-start pl-3 pr-8 font-normal transition-colors",
                selectedEnv === env.label 
                  ? "bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-foreground font-medium" 
                  : "hover:bg-secondary text-muted-foreground hover:text-foreground"
              )}
              onClick={() => onSelectEnv(env.label)}
            >
              <Database className={cn(
                "mr-2 h-4 w-4", 
                selectedEnv === env.label ? "text-primary dark:text-primary-foreground" : "text-accent"
              )} />
              <span className="truncate">{env.label}</span>
            </Button>
            <div className="absolute right-1 top-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem 
                    onSelect={(e) => {
                      e.preventDefault();
                      setEditingEnv({ oldLabel: env.label, data: { ...env } });
                    }}
                  >
                    <Edit2 className="mr-2 h-4 w-4" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    className="text-destructive"
                    onSelect={(e) => {
                      e.preventDefault();
                      setEnvToDelete(env);
                      setDeleteConfirmInput('');
                    }}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Environment Dialog */}
      <Dialog open={!!editingEnv} onOpenChange={(open) => !open && setEditingEnv(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Environment: {editingEnv?.oldLabel}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="edit-label">Label</Label>
              <Input 
                id="edit-label" 
                required 
                value={editingEnv?.data.label || ''} 
                onChange={e => setEditingEnv(prev => prev ? {...prev, data: {...prev.data, label: e.target.value}} : null)} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-host">DB Host</Label>
              <Input 
                id="edit-host" 
                required 
                value={editingEnv?.data.db_host || ''} 
                onChange={e => setEditingEnv(prev => prev ? {...prev, data: {...prev.data, db_host: e.target.value}} : null)} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="edit-name">DB Name</Label>
              <Input 
                id="edit-name" 
                required 
                value={editingEnv?.data.db_name || ''} 
                onChange={e => setEditingEnv(prev => prev ? {...prev, data: {...prev.data, db_name: e.target.value}} : null)} 
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-user">User</Label>
                <Input 
                  id="edit-user" 
                  required 
                  value={editingEnv?.data.db_user || ''} 
                  onChange={e => setEditingEnv(prev => prev ? {...prev, data: {...prev.data, db_user: e.target.value}} : null)} 
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-pass">Password</Label>
                <Input 
                  id="edit-pass" 
                  type="password" 
                  required 
                  value={editingEnv?.data.db_pass || ''} 
                  onChange={e => setEditingEnv(prev => prev ? {...prev, data: {...prev.data, db_pass: e.target.value}} : null)} 
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setEditingEnv(null)}>Cancel</Button>
              <Button type="submit">Update Connection</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!envToDelete} onOpenChange={(open) => !open && setEnvToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> Delete Environment
            </DialogTitle>
            <DialogDescription>
              This action cannot be undone. All flags associated with <strong>{envToDelete?.label}</strong> will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="confirm-label" className="text-xs uppercase text-muted-foreground">
                Type <span className="text-foreground font-mono font-bold">"{envToDelete?.label}"</span> to confirm:
              </Label>
              <Input 
                id="confirm-label"
                value={deleteConfirmInput}
                onChange={(e) => setDeleteConfirmInput(e.target.value)}
                placeholder={envToDelete?.label}
                className="border-destructive/30 focus-visible:ring-destructive"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEnvToDelete(null)}>Cancel</Button>
            <Button 
              variant="destructive" 
              disabled={deleteConfirmInput !== envToDelete?.label}
              onClick={handleDelete}
            >
              Permanently Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
