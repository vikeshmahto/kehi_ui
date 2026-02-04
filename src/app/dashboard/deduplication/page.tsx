'use client';

import { useState, useEffect } from 'react';
import { Users, UserMinus, Phone, Loader2, AlertTriangle, CheckCircle, Merge } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface DuplicateLead {
  phone_number: string;
  duplicate_count: number;
  lead_ids: string[];
  campaign_names: string[];
  statuses: string[];
  created_dates: string[];
}

interface DuplicatePatient {
  phone_number: string;
  duplicate_count: number;
  patient_ids: string[];
  names: string[];
  emails: string[];
  created_dates: string[];
}

interface DedupStats {
  duplicate_lead_groups: number;
  duplicate_patient_groups: number;
}

export default function DeduplicationPage() {
  const [loading, setLoading] = useState(true);
  const [duplicateLeads, setDuplicateLeads] = useState<DuplicateLead[]>([]);
  const [duplicatePatients, setDuplicatePatients] = useState<DuplicatePatient[]>([]);
  const [stats, setStats] = useState<DedupStats | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'leads' | 'patients'>('leads');
  const [merging, setMerging] = useState<string | null>(null);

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
      const [leadsRes, patientsRes, statsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/duplicates/leads`),
        apiClient.get(`/businesses/${bizId}/duplicates/patients`),
        apiClient.get(`/businesses/${bizId}/duplicates/stats`)
      ]);
      if (leadsRes.data.success) setDuplicateLeads(leadsRes.data.data);
      if (patientsRes.data.success) setDuplicatePatients(patientsRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleMergeLeads = async (primaryId: string, duplicateIds: string[]) => {
    try {
      setMerging(primaryId);
      await apiClient.post('/duplicates/merge-leads', {
        primary_lead_id: primaryId,
        duplicate_lead_ids: duplicateIds
      });
      loadData(businessId!);
    } catch (err) {
      console.error('Merge error:', err);
    } finally {
      setMerging(null);
    }
  };

  const handleMergePatients = async (primaryId: string, duplicateIds: string[]) => {
    try {
      setMerging(primaryId);
      await apiClient.post('/duplicates/merge-patients', {
        primary_patient_id: primaryId,
        duplicate_patient_ids: duplicateIds
      });
      loadData(businessId!);
    } catch (err) {
      console.error('Merge error:', err);
    } finally {
      setMerging(null);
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
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <UserMinus className="w-7 h-7 text-amber-600" />
          Deduplication
        </h1>
        <p className="text-slate-500 dark:text-slate-400">Find and merge duplicate leads and patients</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className={`p-4 rounded-xl border ${stats.duplicate_lead_groups > 0 ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800' : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'}`}>
            <div className="flex items-center gap-3">
              {stats.duplicate_lead_groups > 0 ? (
                <AlertTriangle className="w-8 h-8 text-amber-500" />
              ) : (
                <CheckCircle className="w-8 h-8 text-green-500" />
              )}
              <div>
                <p className="text-sm text-slate-500">Duplicate Lead Groups</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-white">{stats.duplicate_lead_groups}</p>
              </div>
            </div>
          </div>
          <div className={`p-4 rounded-xl border ${stats.duplicate_patient_groups > 0 ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800' : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'}`}>
            <div className="flex items-center gap-3">
              {stats.duplicate_patient_groups > 0 ? (
                <AlertTriangle className="w-8 h-8 text-amber-500" />
              ) : (
                <CheckCircle className="w-8 h-8 text-green-500" />
              )}
              <div>
                <p className="text-sm text-slate-500">Duplicate Patient Groups</p>
                <p className="text-2xl font-bold text-slate-800 dark:text-white">{stats.duplicate_patient_groups}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
        <button
          onClick={() => setActiveTab('leads')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${activeTab === 'leads' ? 'text-amber-600 border-amber-600' : 'text-slate-500 border-transparent'
            }`}
        >
          Leads ({duplicateLeads.length})
        </button>
        <button
          onClick={() => setActiveTab('patients')}
          className={`px-4 py-2 font-medium border-b-2 transition-colors ${activeTab === 'patients' ? 'text-amber-600 border-amber-600' : 'text-slate-500 border-transparent'
            }`}
        >
          Patients ({duplicatePatients.length})
        </button>
      </div>

      {/* Content */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          {duplicateLeads.length === 0 ? (
            <div className="bg-green-50 dark:bg-green-900/20 p-8 rounded-xl text-center border border-green-200 dark:border-green-800">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p className="text-green-700 dark:text-green-400">No duplicate leads found. Great job!</p>
            </div>
          ) : (
            duplicateLeads.map((dup) => (
              <div key={dup.phone_number} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <Phone className="w-5 h-5 text-slate-400" />
                    <span className="font-medium text-slate-800 dark:text-white">{dup.phone_number}</span>
                    <span className="px-2 py-0.5 text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full whitespace-nowrap flex-shrink-0">
                      {dup.duplicate_count} duplicates
                    </span>
                  </div>
                  <button
                    onClick={() => handleMergeLeads(dup.lead_ids[0], dup.lead_ids.slice(1))}
                    disabled={merging === dup.lead_ids[0]}
                    className="flex items-center gap-1 px-3 py-1 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm disabled:opacity-50"
                  >
                    {merging === dup.lead_ids[0] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Merge className="w-4 h-4" />}
                    Merge (Keep Oldest)
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {dup.campaign_names.map((name, idx) => (
                    <div key={idx} className={`p-2 rounded border ${idx === 0 ? 'bg-green-50 dark:bg-green-900/20 border-green-200' : 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600'}`}>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{name}</p>
                      <p className="text-xs text-slate-500">Status: {dup.statuses[idx]}</p>
                      <p className="text-xs text-slate-400">{new Date(dup.created_dates[idx]).toLocaleDateString()}</p>
                      {idx === 0 && <span className="text-xs text-green-600 dark:text-green-400">← Will keep</span>}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'patients' && (
        <div className="space-y-4">
          {duplicatePatients.length === 0 ? (
            <div className="bg-green-50 dark:bg-green-900/20 p-8 rounded-xl text-center border border-green-200 dark:border-green-800">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
              <p className="text-green-700 dark:text-green-400">No duplicate patients found. Great job!</p>
            </div>
          ) : (
            duplicatePatients.map((dup) => (
              <div key={dup.phone_number} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <Phone className="w-5 h-5 text-slate-400" />
                    <span className="font-medium text-slate-800 dark:text-white">{dup.phone_number}</span>
                    <span className="px-2 py-0.5 text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-full whitespace-nowrap flex-shrink-0">
                      {dup.duplicate_count} duplicates
                    </span>
                  </div>
                  <button
                    onClick={() => handleMergePatients(dup.patient_ids[0], dup.patient_ids.slice(1))}
                    disabled={merging === dup.patient_ids[0]}
                    className="flex items-center gap-1 px-3 py-1 bg-amber-600 text-white rounded-lg hover:bg-amber-700 text-sm disabled:opacity-50"
                  >
                    {merging === dup.patient_ids[0] ? <Loader2 className="w-4 h-4 animate-spin" /> : <Merge className="w-4 h-4" />}
                    Merge (Keep Oldest)
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {dup.names.map((name, idx) => (
                    <div key={idx} className={`p-2 rounded border ${idx === 0 ? 'bg-green-50 dark:bg-green-900/20 border-green-200' : 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600'}`}>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{name || 'Unknown'}</p>
                      <p className="text-xs text-slate-500">{dup.emails[idx] || 'No email'}</p>
                      <p className="text-xs text-slate-400">{new Date(dup.created_dates[idx]).toLocaleDateString()}</p>
                      {idx === 0 && <span className="text-xs text-green-600 dark:text-green-400">← Will keep</span>}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
