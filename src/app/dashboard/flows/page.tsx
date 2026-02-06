'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Network, Plus, Trash2, Edit } from 'lucide-react';
import { apiClient } from '@/lib/api';
import Modal from '@/components/ui/Modal';

export default function FlowsListPage() {
  const [flows, setFlows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newFlowName, setNewFlowName] = useState('');
  const router = useRouter();

  const businessInfo = typeof window !== 'undefined' ? localStorage.getItem('business_info') : null;
  const businessId = businessInfo ? JSON.parse(businessInfo).id || JSON.parse(businessInfo).business_id : null;

  useEffect(() => {
    if (businessId) fetchFlows();
  }, [businessId]);

  const fetchFlows = async () => {
    try {
      const res = await apiClient.get(`/businesses/${businessId}/flows`);
      setFlows(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createFlow = async () => {
    try {
      const res = await apiClient.post('/flows', { businessId, name: newFlowName });
      setIsModalOpen(false);
      fetchFlows();
    } catch (err) {
      alert('Failed to create flow');
    }
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">Script Logic Flows</h1>
          <p className="text-slate-500 dark:text-slate-400">Design complex conversation paths visually.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors">
          <Plus className="w-5 h-5" /> New Flow
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {flows.map((flow) => (
          <div key={flow.flow_id} className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm hover:shadow-md transition">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-xl">
                <Network className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded text-xs font-bold text-slate-500 dark:text-slate-400">
                v{flow.published_version || 0}
              </div>
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">{flow.name}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">{new Date(flow.updated_at).toLocaleDateString()}</p>

            <div className="flex gap-2">
              <button
                onClick={() => router.push(`/dashboard/flows/editor?id=${flow.flow_id}`)}
                className="flex-1 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2"
              >
                <Edit className="w-4 h-4" /> Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Flow">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold mb-1 text-slate-900 dark:text-white">Flow Name</label>
            <input
              className="w-full px-4 py-2 border rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 focus:ring-2 focus:ring-blue-500 outline-none"
              value={newFlowName}
              onChange={(e) => setNewFlowName(e.target.value)}
              placeholder="e.g. Appointment Booking"
            />
          </div>
          <button onClick={createFlow} className="w-full py-2 bg-blue-600 text-white font-bold rounded-lg">Create</button>
        </div>
      </Modal>
    </div>
  );
}
