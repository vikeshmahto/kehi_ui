'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { ringGroupService } from '@/lib/api';
import { PhoneForwarded, Plus, Edit, Trash2, Users } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';

export default function RingGroupsPage() {
  const { theme } = useTheme();
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<any | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    numbers: [''], // Array of strings
    strategy: 'simultaneous',
    timeout: 20
  });

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const data = await ringGroupService.list();
      setGroups(data);
    } catch (error) {
      console.error('Failed to fetch ring groups', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        numbers: formData.numbers.filter(n => n.trim() !== '')
      };

      if (editingGroup) {
        await ringGroupService.update(editingGroup.id, payload);
      } else {
        await ringGroupService.create(payload);
      }
      setIsModalOpen(false);
      setEditingGroup(null);
      setFormData({ name: '', numbers: [''], strategy: 'simultaneous', timeout: 20 });
      fetchGroups();
    } catch (error) {
      console.error('Failed to save group', error);
      alert('Failed to save group');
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
      fetchGroups();
    } catch (error) {
      console.error('Failed to delete', error);
    }
  };

  const openNew = () => {
    setEditingGroup(null);
    setFormData({ name: '', numbers: [''], strategy: 'simultaneous', timeout: 20 });
    setIsModalOpen(true);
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

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className={`text-3xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Call Handling
          </h1>
          <p className={`mt-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
            Create Ring Groups (Departments) for live transfers.
          </p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20"
        >
          <Plus className="w-5 h-5" />
          Add Ring Group
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
