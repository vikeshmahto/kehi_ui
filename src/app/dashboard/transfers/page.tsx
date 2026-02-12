'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { ringGroupService, ownerService } from '@/lib/api';
import { PhoneForwarded, Plus, Edit, Trash2, Users, Building } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { useToast } from '@/components/ui/ToastProvider';

export default function RingGroupsPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { showToast } = useToast();
  const [agents, setAgents] = useState<any[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>('');
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<any | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    numbers: [''], // Array of strings
    strategy: 'simultaneous',
    timeout: 20
  });

  const fetchBusinesses = async () => {
    try {
      const data = await ownerService.listBusinesses({ pageSize: 100 });
      setAgents(data.businesses || []);
    } catch (err) {
      console.error('Failed to fetch businesses', err);
    }
  };

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const data = await ringGroupService.list();
      setGroups(data);
    } catch (error) {
      console.error('Failed to fetch ring groups', error);
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Check role from localStorage
    const userInfo = localStorage.getItem('user_info');
    if (userInfo) {
      try {
        const user = JSON.parse(userInfo);
        const ownerStatus = user.role === 'owner' || user.role === 'admin';
        setIsOwner(ownerStatus);
        if (ownerStatus) {
          fetchBusinesses();
          // Check if there's already a selected business in localStorage
          const savedBusinessId = localStorage.getItem('active_business_id');
          if (savedBusinessId) setSelectedAgent(savedBusinessId);
        }
      } catch (e) {
        console.error('Failed to parse user info', e);
      }
    }
    fetchGroups();
  }, []);

  const handleAgentChange = (businessId: string) => {
    setSelectedAgent(businessId);
    if (businessId) {
      localStorage.setItem('active_business_id', businessId);
    } else {
      localStorage.removeItem('active_business_id');
    }
    fetchGroups();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOwner && !selectedAgent) {
      showToast('Please select a business first', 'error');
      return;
    }

    try {
      const payload = {
        ...formData,
        numbers: formData.numbers.filter(n => n.trim() !== '')
      };

      if (editingGroup) {
        await ringGroupService.update(editingGroup.id, payload);
        showToast('Ring group updated successfully', 'success');
      } else {
        await ringGroupService.create(payload);
        showToast('Ring group created successfully', 'success');
      }
      setIsModalOpen(false);
      setEditingGroup(null);
      setFormData({ name: '', numbers: [''], strategy: 'simultaneous', timeout: 20 });
      fetchGroups();
    } catch (error) {
      console.error('Failed to save group', error);
      showToast('Failed to save group. Ensure a business is selected.', 'error');
    }
  };

  const handleEdit = (group: any) => {
    setEditingGroup(group);
    setFormData({
      name: group.name,
      numbers: group.numbers && group.numbers.length > 0 ? group.numbers : [''],
      strategy: group.strategy || 'simultaneous',
      timeout: group.timeout || 20
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this ring group?')) return;
    try {
      await ringGroupService.delete(id);
      showToast('Ring group deleted', 'success');
      fetchGroups();
    } catch (error) {
      console.error('Failed to delete', error);
      showToast('Failed to delete group', 'error');
    }
  };

  const addNumberField = () => {
    setFormData({ ...formData, numbers: [...formData.numbers, ''] });
  };

  const updateNumber = (index: number, value: string) => {
    const newNumbers = [...formData.numbers];
    newNumbers[index] = value;
    setFormData({ ...formData, numbers: newNumbers });
  };

  const removeNumber = (index: number) => {
    const newNumbers = formData.numbers.filter((_, i) => i !== index);
    setFormData({ ...formData, numbers: newNumbers });
  };

  const openNew = () => {
    if (isOwner && !selectedAgent) {
      showToast('Please select a business to manage first.', 'error');
      return;
    }
    setEditingGroup(null);
    setFormData({ name: '', numbers: [''], strategy: 'simultaneous', timeout: 20 });
    setIsModalOpen(true);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Call Handling
          </h1>
          <p className={`mt-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            Create Ring Groups (Departments) for live transfers.
          </p>
          {selectedAgent && isOwner && (
            <div className="mt-2 flex items-center gap-2 text-sm font-medium text-blue-500 bg-blue-500/10 px-3 py-1 rounded-full w-fit">
              <Building className="w-3.5 h-3.5" />
              Active Context: {agents.find(a => (a.business_id || a.id) === selectedAgent)?.name || 'Account selected'}
            </div>
          )}
        </div>
        <button
          onClick={openNew}
          disabled={isOwner && !selectedAgent}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold transition-all shadow-lg ${isOwner && !selectedAgent
            ? 'bg-slate-300 cursor-not-allowed opacity-50'
            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
            }`}
        >
          <Plus className="w-5 h-5" />
          Add Ring Group
        </button>
      </div>

      {/* Business Selector for Owner */}
      {isOwner && (
        <div className={`relative z-50 p-6 rounded-2xl border ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} shadow-sm`}>
          <div className="flex flex-col md:flex-row gap-6 items-end">
            <div className="w-full md:w-1/2">
              <label className="block text-sm font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                <Building className="w-4 h-4 text-blue-500" />
                Select Business to Manage
              </label>
              <SearchableSelect
                options={agents.map(bus => ({
                  value: bus.business_id || bus.id,
                  label: bus.name,
                  subLabel: bus.email || bus.agent_email
                }))}
                value={selectedAgent}
                onChange={handleAgentChange}
                placeholder={`-- Select account (${agents.length} total) --`}
                searchPlaceholder="Search by business name or email..."
                isDark={isDark}
              />
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : (
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups.map((group) => (
            <div key={group.id} className={`p-6 rounded-2xl border transition-all ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${theme === 'dark' ? 'bg-purple-900/30 text-purple-400' : 'bg-purple-50 text-purple-600'}`}>
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className={`font-bold text-lg ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{group.name}</h3>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEdit(group)} className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><Edit className="w-4 h-4" /></button>
                  <button onClick={() => handleDelete(group.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-sm">
                  <span className="text-slate-500">Strategy: </span>
                  <span className={`font-medium ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{group.strategy}</span>
                </div>
                <div className="text-sm">
                  <span className="text-slate-500">Timeout: </span>
                  <span className={`font-medium ${theme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{group.timeout}s</span>
                </div>
                <div className="mt-4 pt-4 border-t dark:border-slate-800">
                  <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Numbers</p>
                  <div className="space-y-1">
                    {group.numbers && group.numbers.map((num: string, i: number) => (
                      <div key={i} className={`text-sm py-1 px-2 rounded-md ${theme === 'dark' ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-700'}`}>
                        {num}
                      </div>
                    ))}
                    {(!group.numbers || group.numbers.length === 0) && <span className="text-xs text-slate-500">No numbers added.</span>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingGroup ? 'Edit Group' : 'New Ring Group'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold mb-1 dark:text-slate-300">Group Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Front Desk, Billing"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1 dark:text-slate-300">Ring Strategy</label>
            <select
              value={formData.strategy}
              onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border dark:bg-slate-800 dark:border-slate-700 dark:text-white"
            >
              <option value="simultaneous">Simultaneous (Ring All)</option>
              <option value="sequential">Sequential (Round Robin)</option>
            </select>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-bold dark:text-slate-300">Phone Numbers</label>
              <button type="button" onClick={addNumberField} className="text-xs font-bold text-blue-500 hover:text-blue-600">+ Add Number</button>
            </div>
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {formData.numbers.map((num, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={num}
                    onChange={(e) => updateNumber(idx, e.target.value)}
                    placeholder="+1..."
                    className="flex-1 px-3 py-2 rounded-lg border dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                  {formData.numbers.length > 1 && (
                    <button type="button" onClick={() => removeNumber(idx)} className="text-red-500 hover:bg-red-50 p-2 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-bold">Cancel</button>
            <button type="submit" className="px-6 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-xl font-bold shadow-lg shadow-blue-500/20">Save Group</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
