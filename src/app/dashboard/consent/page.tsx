'use client';

import { useState, useEffect } from 'react';
import { Shield, Plus, Trash2, Loader2, CheckCircle, XCircle, Clock, FileCheck, AlertTriangle, Eye, X } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface ConsentRecord {
  consent_id: string;
  patient_id: string;
  consent_type: string;
  status: string;
  capture_method: string;
  captured_at: string;
  revoked_at: string | null;
}

interface ConsentTemplate {
  template_id: string;
  name: string;
  consent_type: string;
  content: string;
  is_required: boolean;
  version: string;
}

interface ConsentStats {
  consent_type: string;
  total: number;
  granted: number;
  revoked: number;
  pending: number;
}

const CONSENT_TYPES = [
  { value: 'sms', label: 'SMS Communications', icon: '📱' },
  { value: 'call', label: 'Phone Calls', icon: '📞' },
  { value: 'email', label: 'Email Communications', icon: '📧' },
  { value: 'marketing', label: 'Marketing', icon: '📣' },
  { value: 'hipaa', label: 'HIPAA Authorization', icon: '🏥' },
  { value: 'telehealth', label: 'Telehealth', icon: '💻' },
];

export default function ConsentPage() {
  const [loading, setLoading] = useState(true);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [templates, setTemplates] = useState<ConsentTemplate[]>([]);
  const [stats, setStats] = useState<ConsentStats[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'records' | 'templates' | 'audit'>('records');
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [templateData, setTemplateData] = useState({ name: '', consent_type: 'sms', content: '', is_required: false });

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
      const [consentsRes, templatesRes, statsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/consents`),
        apiClient.get(`/businesses/${bizId}/consent-templates`),
        apiClient.get(`/businesses/${bizId}/consent-stats`)
      ]);
      if (consentsRes.data.success) setConsents(consentsRes.data.data);
      if (templatesRes.data.success) setTemplates(templatesRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleCreateTemplate = async () => {
    if (!businessId || !templateData.name || !templateData.content) return;
    try {
      await apiClient.post(`/businesses/${businessId}/consent-templates`, templateData);
      loadData(businessId);
      setShowTemplateForm(false);
      setTemplateData({ name: '', consent_type: 'sms', content: '', is_required: false });
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleRevoke = async (consentId: string) => {
    if (!confirm('Revoke this consent?')) return;
    try {
      await apiClient.patch(`/consents/${consentId}/revoke`, { reason: 'User revoked via dashboard' });
      loadData(businessId!);
    } catch (err) {
      console.error('Revoke error:', err);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'granted': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'revoked': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'pending': return <Clock className="w-4 h-4 text-yellow-500" />;
      default: return null;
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Shield className="w-7 h-7 text-emerald-600" />
            Consent Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400">TCPA & HIPAA compliant consent workflows</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {CONSENT_TYPES.map((type) => {
          const stat = stats.find(s => s.consent_type === type.value);
          return (
            <div key={type.value} className="bg-white dark:bg-slate-800 p-3 sm:p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-start gap-2 mb-2">
                <span className="text-lg flex-shrink-0 leading-none mt-0.5">{type.icon}</span>
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400 break-words leading-tight">{type.label}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-800 dark:text-white">{stat?.granted || 0}</span>
                <span className="text-xs text-slate-500">granted</span>
              </div>
              {(stat?.revoked || 0) > 0 && (
                <span className="text-xs text-red-500 block mt-1">{stat?.revoked} revoked</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('records')}
          className={`px-4 py-2 font-medium transition-colors ${activeTab === 'records' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-slate-500'}`}
        >
          Consent Records
        </button>
        <button
          onClick={() => setActiveTab('templates')}
          className={`px-4 py-2 font-medium transition-colors ${activeTab === 'templates' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-slate-500'}`}
        >
          Templates
        </button>
      </div>

      {/* Records Tab */}
      {activeTab === 'records' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          {consents.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <FileCheck className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>No consent records yet.</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-700/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Method</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {consents.map((consent) => (
                  <tr key={consent.consent_id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-800 dark:text-white">
                        {CONSENT_TYPES.find(t => t.value === consent.consent_type)?.label || consent.consent_type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1">
                        {getStatusIcon(consent.status)}
                        <span className={`text-sm ${consent.status === 'granted' ? 'text-green-600' : consent.status === 'revoked' ? 'text-red-600' : 'text-yellow-600'}`}>
                          {consent.status}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                      {consent.capture_method}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-500">
                      {consent.captured_at ? new Date(consent.captured_at).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3">
                      {consent.status === 'granted' && (
                        <button
                          onClick={() => handleRevoke(consent.consent_id)}
                          className="text-red-500 hover:text-red-600 text-sm"
                        >
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Templates Tab */}
      {activeTab === 'templates' && (
        <div>
          <div className="flex justify-end mb-4 sm:mb-6">
            <button
              onClick={() => setShowTemplateForm(true)}
              className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
            >
              <Plus className="w-4 h-4" />
              New Template
            </button>
          </div>

          {/* Template Form Modal */}
          {showTemplateForm && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-lg mx-4 relative">
                <button
                  onClick={() => setShowTemplateForm(false)}
                  className="absolute top-4 right-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 rounded-lg p-1 flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
                <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">New Consent Template</h2>
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Template Name"
                    value={templateData.name}
                    onChange={(e) => setTemplateData({ ...templateData, name: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                  <select
                    value={templateData.consent_type}
                    onChange={(e) => setTemplateData({ ...templateData, consent_type: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  >
                    {CONSENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
                    ))}
                  </select>
                  <textarea
                    placeholder="Consent text content..."
                    rows={5}
                    value={templateData.content}
                    onChange={(e) => setTemplateData({ ...templateData, content: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                  />
                  {/* <label className="flex items-center gap-2 flex-wrap">
                    <input
                      type="checkbox"
                      checked={templateData.is_required}
                      onChange={(e) => setTemplateData({ ...templateData, is_required: e.target.checked })}
                      className="w-2 h-2 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">Required consent</span>
                  </label> */}
                  <label className="flex items-center gap-2 flex-wrap">
                    <input
                      type="checkbox"
                      checked={templateData.is_required}
                      onChange={(e) =>
                        setTemplateData({ ...templateData, is_required: e.target.checked })
                      }
                      className="scale-50 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      Required consent
                    </span>
                  </label>

                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button onClick={() => setShowTemplateForm(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400">
                    Cancel
                  </button>
                  <button onClick={handleCreateTemplate} className="px-4 py-2 bg-emerald-600 text-white rounded-lg">
                    Create Template
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.length === 0 ? (
              <div className="md:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
                <FileCheck className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                <p>No consent templates yet. Create one to standardize consent collection.</p>
              </div>
            ) : (
              templates.map((template) => (
                <div key={template.template_id} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-medium text-slate-800 dark:text-white">{template.name}</h3>
                      <span className="text-xs text-slate-500">v{template.version}</span>
                    </div>
                    <span className="px-2 py-1 text-xs bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 rounded">
                      {template.consent_type}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 line-clamp-3">{template.content}</p>
                  {template.is_required && (
                    <div className="mt-3 flex items-center gap-1 text-xs text-orange-600">
                      <AlertTriangle className="w-3 h-3" />
                      Required
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
