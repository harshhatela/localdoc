/**
 * Documents view — visible upload zone, readable cards, clear hierarchy.
 */
import { useState, useCallback, useRef, useEffect } from 'react';
import { useApp } from '@/store/appStore';
import { addDocument, getDocuments, deleteDocument, getKnowledgeAssetsByDocument, deleteKnowledgeAsset, type DBDocument, type DBKnowledgeAsset } from '@/services/persistence';
import { generateKnowledgeAsset, type ActionType } from '@/services/knowledge';
import { parsePDF, parseTextFile } from '@/lib/pdfParser';
import { formatBytes } from '@/services/capabilities';
import { FileText, Upload, Trash2, FileUp, Loader2, Sparkles, ChevronDown, ChevronUp, FileOutput } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Markdown } from '@/shared/components/Markdown';
import { WorkspaceSync } from './WorkspaceSync';
import { WorkspaceMap } from './WorkspaceMap';
import { LayoutGrid, List as ListIcon } from 'lucide-react';

export default function DocumentsView() {
  const { state } = useApp();
  const [documents, setDocuments] = useState<DBDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [expandedDoc, setExpandedDoc] = useState<string | null>(null);
  const [assets, setAssets] = useState<Record<string, DBKnowledgeAsset[]>>({});
  const [generatingAction, setGeneratingAction] = useState<{ docId: string; type: ActionType; text: string } | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadDocuments(); }, [state.activeWorkspaceId]);
  const loadDocuments = async () => { 
    const docs = await getDocuments(state.activeWorkspaceId);
    setDocuments(docs); 
    // Preload assets for all docs
    const assetsMap: Record<string, DBKnowledgeAsset[]> = {};
    for (const d of docs) {
      assetsMap[d.id] = await getKnowledgeAssetsByDocument(d.id);
    }
    setAssets(assetsMap);
  };

  useEffect(() => {
    const onSync = () => loadDocuments();
    window.addEventListener('workspace-synced', onSync);
    return () => window.removeEventListener('workspace-synced', onSync);
  }, [state.activeWorkspaceId]);

  const handleAction = async (doc: DBDocument, type: ActionType) => {
    if (generatingAction) return;
    setExpandedDoc(doc.id);
    setGeneratingAction({ docId: doc.id, type, text: '' });
    try {
      await generateKnowledgeAsset(state.activeWorkspaceId, doc.id, doc.name, type, (text) => {
        setGeneratingAction(prev => prev ? { ...prev, text } : null);
      });
      await loadDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setGeneratingAction(null);
    }
  };

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true); setError(null); setUploadProgress(0);
    try {
      const provider = (await import('@/services/embeddings')).getEmbeddingProvider();

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgress(((i) / files.length) * 100);
        const isPdf = file.name.endsWith('.pdf');
        const isTxt = file.name.endsWith('.txt') || file.name.endsWith('.md');
        if (!isPdf && !isTxt) { setError(`Unsupported: ${file.name}`); continue; }
        
        const parsed = isPdf ? await parsePDF(file) : await parseTextFile(file);
        
        // Generate embeddings for all chunks
        const embeddings = await provider.embedBatch(parsed.chunks);
        
        const docId = crypto.randomUUID();
        await addDocument(
          { id: docId, workspaceId: state.activeWorkspaceId, name: parsed.name, type: isPdf ? 'pdf' : file.name.endsWith('.md') ? 'markdown' : 'text', totalPages: parsed.totalPages, wordCount: parsed.wordCount, sizeBytes: file.size, createdAt: Date.now() },
          parsed.chunks.map((text, index) => ({ 
            documentId: docId, 
            index, 
            text,
            embeddingJson: JSON.stringify(Array.from(embeddings[index]))
          }))
        );
        setUploadProgress(((i + 1) / files.length) * 100);
      }
      await loadDocuments();
    } catch (err) { setError(err instanceof Error ? err.message : String(err)); }
      finally { setUploading(false); setUploadProgress(0); }
  }, [state.activeWorkspaceId]);

  const handleDelete = useCallback(async (id: string) => { await deleteDocument(id); await loadDocuments(); }, [state.activeWorkspaceId]);

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="max-w-lg mx-auto w-full px-5 py-8 space-y-5">

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight text-foreground">Workspace Intelligence</h2>
            <p className="text-[12px] text-muted-foreground mt-1">Filesystem synchronization & architecture map</p>
          </div>
          <div className="flex items-center gap-1 bg-muted p-1 rounded-lg border border-border/50">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'list' ? 'bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              title="List View"
            >
              <ListIcon className="size-4" />
            </button>
            <button
              onClick={() => setViewMode('map')}
              className={`p-1.5 rounded-md transition-all ${viewMode === 'map' ? 'bg-background text-primary shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              title="Architecture Map"
            >
              <LayoutGrid className="size-4" />
            </button>
          </div>
        </div>

        <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 text-[12px] font-semibold text-primary px-3 py-2 rounded-md bg-primary/10 border border-primary/20 hover:bg-primary/15 transition-colors disabled:opacity-40"
          >
            <Upload className="size-3.5" /> Upload
          </button>
          <input ref={fileInputRef} type="file" accept=".pdf,.txt,.md" multiple className="hidden" onChange={e => handleFiles(e.target.files)} />

        <WorkspaceSync />

        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
          className={`
            border-2 border-dashed rounded-lg py-10 text-center transition-all duration-200
            ${dragOver
              ? 'border-primary/50 bg-primary/5'
              : 'border-border bg-card hover:border-muted-foreground/30'
            }
          `}
        >
          <FileUp className="size-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-[12px] text-muted-foreground font-medium">Drop PDF, TXT, or MD files here</p>
          <p className="text-[11px] text-muted-foreground mt-1">or click Upload above</p>
        </div>

        {uploading && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-[12px] text-foreground">
              <Loader2 className="size-3.5 animate-spin text-primary" /> Processing documents…
            </div>
            <Progress value={uploadProgress} className="h-1.5" />
          </div>
        )}

        {error && <div className="text-[12px] text-destructive bg-destructive/10 border border-destructive/20 px-4 py-3 rounded-lg">{error}</div>}

        {viewMode === 'map' ? (
          <WorkspaceMap documents={documents} />
        ) : (
          <div className="space-y-2">
            {documents.length === 0 && !uploading && (
            <div className="text-center py-12 bg-card rounded-lg border border-border">
              <FileText className="size-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-[13px] text-muted-foreground font-medium">No documents yet</p>
              <p className="text-[11px] text-muted-foreground mt-1">Upload a file to get started</p>
            </div>
          )}
          {documents.map(doc => (
            <div key={doc.id} className="rounded-lg border border-border bg-card overflow-hidden transition-all duration-200">
              <div 
                className="flex items-center gap-3 px-4 py-3 hover:bg-accent cursor-pointer transition-colors group"
                onClick={() => setExpandedDoc(expandedDoc === doc.id ? null : doc.id)}
              >
                <div className="size-9 rounded-md bg-primary/10 border border-primary/15 flex items-center justify-center shrink-0">
                  <FileText className="size-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-foreground truncate">{doc.name}</p>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground tabular-nums mt-0.5">
                    <span>{doc.totalPages} pages</span>
                    <span>·</span>
                    <span>{doc.wordCount.toLocaleString()} words</span>
                    <span>·</span>
                    <span>{formatBytes(doc.sizeBytes)}</span>
                  </div>
                </div>
                
                {/* Badges & Actions */}
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold bg-muted px-2 py-0.5 rounded">{doc.type}</span>
                  {assets[doc.id]?.length > 0 && (
                    <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-emerald-500 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                      <Sparkles className="size-3" /> {assets[doc.id].length} Insights
                    </span>
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDelete(doc.id); }}
                    className="opacity-0 group-hover:opacity-80 hover:!opacity-100 transition-opacity p-1.5 rounded hover:bg-destructive/10 ml-2"
                    title="Delete Document"
                  >
                    <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                  </button>
                  <div className="p-1.5 text-muted-foreground opacity-50 group-hover:opacity-100 transition-opacity">
                    {expandedDoc === doc.id ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                  </div>
                </div>
              </div>

              {/* Insights Panel (Expandable) */}
              {expandedDoc === doc.id && (
                <div className="border-t border-border bg-[#0a0c10] px-4 py-4 animate-in slide-in-from-top-2 duration-200">
                  <div className="flex flex-wrap gap-2 mb-4">
                    <button onClick={() => handleAction(doc, 'summary')} disabled={!!generatingAction} className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground bg-white/5 hover:bg-white/10 border border-border rounded-md px-3 py-1.5 transition-colors disabled:opacity-50">
                      <FileOutput className="size-3.5 text-blue-400" /> Summarize
                    </button>
                    <button onClick={() => handleAction(doc, 'notes')} disabled={!!generatingAction} className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground bg-white/5 hover:bg-white/10 border border-border rounded-md px-3 py-1.5 transition-colors disabled:opacity-50">
                      <FileText className="size-3.5 text-emerald-400" /> Generate Notes
                    </button>
                    <button onClick={() => handleAction(doc, 'flashcards')} disabled={!!generatingAction} className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground bg-white/5 hover:bg-white/10 border border-border rounded-md px-3 py-1.5 transition-colors disabled:opacity-50">
                      <Sparkles className="size-3.5 text-purple-400" /> Flashcards
                    </button>
                    <button onClick={() => handleAction(doc, 'qa')} disabled={!!generatingAction} className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground bg-white/5 hover:bg-white/10 border border-border rounded-md px-3 py-1.5 transition-colors disabled:opacity-50">
                      <FileText className="size-3.5 text-amber-400" /> Q&A
                    </button>
                  </div>

                  {/* Active Generation */}
                  {generatingAction?.docId === doc.id && (
                    <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
                      <div className="flex items-center gap-2 text-[12px] font-semibold text-primary mb-2">
                        <Loader2 className="size-3.5 animate-spin" /> Generating {generatingAction.type}...
                      </div>
                      <Markdown text={generatingAction.text} className="text-muted-foreground" />
                    </div>
                  )}

                  {/* Existing Assets */}
                  <div className="space-y-3">
                    {assets[doc.id]?.map(asset => (
                      <div key={asset.id} className="rounded-lg border border-border bg-card p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="size-4 text-emerald-500" />
                            <h4 className="text-[13px] font-semibold text-foreground">{asset.title}</h4>
                          </div>
                          <button 
                            onClick={async () => { await deleteKnowledgeAsset(asset.id); loadDocuments(); }}
                            className="text-muted-foreground hover:text-destructive transition-colors p-1"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                        <Markdown text={asset.content} />
                      </div>
                    ))}
                    {assets[doc.id]?.length === 0 && !generatingAction && (
                      <p className="text-[12px] text-muted-foreground text-center py-4 italic">No insights generated yet. Click an action above to start.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
