
"use client"

import * as React from 'react';
import { FeatureFlag, TrackedChange, Environment } from '@/lib/types';
import { api } from '@/lib/api';
import { generateSQL } from '@/lib/sql-utils';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Database,
  Copy,
  ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from '@/components/ui/accordion';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { useToast } from "@/hooks/use-toast";

interface FlagListProps {
  envLabel: string;
  onTrackChange: (change: TrackedChange) => void;
}

export function FlagList({ envLabel, onTrackChange }: FlagListProps) {
  const [flags, setFlags] = React.useState<FeatureFlag[]>([]);
  const [envs, setEnvs] = React.useState<Environment[]>([]);
  const [search, setSearch] = React.useState('');
  const [searchDisplay, setSearchDisplay] = React.useState('');
  const [isEditing, setIsEditing] = React.useState(false);
  const [editingFlag, setEditingFlag] = React.useState<Partial<FeatureFlag>>({});
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(new Set());
  const [isMounted, setIsMounted] = React.useState(false);
  const [expandedItems, setExpandedItems] = React.useState<string[]>([]);
  const { toast } = useToast();
  
  // Deletion States
  const [flagToDelete, setFlagToDelete] = React.useState<FeatureFlag | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = React.useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = React.useState('');

  // Cloning States
  const [isCloning, setIsCloning] = React.useState(false);
  const [targetEnv, setTargetEnv] = React.useState<string>('');

  const refreshFlags = React.useCallback(async () => {
    if (envLabel) {
      const data = await api.getFlags(envLabel);
      setFlags(data);
    }
  }, [envLabel]);

  const loadEnvs = React.useCallback(async () => {
    const data = await api.getEnvironments();
    setEnvs(data);
  }, []);

  React.useEffect(() => {
    setIsMounted(true);
    // Clear selection when the environment changes
    setSelectedIds(new Set());
    refreshFlags();
    loadEnvs();
  }, [refreshFlags, loadEnvs, envLabel]);

  const getTruncatedUser = () => {
    const fullEmail = typeof window !== 'undefined' ? sessionStorage.getItem('userEmail') || 'unknown' : 'unknown';
    return fullEmail.split('@')[0];
  };

  const groupedFlags = React.useMemo(() => {
    const filtered = flags.filter(f => f.description.toLowerCase().includes(search.toLowerCase()));
    
    // Sort all filtered flags alphabetically by description
    filtered.sort((a, b) => a.description.localeCompare(b.description));

    const groups: Record<string, FeatureFlag[]> = {};
    filtered.forEach(flag => {
      const prefix = flag.description.split('_')[0] || 'other';
      if (!groups[prefix]) groups[prefix] = [];
      groups[prefix].push(flag);
    });
    return groups;
  }, [flags, search]);

  // Expand accordions automatically when searching
  React.useEffect(() => {
    if (search.trim().length > 0) {
      setExpandedItems(Object.keys(groupedFlags));
    }
  }, [search, groupedFlags]);

  const handleToggleFlag = async (flag: FeatureFlag) => {
    if (flag.config_value !== 0 && flag.config_value !== 1) return;

    const newValue = flag.config_value === 0 ? 1 : 0;
    const now = new Date().toISOString();
    const truncatedUser = getTruncatedUser();
    const previousFlag = { ...flag };
    
    const flagToSave: FeatureFlag = {
      ...flag,
      config_value: newValue,
      last_mod_user: truncatedUser,
      last_mod_date: now,
    };

    await api.updateFlag(envLabel, flagToSave);
    
    onTrackChange({
      id: Math.random().toString(36).substr(2, 9),
      type: 'update',
      environment: envLabel,
      flag: flagToSave,
      previousFlag,
      sql: generateSQL('update', flagToSave),
      timestamp: now,
      selected: true
    });

    await refreshFlags();
  };

  const handleSaveFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Duplicate check
    const isDuplicate = flags.some(f => 
      f.description.toLowerCase() === editingFlag.description?.toLowerCase() && 
      f.id !== editingFlag.id
    );

    if (isDuplicate) {
      toast({
        variant: "destructive",
        title: "Duplicate Flag",
        description: `A flag with the description "${editingFlag.description}" already exists in ${envLabel}.`,
      });
      return;
    }

    const isNew = !editingFlag.id;
    const now = new Date().toISOString();
    const truncatedUser = getTruncatedUser();
    
    const previousFlag = !isNew ? flags.find(f => f.id === editingFlag.id) : undefined;

    const flagToSave: FeatureFlag = {
      id: editingFlag.id || Math.floor(Math.random() * 1000000),
      description: editingFlag.description || '',
      config_value: Number(editingFlag.config_value) || 0,
      config_value_extended: editingFlag.config_value_extended || '',
      last_mod_user: truncatedUser,
      last_mod_date: now,
    };

    if (isNew) {
      await api.addFlag(envLabel, flagToSave);
      onTrackChange({
        id: Math.random().toString(36).substr(2, 9),
        type: 'insert',
        environment: envLabel,
        flag: flagToSave,
        sql: generateSQL('insert', flagToSave),
        timestamp: now,
        selected: true
      });
    } else {
      await api.updateFlag(envLabel, flagToSave);
      onTrackChange({
        id: Math.random().toString(36).substr(2, 9),
        type: 'update',
        environment: envLabel,
        flag: flagToSave,
        previousFlag,
        sql: generateSQL('update', flagToSave),
        timestamp: now,
        selected: true
      });
    }

    await refreshFlags();
    setIsEditing(false);
    setEditingFlag({});
  };

  const handleSingleDelete = async () => {
    if (!flagToDelete || deleteConfirmInput !== flagToDelete.description) return;
    
    await api.deleteFlag(envLabel, flagToDelete.id);
    onTrackChange({
      id: Math.random().toString(36).substr(2, 9),
      type: 'delete',
      environment: envLabel,
      flag: flagToDelete,
      sql: generateSQL('delete', flagToDelete),
      timestamp: new Date().toISOString(),
      selected: true
    });
    await refreshFlags();
    setFlagToDelete(null);
    setDeleteConfirmInput('');
  };

  const handleBulkDelete = async () => {
    if (deleteConfirmInput !== 'delete') return;

    for (const id of selectedIds) {
      const flag = flags.find(f => f.id === id);
      if (flag) {
        await api.deleteFlag(envLabel, id);
        onTrackChange({
          id: Math.random().toString(36).substr(2, 9),
          type: 'delete',
          environment: envLabel,
          flag,
          sql: generateSQL('delete', flag),
          timestamp: new Date().toISOString(),
          selected: true
        });
      }
    }
    await refreshFlags();
    setSelectedIds(new Set());
    setIsBulkDeleting(false);
    setDeleteConfirmInput('');
  };

  const handleBulkClone = async () => {
    if (!targetEnv) return;

    const targetFlags = await api.getFlags(targetEnv);
    const now = new Date().toISOString();
    const truncatedUser = getTruncatedUser();
    let clonedCount = 0;
    let skippedCount = 0;

    for (const id of selectedIds) {
      const flag = flags.find(f => f.id === id);
      if (flag) {
        // Check for duplicate in target env
        const isDuplicate = targetFlags.some(tf => tf.description.toLowerCase() === flag.description.toLowerCase());
        
        if (!isDuplicate) {
          const newFlag: FeatureFlag = {
            ...flag,
            id: Math.floor(Math.random() * 1000000),
            last_mod_user: truncatedUser,
            last_mod_date: now
          };
          
          await api.addFlag(targetEnv, newFlag);
          
          // Track change for the TARGET environment
          onTrackChange({
            id: Math.random().toString(36).substr(2, 9),
            type: 'insert',
            environment: targetEnv,
            flag: newFlag,
            sql: generateSQL('insert', newFlag),
            timestamp: now,
            selected: true
          });
          clonedCount++;
        } else {
          skippedCount++;
        }
      }
    }

    toast({
      title: "Cloning Complete",
      description: `Successfully cloned ${clonedCount} flags to ${targetEnv}${skippedCount > 0 ? `. Skipped ${skippedCount} duplicates.` : '.'}`,
    });

    setIsCloning(false);
    setSelectedIds(new Set());
    setTargetEnv('');
  };

  const bulkUpdateStatus = async (newValue: number) => {
    const now = new Date().toISOString();
    const truncatedUser = getTruncatedUser();

    for (const id of selectedIds) {
      const flag = flags.find(f => f.id === id);
      if (flag && flag.config_value !== newValue) {
        const previousFlag = { ...flag };
        const flagToSave: FeatureFlag = {
          ...flag,
          config_value: newValue,
          last_mod_user: truncatedUser,
          last_mod_date: now,
        };

        await api.updateFlag(envLabel, flagToSave);
        
        onTrackChange({
          id: Math.random().toString(36).substr(2, 9),
          type: 'update',
          environment: envLabel,
          flag: flagToSave,
          previousFlag,
          sql: generateSQL('update', flagToSave),
          timestamp: now,
          selected: true
        });
      }
    }
    await refreshFlags();
    setSelectedIds(new Set());
  };

  const toggleSelect = (id: number) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const allSelectedAreBoolean = React.useMemo(() => {
    if (selectedIds.size === 0) return false;
    return Array.from(selectedIds).every(id => {
      const f = flags.find(flag => flag.id === id);
      return f && (f.config_value === 0 || f.config_value === 1);
    });
  }, [selectedIds, flags]);

  const renderValueBadge = (flag: FeatureFlag) => {
    const value = flag.config_value;
    const isBoolean = value === 0 || value === 1;

    if (value === 1) {
      return (
        <Badge 
          className={cn(
            "bg-green-500/20 text-green-500 border-none",
            isBoolean && "cursor-pointer hover:bg-green-500/30 transition-colors"
          )}
          onClick={(e) => {
            if (isBoolean) {
              e.stopPropagation();
              handleToggleFlag(flag);
            }
          }}
        >
          Enabled
        </Badge>
      );
    }
    if (value === 0) {
      return (
        <Badge 
          variant="outline" 
          className={cn(
            "text-muted-foreground",
            isBoolean && "cursor-pointer hover:bg-secondary transition-colors"
          )}
          onClick={(e) => {
            if (isBoolean) {
              e.stopPropagation();
              handleToggleFlag(flag);
            }
          }}
        >
          Disabled
        </Badge>
      );
    }
    return <Badge variant="secondary" className="font-mono">{value}</Badge>;
  };

  const formatDate = (dateString: string) => {
    if (!isMounted) return '';
    try {
      const date = new Date(dateString);
      const datePart = date.toLocaleDateString([], { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      });
      const timePart = date.toLocaleTimeString([], { 
        hour: 'numeric', 
        minute: '2-digit', 
        hour12: true 
      });
      return `${datePart} at ${timePart}`;
    } catch (e) {
      return 'Unknown';
    }
  };

  const totalFlagCount = flags.length;
  const filteredFlagCount = Object.values(groupedFlags).reduce((acc, curr) => acc + curr.length, 0);

  const debounce = (func: any, delay: number | undefined) => {
    let timeoutId: any;
    return (...args: any) => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func.apply(null, args);
      }, delay);
    };
  };

  const debouncedSetSearch = React.useCallback(debounce((value: string) => setSearch(value), 500), []);

  const handleSearchChange = (e: { target: { value: React.SetStateAction<string>; }; }) => {
    const value = e.target.value;
    setSearchDisplay(value);
    debouncedSetSearch(value);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b bg-card/50 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold font-headline">{envLabel} Flags</h1>
          <Badge variant="outline" className="text-muted-foreground">{totalFlagCount} total</Badge>
        </div>
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search flags..." 
              className="pl-9 bg-background" 
              value={searchDisplay}
              onChange={handleSearchChange}
              disabled={totalFlagCount === 0}
            />
          </div>
          <Button onClick={() => { setEditingFlag({}); setIsEditing(true); }} className="bg-primary hover:bg-primary/90">
            <Plus className="mr-2 h-4 w-4" /> New Flag
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {totalFlagCount === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 animate-in fade-in duration-500">
            <div className="w-20 h-20 bg-accent/10 text-accent rounded-full flex items-center justify-center mb-6">
              <Database className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-headline font-semibold mb-2">No flags in {envLabel}</h2>
            <p className="text-muted-foreground max-w-sm mb-8">
              This environment is currently empty. Start managing your application features by creating your first flag.
            </p>
            <Button size="lg" onClick={() => { setEditingFlag({}); setIsEditing(true); }} className="px-8 shadow-lg">
              <Plus className="mr-2 h-5 w-5" /> Create Your First Flag
            </Button>
          </div>
        ) : filteredFlagCount === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <Search className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <h3 className="text-lg font-medium mb-1">No matches found</h3>
            <p className="text-muted-foreground mb-4">We couldn't find any flags matching "{search}" in {envLabel}.</p>
            <Button variant="outline" size="sm" onClick={() => setSearch('')}>
              Clear search filter
            </Button>
          </div>
        ) : (
          <>
            {selectedIds.size > 0 && (
              <div className="mb-4 p-2 bg-secondary/50 border rounded-lg flex items-center justify-between animate-in slide-in-from-top-1">
                <span className="text-sm font-medium pl-2">{selectedIds.size} flags selected</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="bg-background" onClick={() => setIsCloning(true)}>
                    <Copy className="mr-2 h-4 w-4" /> Clone to...
                  </Button>
                  {allSelectedAreBoolean && (
                    <>
                      <Button size="sm" variant="outline" className="bg-background hover:bg-green-500/10 hover:text-green-500 border-green-500/20" onClick={() => bulkUpdateStatus(1)}>
                        <CheckCircle2 className="mr-2 h-4 w-4" /> Enable
                      </Button>
                      <Button size="sm" variant="outline" className="bg-background hover:bg-red-500/10 hover:text-red-500 border-red-500/20" onClick={() => bulkUpdateStatus(0)}>
                        <XCircle className="mr-2 h-4 w-4" /> Disable
                      </Button>
                    </>
                  )}
                  <Button 
                    size="sm" 
                    variant="destructive" 
                    onClick={() => {
                      setIsBulkDeleting(true);
                      setDeleteConfirmInput('');
                    }}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                  </Button>
                </div>
              </div>
            )}

            <Accordion 
              type="multiple" 
              value={expandedItems}
              onValueChange={setExpandedItems}
              className="w-full"
            >
              {Object.entries(groupedFlags)
                .sort((a, b) => a[0].localeCompare(b[0]))
                .map(([team, teamFlags]) => (
                <AccordionItem key={team} value={team} className="border-none mb-4">
                  <AccordionTrigger className="hover:no-underline py-2 px-4 rounded-lg bg-card/50 hover:bg-card">
                    <div className="flex items-center gap-2">
                      <Badge 
                        variant="secondary" 
                        className="bg-primary/10 text-primary dark:text-primary-foreground border-primary/20"
                      >
                        {team}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{teamFlags.length} flags</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pt-2">
                    <div className="space-y-2 pl-4">
                      {teamFlags.map((flag) => (
                        <div 
                          key={flag.id} 
                          className={cn(
                            "group flex items-center justify-between p-3 rounded-md border bg-card/30 hover:border-accent/50 transition-colors cursor-pointer",
                            selectedIds.has(flag.id) ? 'border-accent bg-accent/5' : ''
                          )}
                          onClick={() => toggleSelect(flag.id)}
                        >
                          <div className="flex items-center gap-3">
                            <Checkbox 
                              checked={selectedIds.has(flag.id)}
                              onCheckedChange={() => toggleSelect(flag.id)}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <div>
                              <p className="font-mono text-sm font-medium">{flag.description}</p>
                              <p className="text-xs text-muted-foreground mt-0.5 flex flex-wrap items-center gap-x-2">
                                <span>User: <span className="text-foreground">{flag.last_mod_user}</span></span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  Modified: <span className="text-foreground">{formatDate(flag.last_mod_date)}</span>
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {renderValueBadge(flag)}
                            <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8" 
                                onClick={(e) => { 
                                  e.stopPropagation();
                                  setEditingFlag(flag); 
                                  setIsEditing(true); 
                                }}
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-destructive hover:text-destructive" 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFlagToDelete(flag);
                                  setDeleteConfirmInput('');
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingFlag.id ? 'Edit' : 'Create'} Feature Flag</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveFlag} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="desc">Description (Convention: team_flag_name)</Label>
              <Input 
                id="desc" 
                placeholder="e.g. billing_StripeV3Enabled" 
                required 
                value={editingFlag.description || ''} 
                onChange={e => setEditingFlag({...editingFlag, description: e.target.value})} 
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="val">Config Value (Integer)</Label>
              <Input 
                id="val" 
                type="number" 
                step="1"
                required 
                value={editingFlag.config_value ?? 0} 
                onChange={e => setEditingFlag({...editingFlag, config_value: Number(e.target.value)})} 
              />
              <p className="text-[10px] text-muted-foreground">0 = Disabled, 1 = Enabled, other = integer value</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ext">Extended Config</Label>
              <Input 
                id="ext" 
                placeholder="JSON or rollout info" 
                value={editingFlag.config_value_extended || ''} 
                onChange={e => setEditingFlag({...editingFlag, config_value_extended: e.target.value})} 
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Bulk Clone Modal */}
      <Dialog open={isCloning} onOpenChange={setIsCloning}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="h-5 w-5" /> Clone Selected Flags
            </DialogTitle>
            <DialogDescription>
              Select a target environment to replicate <strong>{selectedIds.size}</strong> flags.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Target Environment</Label>
              <Select value={targetEnv} onValueChange={setTargetEnv}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose environment..." />
                </SelectTrigger>
                <SelectContent>
                  {envs.filter(e => e.label !== envLabel).map(env => (
                    <SelectItem key={env.label} value={env.label}>
                      <div className="flex items-center gap-2">
                        <Database className="h-4 w-4 text-accent" />
                        <span>{env.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {targetEnv && (
              <div className="p-3 bg-accent/5 border rounded-md text-xs space-y-2">
                <p className="font-semibold text-muted-foreground uppercase tracking-tight">Summary of operation</p>
                <div className="flex items-center justify-between text-foreground font-medium">
                  <span className="flex items-center gap-1.5"><Database className="h-3 w-3" /> {envLabel}</span>
                  <ChevronRight className="h-3 w-3 text-muted-foreground" />
                  <span className="flex items-center gap-1.5"><Database className="h-3 w-3" /> {targetEnv}</span>
                </div>
                <p className="text-muted-foreground">
                  This will generate <strong>{selectedIds.size} INSERT</strong> statements for the target environment.
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsCloning(false)}>Cancel</Button>
            <Button 
              disabled={!targetEnv}
              onClick={handleBulkClone}
            >
              Clone to {targetEnv || '...'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Single Delete Confirmation */}
      <Dialog open={!!flagToDelete} onOpenChange={(open) => !open && setFlagToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> Delete Feature Flag
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{flagToDelete?.description}</strong>? This action will generate a DELETE SQL statement and remove it from the database.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="confirm-flag-delete" className="text-xs uppercase text-muted-foreground">
                Type <span className="text-foreground font-mono font-bold">"{flagToDelete?.description}"</span> to confirm:
              </Label>
              <Input 
                id="confirm-flag-delete"
                value={deleteConfirmInput}
                onChange={(e) => setDeleteConfirmInput(e.target.value)}
                placeholder={flagToDelete?.description}
                className="border-destructive/30 focus-visible:ring-destructive"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFlagToDelete(null)}>Cancel</Button>
            <Button 
              variant="destructive" 
              disabled={deleteConfirmInput !== flagToDelete?.description}
              onClick={handleSingleDelete}
            >
              Confirm Deletion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Confirmation */}
      <Dialog open={isBulkDeleting} onOpenChange={setIsBulkDeleting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> Bulk Delete Flags
            </DialogTitle>
            <DialogDescription>
              You are about to delete <strong>{selectedIds.size}</strong> feature flags. This action cannot be easily reversed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="confirm-bulk-delete" className="text-xs uppercase text-muted-foreground">
                Type <span className="text-foreground font-mono font-bold">"delete"</span> to confirm:
              </Label>
              <Input 
                id="confirm-bulk-delete"
                value={deleteConfirmInput}
                onChange={(e) => setDeleteConfirmInput(e.target.value)}
                placeholder="delete"
                className="border-destructive/30 focus-visible:ring-destructive"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsBulkDeleting(false)}>Cancel</Button>
            <Button 
              variant="destructive" 
              disabled={deleteConfirmInput !== 'delete'}
              onClick={handleBulkDelete}
            >
              Delete {selectedIds.size} Flags
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
