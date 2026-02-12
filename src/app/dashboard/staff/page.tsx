'use client';

import { useState, useEffect } from 'react';
import { Users, Plus, Edit2, Trash2, ToggleLeft, ToggleRight, MapPin, CheckSquare, Square } from 'lucide-react';
import { staffService, locationService, ownerService } from '@/lib/api';
import { useToast } from '@/components/ui/ToastProvider';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';
import Modal from '@/components/ui/Modal';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { useTheme } from '@/components/ThemeProvider';
import { Building } from 'lucide-react';

interface StaffMember {
  staff_id: string;
  name: string;
  email: string;
  status: string;
  permissions: any;
  created_at: string;
  last_login: string | null;
  business_name: string;
  location_ids?: number[];
}

export default function StaffManagementPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [locations, setLocations] = useState<any[]>([]);
  const [newStaff, setNewStaff] = useState({ name: '', email: '', businessId: '', locationIds: [] as number[] });

  const [isOwner, setIsOwner] = useState(false);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<string>('');

  const { showToast } = useToast();

  // Get agent ID from localStorage
  const getAgentId = () => {
    if (typeof window === 'undefined') return null;

    // First try user_info (most accurate for user ID)
    const userInfo = localStorage.getItem('user_info');
    if (userInfo) {
      try {
        const parsed = JSON.parse(userInfo);
        return parsed.id || parsed.user_id;
      } catch (e) {
        console.error('Failed to parse user_info', e);
      }
    }

    // Fallback to business_info (only if user info missing)
    const businessInfo = localStorage.getItem('business_info');
    if (businessInfo) {
      try {
        const parsed = JSON.parse(businessInfo);
        // Note: For business owners, business_info.id is usually the Business ID, not User ID.
        // But some older logic might rely on this.
        return parsed.user_id || parsed.id;
      } catch (e) {
        return null;
      }
    }
    return null;
  };

  const getBusinessId = () => {
    if (typeof window === 'undefined') return '';
    const userInfo = localStorage.getItem('business_info');
    if (userInfo) {
      try {
        const parsed = JSON.parse(userInfo);
        return parsed.business_id || parsed.id || '';
      } catch (e) {
        return '';
      }
    }
    return '';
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
          const savedBusinessId = localStorage.getItem('active_business_id');
          if (savedBusinessId) setSelectedBusiness(savedBusinessId);
        }
      } catch (e) {
        console.error('Failed to parse user info', e);
      }
    }
    fetchStaff();
    fetchLocations();
  }, []);

  const fetchBusinesses = async () => {
    try {
      const data = await ownerService.listBusinesses({ pageSize: 100 });
      setBusinesses(data.businesses || []);
    } catch (err) {
      console.error('Failed to fetch businesses', err);
    }
  };

  const handleBusinessChange = (businessId: string) => {
    setSelectedBusiness(businessId);
    if (businessId) {
      localStorage.setItem('active_business_id', businessId);
    } else {
      localStorage.removeItem('active_business_id');
    }
    fetchStaff();
    fetchLocations();
  };

  const fetchLocations = async () => {
    try {
      const data = await locationService.list();
      setLocations(data);
    } catch (err) {
      console.error('Failed to load locations', err);
    }
  };

  const fetchStaff = async () => {
    const agentId = getAgentId();
    if (!agentId) {
      showToast('Unable to identify agent', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const data = await staffService.listStaff(agentId);
      setStaffList(data.staff);
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to load staff', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const agentId = getAgentId();
    if (!agentId) return;

    try {
      const result = await staffService.addStaff(agentId, {
        ...newStaff,
        businessId: newStaff.businessId || getBusinessId(),
      });
      showToast(
        `Staff member added! Invitation email sent to ${newStaff.email}`,
        'success'
      );
      setIsAddModalOpen(false);
      setNewStaff({ name: '', email: '', businessId: '', locationIds: [] });
      fetchStaff();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to add staff', 'error');
    }
  };

  const handleToggleStatus = async (staffId: string) => {
    try {
      await staffService.toggleStaffStatus(staffId);
      showToast('Staff status updated', 'success');
      fetchStaff();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to update status', 'error');
    }
  };

  const handleDeleteStaff = async (staffId: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      await staffService.deleteStaff(staffId);
      showToast('Staff member deleted', 'success');
      fetchStaff();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to delete staff', 'error');
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-10">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Staff Management</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium">Manage your staff members and their permissions</p>
          {selectedBusiness && isOwner && (
            <div className="mt-2 flex items-center gap-2 text-sm font-medium text-blue-500 bg-blue-500/10 px-3 py-1 rounded-full w-fit">
              <Building className="w-3.5 h-3.5" />
              Active Context: {businesses.find(b => (b.business_id || b.id) === selectedBusiness)?.name || 'Account selected'}
            </div>
          )}
        </div>
        <button
          onClick={() => {
            if (isOwner && !selectedBusiness) {
              showToast('Please select a business first', 'error');
              return;
            }
            setIsAddModalOpen(true);
          }}
          disabled={isOwner && !selectedBusiness}
          className={`flex items-center gap-2 p-3 md:px-6 md:py-3 rounded-full md:rounded-2xl transition-all shadow-lg font-bold uppercase tracking-wider text-sm ${isOwner && !selectedBusiness
              ? 'bg-slate-300 cursor-not-allowed opacity-50'
              : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-500/20'
            }`}
        >
          <Plus className="w-5 h-5" />
          <span className="hidden md:inline">Add Staff Member</span>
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
                options={businesses.map(bus => ({
                  value: bus.business_id || bus.id,
                  label: bus.name,
                  subLabel: bus.email || bus.agent_email
                }))}
                value={selectedBusiness}
                onChange={handleBusinessChange}
                placeholder={`-- Select account (${businesses.length} total) --`}
                searchPlaceholder="Search by business name or email..."
                isDark={isDark}
              />
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <LoadingSpinner size="lg" text="Loading staff..." />
        </div>
      ) : staffList.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] p-6 md:p-12 border border-slate-200 dark:border-slate-800 text-center">
          <EmptyState
            icon={<Users className="w-10 h-10 text-slate-300 dark:text-slate-400" />}
            title="No staff members yet"
            description="Add staff members to help manage your business"
            action={
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-6 py-3 md:px-8 md:py-4 bg-blue-600 text-white rounded-2xl hover:bg-blue-700 transition-all font-black uppercase tracking-widest text-sm shadow-xl shadow-blue-500/30"
              >
                Add Your First Staff Member
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staffList.map((staff) => (
            <div key={staff.staff_id} className="group overflow-hidden bg-white dark:bg-slate-900/40 backdrop-blur-xl rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
              <div className="flex items-start justify-between mb-6 gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-black text-slate-900 dark:text-white text-lg tracking-tight mb-1 truncate pr-2">{staff.name}</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest break-all">{staff.email}</p>
                </div>
                <span
                  className={`shrink-0 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-[0.1em] border ${staff.status === 'active'
                    ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border-green-100 dark:border-green-800'
                    : staff.status === 'pending'
                      ? 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 border-yellow-100 dark:border-yellow-800'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-700'
                    }`}
                >
                  {staff.status}
                </span>
              </div>

              <div className="space-y-4 mb-8">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/50">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Business</span>
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate max-w-[140px]">{staff.business_name}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/50">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Joined</span>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {new Date(staff.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800/50">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Last seen</span>
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                      {staff.last_login ? new Date(staff.last_login).toLocaleDateString() : 'Never'}
                    </p>
                  </div>
                </div>

                {staff.location_ids && staff.location_ids.length > 0 && (
                  <div className="p-3 rounded-2xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/20">
                    <span className="text-[10px] font-bold text-blue-500 uppercase tracking-widest block mb-1">Assigned Locations</span>
                    <div className="flex flex-wrap gap-1">
                      {staff.location_ids.map(locId => {
                        const loc = locations.find(l => l.id === locId);
                        return loc ? (
                          <span key={locId} className="px-2 py-0.5 bg-white dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-400 rounded-lg border border-slate-100 dark:border-slate-700">
                            {loc.name}
                          </span>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800/50">
                <button
                  onClick={() => handleToggleStatus(staff.staff_id)}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all font-bold text-xs uppercase tracking-widest border border-slate-200 dark:border-slate-700"
                  title={staff.status === 'active' ? 'Deactivate' : 'Activate'}
                >
                  {staff.status === 'active' ? (
                    <><ToggleRight className="w-5 h-5 text-blue-500" /> ACTIVE</>
                  ) : (
                    <><ToggleLeft className="w-5 h-5" /> INACTIVE</>
                  )}
                </button>
                <button
                  onClick={() => handleDeleteStaff(staff.staff_id, staff.name)}
                  className="px-4 py-3 bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 rounded-xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-all border border-red-100 dark:border-red-900/20"
                  title="Delete staff"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Staff Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Add Staff Member"
        size="md"
      >
        <form onSubmit={handleAddStaff} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Full Name
            </label>
            <input
              type="text"
              value={newStaff.name}
              onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Email Address
            </label>
            <input
              type="email"
              value={newStaff.email}
              onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-800 dark:text-white"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-3 uppercase tracking-widest">
              Assign to Locations
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto p-1 bg-slate-50 dark:bg-slate-800/20 rounded-xl border border-slate-100 dark:border-slate-800">
              {locations.length === 0 ? (
                <p className="text-xs text-slate-500 italic p-3">No locations found. Add locations first.</p>
              ) : (
                locations.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      const ids = newStaff.locationIds.includes(loc.id)
                        ? newStaff.locationIds.filter(id => id !== loc.id)
                        : [...newStaff.locationIds, loc.id];
                      setNewStaff({ ...newStaff, locationIds: ids });
                    }}
                    className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all ${newStaff.locationIds.includes(loc.id)
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-400'
                      : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-500'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      <MapPin className="w-4 h-4" />
                      <span className="text-sm font-bold">{loc.name}</span>
                    </div>
                    {newStaff.locationIds.includes(loc.id) ? (
                      <CheckSquare className="w-5 h-5 text-blue-500" />
                    ) : (
                      <Square className="w-5 h-5 opacity-20" />
                    )}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Note:</strong> An invitation email with login details and a temporary password will be sent to the staff member.
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Add Staff Member
            </button>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(false)}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
