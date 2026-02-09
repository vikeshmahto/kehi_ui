'use client';

import { useState, useEffect } from 'react';
import { Shield, ShieldCheck, ShieldAlert, Lock, Eye, Clock, FileText, Loader2, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface HipaaSettings {
  hipaa_enabled: boolean;
  encrypt_at_rest: boolean;
  encrypt_in_transit: boolean;
  require_mfa: boolean;
  session_timeout_minutes: number;
  pii_redaction_enabled: boolean;
  audit_logging_enabled: boolean;
  baa_signed: boolean;
}

interface ComplianceSummary {
  hipaa_enabled: boolean;
  baa_signed: boolean;
  pii_redaction: boolean;
  mfa_required: boolean;
  retention_policies_count: number;
  phi_access_24h: number;
  total_audit_logs_7d: number;
  compliance_score: number;
}

interface AuditLog {
  log_id: string;
  action: string;
  resource_type: string;
  phi_accessed: boolean;
  created_at: string;
  user_role: string;
}

export default function HipaaPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<HipaaSettings | null>(null);
  const [compliance, setCompliance] = useState<ComplianceSummary | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);

  useEffect(() => {
    // Get businessId from business_info (same as other dashboard pages)
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadData(bizId);
        } else {
          setLoading(false);
        }
      } catch (e) {
        console.error('Error parsing business_info:', e);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const loadData = async (bizId: string, background = false) => {
    if (!background) setLoading(true);
    try {
      const promises: Promise<any>[] = [
        apiClient.get(`/businesses/${bizId}/hipaa/compliance`),
        apiClient.get(`/businesses/${bizId}/hipaa/audit-logs`)
      ];

      // Only fetch settings if NOT a background refresh (to avoid overwriting optimistic updates with stale/cached data)
      if (!background) {
        promises.unshift(apiClient.get(`/businesses/${bizId}/hipaa/settings`));
      }

      const results = await Promise.all(promises);

      let settingsRes, complianceRes, logsRes;

      if (!background) {
        [settingsRes, complianceRes, logsRes] = results;
      } else {
        [complianceRes, logsRes] = results;
      }

      if (!background && settingsRes.data.success) setSettings(settingsRes.data.data);
      if (complianceRes.data.success) setCompliance(complianceRes.data.data);
      if (logsRes.data.success) setAuditLogs(logsRes.data.data.slice(0, 10));
    } catch (err) {
      console.error('HIPAA load error:', err);
    } finally {
      if (!background) setLoading(false);
    }
  };

  const updateSetting = async (key: keyof HipaaSettings, value: boolean | number) => {
    if (!businessId || !settings) return;
    setSaving(true);
    try {
      // Optimistic updatestart
      const newSettings = { ...settings, [key]: value };
      setSettings(newSettings);

      await apiClient.patch(`/businesses/${businessId}/hipaa/settings`, { [key]: value });

      // Refresh compliance score in background, passing true
      loadData(businessId, true);
    } catch (err) {
      console.error('Update setting error:', err);
      // Revert on error
      setSettings(settings); // Revert to old valid state
      alert('Failed to update setting');
    } finally {
      setSaving(false);
    }
  };

  const SettingToggle = ({ label, description, settingKey, value }: {
    label: string; description: string; settingKey: keyof HipaaSettings; value: boolean
  }) => (
    <div className="flex items-center justify-between py-4 border-b border-slate-200 dark:border-slate-700">
      <div>
        <p className="font-medium text-slate-800 dark:text-white">{label}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      <button
        onClick={() => updateSetting(settingKey, !value)}
        disabled={saving}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent
          transition-colors duration-200 ease-in-out focus:outline-none
          ${value ? 'bg-green-500' : 'bg-slate-300 dark:bg-slate-600'}`}
      >
        <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out
          ${value ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!businessId) {
    return (
      <div className="p-6 text-center text-slate-500">
        <p>No business selected.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <Shield className="w-7 h-7 text-green-600" />
            HIPAA Compliance
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Manage security, privacy, and compliance settings</p>
        </div>
        <button
          onClick={() => loadData(businessId!)}
          className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {/* Compliance Score */}
      <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 rounded-xl text-white">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-green-100 text-sm">Compliance Score</p>
            <p className="text-4xl font-bold">{compliance?.compliance_score || 0}%</p>
          </div>
          <div className="text-right">
            <div className={`flex items-center gap-2 ${compliance?.baa_signed ? 'text-green-200' : 'text-yellow-200'}`}>
              {compliance?.baa_signed ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
              <span>BAA {compliance?.baa_signed ? 'Signed' : 'Not Signed'}</span>
            </div>
            <p className="text-green-100 text-sm mt-1">{compliance?.phi_access_24h || 0} PHI accesses (24h)</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <ShieldCheck className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">HIPAA Mode</p>
              <p className="text-lg font-bold text-slate-800 dark:text-white">
                {settings?.hipaa_enabled ? 'Enabled' : 'Disabled'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <Lock className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Encryption</p>
              <p className="text-lg font-bold text-slate-800 dark:text-white">
                {settings?.encrypt_at_rest && settings?.encrypt_in_transit ? 'Full' : 'Partial'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
              <Eye className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">PII Redaction</p>
              <p className="text-lg font-bold text-slate-800 dark:text-white">
                {settings?.pii_redaction_enabled ? 'Active' : 'Off'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Session Timeout</p>
              <p className="text-lg font-bold text-slate-800 dark:text-white">
                {settings?.session_timeout_minutes || 30} min
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Settings Panel */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <ShieldAlert className="w-5 h-5" />
          Security Settings
        </h2>

        {settings && (
          <div>
            <SettingToggle
              label="HIPAA Mode"
              description="Enable full HIPAA compliance features"
              settingKey="hipaa_enabled"
              value={settings.hipaa_enabled}
            />
            <SettingToggle
              label="PII Redaction"
              description="Automatically redact personal information from transcripts"
              settingKey="pii_redaction_enabled"
              value={settings.pii_redaction_enabled}
            />
            <SettingToggle
              label="Audit Logging"
              description="Track all PHI access and modifications"
              settingKey="audit_logging_enabled"
              value={settings.audit_logging_enabled}
            />
            <SettingToggle
              label="Require MFA"
              description="Enforce multi-factor authentication for all users"
              settingKey="require_mfa"
              value={settings.require_mfa}
            />
            <SettingToggle
              label="Encryption at Rest"
              description="Encrypt stored data using AES-256"
              settingKey="encrypt_at_rest"
              value={settings.encrypt_at_rest}
            />
            <SettingToggle
              label="BAA Signed"
              description="Business Associate Agreement has been signed"
              settingKey="baa_signed"
              value={settings.baa_signed}
            />
          </div>
        )}
      </div>

      {/* Audit Logs */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Recent Audit Logs
        </h2>

        {auditLogs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-500 dark:text-slate-400 border-b dark:border-slate-700">
                  <th className="pb-2 px-4">Action</th>
                  <th className="pb-2 px-4">Resource</th>
                  <th className="pb-2 px-4">Role</th>
                  <th className="pb-2 px-4">PHI</th>
                  <th className="pb-2 px-4">Time</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log.log_id} className="border-b dark:border-slate-700">
                    <td className="py-2 px-4 text-slate-800 dark:text-white">{log.action}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{log.resource_type}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{log.user_role}</td>
                    <td className="py-2 px-4">
                      {log.phi_accessed ? (
                        <span className="text-red-500">●</span>
                      ) : (
                        <span className="text-green-500">○</span>
                      )}
                    </td>
                    <td className="py-2 px-4 text-slate-500 text-xs">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-500">No audit logs yet. Actions will be logged when HIPAA mode is enabled.</p>
        )}
      </div>
    </div>
  );
}
