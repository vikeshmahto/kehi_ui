'use client';

import { useState, useEffect } from 'react';
import {
  Send, MessageSquare, Phone, Clock, Plus, Trash2,
  Settings, Save, Loader2, List, Play, Pause,
  CheckCircle, ArrowRight, UserPlus, FileText, X
} from 'lucide-react';
import { apiClient } from '@/lib/api';

interface SequenceStep {
  step_id: string;
  type: 'sms' | 'call' | 'email' | 'wait';
  step_order: number;
  wait_time_value: number;
  wait_time_unit: string;
  content: string;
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
}

export default function FollowUpPage() {
  const [loading, setLoading] = useState(true);
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'builder'>('list');
  const [selectedSequence, setSelectedSequence] = useState<Sequence | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [newSequence, setNewSequence] = useState({ name: '', description: '' });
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
  }, []);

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
        setShowModal(false);
        setNewSequence({ name: '', description: '' });
        loadSequences(businessId);
        handleSelectSequence(res.data.data.sequence_id);
      }
    } catch (err) {
      console.error('Create error:', err);
    } finally {
      setSaving(false);
    }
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

  const handleAddStep = async (type: 'sms' | 'call' | 'email' | 'wait') => {
    if (!selectedSequence) return;
    const nextOrder = (selectedSequence.steps?.length || 0) + 1;
    const newStep = {
      type,
      step_order: nextOrder,
      wait_time_value: type === 'wait' ? 1 : 0,
      wait_time_unit: 'days',
      content: type === 'sms' ? 'Hi {{name}}, just following up!' : type === 'email' ? 'Hi {{name}}, just wanted to check in.' : '',
      vapi_assistant_id: type === 'call' ? '' : undefined
    };

    try {
      setSaving(true);
      await apiClient.post(`/sequences/${selectedSequence.sequence_id}/steps`, newStep);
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
            onClick={() => setShowModal(true)}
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
                onClick={() => setShowModal(true)}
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
                className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-2 rounded-lg ${seq.is_active ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-500'}`}>
                    {seq.is_active ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
                  </div>
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{seq.step_count} Steps</span>
                </div>
                <h3 className="text-lg font-bold text-slate-800 dark:text-white group-hover:text-indigo-600 transition-colors">{seq.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">{seq.description}</p>
                <div className="mt-6 flex items-center justify-between border-t border-slate-50 dark:border-slate-700/50 pt-4">
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-600 dark:text-slate-400">{seq.active_enrollments} active</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" />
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
                  onClick={() => handleAddStep('sms')}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 text-slate-700 dark:text-slate-300 rounded-xl transition-all border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800"
                >
                  <MessageSquare className="w-5 h-5 text-indigo-500" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">Send SMS</p>
                    <p className="text-xs text-slate-400">Automated text message</p>
                  </div>
                </button>
                <button
                  onClick={() => handleAddStep('call')}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-green-50 dark:hover:bg-green-900/20 text-slate-700 dark:text-slate-300 rounded-xl transition-all border border-transparent hover:border-green-200 dark:hover:border-green-800"
                >
                  <Phone className="w-5 h-5 text-green-500" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">Automated Call</p>
                    <p className="text-xs text-slate-400">Trigger Vapi AI call</p>
                  </div>
                </button>
                <button
                  onClick={() => handleAddStep('email')}
                  className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/50 hover:bg-amber-50 dark:hover:bg-amber-900/20 text-slate-700 dark:text-slate-300 rounded-xl transition-all border border-transparent hover:border-amber-200 dark:hover:border-amber-800"
                >
                  <Send className="w-5 h-5 text-amber-500" />
                  <div className="text-left">
                    <p className="font-semibold text-sm">Send Email</p>
                    <p className="text-xs text-slate-400">Personalized email follow-up</p>
                  </div>
                </button>
                <button
                  onClick={() => handleAddStep('wait')}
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
                            <p className="font-bold text-slate-800 dark:text-white capitalize">{step.type}</p>
                            {step.type === 'wait' ? (
                              <p className="text-sm text-slate-500">Wait {step.wait_time_value} {step.wait_time_unit}</p>
                            ) : (
                              <p className="text-sm text-slate-500 line-clamp-1">{step.content || step.vapi_assistant_id}</p>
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

      {/* New Sequence Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl p-8 w-full max-w-md shadow-2xl transform transition-all animate-in fade-in zoom-in duration-200 relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-8 right-8 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3 mb-6 pr-12">
              <div className="p-3 bg-indigo-100 rounded-2xl text-indigo-600">
                <Send className="w-6 h-6" />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">New Cadence</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-400 mb-2">Sequence Name</label>
                <input
                  type="text"
                  value={newSequence.name}
                  onChange={(e) => setNewSequence({ ...newSequence, name: e.target.value })}
                  className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="e.g., Post-Inquiry Nurture"
                />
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
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setShowModal(false)}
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
    </div>
  );
}
