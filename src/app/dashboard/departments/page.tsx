import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Building, Users, Plus, Trash2, Edit2, Loader2, ChevronRight, Phone, Settings, X, ArrowLeft } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface Department {
  department_id: string;
  name: string;
  description: string;
  phone_extension: string;
  routing_priority: number;
  is_active: boolean;
  transfer_number: string;
  member_count: number;
}

interface DepartmentMember {
  member_id: string;
  staff_id: string;
  staff_name: string;
  staff_email: string;
  role: string;
  is_primary: boolean;
}

export default function DepartmentsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [members, setMembers] = useState<DepartmentMember[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [eligibleStaff, setEligibleStaff] = useState<any[]>([]);
  const [formData, setFormData] = useState({ name: '', description: '', phone_extension: '', transfer_number: '', routing_priority: 1 });
  const [memberForm, setMemberForm] = useState({ staff_id: '', role: 'member', is_primary: false });
  const [ruleForm, setRuleForm] = useState({ intent_type: '', keyword: '', priority: 1 });

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadDepartments(bizId);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
    setLoading(false);
  }, []);

  const loadDepartments = async (bizId: string) => {
    try {
      const res = await apiClient.get(`/businesses/${bizId}/departments`);
      if (res.data.success) setDepartments(res.data.data);
    } catch (err) {
      console.error('Load departments error:', err);
    }
  };

  const loadMembers = async (deptId: string) => {
    try {
      const res = await apiClient.get(`/departments/${deptId}/members`);
      if (res.data.success) setMembers(res.data.data);
    } catch (err) {
      console.error('Load members error:', err);
    }
  };

  const handleSelectDept = (dept: Department) => {
    setSelectedDept(dept);
    loadMembers(dept.department_id);
    loadRules(dept.department_id);
  };

  const loadRules = async (deptId: string) => {
    try {
      const res = await apiClient.get(`/departments/${deptId}/rules`);
      if (res.data.success) setRules(res.data.data);
    } catch (err) {
      console.error('Load rules error:', err);
    }
  };

  const handleAddRule = async () => {
    if (!selectedDept || (!ruleForm.intent_type && !ruleForm.keyword)) return;
    try {
      const res = await apiClient.post(`/departments/${selectedDept.department_id}/rules`, ruleForm);
      if (res.data.success) {
        loadRules(selectedDept.department_id);
        setShowRuleModal(false);
        setRuleForm({ intent_type: '', keyword: '', priority: 1 });
      }
    } catch (err) {
      console.error('Add rule error:', err);
    }
  };

  const handleRemoveRule = async (ruleId: string) => {
    if (!confirm('Remove this routing rule?')) return;
    try {
      await apiClient.delete(`/routing-rules/${ruleId}`);
      if (selectedDept) loadRules(selectedDept.department_id);
    } catch (err) {
      console.error('Remove rule error:', err);
    }
  };

  const loadEligibleStaff = async (role?: string) => {
    if (!businessId || !selectedDept) return;
    try {
      console.log(`[Departments] Loading eligible staff for Biz: ${businessId}, Dept: ${selectedDept.department_id}, Role: ${role || 'all'}`);
      const url = `/businesses/${businessId}/departments/${selectedDept.department_id}/eligible-staff${role ? `?role=${role}` : ''}`;
      const res = await apiClient.get(url);
      if (res.data.success) {
        console.log(`[Departments] Found ${res.data.data.length} staff members`);
        setEligibleStaff(res.data.data);
      }
    } catch (err) {
      console.error('Eligible staff error:', err);
    }
  };

  const handleAddMember = async () => {
    if (!selectedDept || !memberForm.staff_id) return;
    try {
      const res = await apiClient.post(`/departments/${selectedDept.department_id}/members`, memberForm);
      if (res.data.success) {
        loadMembers(selectedDept.department_id);
        setShowMemberModal(false);
        setMemberForm({ staff_id: '', role: 'member', is_primary: false });
        // Update member count in the list locally
        setDepartments(prev => prev.map(d =>
          d.department_id === selectedDept.department_id
            ? { ...d, member_count: d.member_count + 1 }
            : d
        ));
      }
    } catch (err) {
      console.error('Add member error:', err);
    }
  };

  const handleRemoveMember = async (staffId: string) => {
    if (!selectedDept || !confirm('Remove this member?')) return;
    try {
      const res = await apiClient.delete(`/departments/${selectedDept.department_id}/members/${staffId}`);
      if (res.data.success) {
        loadMembers(selectedDept.department_id);
        setDepartments(prev => prev.map(d =>
          d.department_id === selectedDept.department_id
            ? { ...d, member_count: d.member_count - 1 }
            : d
        ));
      }
    } catch (err) {
      console.error('Remove member error:', err);
    }
  };

  const handleCreate = async () => {
    if (!businessId || !formData.name) return;
    try {
      const res = await apiClient.post(`/businesses/${businessId}/departments`, formData);
      if (res.data.success) {
        loadDepartments(businessId);
        setShowForm(false);
        setFormData({ name: '', description: '', phone_extension: '', transfer_number: '', routing_priority: 1 });
      }
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleDelete = async (deptId: string) => {
    if (!confirm('Delete this department?')) return;
    try {
      await apiClient.delete(`/departments/${deptId}`);
      loadDepartments(businessId!);
      if (selectedDept?.department_id === deptId) setSelectedDept(null);
    } catch (err) {
      console.error('Delete error:', err);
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/dashboard')}
            className="group flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 hover:from-indigo-50 hover:to-blue-50 dark:hover:from-indigo-900/30 dark:hover:to-blue-900/30 border border-slate-200 dark:border-slate-600 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">Back</span>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Building className="w-7 h-7 text-indigo-600" />
              Departments
            </h1>
            <p className="text-slate-500 dark:text-slate-400">Manage department structure and routing</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          Add Department
        </button>
      </div>

      {/* Create Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md mx-6 relative">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 rounded-lg p-1 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">New Department</h2>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Department Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />
              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Extension (e.g., 101)"
                  value={formData.phone_extension}
                  onChange={(e) => setFormData({ ...formData, phone_extension: e.target.value })}
                  className="px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
                <input
                  type="text"
                  placeholder="Transfer Number"
                  value={formData.transfer_number}
                  onChange={(e) => setFormData({ ...formData, transfer_number: e.target.value })}
                  className="px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
              </div>
              <input
                type="number"
                placeholder="Priority (1-10)"
                value={formData.routing_priority}
                onChange={(e) => setFormData({ ...formData, routing_priority: parseInt(e.target.value) || 1 })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400">
                Cancel
              </button>
              <button onClick={handleCreate} className="px-4 py-2 bg-indigo-600 text-white rounded-lg">
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Departments Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* List */}
        <div className="lg:col-span-1 space-y-3">
          {departments.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl text-center text-slate-500">
              No departments yet. Create one to get started.
            </div>
          ) : (
            departments.map((dept) => (
              <div
                key={dept.department_id}
                onClick={() => handleSelectDept(dept)}
                className={`bg-white dark:bg-slate-800 p-4 rounded-xl cursor-pointer border-2 transition-all
                  ${selectedDept?.department_id === dept.department_id
                    ? 'border-indigo-500'
                    : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600'}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-slate-800 dark:text-white">{dept.name}</h3>
                    <p className="text-sm text-slate-500">{dept.member_count} members</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {dept.phone_extension && (
                      <span className="text-xs bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">
                        Ext. {dept.phone_extension}
                      </span>
                    )}
                    <ChevronRight className="w-5 h-5 text-slate-400" />
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Detail Panel */}
        <div className="lg:col-span-2">
          {selectedDept ? (
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-800 dark:text-white">{selectedDept.name}</h2>
                  <p className="text-slate-500">{selectedDept.description || 'No description'}</p>
                </div>
                <div className="flex gap-2">
                  <button className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(selectedDept.department_id)}
                    className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 hover:bg-red-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                  <p className="text-sm text-slate-500">Priority</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white">{selectedDept.routing_priority}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                  <p className="text-sm text-slate-500">Extension</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white">{selectedDept.phone_extension || '-'}</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg">
                  <p className="text-sm text-slate-500">Transfer To</p>
                  <p className="text-xl font-bold text-slate-800 dark:text-white truncate">{selectedDept.transfer_number || '-'}</p>
                </div>
              </div>

              {/* Rules & Members Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Members */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-slate-800 dark:text-white flex items-center gap-2">
                      <Users className="w-4 h-4" />
                      Members ({members.length})
                    </h3>
                    <button
                      onClick={() => {
                        loadEligibleStaff();
                        setShowMemberModal(true);
                      }}
                      className="text-xs flex items-center gap-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2 py-1 rounded-lg hover:bg-indigo-100"
                    >
                      <Plus className="w-3 h-3" />
                      Add Member
                    </button>
                  </div>
                  {members.length === 0 ? (
                    <p className="text-slate-500 text-sm italic">No members assigned yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {members.map((m) => (
                        <div key={m.member_id} className="group flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                          <div>
                            <p className="font-medium text-slate-800 dark:text-white text-sm">{m.staff_name}</p>
                            <p className="text-xs text-slate-500">{m.staff_email}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-2 py-0.5 text-[10px] uppercase font-bold rounded-full ${m.is_primary ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
                              }`}>
                              {m.is_primary ? 'Primary' : m.role}
                            </span>
                            <button
                              onClick={() => handleRemoveMember(m.staff_id)}
                              className="p-1 text-red-500 opacity-0 group-hover:opacity-100 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Routing Rules */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-slate-800 dark:text-white flex items-center gap-2">
                      <Settings className="w-4 h-4" />
                      Routing Rules ({rules.length})
                    </h3>
                    <button
                      onClick={() => setShowRuleModal(true)}
                      className="text-xs flex items-center gap-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2 py-1 rounded-lg hover:bg-indigo-100"
                    >
                      <Plus className="w-3 h-3" />
                      Add Rule
                    </button>
                  </div>
                  {rules.length === 0 ? (
                    <p className="text-slate-500 text-sm italic">No routing rules yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {rules.map((rule) => (
                        <div key={rule.rule_id} className="group flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                          <div>
                            <p className="font-medium text-slate-800 dark:text-white text-sm">
                              {rule.intent_type ? `Intent: ${rule.intent_type}` : `Keyword: ${rule.keyword}`}
                            </p>
                            <p className="text-xs text-slate-500">Priority: {rule.priority}</p>
                          </div>
                          <button
                            onClick={() => handleRemoveRule(rule.rule_id)}
                            className="p-1 text-red-500 opacity-0 group-hover:opacity-100 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 p-12 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
              <Building className="w-12 h-12 mx-auto mb-4 text-slate-300" />
              <p>Select a department to view details</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Member Modal */}
      {showMemberModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md">
            <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">Add Member to {selectedDept?.name}</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Select Staff</label>
                <select
                  value={memberForm.staff_id}
                  onChange={(e) => setMemberForm({ ...memberForm, staff_id: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="">Choose staff member...</option>
                  {eligibleStaff.map(s => (
                    <option key={s.staff_id} value={s.staff_id}>{s.name} ({s.email})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Company Role (Filters Staff List)</label>
                  <select
                    value={memberForm.role}
                    onChange={(e) => {
                      const newRole = e.target.value;
                      setMemberForm({ ...memberForm, role: newRole, staff_id: '' });
                      loadEligibleStaff(newRole);
                    }}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 outline-none"
                  >
                    <option value="">All Staff</option>
                    <option value="staff">Staff</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={memberForm.is_primary}
                      onChange={(e) => setMemberForm({ ...memberForm, is_primary: e.target.checked })}
                      className="w-4 h-4 text-indigo-600 rounded border-gray-300"
                    />
                    <span className="text-sm text-slate-700 dark:text-slate-300">Primary Contact</span>
                  </label>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowMemberModal(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400">
                Cancel
              </button>
              <button
                disabled={!memberForm.staff_id}
                onClick={handleAddMember}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Member
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Add Routing Rule Modal */}
      {showRuleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md">
            <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">Add Routing Rule</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Intent Type</label>
                  <select
                    value={ruleForm.intent_type}
                    onChange={(e) => setRuleForm({ ...ruleForm, intent_type: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 outline-none"
                  >
                    <option value="">None</option>
                    <option value="billing">Billing</option>
                    <option value="appointment">Appointment</option>
                    <option value="technical">Technical</option>
                    <option value="medical_question">Medical Question</option>
                    <option value="emergency">Emergency</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">...or Keyword</label>
                  <input
                    type="text"
                    placeholder="e.g., insurance"
                    value={ruleForm.keyword}
                    onChange={(e) => setRuleForm({ ...ruleForm, keyword: e.target.value })}
                    className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Rule Priority</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={ruleForm.priority}
                  onChange={(e) => setRuleForm({ ...ruleForm, priority: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600 outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowRuleModal(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400">
                Cancel
              </button>
              <button
                disabled={!ruleForm.intent_type && !ruleForm.keyword}
                onClick={handleAddRule}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50"
              >
                Add Rule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
