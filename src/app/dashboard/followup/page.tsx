'use client';

import { useState, useEffect } from 'react';
import {
  Send, MessageSquare, Phone, Clock, Plus, Trash2,
  Settings, Save, Loader2, List, Play, Pause,
  CheckCircle, ArrowRight, UserPlus, FileText, X,
  Edit, MoreVertical, AlertTriangle, Search, ChevronDown, Check
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { getTemplates, Template } from '@/lib/templateService';

interface SequenceStep {
  step_id: string;
  type: 'sms' | 'call' | 'email' | 'wait';
  step_order: number;
  wait_time_value: number;
  wait_time_unit: string;
  content: string;
  metadata?: any;
  vapi_assistant_id?: string;
}

interface Sequence {
  sequence_id: string;
  name: string;
  description: string;
  is_active: boolean;
  step_count: string;
  active_enrollments: string;
  steps?: SequenceStep[];
  trigger_conditions?: string[];
}

export default function FollowUpPage() {
  const [loading, setLoading] = useState(true);
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'builder'>('list');
  const [selectedSequence, setSelectedSequence] = useState<Sequence | null>(null);

  // Modals State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);

  const [isCreateTriggerOpen, setIsCreateTriggerOpen] = useState(false);
  const [isEditTriggerOpen, setIsEditTriggerOpen] = useState(false);

  // Add Step Modal State
  const [showAddStepModal, setShowAddStepModal] = useState(false);
  const [stepType, setStepType] = useState<'sms' | 'call' | 'email' | 'wait'>('sms');
  const [availableTemplates, setAvailableTemplates] = useState<Template[]>([]);
  const [stepConfig, setStepConfig] = useState({ template_id: '', wait_time_value: 1, wait_time_unit: 'days' });

  // Form Data
  const [newSequence, setNewSequence] = useState({ name: '', description: '', trigger_conditions: [] as string[] });
  const [editData, setEditData] = useState({ sequence_id: '', name: '', description: '', is_active: true, trigger_conditions: [] as string[] });
  const [enrollData, setEnrollData] = useState({ sequence_id: '', lead_id: '', lead_phone: '' });

  // Search State
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadSequences(bizId);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
    setLoading(false);
    setLoading(false);
  }, []);

  // Search Effect
  useEffect(() => {
    const searchLeads = async () => {
      if (!searchTerm || searchTerm.length < 3 || !businessId) {
        setSearchResults([]);
        return;
      }

      try {
        setIsSearching(true);
        const res = await apiClient.get(`/businesses/${businessId}/leads/all?search=${searchTerm}&limit=5`);
        if (res.data.leads) {
          setSearchResults(res.data.leads);
        }
      } catch (err) {
        console.error('Search leads error:', err);
      } finally {
        setIsSearching(false);
      }
    };

    const debounceTimer = setTimeout(searchLeads, 500);
    return () => clearTimeout(debounceTimer);
  }, [searchTerm, businessId]);

  const loadSequences = async (bizId: string) => {
    try {
      const res = await apiClient.get(`/businesses/${bizId}/sequences`);
      if (res.data.success) setSequences(res.data.data);
    } catch (err) {
      console.error('Load sequences error:', err);
    }
  };

  const handleCreateSequence = async () => {
    if (!newSequence.name || !businessId) return;
    try {
      setSaving(true);
      const res = await apiClient.post(`/businesses/${businessId}/sequences`, newSequence);
      if (res.data.success) {
        setShowCreateModal(false);
        setNewSequence({ name: '', description: '', trigger_conditions: [] });
        loadSequences(businessId);
        handleSelectSequence(res.data.data.sequence_id);
      }
    } catch (err) {
      console.error('Create error:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSequence = async () => {
    if (!editData.name || !editData.sequence_id) return;
    try {
      setSaving(true);
      const res = await apiClient.patch(`/sequences/${editData.sequence_id}`, {
        name: editData.name,
        description: editData.description,
        is_active: editData.is_active,
        trigger_conditions: editData.trigger_conditions
      });
      if (res.data.success) {
        setShowEditModal(false);
        loadSequences(businessId!);
        // If currently viewing this sequence, update it too
        if (selectedSequence && selectedSequence.sequence_id === editData.sequence_id) {
          setSelectedSequence({ ...selectedSequence, ...res.data.data });
        }
      }
    } catch (err) {
      console.error('Update error:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSequence = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this sequence? This cannot be undone.')) return;

    try {
      const res = await apiClient.delete(`/sequences/${id}`);
      if (res.data.success) {
        if (activeTab === 'builder' && selectedSequence?.sequence_id === id) {
          setActiveTab('list');
          setSelectedSequence(null);
        }
        loadSequences(businessId!);
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleEnrollLead = async () => {
    if (!enrollData.lead_id || !enrollData.sequence_id) return;
    try {
      setSaving(true);
      const res = await apiClient.post(`/sequences/${enrollData.sequence_id}/enroll`, {
        lead_id: enrollData.lead_id
      });
      if (res.data.success) {
        setShowEnrollModal(false);
        setEnrollData({ sequence_id: '', lead_id: '', lead_phone: '' });
        alert('Lead enrolled successfully!');
        loadSequences(businessId!); // Refresh counts
      }
    } catch (err) {
      console.error('Enroll error:', err);
      alert('Failed to enroll lead. Check ID.');
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (e: React.MouseEvent, seq: Sequence) => {
    e.stopPropagation();
    setEditData({
      sequence_id: seq.sequence_id,
      name: seq.name,
      description: seq.description || '',
      is_active: seq.is_active,
      trigger_conditions: seq.trigger_conditions || []
    });
    setShowEditModal(true);
  };

  const openEnrollModal = (e: React.MouseEvent, seq: Sequence) => {
    e.stopPropagation();
    setEnrollData({ sequence_id: seq.sequence_id, lead_id: '', lead_phone: '' });
    setShowEnrollModal(true);
  };

  const handleSelectSequence = async (id: string) => {
    try {
      setLoading(true);
      const res = await apiClient.get(`/sequences/${id}`);
      if (res.data.success) {
        setSelectedSequence(res.data.data);
        setActiveTab('builder');
      }
    } catch (err) {
      console.error('Get sequence error:', err);
    } finally {
      setLoading(false);
    }
  };

  const openAddStepConfig = async (type: 'sms' | 'call' | 'email' | 'wait') => {
    if (!selectedSequence) return;
    setStepType(type);
    setStepConfig({ template_id: '', wait_time_value: 1, wait_time_unit: 'days' });
    setShowAddStepModal(true);

    if (type !== 'wait') {
      try {
        const res = await getTemplates({ channel: type, limit: 100 });
        const templateData = res?.data || res?.templates || res || [];
        setAvailableTemplates(Array.isArray(templateData) ? templateData : []);
        if (Array.isArray(templateData) && templateData.length > 0) {
          setStepConfig(prev => ({ ...prev, template_id: templateData[0].id.toString() }));
        }
      } catch (err) {
        console.error('Failed to load templates:', err);
      }
    }
  };

  const saveStepConfig = async () => {
    if (!selectedSequence) return;
    const nextOrder = (selectedSequence.steps?.length || 0) + 1;

    let content = '';
    let templateName = '';
    if (stepType !== 'wait') {
      const selectedTpl = availableTemplates.find(t => t.id.toString() === stepConfig.template_id);
      if (selectedTpl) {
        content = selectedTpl.body;
        templateName = selectedTpl.name;
      } else {
        content = stepType === 'sms' ? 'Hi {{name}}, just following up!' : stepType === 'email' ? 'Hi {{name}}, just wanted to check in.' : 'Automated call script...';
      }
    }

    const newStep = {
      type: stepType,
      step_order: nextOrder,
      wait_time_value: stepType === 'wait' ? Number(stepConfig.wait_time_value) : 0,
      wait_time_unit: stepType === 'wait' ? stepConfig.wait_time_unit : 'days',
      content: content,
      template_name: templateName || undefined,
      vapi_assistant_id: stepType === 'call' ? undefined : undefined
    };

    try {
      setSaving(true);
      await apiClient.post(`/sequences/${selectedSequence.sequence_id}/steps`, newStep);
      setShowAddStepModal(false);
      handleSelectSequence(selectedSequence.sequence_id);
    } catch (err) {
      console.error('Add step error:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStep = async (stepId: string) => {
    if (!selectedSequence) return;
    try {
      setSaving(true);
      await apiClient.delete(`/sequence-steps/${stepId}`);
      handleSelectSequence(selectedSequence.sequence_id);
    } catch (err) {
      console.error('Delete step error:', err);
    } finally {
      setSaving(false);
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
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Send className="w-7 h-7 text-indigo-600" />
            Follow-Up Cadence
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Automate multi-touch follow-up sequences via SMS, Call, and Email</p>
        </div>
        {activeTab === 'list' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Sequence
          </button>
        )}
        {activeTab === 'builder' && (
          <button
            onClick={() => setActiveTab('list')}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Back to List
          </button>
        )}
      </div>

      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sequences.length === 0 ? (
            <div className="col-span-full bg-slate-50 dark:bg-slate-800/50 p-12 rounded-2xl text-center border-2 border-dashed border-slate-200 dark:border-slate-700">
              <Send className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300">No sequences yet</h3>
              <p className="text-slate-400 mt-2">Create your first automated follow-up cadence.</p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-6 px-6 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition-colors font-medium"
              >
                Create Sequence
              </button>
            </div>
          ) : (
            sequences.map((seq) => (
              <div
                key={seq.sequence_id}
                onClick={() => handleSelectSequence(seq.sequence_id)}
                className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all cursor-pointer group relative"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-2 rounded-lg ${seq.is_active ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-500'}`}>
                    {seq.is_active ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => openEditModal(e, seq)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors"
                      title="Edit Sequence"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteSequence(e, seq.sequence_id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      title="Delete Sequence"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white group-hover:text-indigo-600 transition-colors">{seq.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">{seq.description}</p>

                <div className="mt-6 flex items-center justify-between border-t border-slate-50 dark:border-slate-700/50 pt-4">
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{seq.step_count} Steps</span>
                    <div className="flex items-center gap-2">
                      <UserPlus className="w-4 h-4 text-slate-400" />
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{seq.active_enrollments} active</span>
                    </div>
                  </div>

                  <button
                    onClick={(e) => openEnrollModal(e, seq)}
                    className="p-2 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50 transition-colors"
                  >
                    Enroll Lead
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : selectedSequence && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Builder Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
              <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Add Step</h2>
              <div className="grid grid-cols-1 gap-3">
                <button
                  onClick={() => openAddStepConfig('sms')}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-slate-700 dark:text-slate-300 rounded-xl transition-all border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800"
                >
                  <MessageSquare className="w-5 h-5 text-indigo-500" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">Send SMS</p>
                    <p className="text-xs text-slate-400">Automated text message</p>
                  </div>
                </button>
                <button
                  onClick={() => openAddStepConfig('call')}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-green-50 dark:hover:bg-green-900/20 text-slate-700 dark:text-slate-300 rounded-xl transition-all border border-transparent hover:border-green-200 dark:hover:border-green-800"
                >
                  <Phone className="w-5 h-5 text-green-500" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">Automated Call</p>
                    <p className="text-xs text-slate-400">Trigger Vapi AI call</p>
                  </div>
                </button>
                <button
                  onClick={() => openAddStepConfig('email')}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-amber-50 dark:hover:bg-amber-900/20 text-slate-700 dark:text-slate-300 rounded-xl transition-all border border-transparent hover:border-amber-200 dark:hover:border-amber-800"
                >
                  <Send className="w-5 h-5 text-amber-500" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">Send Email</p>
                    <p className="text-xs text-slate-400">Personalized email follow-up</p>
                  </div>
                </button>
                <button
                  onClick={() => openAddStepConfig('wait')}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
                >
                  <Clock className="w-5 h-5 text-slate-500" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">Wait Period</p>
                    <p className="text-xs text-slate-400">Pause between actions</p>
                  </div>
                </button>
              </div>
            </div>

            <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-indigo-200 dark:shadow-none">
              <h3 className="font-bold flex items-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5" />
                Pro-Tip
              </h3>
              <p className="text-sm text-indigo-100 leading-relaxed">
                Start with a Wait step if you want to delay the first action after enrollment. Use {"{{name}}"} in your messages to personalize them.
              </p>
            </div>
          </div>

          {/* Sequence Visualizer */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
              <h2 className="font-bold text-slate-800 dark:text-white uppercase tracking-widest text-xs">Sequence Flow</h2>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Enrollment Start</span>
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              </div>
            </div>

            <div className="relative pl-8 space-y-6 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700">
              {selectedSequence.steps?.length === 0 ? (
                <div className="bg-slate-50 dark:bg-slate-800/50 p-8 rounded-xl text-center border border-dashed border-slate-200 dark:border-slate-700">
                  <p className="text-slate-400 text-sm">Add your first step to start building the cadence.</p>
                </div>
              ) : (
                selectedSequence.steps?.map((step, idx) => (
                  <div key={step.step_id} className="relative group">
                    <div className="absolute -left-11 top-4 w-6 h-6 rounded-full bg-white dark:bg-slate-800 border-2 border-indigo-500 flex items-center justify-center text-[10px] font-bold text-indigo-600 z-10 shadow-sm">
                      {idx + 1}
                    </div>

                    <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-800 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${step.type === 'sms' ? 'bg-indigo-100 text-indigo-600' :
                            step.type === 'call' ? 'bg-green-100 text-green-600' :
                              step.type === 'email' ? 'bg-amber-100 text-amber-600' :
                                'bg-slate-100 text-slate-600'
                            }`}>
                            {step.type === 'sms' && <MessageSquare className="w-5 h-5" />}
                            {step.type === 'call' && <Phone className="w-5 h-5" />}
                            {step.type === 'email' && <Send className="w-5 h-5" />}
                            {step.type === 'wait' && <Clock className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 dark:text-white">
                              <span className="capitalize">{step.type}</span>
                              {step.metadata?.template_name ? ` - ${step.metadata.template_name}` : ''}
                            </p>
                            {step.type === 'wait' ? (
                              <p className="text-sm text-slate-500">Wait {step.wait_time_value} {step.wait_time_unit}</p>
                            ) : (
                              <p className="text-sm text-slate-500 line-clamp-1">
                                {step.content || step.vapi_assistant_id}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteStep(step.step_id)}
                          className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}

              <div className="relative group">
                <div className="absolute -left-11 top-4 w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 flex items-center justify-center text-[10px] font-bold text-slate-400 z-10">
                  <CheckCircle className="w-3 h-3" />
                </div>
                <div className="bg-slate-100 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-200 dark:border-slate-800 text-center">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">End of Sequence</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CREATE Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-6 right-6 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-6 pr-12 shrink-0">
              <div className="p-3 bg-indigo-100 rounded-2xl text-indigo-600">
                <Send className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">New Cadence</h2>
            </div>

            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Sequence Name</label>
                <input
                  type="text"
                  value={newSequence.name}
                  onChange={(e) => setNewSequence({ ...newSequence, name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="e.g., Post-Inquiry Nurture"
                />
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-500 flex items-start gap-1">
                  <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                  <span>If making this for <strong>Missed Appointments</strong>, you MUST include the word <strong>"Missed"</strong> in the name so the system can auto-trigger it.</span>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Description (Optional)</label>
                <textarea
                  value={newSequence.description}
                  onChange={(e) => setNewSequence({ ...newSequence, description: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none h-24"
                  placeholder="Briefly describe the goal of this cadence..."
                />
              </div>

              {/* [NEW] Add Auto-Trigger Checkboxes to CREATE Modal */}
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <label className="block text-sm font-bold text-slate-800 dark:text-white mb-3">Auto-Trigger Conditions</label>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">Select when leads should be automatically enrolled into this sequence based on their call result.</p>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsCreateTriggerOpen(!isCreateTriggerOpen)}
                    className="w-full px-4 py-3 flex items-center justify-between border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-white hover:border-indigo-300 dark:hover:border-indigo-600 focus:outline-none transition-all"
                  >
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {newSequence.trigger_conditions.length > 0
                        ? `${newSequence.trigger_conditions.length} Trigger${newSequence.trigger_conditions.length > 1 ? 's' : ''} Selected`
                        : 'Select Trigger Conditions...'}
                    </span>
                    <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${isCreateTriggerOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isCreateTriggerOpen && (
                    <div className="absolute top-full mt-2 left-0 right-0 z-50 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 flex flex-col space-y-1">
                      {['no_answer', 'busy', 'voicemail', 'failed'].map((status) => (
                        <div
                          key={status}
                          onClick={() => {
                            const current = newSequence.trigger_conditions;
                            const isSelected = current.includes(status);
                            if (!isSelected) {
                              setNewSequence({ ...newSequence, trigger_conditions: [...current, status] });
                            } else {
                              setNewSequence({ ...newSequence, trigger_conditions: current.filter(s => s !== status) });
                            }
                          }}
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors group"
                        >
                          <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${newSequence.trigger_conditions.includes(status) ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover:border-indigo-400'}`}>
                            {newSequence.trigger_conditions.includes(status) && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 capitalize">
                            {status.replace('_', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Spacer so dropdown doesn't clip */}
              {isCreateTriggerOpen && <div className="h-48"></div>}
            </div>

            <div className="flex gap-3 mt-8 pt-4 border-t border-slate-100 dark:border-slate-700/50 shrink-0">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSequence}
                disabled={saving || !newSequence.name}
                className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 dark:shadow-none disabled:opacity-50 transition-all"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Create Sequence'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setShowEditModal(false)}
              className="absolute top-6 right-6 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-6 pr-12 shrink-0">
              <div className="p-3 bg-blue-100 rounded-2xl text-blue-600">
                <Settings className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Edit Cadence</h2>
            </div>

            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Sequence Name</label>
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                />
                <p className="mt-2 text-xs text-amber-600 dark:text-amber-500 flex items-start gap-1">
                  <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                  <span>If making this for <strong>Missed Appointments</strong>, you MUST include the word <strong>"Missed"</strong> in the name so the system can auto-trigger it.</span>
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Description</label>
                <textarea
                  value={editData.description}
                  onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all resize-none h-24"
                />
              </div>

              {/* [NEW] Add Auto-Trigger Checkboxes to EDIT Modal */}
              <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <label className="block text-sm font-bold text-slate-800 dark:text-white mb-3">Auto-Trigger Conditions</label>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">Select when leads should be automatically enrolled into this sequence based on their call result.</p>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsEditTriggerOpen(!isEditTriggerOpen)}
                    className="w-full px-4 py-3 flex items-center justify-between border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-white hover:border-blue-300 dark:hover:border-blue-600 focus:outline-none transition-all"
                  >
                    <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {editData.trigger_conditions.length > 0
                        ? `${editData.trigger_conditions.length} Trigger${editData.trigger_conditions.length > 1 ? 's' : ''} Selected`
                        : 'Select Trigger Conditions...'}
                    </span>
                    <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${isEditTriggerOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isEditTriggerOpen && (
                    <div className="absolute top-full mt-2 left-0 right-0 z-50 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 flex flex-col space-y-1">
                      {['no_answer', 'busy', 'voicemail', 'failed'].map((status) => (
                        <div
                          key={status}
                          onClick={() => {
                            const current = editData.trigger_conditions;
                            const isSelected = current.includes(status);
                            if (!isSelected) {
                              setEditData({ ...editData, trigger_conditions: [...current, status] });
                            } else {
                              setEditData({ ...editData, trigger_conditions: current.filter(s => s !== status) });
                            }
                          }}
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer transition-colors group"
                        >
                          <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${editData.trigger_conditions.includes(status) ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover:border-blue-400'}`}>
                            {editData.trigger_conditions.includes(status) && <Check className="w-3.5 h-3.5" />}
                          </div>
                          <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 capitalize">
                            {status.replace('_', ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                <div
                  onClick={() => setEditData({ ...editData, is_active: !editData.is_active })}
                  className={`w-12 h-6 rounded-full transition-colors cursor-pointer relative ${editData.is_active ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-600'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform shadow-sm ${editData.is_active ? 'left-7' : 'left-1'}`} />
                </div>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {editData.is_active ? 'Active & Running' : 'Paused'}
                </span>
              </div>

              {/* Spacer so dropdown doesn't clip */}
              {isEditTriggerOpen && <div className="h-48"></div>}
            </div>

            <div className="flex gap-3 mt-8 pt-4 border-t border-slate-100 dark:border-slate-700/50 shrink-0">
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateSequence}
                disabled={saving || !editData.name}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 dark:shadow-none disabled:opacity-50 transition-all"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENROLL Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 w-full max-w-md shadow-2xl transform transition-all relative">
            <button
              onClick={() => {
                setShowEnrollModal(false);
                setEnrollData({ sequence_id: '', lead_id: '', lead_phone: '' });
                setSearchTerm('');
                setSearchResults([]);
              }}
              className="absolute top-8 right-8 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-6 pr-12">
              <div className="p-3 bg-purple-100 rounded-2xl text-purple-600">
                <UserPlus className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Enroll Lead</h2>
            </div>

            <div className="space-y-4">
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 text-sm rounded-xl flex gap-2">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <p>Manually enrolling a lead starts the sequence immediately.</p>
              </div>

              {enrollData.lead_id ? (
                <div className="p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-xl flex justify-between items-center group">
                  <div>
                    <p className="text-xs text-purple-600 dark:text-purple-300 font-bold uppercase tracking-wider mb-1">Selected Lead</p>
                    <p className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      {enrollData.lead_phone || 'Lead Selected'}
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    </p>
                  </div>
                  <button
                    onClick={() => setEnrollData({ ...enrollData, lead_id: '', lead_phone: '' })}
                    className="p-2 bg-white dark:bg-slate-800 text-slate-400 hover:text-red-500 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Search Lead</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-purple-500 outline-none transition-all"
                      placeholder="Search by phone number..."
                    />
                    <div className="absolute left-3 top-3.5 text-slate-400">
                      {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                    </div>
                  </div>

                  {/* Search Results Dropdown */}
                  {searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl max-h-60 overflow-y-auto z-20">
                      {searchResults.map((lead: any) => (
                        <button
                          key={lead.lead_id}
                          onClick={() => {
                            setEnrollData({ ...enrollData, lead_id: lead.lead_id, lead_phone: lead.phone_number });
                            setSearchTerm('');
                            setSearchResults([]);
                          }}
                          className="w-full text-left p-3 hover:bg-slate-50 dark:hover:bg-slate-700/50 border-b last:border-0 border-slate-100 dark:border-slate-700/50 transition-colors group"
                        >
                          <div className="flex justify-between items-center">
                            <p className="font-bold text-slate-700 dark:text-slate-200 group-hover:text-purple-600 transition-colors">
                              {lead.phone_number}
                            </p>
                            <span className={`text-xs px-2 py-1 rounded-full ${lead.lead_score === 'green' ? 'bg-green-100 text-green-700' :
                              lead.lead_score === 'red' ? 'bg-red-100 text-red-700' :
                                'bg-slate-100 text-slate-600'
                              }`}>
                              {lead.lead_status || lead.status}
                            </span>
                          </div>
                          {lead.campaign_name && <p className="text-xs text-slate-400 mt-1">Campaign: {lead.campaign_name}</p>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => {
                  setShowEnrollModal(false);
                  setEnrollData({ sequence_id: '', lead_id: '', lead_phone: '' });
                  setSearchTerm('');
                  setSearchResults([]);
                }}
                className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleEnrollLead}
                disabled={saving || !enrollData.lead_id}
                className="flex-1 px-4 py-3 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 shadow-lg shadow-purple-200 dark:shadow-none disabled:opacity-50 transition-all"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Enroll Lead'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD STEP CONFIG Modal */}
      {showAddStepModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 w-full max-w-md shadow-2xl transform transition-all relative">
            <button
              onClick={() => setShowAddStepModal(false)}
              className="absolute top-8 right-8 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-6 pr-12">
              <div className={`p-3 rounded-2xl ${stepType === 'sms' ? 'bg-indigo-100 text-indigo-600' :
                  stepType === 'call' ? 'bg-green-100 text-green-600' :
                    stepType === 'email' ? 'bg-amber-100 text-amber-600' :
                      'bg-slate-100 text-slate-600'
                }`}>
                {stepType === 'sms' && <MessageSquare className="w-6 h-6" />}
                {stepType === 'call' && <Phone className="w-6 h-6" />}
                {stepType === 'email' && <Send className="w-6 h-6" />}
                {stepType === 'wait' && <Clock className="w-6 h-6" />}
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white capitalize">Add {stepType} Step</h2>
            </div>

            <div className="space-y-5">
              {stepType === 'wait' ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Wait Time</label>
                    <input
                      type="number"
                      min="1"
                      value={stepConfig.wait_time_value}
                      onChange={(e) => setStepConfig({ ...stepConfig, wait_time_value: Number(e.target.value) })}
                      className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Unit</label>
                    <select
                      value={stepConfig.wait_time_unit}
                      onChange={(e) => setStepConfig({ ...stepConfig, wait_time_unit: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer"
                    >
                      <option value="minutes">Minutes</option>
                      <option value="hours">Hours</option>
                      <option value="days">Days</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Select Template</label>
                  {availableTemplates.length === 0 ? (
                    <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-200 text-sm">
                      <p className="flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> No templates found for this channel.</p>
                      <p className="mt-1 opacity-80 text-xs">Please create a {stepType} template in the Templates section first, or a default message will be used.</p>
                    </div>
                  ) : (
                    <select
                      value={stepConfig.template_id}
                      onChange={(e) => setStepConfig({ ...stepConfig, template_id: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all cursor-pointer"
                    >
                      <option value="" disabled>Select a {stepType} template...</option>
                      {availableTemplates.map(tpl => (
                        <option key={tpl.id} value={tpl.id}>{tpl.name} {tpl.subject ? `(${tpl.subject})` : ''}</option>
                      ))}
                    </select>
                  )}
                  {stepConfig.template_id && (
                    <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-900 rounded-xl font-mono text-xs text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                      Preview:<br />
                      {availableTemplates.find(t => t.id.toString() === stepConfig.template_id)?.body}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setShowAddStepModal(false)}
                className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={saveStepConfig}
                disabled={saving || (stepType !== 'wait' && !stepConfig.template_id && availableTemplates.length > 0)}
                className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 dark:shadow-none disabled:opacity-50 transition-all"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : 'Save Step'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
