import React, { useState, useEffect } from 'react';
import { db, updateMessage, type DBMessage } from '@/services/persistence';
import { History, Trash2, ShieldAlert } from 'lucide-react';

interface MemoryInspectorProps {
  workspaceId: string;
}

export function MemoryInspector({ workspaceId }: MemoryInspectorProps) {
  const [memories, setMemories] = useState<DBMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMemories();
  }, [workspaceId]);

  const loadMemories = async () => {
    setIsLoading(true);
    // Find all conversations in this workspace
    const convos = await db.conversations.where('workspaceId').equals(workspaceId).toArray();
    const convoIds = convos.map(c => c.id);
    
    // Find all embedded messages
    const msgs = await db.messages.where('conversationId').anyOf(convoIds).toArray();
    const embeddedMsgs = msgs.filter(m => m.embedding).sort((a, b) => b.createdAt - a.createdAt);
    
    setMemories(embeddedMsgs);
    setIsLoading(false);
  };

  const handleDeleteMemory = async (msg: DBMessage) => {
    // We don't delete the message, we just nullify the embedding so it's not searched
    await updateMessage(msg.id, { embedding: undefined });
    setMemories(prev => prev.filter(m => m.id !== msg.id));
  };

  if (isLoading) {
    return <div className="text-[12px] text-muted-foreground p-4">Loading memory cluster...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[12px] font-medium text-foreground">
          {memories.length} semantic vectors stored
        </p>
      </div>

      <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2 no-scrollbar">
        {memories.length === 0 && (
          <div className="text-center py-8 text-muted-foreground text-[12px]">
            No embedded memories found.
          </div>
        )}
        
        {memories.map(m => (
          <div key={m.id} className="p-3 bg-muted/50 rounded-lg border border-border/50 group flex flex-col gap-2">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2">
                <History className="size-3.5 text-blue-400 shrink-0" />
                <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider opacity-70">
                  {m.role}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {new Date(m.createdAt).toLocaleDateString()}
                </span>
              </div>
              <button 
                onClick={() => handleDeleteMemory(m)}
                className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive p-1 rounded hover:bg-destructive/10"
                title="Forget this memory"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
            <div className="text-[12px] text-muted-foreground leading-relaxed italic border-l-2 border-blue-500/30 pl-3 line-clamp-3">
              "{m.text}"
            </div>
          </div>
        ))}
      </div>
      
      <div className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20 flex gap-3 mt-4">
        <ShieldAlert className="size-4 text-blue-400 shrink-0 mt-0.5" />
        <div className="text-[11px] text-blue-400/90 leading-relaxed">
          <strong>Semantic Memory Cluster.</strong> These memories are continuously indexed and injected into context when relevant. Deleting a memory removes its vector embedding but preserves the original chat history.
        </div>
      </div>
    </div>
  );
}
