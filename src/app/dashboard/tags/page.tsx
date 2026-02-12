'use client';

import { useState, useEffect } from 'react';
import { Tag, Plus, Trash2, Loader2, Users, Filter, Search, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import Link from 'next/link';

interface TagItem {
  tag_id: string;
  name: string;
  color: string;
  description: string;
  patient_count: number;
}

interface Segment {
  segment_id: string;
  name: string;
  description: string;
  filters: Record<string, unknown>;
  patient_count: number;
  is_dynamic: boolean;
}

const TAG_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6',
  '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b'
];

export default function TagsPage() {
  const [loading, setLoading] = useState(true);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'tags' | 'segments'>('tags');
  const [showTagForm, setShowTagForm] = useState(false);
  const [showSegmentForm, setShowSegmentForm] = useState(false);
  const [tagData, setTagData] = useState({ name: '', color: '#6366f1', description: '' });
  const [segmentData, setSegmentData] = useState({
    name: '',
    description: '',
    filters: {
      tags: [] as string[],
      has_appointment: undefined as boolean | undefined,
      last_visit_days: undefined as number | undefined,
      no_visit_days: undefined as number | undefined
    }
  });

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadData(bizId);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
    setLoading(false);
  }, []);

  const loadData = async (bizId: string) => {
    try {
      const [tagsRes, segmentsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/tags`),
        apiClient.get(`/businesses/${bizId}/segments`)
      ]);
      if (tagsRes.data.success) setTags(tagsRes.data.data);
      if (segmentsRes.data.success) setSegments(segmentsRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleCreateTag = async () => {
    if (!businessId || !tagData.name) return;
    try {
      await apiClient.post(`/businesses/${businessId}/tags`, tagData);
      loadData(businessId);
      setShowTagForm(false);
      setTagData({ name: '', color: '#6366f1', description: '' });
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleDeleteTag = async (tagId: string) => {
    if (!confirm('Delete this tag?')) return;
    try {
      await apiClient.delete(`/tags/${tagId}`);
      loadData(businessId!);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleCreateSegment = async () => {
    if (!businessId || !segmentData.name) return;
    try {
      await apiClient.post(`/businesses/${businessId}/segments`, segmentData);
      loadData(businessId);
      setShowSegmentForm(false);
      setSegmentData({
        name: '',
        description: '',
        filters: {
          tags: [],
          has_appointment: undefined,
          last_visit_days: undefined,
          no_visit_days: undefined
        }
      });
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleDeleteSegment = async (segmentId: string) => {
    if (!confirm('Delete this segment?')) return;
    try {
      await apiClient.delete(`/segments/${segmentId}`);
      loadData(businessId!);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const toggleTagInSegment = (tagId: string) => {
    const currentTags = segmentData.filters.tags || [];
    const newTags = currentTags.includes(tagId)
      ? currentTags.filter(t => t !== tagId)
      : [...currentTags, tagId];
    setSegmentData({ ...segmentData, filters: { ...segmentData.filters, tags: newTags } });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Tag className="w-7 h-7 text-indigo-600" />
            Tags & Segments
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Organize and segment your patients</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('tags')}
          className={`px-4 py-2 font-medium transition-colors ${activeTab === 'tags' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500'}`}
        >
          Tags ({tags.length})
        </button>
        <button
          onClick={() => setActiveTab('segments')}
          className={`px-4 py-2 font-medium transition-colors ${activeTab === 'segments' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500'}`}
        >
          Segments ({segments.length})
        </button>
      </div>

      {/* Tags Tab */}
      {activeTab === 'tags' && (
        <div>
          <div className="flex justify-end mb-4 sm:mb-6">
            <button
              onClick={() => setShowTagForm(true)}
              className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              New Tag
            </button>
          </div>

          {/* Tag Form Modal */}
          {showTagForm && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in duration-200 relative">
                <button
                  onClick={() => setShowTagForm(false)}
                  className="absolute top-6 right-6 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-3 mb-4 pr-12">
                  <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
                    <Tag className="w-6 h-6 text-indigo-600" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white">Create New Tag</h2>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Tag Name</label>
                    <input
                      type="text"
                      placeholder="e.g. High Priority"
                      value={tagData.name}
                      onChange={(e) => setTagData({ ...tagData, name: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl dark:bg-slate-900 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">Brand Color</label>
                    <div className="flex gap-2.5 flex-wrap">
                      {TAG_COLORS.map((color) => (
                        <button
                          key={color}
                          onClick={() => setTagData({ ...tagData, color })}
                          className={`w-9 h-9 rounded-full transition-all transform hover:scale-110 ${tagData.color === color ? 'ring-4 ring-offset-2 ring-indigo-500 dark:ring-offset-slate-800' : 'hover:opacity-80'}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 block">Description (Optional)</label>
                    <textarea
                      placeholder="Add a context for this tag..."
                      rows={3}
                      value={tagData.description}
                      onChange={(e) => setTagData({ ...tagData, description: e.target.value })}
                      className="w-full px-4 py-2 border rounded-xl dark:bg-slate-900 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-6">
                  <button
                    onClick={() => setShowTagForm(false)}
                    className="px-5 py-2.5 text-slate-600 dark:text-slate-400 font-medium rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateTag}
                    className="px-8 py-2.5 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-200 dark:shadow-none hover:shadow-indigo-300 dark:hover:bg-indigo-700 transition-all active:scale-95"
                  >
                    Create
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tags Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {tags.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-slate-800 p-8 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
                <Tag className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p>No tags yet. Create one to categorize patients.</p>
              </div>
            ) : (
              tags.map((tag) => (
                <div key={tag.tag_id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                  <div className="flex items-start justify-between mb-2 gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <div className="w-4 h-4 rounded-full flex-shrink-0" style={{ backgroundColor: tag.color }} />
                      <h3 className="font-medium text-slate-800 dark:text-white break-words">{tag.name}</h3>
                    </div>
                    <button onClick={() => handleDeleteTag(tag.tag_id)} className="p-1 text-red-500 hover:bg-red-50 rounded flex-shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  {tag.description && <p className="text-sm text-slate-500 mb-2">{tag.description}</p>}
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <Users className="w-3 h-3" />
                    {tag.patient_count} patients
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Segments Tab */}
      {activeTab === 'segments' && (
        <div>
          <div className="flex justify-end mb-4 sm:mb-6">
            <button
              onClick={() => setShowSegmentForm(true)}
              className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4" />
              New Segment
            </button>
          </div>

          {/* Segment Form Modal */}
          {showSegmentForm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md mx-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-white">Create Segment</h2>
                  <button onClick={() => setShowSegmentForm(false)} className="p-1 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Segment name"
                    value={segmentData.name}
                    onChange={(e) => setSegmentData({ ...segmentData, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                  <textarea
                    placeholder="Description"
                    value={segmentData.description}
                    onChange={(e) => setSegmentData({ ...segmentData, description: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                  <div>
                    <label className="text-sm text-slate-600 dark:text-slate-400 mb-2 block">Filter by Tags</label>
                    <div className="flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <button
                          key={tag.tag_id}
                          onClick={() => toggleTagInSegment(tag.tag_id)}
                          className={`px-3 py-1 rounded-full text-sm flex items-center gap-1 ${segmentData.filters.tags?.includes(tag.tag_id)
                            ? 'text-white'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          style={segmentData.filters.tags?.includes(tag.tag_id) ? { backgroundColor: tag.color } : {}}
                        >
                          {tag.name}
                          {segmentData.filters.tags?.includes(tag.tag_id) && <X className="w-3 h-3" />}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm text-slate-600 dark:text-slate-400 mb-2 block">Appointment Status</label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSegmentData({ ...segmentData, filters: { ...segmentData.filters, has_appointment: true } })}
                        className={`px-3 py-1.5 rounded-lg text-sm flex-1 border transition-all ${segmentData.filters.has_appointment === true ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/20' : 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}
                      >
                        Has Appt
                      </button>
                      <button
                        onClick={() => setSegmentData({ ...segmentData, filters: { ...segmentData.filters, has_appointment: false } })}
                        className={`px-3 py-1.5 rounded-lg text-sm flex-1 border transition-all ${segmentData.filters.has_appointment === false ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/20' : 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}
                      >
                        No Appt
                      </button>
                      <button
                        onClick={() => setSegmentData({ ...segmentData, filters: { ...segmentData.filters, has_appointment: undefined } })}
                        className={`px-3 py-1.5 rounded-lg text-sm flex-1 border transition-all ${segmentData.filters.has_appointment === undefined ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-900/20' : 'bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}
                      >
                        Any
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm text-slate-600 dark:text-slate-400 mb-2 block">Last Visit (Within Days)</label>
                      <input
                        type="number"
                        placeholder="e.g. 30"
                        value={segmentData.filters.last_visit_days || ''}
                        onChange={(e) => setSegmentData({ ...segmentData, filters: { ...segmentData.filters, last_visit_days: e.target.value ? parseInt(e.target.value) : undefined } })}
                        className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                      />
                    </div>
                    <div>
                      <label className="text-sm text-slate-600 dark:text-slate-400 mb-2 block">No Visit (Over Days)</label>
                      <input
                        type="number"
                        placeholder="e.g. 90"
                        value={segmentData.filters.no_visit_days || ''}
                        onChange={(e) => setSegmentData({ ...segmentData, filters: { ...segmentData.filters, no_visit_days: e.target.value ? parseInt(e.target.value) : undefined } })}
                        className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={() => setShowSegmentForm(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400 font-medium">
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateSegment}
                    className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white rounded-lg font-medium shadow-md hover:shadow-lg transition-all active:scale-95"
                  >
                    Create Segment
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Segments Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {segments.length === 0 ? (
              <div className="col-span-full bg-white dark:bg-slate-800 p-8 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
                <Filter className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p>No segments yet. Create one to filter patients by criteria.</p>
              </div>
            ) : (
              segments.map((segment) => (
                <div key={segment.segment_id} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                  <div className="flex items-start justify-between mb-2 gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-slate-800 dark:text-white break-words">{segment.name}</h3>
                      {segment.description && <p className="text-sm text-slate-500 break-words">{segment.description}</p>}
                    </div>
                    <button onClick={() => handleDeleteSegment(segment.segment_id)} className="p-1 text-red-500 hover:bg-red-50 rounded flex-shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between mt-3">
                    <Link
                      href={`/dashboard/leads?segment_id=${segment.segment_id}`}
                      className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 font-medium hover:underline transition-colors"
                    >
                      <Users className="w-4 h-4" />
                      {segment.patient_count} patients
                    </Link>
                    <span className={`px-2 py-0.5 text-xs rounded ${segment.is_dynamic ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' : 'bg-slate-100 text-slate-600'}`}>
                      {segment.is_dynamic ? 'Dynamic' : 'Static'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
