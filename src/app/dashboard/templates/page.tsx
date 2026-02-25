'use client';

import { useState, useEffect } from 'react';
import { MessageSquare, Plus, Search, Filter, Edit, Trash2, Eye, Loader2, Mail, Phone, Mic, X } from 'lucide-react';
import { getTemplates, createTemplate, updateTemplate, deleteTemplate, previewTemplate, getCategories, Template, Category } from '@/lib/templateService';
import { cn } from "@/lib/utils";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterChannel, setFilterChannel] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<any>(null);

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [previewingTemplate, setPreviewingTemplate] = useState<Template | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    category: 'custom',
    channel: 'sms' as 'sms' | 'email' | 'voice',
    subject: '',
    body: '',
    is_active: true,
    timingConfig: {
      delay_value: 0,
      delay_unit: 'minutes' as 'minutes' | 'hours' | 'days'
    }
  });

  useEffect(() => {
    loadCategories();
    loadTemplates();
  }, [currentPage, searchQuery, filterCategory, filterChannel]);

  const loadCategories = async () => {
    try {
      const data = await getCategories();
      setCategories(data.categories);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadTemplates = async () => {
    try {
      setIsLoading(true);
      const response = await getTemplates({
        page: currentPage,
        limit: 12,
        category: filterCategory !== 'all' ? filterCategory : undefined,
        channel: filterChannel !== 'all' ? filterChannel : undefined,
        search: searchQuery || undefined,
        sortBy: 'created_at',
        sortOrder: 'DESC'
      });
      // Handle different response formats safely
      const templateData = response?.data || response?.templates || response || [];
      setTemplates(Array.isArray(templateData) ? templateData : []);
      setPagination(response?.pagination || null);
    } catch (error) {
      console.error('Failed to load templates:', error);
      setTemplates([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTemplate = async () => {
    try {
      setIsSubmitting(true);
      await createTemplate({
        name: formData.name,
        category: formData.category,
        channel: formData.channel,
        subject: formData.subject || undefined,
        body: formData.body,
        is_active: formData.is_active,
        timingConfig: formData.timingConfig
      });
      setShowCreateModal(false);
      resetForm();
      await loadTemplates();
    } catch (error: any) {
      console.error('Failed to create template:', error);
      alert(error.response?.data?.error || 'Failed to create template');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateTemplate = async () => {
    if (!editingTemplate) return;

    try {
      setIsSubmitting(true);
      await updateTemplate(editingTemplate.id, {
        name: formData.name,
        category: formData.category,
        channel: formData.channel,
        subject: formData.subject || undefined,
        body: formData.body,
        is_active: formData.is_active,
        timingConfig: formData.timingConfig
      });
      setShowEditModal(false);
      setEditingTemplate(null);
      resetForm();
      await loadTemplates();
    } catch (error: any) {
      console.error('Failed to update template:', error);
      alert(error.response?.data?.error || 'Failed to update template');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTemplate = async (id: number) => {
    if (!confirm('Are you sure you want to delete this template?')) return;

    try {
      await deleteTemplate(id);
      await loadTemplates();
    } catch (error: any) {
      console.error('Failed to delete template:', error);
      alert(error.response?.data?.error || 'Failed to delete template');
    }
  };

  const openEditModal = (template: Template) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      category: template.category,
      channel: template.channel,
      subject: template.subject || '',
      body: template.body,
      is_active: template.is_active,
      timingConfig: {
        delay_value: template.timing_config?.delay_value || 0,
        delay_unit: template.timing_config?.delay_unit || 'minutes'
      }
    });
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'custom',
      channel: 'sms',
      subject: '',
      body: '',
      is_active: true,
      timingConfig: {
        delay_value: 0,
        delay_unit: 'minutes'
      }
    });
  };

  const getChannelIcon = (channel: string) => {
    switch (channel) {
      case 'sms': return <Phone className="w-4 h-4" />;
      case 'email': return <Mail className="w-4 h-4" />;
      case 'voice': return <Mic className="w-4 h-4" />;
      default: return <MessageSquare className="w-4 h-4" />;
    }
  };

  const getChannelColor = (channel: string) => {
    switch (channel) {
      case 'sms': return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20';
      case 'email': return 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-500/20';
      case 'voice': return 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20';
      default: return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700';
    }
  };

  const extractedVars = formData.body.match(/\{\{(\w+)\}\}/g) || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">Templates</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">Manage message templates for SMS, Email, and Voice</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowCreateModal(true); }}
          className="flex items-center gap-3 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
        >
          <Plus className="w-4 h-4" />
          Create Template
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-4 shadow-sm border border-slate-200/50 dark:border-slate-800">
        <div className="grid md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search templates..."
              className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="w-full pl-14 pr-10 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
            <select
              value={filterChannel}
              onChange={(e) => setFilterChannel(e.target.value)}
              className="w-full pl-14 pr-10 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white cursor-pointer"
            >
              <option value="all">All Channels</option>
              <option value="sms">SMS</option>
              <option value="email">Email</option>
              <option value="voice">Voice</option>
            </select>
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {isLoading ? (
        <div className="text-center py-24">
          <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
          <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mt-4">Loading templates...</p>
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-24 border-2 border-dashed border-slate-200 dark:border-slate-800/50 rounded-[2.5rem]">
          <MessageSquare className="w-16 h-16 text-slate-200 dark:text-slate-800 mx-auto mb-6" />
          <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">No templates found</p>
          <p className="text-xs font-bold text-slate-300 dark:text-slate-700 italic mt-2">Create your first template to get started</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((template) => (
            <div key={template.id} className="bg-slate-950 rounded-[2rem] p-6 shadow-xl border border-slate-800/50 hover:border-slate-700/50 transition-all group">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-black text-white tracking-tight">{template.name}</h3>
                    {template.version && (
                      <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400 text-[10px] font-bold">
                        v{template.version}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border flex items-center gap-2",
                      template.channel === 'sms' && "bg-blue-500/10 text-blue-400 border-blue-500/20",
                      template.channel === 'email' && "bg-purple-500/10 text-purple-400 border-purple-500/20",
                      template.channel === 'voice' && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    )}>
                      {getChannelIcon(template.channel)}
                      {template.channel}
                    </span>
                    <span className={cn(
                      "px-2 py-1 rounded text-[9px] font-bold uppercase",
                      template.is_active
                        ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                        : "bg-slate-800 text-slate-500 border border-slate-700"
                    )}>
                      {template.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="min-h-[60px] mb-4">
                <p className="text-sm text-slate-400 line-clamp-3 font-medium italic leading-relaxed">
                  {template.body}
                </p>
              </div>

              {template.variables.length > 0 && (
                <div className="mb-6">
                  <div className="flex flex-wrap gap-1">
                    {template.variables.slice(0, 3).map((v, i) => (
                      <span key={i} className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-slate-500 rounded text-[9px] font-bold">
                        {`{{${v}}}`}
                      </span>
                    ))}
                    {template.variables.length > 3 && (
                      <span className="px-2 py-0.5 text-slate-600 text-[9px] font-bold">
                        +{template.variables.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 mt-auto">
                <button
                  onClick={() => openEditModal(template)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-900 text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-800 hover:bg-slate-800 hover:text-white hover:border-slate-700 transition-all"
                >
                  <Edit className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteTemplate(template.id)}
                  className="w-[42px] flex items-center justify-center py-3 bg-red-500/10 text-red-500 rounded-xl border border-red-500/20 hover:bg-red-500/20 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            Previous
          </button>
          <div className="px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] border border-blue-500/30 dark:border-blue-500/20 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400">
            Page {currentPage} of {pagination.totalPages}
          </div>
          <button
            onClick={() => setCurrentPage(p => Math.min(pagination.totalPages, p + 1))}
            disabled={currentPage >= pagination.totalPages}
            className="px-6 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm"
          >
            Next
          </button>
        </div>
      )}

      {/* Create/Edit Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-2xl w-full shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in duration-200 relative">
            <button
              onClick={() => { showCreateModal ? setShowCreateModal(false) : setShowEditModal(false); resetForm(); }}
              className="absolute top-4 right-4 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-2xl font-black text-slate-950 dark:text-white uppercase tracking-tight mb-6 pr-12">
              {showEditModal ? 'Edit Template' : 'Create Template'}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                  Template Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="My Template"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  >
                    {categories.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Channel *
                  </label>
                  <select
                    value={formData.channel}
                    onChange={(e) => setFormData({ ...formData, channel: e.target.value as any })}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  >
                    <option value="sms">SMS</option>
                    <option value="email">Email</option>
                    <option value="voice">Voice</option>
                  </select>
                </div>
              </div>

              {formData.channel === 'email' && (
                <div>
                  <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="Email subject line"
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                  Message Body * {formData.channel === 'sms' && `(${formData.body.length}/1600)`}
                </label>
                <textarea
                  value={formData.body}
                  onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                  placeholder="Hi {{patient_name}}, this is {{business_name}}..."
                  rows={6}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white resize-none font-mono text-sm"
                />
                {extractedVars.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <span className="text-[9px] font-bold text-slate-500">Variables found:</span>
                    {extractedVars.map((v, i) => (
                      <span key={i} className="px-2 py-0.5 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded text-[9px] font-bold">
                        {v}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Timing Configuration */}
              <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Loader2 className="w-4 h-4 text-blue-500" />
                  </div>
                  <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest">Timing Configuration</h4>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                      Delay Value
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.timingConfig.delay_value}
                      onChange={(e) => setFormData({
                        ...formData,
                        timingConfig: { ...formData.timingConfig, delay_value: parseInt(e.target.value) || 0 }
                      })}
                      className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                      Delay Unit
                    </label>
                    <select
                      value={formData.timingConfig.delay_unit}
                      onChange={(e) => setFormData({
                        ...formData,
                        timingConfig: { ...formData.timingConfig, delay_unit: e.target.value as any }
                      })}
                      className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                    >
                      <option value="minutes">Minutes</option>
                      <option value="hours">Hours</option>
                      <option value="days">Days</option>
                    </select>
                  </div>
                </div>
                <p className="mt-3 text-[10px] text-slate-400 font-medium italic">
                  * This delay will override sequence step timing when this template is used.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                  className="scale-50 text-blue-600 rounded border-slate-300 dark:border-slate-700 focus:ring-blue-500"
                />
                <label htmlFor="is_active" className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  Active (available for use)
                </label>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => { showCreateModal ? setShowCreateModal(false) : setShowEditModal(false); resetForm(); }}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={showEditModal ? handleUpdateTemplate : handleCreateTemplate}
                disabled={isSubmitting || !formData.name || !formData.body}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Saving...' : (showEditModal ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
