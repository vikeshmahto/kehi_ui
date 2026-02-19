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

interface AuditLogRecord {
  log_id: string;
  consent_id: string | null;
  patient_id: string | null;
  action: string;
  performed_by: string | null;
  ip_address: string;
  user_agent: string;
  details: any;
  created_at: string;
  consent_type: string | null;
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
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'records' | 'templates' | 'audit'>('records');
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [templateData, setTemplateData] = useState({ name: '', consent_type: 'sms', content: '', is_required: false });
  const [showAuditDetail, setShowAuditDetail] = useState<AuditLogRecord | null>(null);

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
      const [consentsRes, templatesRes, statsRes, auditRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/consents`),
        apiClient.get(`/businesses/${bizId}/consent-templates`),
        apiClient.get(`/businesses/${bizId}/consent-stats`),
        apiClient.get(`/businesses/${bizId}/consent-audit`)
      ]);
      if (consentsRes.data.success) setConsents(consentsRes.data.data);
      if (templatesRes.data.success) setTemplates(templatesRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
      if (auditRes.data.success) setAuditLogs(auditRes.data.data);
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
    <div className="p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Shield className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 text-emerald-600" />
            Consent Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">TCPA & HIPAA compliant consent workflows</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
        {CONSENT_TYPES.map((type) => {
          const stat = stats.find(s => s.consent_type === type.value);
          return (
            <div key={type.value} className="bg-white dark:bg-slate-800 p-2 sm:p-3 md:p-4 rounded-lg sm:rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-start gap-1.5 sm:gap-2 mb-1.5 sm:mb-2">
                <span className="text-base sm:text-lg flex-shrink-0 leading-none mt-0.5">{type.icon}</span>
                <span className="text-[10px] sm:text-xs md:text-sm font-medium text-slate-600 dark:text-slate-400 break-words leading-tight">{type.label}</span>
              </div>
              <div className="flex items-baseline gap-1 sm:gap-2">
                <span className="text-lg sm:text-xl md:text-2xl font-bold text-slate-800 dark:text-white">{stat?.granted || 0}</span>
                <span className="text-[9px] sm:text-[10px] md:text-xs text-slate-500">granted</span>
              </div>
              {(stat?.revoked || 0) > 0 && (
                <span className="text-xs text-red-500 block mt-1">{stat?.revoked} revoked</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="flex flex-row gap-2 border-b border-slate-200 dark:border-slate-700 overflow-x-auto pb-1 no-scrollbar">
        <button
          onClick={() => setActiveTab('records')}
          className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'records' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-slate-500'}`}
        >
          Consent Records
        </button>
        <button
          onClick={() => setActiveTab('templates')}
          className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'templates' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-slate-500'}`}
        >
          Templates
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${activeTab === 'audit' ? 'text-emerald-600 border-b-2 border-emerald-600' : 'text-slate-500'}`}
        >
          Compliance Audit Log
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
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px]">
                <thead className="bg-slate-50 dark:bg-slate-700/50">
                  <tr>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase">Type</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase">Status</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase hidden sm:table-cell">Method</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase">Date</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {consents.map((consent) => (
                    <tr key={consent.consent_id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3">
                        <span className="text-xs sm:text-sm font-medium text-slate-800 dark:text-white">
                          {CONSENT_TYPES.find(t => t.value === consent.consent_type)?.label || consent.consent_type}
                        </span>
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3">
                        <span className="flex items-center gap-1">
                          {getStatusIcon(consent.status)}
                          <span className={`text-[10px] sm:text-xs md:text-sm ${consent.status === 'granted' ? 'text-green-600' : consent.status === 'revoked' ? 'text-red-600' : 'text-yellow-600'}`}>
                            {consent.status}
                          </span>
                        </span>
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-[10px] sm:text-xs md:text-sm text-slate-600 dark:text-slate-400 hidden sm:table-cell">
                        {consent.capture_method}
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-[10px] sm:text-xs md:text-sm text-slate-500">
                        {consent.captured_at ? new Date(consent.captured_at).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3">
                        {consent.status === 'granted' && (
                          <button
                            onClick={() => handleRevoke(consent.consent_id)}
                            className="text-red-500 hover:text-red-600 text-[10px] sm:text-xs md:text-sm"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
              <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-lg mx-4 relative max-h-[90vh] overflow-y-auto">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

      {/* Audit Log Tab */}
      {activeTab === 'audit' && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          {auditLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Shield className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>No audit logs available.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-slate-50 dark:bg-slate-700/50">
                  <tr>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase">Action</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase">Type</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase hidden md:table-cell">Details</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase hidden lg:table-cell">IP Address</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase">Timestamp</th>
                    <th className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-left text-[9px] sm:text-[10px] md:text-xs font-medium text-slate-500 uppercase text-center">Info</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {auditLogs.map((log) => (
                    <tr key={log.log_id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3">
                        <span className={`px-1.5 sm:px-2 py-0.5 rounded-full text-[8px] sm:text-[9px] md:text-[10px] uppercase font-bold ${log.action === 'granted' ? 'bg-green-100 text-green-700' :
                          log.action === 'revoked' ? 'bg-red-100 text-red-700' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-[10px] sm:text-xs md:text-sm font-medium text-slate-600 dark:text-slate-400">
                        {log.consent_type ? log.consent_type.toUpperCase() : '-'}
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-[10px] sm:text-xs md:text-sm text-slate-500 truncate max-w-[200px] hidden md:table-cell">
                        {typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-[10px] sm:text-xs md:text-sm text-slate-500 hidden lg:table-cell">
                        {log.ip_address}
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-[10px] sm:text-xs md:text-sm text-slate-500">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-2 sm:px-3 md:px-4 py-2 sm:py-3 text-center">
                        <button
                          onClick={() => setShowAuditDetail(log)}
                          className="p-1 sm:p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors inline-flex items-center justify-center"
                          title="View Compliance Evidence"
                        >
                          <Eye className="w-3 h-3 sm:w-4 sm:h-4 text-slate-400" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Audit Detail Modal */}
      {showAuditDetail && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto mx-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <Shield className="w-6 h-6 text-emerald-600" />
                Compliance Evidence Record
              </h2>
              <button
                onClick={() => setShowAuditDetail(null)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                <XCircle className="w-6 h-6 text-slate-400" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-black block mb-1">Audit Trace ID</span>
                  <span className="text-sm font-mono text-slate-700 dark:text-slate-300 break-all">{showAuditDetail.log_id}</span>
                </div>
                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-black block mb-1">Authenticated Timestamp</span>
                  <span className="text-sm text-slate-700 dark:text-slate-300">{new Date(showAuditDetail.created_at).toUTCString()}</span>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-xl border border-slate-100 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-black block mb-3">Forensic Digital Signature</span>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm border-b border-slate-200/50 dark:border-slate-700/50 pb-2">
                    <span className="text-slate-500">IP Address</span>
                    <span className="font-mono text-slate-800 dark:text-white">{showAuditDetail.ip_address}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block mb-1">Raw Request Context (User Agent)</span>
                    <p className="text-xs text-slate-600 dark:text-slate-400 bg-white/50 dark:bg-black/20 p-2 rounded italic">
                      {showAuditDetail.user_agent}
                    </p>
                  </div>
                  <div className="mt-4">
                    <span className="text-xs text-slate-500 block mb-2">Consent Parameters (JSON)</span>
                    <pre className="text-xs bg-slate-950 p-3 rounded-lg overflow-x-auto text-emerald-500 font-mono shadow-inner border border-white/5">
                      {JSON.stringify(showAuditDetail.details, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setShowAuditDetail(null)}
                  className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-600/20 active:scale-95"
                >
                  Verify & Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
