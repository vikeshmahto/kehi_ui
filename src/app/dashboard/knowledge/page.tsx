'use client';

import { useState, useEffect } from 'react';
import {
  BookOpen, Upload, FileText, Trash2, Loader2,
  ExternalLink, Search, Plus, CheckCircle2, AlertCircle,
  File, Cloud, Edit, X, Globe
} from 'lucide-react';
import { apiClient } from '@/lib/api';

interface KnowledgeSource {
  source_id: string;
  name: string;
  file_type: string;
  status: string;
  vapi_file_id?: string;
  content?: string;
  created_at: string;
}

export default function KnowledgePage() {
  const [loading, setLoading] = useState(true);
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Import from URL state
  const [showImportModal, setShowImportModal] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [importing, setImporting] = useState(false);

  // Edit modal state
  const [editingSource, setEditingSource] = useState<KnowledgeSource | null>(null);
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);

  // Preview state
  const [previewContent, setPreviewContent] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadSources(bizId);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
  }, []);

  const loadSources = async (bizId: string) => {
    try {
      const res = await apiClient.get(`/businesses/${bizId}/knowledge`);
      if (res.data.success) setSources(res.data.data);
    } catch (err) {
      console.error('Load sources error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!businessId || !file) return;

    // Check for duplicate name
    const exists = sources.some(s => s.name === file.name);
    if (exists) {
      if (!confirm(`A file named "${file.name}" already exists. Do you want to overwrite it? This will update the AI knowledge.`)) {
        return;
      }
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name);

      const res = await apiClient.post(`/businesses/${businessId}/knowledge`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data.success) {
        loadSources(businessId);
        if (exists) alert('File updated successfully!');
      }
    } catch (err) {
      console.error('Upload error:', err);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this knowledge source?')) return;
    try {
      await apiClient.delete(`/knowledge/${id}`);
      setSources(sources.filter(s => s.source_id !== id));
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleEdit = (source: KnowledgeSource) => {
    setEditingSource(source);
    setEditName(source.name);
  };

  const handlePreview = async (sourceId: string) => {
    if (!businessId) return;
    try {
      setPreviewing(true);
      const res = await apiClient.get(`/businesses/${businessId}/knowledge/${sourceId}/preview`);
      if (res.data.success) {
        setPreviewContent(res.data.content || "No text content extracted.");
      }
    } catch (err) {
      console.error('Preview error:', err);
      alert('Failed to load preview');
    } finally {
      setPreviewing(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingSource || !businessId || !editName.trim()) return;

    try {
      setSaving(true);
      const res = await apiClient.patch(`/businesses/${businessId}/knowledge/${editingSource.source_id}`, {
        name: editName.trim()
      });

      if (res.data.success) {
        setSources(sources.map(s =>
          s.source_id === editingSource.source_id
            ? { ...s, name: editName.trim() }
            : s
        ));
        setEditingSource(null);
        setEditName('');
      }
    } catch (err) {
      console.error('Update error:', err);
      alert('Failed to update the source name');
    } finally {
      setSaving(false);
    }
  };

  const handleImportUrl = async () => {
    if (!businessId || !importUrl.trim()) return;

    let finalUrl = importUrl.trim();
    if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
      finalUrl = 'https://' + finalUrl;
    }

    try {
      setImporting(true);
      const res = await apiClient.post(`/businesses/${businessId}/knowledge/import-url`, {
        url: finalUrl
      });

      if (res.data.success) {
        loadSources(businessId);
        setShowImportModal(false);
        setImportUrl('');
        alert('Website crawled successfully! The AI is now learning from it.');
      }
    } catch (err) {
      console.error('Import URL error:', err);
      alert('Failed to import from website. Please ensure the URL is correct and accessible.');
    } finally {
      setImporting(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-slate-800 dark:text-white flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-indigo-600" />
          Knowledge Base
        </h1>
        <p className="text-slate-500 dark:text-slate-400 mt-2 text-lg">Upload PDFs, Manuals, and FAQs to train your AI assistant with business-specific information</p>
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Section */}
        <div className="lg:col-span-1 space-y-6">

          {/* Website Import Button */}
          <button
            onClick={() => setShowImportModal(true)}
            className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-2xl p-6 shadow-lg shadow-indigo-200 dark:shadow-none transition-all transform hover:scale-[1.02] flex items-center justify-between group"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <div className="text-left">
                <h3 className="font-bold text-lg">Import Website</h3>
                <p className="text-indigo-100 text-xs">Crawl up to 15 pages</p>
              </div>
            </div>
            <Plus className="w-5 h-5 text-indigo-100 group-hover:text-white" />
          </button>

          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative group bg-white dark:bg-slate-800 rounded-3xl p-8 border-2 border-dashed transition-all flex flex-col items-center justify-center text-center space-y-4 min-h-[300px] ${dragActive
              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
              : 'border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-800'
              }`}
          >
            <div className={`p-4 rounded-full transition-all ${dragActive ? 'bg-indigo-600 text-white scale-110' : 'bg-slate-100 dark:bg-slate-900 text-slate-400 group-hover:bg-indigo-100 group-hover:text-indigo-600'}`}>
              {uploading ? <Loader2 className="w-8 h-8 animate-spin" /> : <Cloud className="w-8 h-8" />}
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Upload Documents</h3>
              <p className="text-sm text-slate-400 mt-1">Drag and drop or click to select files</p>
            </div>

            <input
              type="file"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])}
              accept=".pdf,.txt"
              disabled={uploading}
            />

            <div className="pt-4 flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <CheckCircle2 className="w-3 h-3 text-green-500" />
              Supports PDF & TXT
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-900/10 rounded-2xl p-6 border border-amber-100 dark:border-amber-900/30">
            <h4 className="font-bold text-amber-800 dark:text-amber-400 flex items-center gap-2 mb-2 text-sm">
              <AlertCircle className="w-4 h-4" />
              Best Practices
            </h4>
            <ul className="space-y-2 text-xs text-amber-700/80 dark:text-amber-500/80 leading-relaxed">
              <li>• Crawl your website to auto-learn services</li>
              <li>• Upload detailed FAQs for specific questions</li>
              <li>• Keep uploaded documents under 10MB</li>
            </ul>
          </div>
        </div>

        {/* Sources List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search sources..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg text-sm outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="text-xs font-bold text-slate-400 flex items-center gap-2 uppercase tracking-widest">
              {sources.length} Total Sources
            </div>
          </div>

          <div className="space-y-3">
            {sources.length === 0 ? (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-12 rounded-3xl text-center border border-dashed border-slate-200 dark:border-slate-700">
                <FileText className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-600 dark:text-slate-400">No sources found</h3>
                <p className="text-sm text-slate-400 mt-2">Start by uploading your first business document.</p>
              </div>
            ) : (
              sources.map((source) => (
                <div key={source.source_id} className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-between group hover:border-indigo-300 dark:hover:border-indigo-800 transition-all shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${source.file_type === 'pdf' ? 'bg-red-50 text-red-500' : 'bg-blue-50 text-blue-500'
                      }`}>
                      <File className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                        {source.name}
                        {source.status === 'synced' && <CheckCircle2 className="w-3 h-3 text-green-500" />}
                      </h4>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded uppercase">{source.file_type}</span>
                        <span className="text-[10px] text-slate-400">{new Date(source.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePreview(source.source_id)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      title="Preview Content"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleEdit(source)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      title="Edit name"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(source.source_id)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {editingSource && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white">Edit Source</h3>
              <button
                onClick={() => { setEditingSource(null); setEditName(''); }}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Source Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-slate-800 dark:text-white"
                  placeholder="Enter source name"
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  onClick={() => { setEditingSource(null); setEditName(''); }}
                  disabled={saving}
                  className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={saving || !editName.trim()}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {(previewContent !== null || previewing) && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between mb-4 flex-shrink-0">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-500" />
                Parsed Content Preview
              </h3>
              <button
                onClick={() => setPreviewContent(null)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-4 overflow-y-auto flex-1 font-mono text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap border border-slate-100 dark:border-slate-800">
              {previewing ? (
                <div className="flex items-center justify-center h-40">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                </div>
              ) : previewContent}
            </div>

            <div className="mt-4 flex justify-end">
              <button onClick={() => setPreviewContent(null)} className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg font-bold">Close</button>
            </div>
          </div>
        </div>
      )}
      {/* Import Website Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <Globe className="w-6 h-6 text-indigo-600" />
                Import from Website
              </h3>
              <button
                onClick={() => { setShowImportModal(false); setImportUrl(''); }}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                  Enter your business URL (e.g., https://my-clinic.com).
                  We will crawl up to 15 pages to extract services, FAQs, and contact info.
                </p>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Website URL
                </label>
                <input
                  type="url"
                  value={importUrl}
                  onChange={(e) => setImportUrl(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all text-slate-800 dark:text-white"
                  placeholder="https://example.com"
                />
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  onClick={() => { setShowImportModal(false); setImportUrl(''); }}
                  disabled={importing}
                  className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-medium hover:bg-slate-200 dark:hover:bg-slate-600 transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportUrl}
                  disabled={importing || !importUrl.trim()}
                  className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {importing && <Loader2 className="w-4 h-4 animate-spin" />}
                  {importing ? 'Deep Crawling...' : 'Start Crawling'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  function handleImportUrl() {
    if (!businessId || !importUrl.trim()) return;

    let finalUrl = importUrl.trim();
    if (!finalUrl.startsWith('http://') && !finalUrl.startsWith('https://')) {
      finalUrl = 'https://' + finalUrl;
    }

    setImporting(true);
    // Use a toast or status indicator here if possible, but for now we block the modal
    apiClient.post(`/businesses/${businessId}/knowledge/import-url`, {
      url: finalUrl
    }).then(res => {
      if (res.data.success) {
        loadSources(businessId);
        setShowImportModal(false);
        setImportUrl('');
        const count = res.data.scraped_data?.pages_scraped || 0;
        alert(`Success! The AI crawled ${count} pages from your website.`);
      }
    }).catch(err => {
      console.error('Import URL error:', err);
      alert('Failed to crawl website. Ensure it is accessible and not blocking bots.');
    }).finally(() => {
      setImporting(false);
    });
  }
