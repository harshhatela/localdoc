import { useState, useEffect } from 'react';
import { useApp } from '@/store/appStore';
import { getPromptTemplates, addPromptTemplate, updatePromptTemplate, deletePromptTemplate, type DBPromptTemplate } from '@/services/persistence';
import { Sparkles, Plus, Trash2, Edit2, Check, X, Braces } from 'lucide-react';

export default function PromptLibraryView() {
  const { state } = useApp();
  const [prompts, setPrompts] = useState<DBPromptTemplate[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<DBPromptTemplate>>({});

  useEffect(() => { loadPrompts(); }, [state.activeWorkspaceId]);

  const loadPrompts = async () => {
    setPrompts(await getPromptTemplates(state.activeWorkspaceId));
  };

  const handleNewPrompt = async () => {
    const id = crypto.randomUUID();
    const newPrompt: DBPromptTemplate = {
      id,
      workspaceId: state.activeWorkspaceId,
      name: 'New Template',
      category: 'General',
      template: 'Summarize this for a {{audience}}.',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await addPromptTemplate(newPrompt);
    await loadPrompts();
    setEditingId(id);
    setEditForm(newPrompt);
  };

  const handleSave = async (id: string) => {
    await updatePromptTemplate(id, editForm);
    setEditingId(null);
    await loadPrompts();
  };

  const handleDelete = async (id: string) => {
    await deletePromptTemplate(id);
    await loadPrompts();
  };

  // Extract variables for display
  const getVariables = (template: string) => {
    const matches = template.match(/{{([^}]+)}}/g);
    return matches ? Array.from(new Set(matches.map(m => m.slice(2, -2).trim()))) : [];
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-background">
      <div className="max-w-2xl mx-auto w-full px-5 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight text-foreground">Prompt Library</h2>
            <p className="text-[12px] text-muted-foreground mt-1">Create and manage reusable AI workflows.</p>
          </div>
          <button
            onClick={handleNewPrompt}
            className="flex items-center gap-2 text-[12px] font-semibold text-primary px-3 py-2 rounded-md bg-primary/10 border border-primary/20 hover:bg-primary/15 transition-colors"
          >
            <Plus className="size-3.5" /> New Template
          </button>
        </div>

        <div className="space-y-4">
          {prompts.length === 0 && (
            <div className="text-center py-12 bg-card rounded-lg border border-border">
              <Sparkles className="size-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-[13px] text-muted-foreground font-medium">No prompts found</p>
              <p className="text-[11px] text-muted-foreground mt-1">Create your first template to speed up your workflows.</p>
            </div>
          )}

          {prompts.map(prompt => {
            const isEditing = editingId === prompt.id;
            const vars = getVariables(isEditing ? editForm.template || '' : prompt.template);

            return (
              <div key={prompt.id} className={`rounded-lg border bg-card transition-colors ${isEditing ? 'border-primary/50' : 'border-border hover:border-muted-foreground/30'}`}>
                {isEditing ? (
                  <div className="p-4 space-y-3">
                    <div className="flex gap-3">
                      <div className="flex-1 space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Name</label>
                        <input 
                          value={editForm.name || ''} 
                          onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                          className="w-full text-[13px] bg-muted border border-border rounded-md px-2 py-1.5 focus:outline-none focus:border-primary/50"
                        />
                      </div>
                      <div className="w-1/3 space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Category</label>
                        <input 
                          value={editForm.category || ''} 
                          onChange={e => setEditForm({ ...editForm, category: e.target.value })}
                          className="w-full text-[13px] bg-muted border border-border rounded-md px-2 py-1.5 focus:outline-none focus:border-primary/50"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold flex justify-between">
                        <span>Template</span>
                        <span className="text-muted-foreground/70 normal-case tracking-normal font-normal">Use {"{{variable}}"} syntax</span>
                      </label>
                      <textarea 
                        value={editForm.template || ''} 
                        onChange={e => setEditForm({ ...editForm, template: e.target.value })}
                        className="w-full h-24 text-[13px] font-mono leading-relaxed bg-muted border border-border rounded-md px-2 py-2 focus:outline-none focus:border-primary/50 resize-y"
                      />
                    </div>
                    {vars.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {vars.map(v => (
                          <span key={v} className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            <Braces className="size-3" /> {v}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                      <button onClick={() => setEditingId(null)} className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground px-3 py-1.5 rounded-md hover:bg-accent transition-colors">
                        <X className="size-3.5" /> Cancel
                      </button>
                      <button onClick={() => handleSave(prompt.id)} className="flex items-center gap-1.5 text-[11px] font-semibold text-primary-foreground bg-primary hover:brightness-110 px-3 py-1.5 rounded-md transition-all">
                        <Check className="size-3.5" /> Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 group">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 flex-1 min-w-0 pr-4">
                        <div className="flex items-center gap-2">
                          <h3 className="text-[14px] font-semibold text-foreground truncate">{prompt.name}</h3>
                          <span className="text-[9px] uppercase tracking-wider font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                            {prompt.category}
                          </span>
                        </div>
                        <p className="text-[12px] font-mono text-muted-foreground/80 line-clamp-2 leading-relaxed">
                          {prompt.template}
                        </p>
                        {vars.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1.5">
                            {vars.map(v => (
                              <span key={v} className="text-[10px] font-mono text-blue-400/80 bg-blue-500/5 px-1 rounded">
                                {v}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setEditingId(prompt.id); setEditForm(prompt); }} className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-accent rounded transition-colors">
                          <Edit2 className="size-3.5" />
                        </button>
                        <button onClick={() => handleDelete(prompt.id)} className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors">
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
