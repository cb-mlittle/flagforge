"use client"

import * as React from 'react';
import { TrackedChange } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Download, Trash2, Code, Database, Copy, Eye, AlertCircle, Edit3, Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';

interface ChangeTrackerProps {
  changes: TrackedChange[];
  setChanges: (changes: TrackedChange[]) => void;
  selectedEnv: string | null;
}

/**
 * A SQL syntax highlighter with line numbers that supports wrapping.
 */
function SqlHighlight({ code }: { code: string }) {
  const keywords = /^(INSERT|INTO|VALUES|UPDATE|SET|WHERE|DELETE|FROM|AND|OR|LIMIT|OFFSET|ORDER BY|GROUP BY|TABLE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|AS|NULL|TRUE|FALSE)$/i;
  
  const lines = code.split('\n');

  return (
    <div className="font-mono text-[11px] leading-relaxed py-4 text-zinc-300">
      {lines.map((line, lineIdx) => {
        // Handle empty lines at the end
        if (lineIdx === lines.length - 1 && line.trim() === '') return null;

        const tokens = line.split(/(\s+|'[^']*'|\d+|[(),;=]|--.*)/);

        return (
          <div key={lineIdx} className="flex items-start hover:bg-zinc-900/50 transition-colors px-4 group w-full">
            <span className="w-10 shrink-0 text-zinc-600 text-right select-none border-r border-zinc-800/50 pr-3 mr-3 group-hover:text-zinc-500 transition-colors sticky left-0 bg-zinc-950">
              {lineIdx + 1}
            </span>
            <span className="flex-1 whitespace-pre-wrap break-words min-w-0">
              {tokens.map((token, i) => {
                if (keywords.test(token)) {
                  return <span key={i} className="text-primary font-bold">{token}</span>;
                }
                if (token.startsWith("'") && token.endsWith("'")) {
                  return <span key={i} className="text-emerald-400">{token}</span>;
                }
                if (/^\d+$/.test(token)) {
                  return <span key={i} className="text-amber-400">{token}</span>;
                }
                if (token.startsWith('--')) {
                  return <span key={i} className="text-zinc-500 italic">{token}</span>;
                }
                return <span key={i}>{token}</span>;
              })}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ChangeTracker({ changes, setChanges, selectedEnv }: ChangeTrackerProps) {
  const [isExportOpen, setIsExportOpen] = React.useState(false);
  const [isEditingExport, setIsEditingExport] = React.useState(false);
  const [exportedSql, setExportedSql] = React.useState('');
  const [viewingChange, setViewingChange] = React.useState<TrackedChange | null>(null);

  const filteredChanges = React.useMemo(() => {
    if (!selectedEnv) return [];
    return changes.filter(c => c.environment === selectedEnv);
  }, [changes, selectedEnv]);

  const toggleSelection = (id: string) => {
    setChanges(changes.map(c => c.id === id ? { ...c, selected: !c.selected } : c));
  };

  const removeChange = (id: string) => {
    setChanges(changes.filter(c => c.id !== id));
  };

  const clearAllForEnv = () => {
    if (!selectedEnv) return;
    setChanges(changes.filter(c => c.environment !== selectedEnv));
  };

  const handleExportClick = () => {
    const selectedChanges = filteredChanges.filter(c => c.selected);
    if (selectedChanges.length === 0) return;

    // Reverse the order so that the oldest changes are first and latest are last in the script.
    // This is because 'changes' (and thus filteredChanges) stores the newest at index 0.
    const chronologicalChanges = [...selectedChanges].reverse();

    const sqlScript = [
      `-- FlagForge Generated Export`,
      `-- Generated on: ${new Date().toLocaleString()}`,
      `-- Environment context: ${selectedEnv}`,
      '',
      ...chronologicalChanges.map(c => `-- Op: ${c.type} | Flag: ${c.flag.description}\n${c.sql}\n`)
    ].join('\n');

    setExportedSql(sqlScript);
    setIsExportOpen(true);
    setIsEditingExport(false);
  };

  const downloadScript = (content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/sql' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const getChangeDescription = (change: TrackedChange) => {
    const { type, flag, previousFlag } = change;
    const name = flag.description;

    if (type === 'insert') return `${name} was created`;
    if (type === 'delete') return `${name} was deleted`;

    if (type === 'update' && previousFlag) {
      const parts: string[] = [];
      
      if (previousFlag.description !== flag.description) {
        parts.push(`${previousFlag.description} was renamed to ${flag.description}`);
      }

      if (previousFlag.config_value !== flag.config_value) {
        if (previousFlag.config_value === 0 && flag.config_value === 1) {
          parts.push(`${name} was enabled`);
        } else if (previousFlag.config_value === 1 && flag.config_value === 0) {
          parts.push(`${name} was disabled`);
        } else {
          parts.push(`${name} value changed from ${previousFlag.config_value} to ${flag.config_value}`);
        }
      }

      if (previousFlag.config_value_extended !== flag.config_value_extended) {
        parts.push(`${name} extended value changed from "${previousFlag.config_value_extended || '(empty)'}" to "${flag.config_value_extended || '(empty)'}"`);
      }

      return parts.length > 0 ? parts.join('; ') : `${name} was modified`;
    }

    return `${name} was modified`;
  };

  const typeColor = {
    insert: 'bg-green-500/10 text-green-500',
    update: 'bg-blue-500/10 text-blue-500',
    delete: 'bg-red-500/10 text-red-500',
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2 truncate">
          <Code className="h-4 w-4 shrink-0" /> 
          <span className="truncate">{selectedEnv ? `Pending: ${selectedEnv}` : 'Pending Changes'}</span>
        </h2>
        {filteredChanges.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearAllForEnv} className="h-8 text-xs shrink-0">Clear</Button>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-3 space-y-3">
          {!selectedEnv ? (
            <div className="py-20 text-center px-4">
              <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">Select an environment to view its pending changes.</p>
            </div>
          ) : filteredChanges.length === 0 ? (
            <div className="py-20 text-center px-4">
              <Code className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">No pending changes tracked for <strong>{selectedEnv}</strong>.</p>
            </div>
          ) : (
            filteredChanges.map((change) => (
              <div 
                key={change.id} 
                className={cn(
                  "group flex gap-3 p-3 rounded-lg bg-card/30 border hover:border-accent/40 transition-colors relative",
                  change.selected ? "border-primary/30" : ""
                )}
              >
                <div className="flex items-start pt-1">
                  <Checkbox 
                    checked={change.selected} 
                    onCheckedChange={() => toggleSelection(change.id)}
                  />
                </div>
                
                <div 
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => setViewingChange(change)}
                >
                  <div className="flex items-center justify-between mb-1">
                    <Badge variant="outline" className={`text-[10px] px-1.5 py-0 capitalize border-none ${typeColor[change.type]}`}>
                      {change.type}
                    </Badge>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={(e) => { e.stopPropagation(); setViewingChange(change); }}
                        className="text-muted-foreground hover:text-accent transition-colors p-1"
                        title="View Details"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeChange(change.id); }}
                        className="text-muted-foreground hover:text-destructive transition-colors p-1"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs font-mono font-medium truncate mb-0.5">{change.flag.description}</p>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                    <Database className="h-2.5 w-2.5" />
                    <span>{change.environment}</span>
                    <span>•</span>
                    <span>{new Date(change.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t bg-card/50">
        <Button 
          className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-semibold"
          disabled={!filteredChanges.some(c => c.selected)}
          onClick={handleExportClick}
        >
          <Code className="mr-2 h-4 w-4" /> Review & Export SQL
        </Button>
        <p className="text-[10px] text-center text-muted-foreground mt-2">
          {filteredChanges.filter(c => c.selected).length} operations selected for export
        </p>
      </div>

      {/* Individual Change View Dialog */}
      <Dialog open={!!viewingChange} onOpenChange={(open) => !open && setViewingChange(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Badge variant="outline" className={`capitalize border-none ${viewingChange ? typeColor[viewingChange.type] : ''}`}>
                {viewingChange?.type}
              </Badge>
              Inspect Change
            </DialogTitle>
            <DialogDescription>
              Details for flag {viewingChange?.flag.description} in {viewingChange?.environment}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="p-3 rounded-md bg-accent/5 border border-accent/20">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Change Summary</h4>
              <p className="text-sm font-medium">
                {viewingChange && getChangeDescription(viewingChange)}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Generated SQL</h4>
              <div className="border border-zinc-800 rounded-md bg-zinc-950 overflow-hidden">
                <ScrollArea className="h-[250px] w-full">
                  <div className="min-h-full">
                    {viewingChange && <SqlHighlight code={viewingChange.sql} />}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>

          <DialogFooter className="flex sm:justify-between gap-2">
            <Button variant="outline" onClick={() => copyToClipboard(viewingChange?.sql || '')} className="flex-1 sm:flex-none">
              <Copy className="mr-2 h-4 w-4" /> Copy SQL
            </Button>
            <Button variant="ghost" onClick={() => setViewingChange(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Export Dialog */}
      <Dialog open={isExportOpen} onOpenChange={setIsExportOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader className="flex flex-row items-center justify-between pr-8 shrink-0">
            <div className="space-y-1.5">
              <DialogTitle>Export SQL Script</DialogTitle>
              <DialogDescription>
                Review and edit the generated SQL before exporting to your database.
              </DialogDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setIsEditingExport(!isEditingExport)}
              className="ml-auto"
            >
              {isEditingExport ? (
                <><Check className="mr-2 h-4 w-4" /> Done Editing</>
              ) : (
                <><Edit3 className="mr-2 h-4 w-4" /> Edit Code</>
              )}
            </Button>
          </DialogHeader>
          
          <div className="flex-1 min-h-0 py-4">
            {isEditingExport ? (
              <Textarea 
                value={exportedSql}
                onChange={(e) => setExportedSql(e.target.value)}
                className="font-mono text-xs h-full min-h-[400px] bg-zinc-950 text-zinc-300 resize-none border-zinc-800 focus-visible:ring-primary"
              />
            ) : (
              <div className="h-full border border-zinc-800 rounded-md bg-zinc-950 overflow-hidden">
                <ScrollArea className="h-[500px] w-full">
                  <div className="min-h-full">
                    <SqlHighlight code={exportedSql} />
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>

          <DialogFooter className="flex sm:justify-between gap-2 shrink-0">
            <Button variant="outline" onClick={() => copyToClipboard(exportedSql)} className="flex-1 sm:flex-none">
              <Copy className="mr-2 h-4 w-4" /> Copy to Clipboard
            </Button>
            <div className="flex gap-2 flex-1 sm:flex-none">
              <Button variant="ghost" onClick={() => setIsExportOpen(false)}>Cancel</Button>
              <Button onClick={() => downloadScript(exportedSql, `flags_export_${selectedEnv}_${Date.now()}.sql`)}>
                <Download className="mr-2 h-4 w-4" /> Download .sql
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
