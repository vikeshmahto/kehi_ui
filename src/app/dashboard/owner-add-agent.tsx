// Owner - Add Agent/Business Page (form, temp password, email invite)
'use client';


import { useState } from 'react';
import { Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { ownerService } from '@/lib/api';

export default function OwnerAddAgentPage() {
  const [form, setForm] = useState({
    agentName: '',
    agentEmail: '',
    businessName: '',
    businessEmail: '',
    businessPhone: '',
    aiConfig: '',
    schedule: '',
    services: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tempPassword, setTempPassword] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);
    setTempPassword('');
    try {
      const res = await ownerService.addAgentAndBusiness(form);
      setTempPassword(res.agent.tempPassword);
      setSuccess(true);
    } catch (err: any) {
      if (err?.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError('Failed to add agent.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-white rounded-xl shadow p-8 mt-8">
      <h2 className="text-2xl font-bold mb-6">Add Agent & Business</h2>
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-semibold mb-1">Agent Name</label>
          <input className="w-full border rounded px-3 py-2" name="agentName" value={form.agentName} onChange={handleChange} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Agent Email</label>
          <input className="w-full border rounded px-3 py-2" name="agentEmail" type="email" value={form.agentEmail} onChange={handleChange} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Business Name</label>
          <input className="w-full border rounded px-3 py-2" name="businessName" value={form.businessName} onChange={handleChange} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Business Email</label>
          <input className="w-full border rounded px-3 py-2" name="businessEmail" type="email" value={form.businessEmail} onChange={handleChange} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Business Phone</label>
          <input className="w-full border rounded px-3 py-2" name="businessPhone" value={form.businessPhone} onChange={handleChange} required />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">AI Configuration</label>
          <textarea className="w-full border rounded px-3 py-2" name="aiConfig" value={form.aiConfig} onChange={handleChange} />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Business Schedule</label>
          <textarea className="w-full border rounded px-3 py-2" name="schedule" value={form.schedule} onChange={handleChange} />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1">Services Offered</label>
          <textarea className="w-full border rounded px-3 py-2" name="services" value={form.services} onChange={handleChange} />
        </div>
        <button type="submit" className="w-full py-2 rounded bg-blue-600 text-white font-semibold mt-2 flex items-center justify-center" disabled={loading}>
          {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
          Add Agent & Send Invite
        </button>
      </form>
      {success && (
        <div className="mt-4 flex items-center gap-2 text-green-700 bg-green-50 rounded p-3">
          <CheckCircle className="w-5 h-5" />
          Agent added! Invite sent to {form.agentEmail}.<br />
          <span className="text-xs">Temp password: <span className="font-mono">{tempPassword}</span></span>
        </div>
      )}
      {error && (
        <div className="mt-4 flex items-center gap-2 text-red-700 bg-red-50 rounded p-3">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}
    </div>
  );
}
