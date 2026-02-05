'use client';

import { useState, useEffect } from 'react';
import { AlertTriangle, Plus, Trash2, Edit2, Loader2, Zap, Bell, Phone, Mail, MessageSquare, ChevronDown, CheckCircle, Clock, X } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface EscalationRule {
  rule_id: string;
  name: string;
  description: string;
  trigger_type: string;
  trigger_condition: any;
  action_type: string;
  action_config: any;
  priority: number;
  cooldown_minutes: number;
  is_active: boolean;
  triggers_7d: number;
}

interface EscalationEvent {
  event_id: string;
  rule_name: string;
  trigger_type: string;
  action_type: string;
  created_at: string;
  resolved_at: string | null;
}

const TRIGGER_TYPES = [
  { value: 'keyword', label: 'Keyword Match', icon: '🔤' },
  { value: 'sentiment', label: 'Negative Sentiment', icon: '😠' },
  { value: 'duration', label: 'Long Call Duration', icon: '⏱️' },
  { value: 'no_response', label: 'No Response', icon: '🔇' },
  { value: 'safety', label: 'Safety Keywords', icon: '⚠️' },
];

const ACTION_TYPES = [
  { value: 'transfer', label: 'Transfer Call', icon: Phone },
  { value: 'notify', label: 'Notify Staff', icon: Bell },
  { value: 'email', label: 'Send Email', icon: Mail },
  { value: 'sms', label: 'Send SMS', icon: MessageSquare },
];

export default function EscalationsPage() {
  const [loading, setLoading] = useState(true);
  const [rules, setRules] = useState<EscalationRule[]>([]);
  const [events, setEvents] = useState<EscalationEvent[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<any>({
    name: '',
    description: '',
    trigger_type: 'keyword',
    trigger_condition: { keywords: [] },
    action_type: 'notify',
    action_config: {},
    priority: 1,
    cooldown_minutes: 30
  });
  const [keywordInput, setKeywordInput] = useState('');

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
      const [rulesRes, eventsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/escalation-rules`),
        apiClient.get(`/businesses/${bizId}/escalation-events`)
      ]);
      if (rulesRes.data.success) setRules(rulesRes.data.data);
      if (eventsRes.data.success) setEvents(eventsRes.data.data.slice(0, 10));
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleCreate = async () => {
    if (!businessId || !formData.name) return;
    try {
      const res = await apiClient.post(`/businesses/${businessId}/escalation-rules`, formData);
      if (res.data.success) {
        loadData(businessId);
        setShowForm(false);
        resetForm();
      }
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleDelete = async (ruleId: string) => {
    if (!confirm('Delete this rule?')) return;
    try {
      await apiClient.delete(`/escalation-rules/${ruleId}`);
      loadData(businessId!);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      trigger_type: 'keyword',
      trigger_condition: { keywords: [] },
      action_type: 'notify',
      action_config: {},
      priority: 1,
      cooldown_minutes: 30
    });
    setKeywordInput('');
  };

  const addKeyword = () => {
    if (!keywordInput.trim()) return;
    setFormData({
      ...formData,
      trigger_condition: {
        ...formData.trigger_condition,
        keywords: [...(formData.trigger_condition.keywords || []), keywordInput.trim().toLowerCase()]
      }
    });
    setKeywordInput('');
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
            <AlertTriangle className="w-7 h-7 text-orange-500" />
            Escalation Rules
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Automate call escalations and alerts</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
        >
          <Plus className="w-4 h-4" />
          New Rule
        </button>
      </div>

      {/* Create Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-lg mx-4 relative">
            <button
              onClick={() => { setShowForm(false); resetForm(); }}
              className="absolute top-4 right-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 rounded-lg p-1 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">Create Escalation Rule</h2>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Rule Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />

              {/* Trigger Type */}
              <div>                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Trigger When
              </label>
                <select
                  value={formData.trigger_type}
                  onChange={(e) => setFormData({ ...formData, trigger_type: e.target.value, trigger_condition: {} })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                >
                  {TRIGGER_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
                  ))}
                </select>
              </div>

              {/* Trigger Condition */}
              {formData.trigger_type === 'keyword' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Keywords
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Add keyword..."
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
                      className="flex-1 px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                    />
                    <button onClick={addKeyword} className="px-4 py-2 bg-slate-200 dark:bg-slate-600 rounded-lg">
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {(formData.trigger_condition.keywords || []).map((kw: string, i: number) => (
                      <span key={i} className="px-2 py-1 bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 rounded-full text-sm">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {formData.trigger_type === 'sentiment' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Sentiment Threshold (below this triggers escalation)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="-1"
                    max="0"
                    value={formData.trigger_condition.threshold || -0.5}
                    onChange={(e) => setFormData({
                      ...formData,
                      trigger_condition: { threshold: parseFloat(e.target.value) }
                    })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                </div>
              )}

              {formData.trigger_type === 'duration' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Max Call Duration (seconds)
                  </label>
                  <input
                    type="number"
                    value={formData.trigger_condition.max_seconds || 300}
                    onChange={(e) => setFormData({
                      ...formData,
                      trigger_condition: { max_seconds: parseInt(e.target.value) }
                    })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                </div>
              )}

              {/* Action Type */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Then
                </label>
                <select
                  value={formData.action_type}
                  onChange={(e) => setFormData({ ...formData, action_type: e.target.value, action_config: {} })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                >
                  {ACTION_TYPES.map((a) => (
                    <option key={a.value} value={a.value}>{a.label}</option>
                  ))}
                </select>
              </div>

              {/* Action Config */}
              {formData.action_type === 'transfer' && (
                <input
                  type="text"
                  placeholder="Transfer to (phone number)"
                  value={formData.action_config.transfer_to || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    action_config: { transfer_to: e.target.value }
                  })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
              )}

              {formData.action_type === 'sms' && (
                <input
                  type="text"
                  placeholder="SMS to (phone number)"
                  value={formData.action_config.sms_to || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    action_config: { sms_to: e.target.value }
                  })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
              )}

              {formData.action_type === 'email' && (
                <input
                  type="email"
                  placeholder="Email to"
                  value={formData.action_config.email_to || ''}
                  onChange={(e) => setFormData({
                    ...formData,
                    action_config: { email_to: e.target.value }
                  })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
              )}

              {/* Priority & Cooldown */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Priority</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 dark:text-slate-400 mb-1">Cooldown (min)</label>
                  <input
                    type="number"
                    value={formData.cooldown_minutes}
                    onChange={(e) => setFormData({ ...formData, cooldown_minutes: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => { setShowForm(false); resetForm(); }} className="px-4 py-2 text-slate-600 dark:text-slate-400">
                Cancel
              </button>
              <button onClick={handleCreate} className="px-4 py-2 bg-orange-500 text-white rounded-lg">
                Create Rule
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rules Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {rules.length === 0 ? (
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
            <Zap className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p>No escalation rules yet. Create one to automate call handling.</p>
          </div>
        ) : (
          rules.map((rule) => (
            <div key={rule.rule_id} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-medium text-slate-800 dark:text-white">{rule.name}</h3>
                  <p className="text-sm text-slate-500">{rule.description || 'No description'}</p>
                </div>
                <div className="flex gap-2">
                  <span className={`inline-flex items-center justify-center px-2 py-1 text-xs rounded-full ${rule.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
                    }`}>
                    {rule.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <button
                    onClick={() => handleDelete(rule.rule_id)}
                    className="p-1 text-red-500 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{TRIGGER_TYPES.find(t => t.value === rule.trigger_type)?.label || rule.trigger_type}</span>
                </div>
                <span className="text-slate-300">→</span>
                <div className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                  <Zap className="w-4 h-4" />
                  <span>{ACTION_TYPES.find(a => a.value === rule.action_type)?.label || rule.action_type}</span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
                <span>Priority: {rule.priority}</span>
                <span>{rule.triggers_7d || 0} triggers this week</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Recent Events */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Recent Escalation Events
        </h2>

        {events.length > 0 ? (
          <div className="space-y-2">
            {events.map((event) => (
              <div key={event.event_id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                <div>
                  <p className="font-medium text-slate-800 dark:text-white">{event.rule_name || 'Unknown Rule'}</p>
                  <p className="text-xs text-slate-500">
                    {event.trigger_type} → {event.action_type}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {event.resolved_at ? (
                    <span className="flex items-center gap-1 text-green-600 text-xs">
                      <CheckCircle className="w-4 h-4" />
                      Resolved
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-1 text-orange-500 text-xs mr-2">
                        <Clock className="w-4 h-4" />
                        Pending
                      </span>
                      <button
                        onClick={async () => {
                          const notes = prompt('Enter resolution notes:');
                          if (notes === null) return;
                          try {
                            await apiClient.patch(`/escalation-events/${event.event_id}/resolve`, { notes });
                            loadData(businessId!);
                          } catch (err) {
                            console.error('Resolve error:', err);
                          }
                        }}
                        className="px-3 py-1 bg-green-500 text-white text-xs rounded hover:bg-green-600 transition-colors"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                  <span className="text-xs text-slate-500">
                    {new Date(event.created_at).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 text-sm">No escalation events yet.</p>
        )}
      </div>
    </div>
  );
}
