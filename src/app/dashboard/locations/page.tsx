'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { locationService, twilioService, authService, ownerService, servicesService } from '@/lib/api';
import { MapPin, Plus, Phone, Clock, Edit, Trash2, Building, Search, Loader2, User, AlertCircle, CheckCircle, Sparkles, PhoneCall, CheckSquare, Square, ChevronDown } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import SearchableSelect from '@/components/ui/SearchableSelect';

export default function LocationsPage() {
  const { theme } = useTheme();
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLoc, setEditingLoc] = useState<any | null>(null);

  // User & Owner Context
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [businessFilter, setBusinessFilter] = useState<string>('');

  const [formData, setFormData] = useState({
    name: '',
    address: '',
    phone_number: '',
    twilio_number: '',
    timezone: '',
    business_id: '',
    should_purchase: false,
    serviceIds: [] as string[]
  });

  // Services State
  const [availableServices, setAvailableServices] = useState<any[]>([]);
  const [loadingServices, setLoadingServices] = useState(false);
  const [isServicesDropdownOpen, setIsServicesDropdownOpen] = useState(false);

  // Twilio Search State
  const [searchAreaCode, setSearchAreaCode] = useState('');
  const [availableNumbers, setAvailableNumbers] = useState<any[]>([]);
  const [searchingNumbers, setSearchingNumbers] = useState(false);
  const [saving, setSaving] = useState(false);

  // Fetch User & Locations
  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const authData = await authService.me();
      console.log('[Locations] Auth Data:', authData);
      setCurrentUser(authData);

      const role = authData?.role;
      console.log('[Locations] Detected Role:', role);

      // If Owner, fetch businesses
      if (role === 'owner') {
        setLoadingBusinesses(true);
        try {
          const bizData = await ownerService.listBusinesses({ pageSize: 100 });
          console.log('[Locations] Businesses fetched:', bizData);
          setBusinesses(bizData.businesses || bizData || []);
        } catch (bizErr) {
          console.error('[Locations] Failed to fetch businesses:', bizErr);
        }
        setLoadingBusinesses(false);
      }

      await fetchLocations();
    } catch (error) {
      console.error('Failed to init', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const params = businessFilter ? { business_id: businessFilter } : undefined;
      const data = await locationService.list(params);
      setLocations(data);
    } catch (error) {
      console.error('Failed to fetch locations', error);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (currentUser) {
      fetchLocations();
    }
  }, [businessFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);

      if (isOwner && !formData.business_id && !editingLoc) {
        alert("Please select a business.");
        setSaving(false);
        return;
      }

      if (editingLoc) {
        await locationService.update(editingLoc.id, formData);
      } else {
        await locationService.create(formData);
      }
      setIsModalOpen(false);
      setEditingLoc(null);
      resetForm();
      fetchLocations();
    } catch (error: any) {
      console.error('Failed to save location', error);
      alert(error.response?.data?.error || 'Failed to save location');
    } finally {
      setSaving(false);
    }
  };

  // Fetch Services for selected business
  useEffect(() => {
    const fetchServices = async () => {
      let bizIdToUse = '';
      if (currentUser?.role === 'owner') {
        bizIdToUse = formData.business_id || editingLoc?.business_id;
      } else {
        bizIdToUse = currentUser?.business_id || JSON.parse(localStorage.getItem('business_info') || '{}')?.id || JSON.parse(localStorage.getItem('business_info') || '{}')?.business_id;
      }

      if (!bizIdToUse) {
        setAvailableServices([]);
        return;
      }

      try {
        setLoadingServices(true);
        const fetchedData = await servicesService.list(bizIdToUse);
        const dataAsAny = fetchedData as any;
        const svcs = Array.isArray(dataAsAny) ? dataAsAny : (dataAsAny?.data || dataAsAny?.services || []);
        setAvailableServices(svcs);
      } catch (err) {
        console.error('Failed to fetch services:', err);
        setAvailableServices([]);
      } finally {
        setLoadingServices(false);
      }
    };

    if (isModalOpen) {
      fetchServices();
    }
  }, [isModalOpen, formData.business_id, editingLoc, currentUser]);

  const resetForm = () => {
    setFormData({
      name: '',
      address: '',
      phone_number: '',
      twilio_number: '',
      timezone: '',
      business_id: '',
      should_purchase: false,
      serviceIds: []
    });
    setAvailableNumbers([]);
    setSearchAreaCode('');
    setSearchError(null);
  };

  const handleEdit = (loc: any) => {
    setEditingLoc(loc);
    setFormData({
      name: loc.name,
      address: loc.address || '',
      phone_number: loc.phone_number || '',
      twilio_number: loc.twilio_number || '',
      timezone: loc.timezone || '',
      business_id: loc.business_id || '',
      should_purchase: false,
      serviceIds: loc.service_ids || []
    });
    setAvailableNumbers([]);
    setSearchAreaCode('');
    setSearchError(null);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this location?')) return;
    try {
      await locationService.delete(id);
      fetchLocations();
    } catch (error) {
      console.error('Failed to delete', error);
      alert('Cannot delete location (it may have appointments or be primary)');
    }
  };

  const openNew = () => {
    setEditingLoc(null);
    resetForm();
    setIsModalOpen(true);
  };

  const handleSearchNumbers = async () => {
    if (searchAreaCode.length < 3) return;
    try {
      setSearchingNumbers(true);
      setSearchError(null);
      setAvailableNumbers([]);
      console.log('[Twilio] Searching for area code:', searchAreaCode);
      const nums = await twilioService.getAvailableNumbers(searchAreaCode);
      console.log('[Twilio] Search results:', nums);

      if (Array.isArray(nums)) {
        setAvailableNumbers(nums);
        if (nums.length === 0) {
          setSearchError('No numbers found for this area code. Try another.');
        }
      } else if (nums && nums.numbers) {
        setAvailableNumbers(nums.numbers);
      } else {
        setAvailableNumbers([]);
        setSearchError('Invalid response format from search');
      }
    } catch (error: any) {
      console.error('[Twilio] Search failed', error);
      setSearchError(error.response?.data?.error || 'Failed to search. Check Twilio credentials.');
      setAvailableNumbers([]);
    } finally {
      setSearchingNumbers(false);
    }
  };

  const selectNumber = (num: string) => {
    setFormData({ ...formData, twilio_number: num, should_purchase: true });
    setSearchError(null);
  };

  if (loading) return <LoadingSpinner />;

  const isOwner = currentUser?.role === 'owner';
  const isDark = theme === 'dark';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Locations
          </h1>
          <p className={`mt-1 text-sm sm:text-base ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Manage your business locations and contact numbers.
          </p>
        </div>
        <button
          onClick={openNew}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25"
        >
          <Plus className="w-5 h-5" />
          Add Location
        </button>
      </div>

      {/* Business Filter for Owner */}
      {isOwner && (
        <div className={`relative z-20 p-4 rounded-xl border ${isDark ? 'bg-slate-800/60 border-slate-700' : 'bg-white border-slate-200'}`}>
          <div className="space-y-3">
            <label className={`flex items-center gap-2 text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <Building className="w-4 h-4 text-blue-500" />
              Filter by Business
            </label>
            <SearchableSelect
              options={businesses.map(b => ({
                value: b.business_id || b.id,
                label: b.name,
                subLabel: b.email
              }))}
              value={businessFilter}
              onChange={setBusinessFilter}
              placeholder={`All Businesses (${businesses.length})`}
              searchPlaceholder="Search businesses..."
              isDark={isDark}
            />
            {businessFilter && (
              <button
                onClick={() => setBusinessFilter('')}
                className={`text-sm font-medium ${isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-700'}`}
              >
                Clear Filter
              </button>
            )}
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {locations.length === 0 ? (
          <div className={`col-span-full text-center py-16 rounded-2xl border-2 border-dashed ${isDark ? 'border-slate-700 bg-slate-800/30' : 'border-slate-300 bg-slate-50'}`}>
            <MapPin className={`w-14 h-14 mx-auto mb-4 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} />
            <p className={`text-lg font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>No locations yet</p>
            <p className={`text-sm mt-1 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Click "Add Location" to create your first branch</p>
          </div>
        ) : (
          locations.map((loc) => (
            <div
              key={loc.id}
              className={`relative p-5 rounded-2xl border transition-all duration-300 group ${isDark
                ? 'bg-slate-800/60 border-slate-700 hover:border-slate-600 hover:bg-slate-800'
                : 'bg-white border-slate-200 hover:shadow-xl hover:-translate-y-1'
                }`}
            >
              <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => handleEdit(loc)} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400 hover:text-blue-400' : 'hover:bg-slate-100 text-slate-400 hover:text-blue-500'}`}>
                  <Edit className="w-4 h-4" />
                </button>
                {!loc.is_primary && (
                  <button onClick={() => handleDelete(loc.id)} className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-slate-700 text-slate-400 hover:text-red-400' : 'hover:bg-slate-100 text-slate-400 hover:text-red-500'}`}>
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4 mb-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isDark ? 'bg-gradient-to-br from-blue-600/20 to-indigo-600/20 text-blue-400' : 'bg-gradient-to-br from-blue-50 to-indigo-100 text-blue-600'}`}>
                  <MapPin className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className={`text-lg font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{loc.name}</h3>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {loc.is_primary && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-full">
                        <Sparkles className="w-3 h-3" /> Primary
                      </span>
                    )}
                    {isOwner && loc.business_name && (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full ${isDark ? 'bg-blue-900/30 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                        <Building className="w-3 h-3" /> {loc.business_name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3">
                  <Building className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{loc.address || 'No address'}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className={`w-4 h-4 flex-shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <p className={`text-sm font-mono ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{loc.twilio_number || '—'}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className={`w-4 h-4 flex-shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{loc.timezone || 'UTC'}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingLoc ? 'Edit Location' : 'Add New Location'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Header Banner */}
          <div className={`-mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-4 sm:px-6 py-4 mb-6 ${isDark ? 'bg-gradient-to-r from-blue-900/50 to-purple-900/50' : 'bg-gradient-to-r from-blue-50 to-indigo-100'}`}>
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg`}>
                <MapPin className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {editingLoc ? 'Update Location' : 'Create New Location'}
                </h3>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>Add a branch with automatic phone provisioning</p>
              </div>
            </div>
          </div>

          {/* Owner: Business Selection */}
          {isOwner && !editingLoc && (
            <div className={`p-4 rounded-xl border-2 transition-all ${formData.business_id
              ? (isDark ? 'border-emerald-500/50 bg-emerald-900/20' : 'border-emerald-400 bg-emerald-50')
              : (isDark ? 'border-amber-500/50 bg-amber-900/20' : 'border-amber-400 bg-amber-50')
              }`}>
              <label className={`flex items-center gap-2 text-sm font-bold mb-3 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                <Building className={`w-4 h-4 ${formData.business_id ? 'text-emerald-500' : 'text-amber-500'}`} />
                Select Business <span className="text-red-500">*</span>
              </label>
              {loadingBusinesses ? (
                <div className="flex items-center gap-2 text-sm py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Loading businesses...</span>
                </div>
              ) : businesses.length === 0 ? (
                <div className={`flex items-center gap-2 text-sm py-3 ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                  <AlertCircle className="w-4 h-4" />
                  No businesses found. Create a business first.
                </div>
              ) : (
                <SearchableSelect
                  options={businesses.map(b => ({
                    value: b.business_id || b.id,
                    label: b.name,
                    subLabel: b.email
                  }))}
                  value={formData.business_id}
                  onChange={(val) => setFormData({ ...formData, business_id: val })}
                  placeholder="🏢 Choose a business..."
                  searchPlaceholder="Search businesses..."
                  isDark={isDark}
                />
              )}
            </div>
          )}

          {/* Location Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Location Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Downtown Clinic"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl border-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? 'bg-slate-800 border-slate-600 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'}`}
              />
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Address
              </label>
              <input
                type="text"
                placeholder="123 Main St, City"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl border-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? 'bg-slate-800 border-slate-600 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'}`}
              />
            </div>
          </div>

          {/* Twilio Number Section */}
          <div className="space-y-4">
            <label className={`flex items-center gap-2 text-sm font-bold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <PhoneCall className="w-4 h-4 text-blue-500" />
              Twilio Number (AI Routing)
            </label>

            {(!editingLoc || !formData.twilio_number) && (
              <div className={`p-5 rounded-xl border-2 space-y-4 ${isDark ? 'bg-gradient-to-br from-slate-800 to-slate-800/50 border-slate-700' : 'bg-gradient-to-br from-slate-50 to-white border-slate-200'}`}>
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl ${isDark ? 'bg-blue-600/20 text-blue-400' : 'bg-blue-100 text-blue-600'}`}>
                    <Search className="w-5 h-5" />
                  </div>
                  <div>
                    <p className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Search & Purchase Number</p>
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Auto-connected to Twilio, Vapi & AI Assistant</p>
                  </div>
                </div>

                <div className="flex flex-row gap-3">
                  <div className="relative flex-shrink-0">
                    <span className={`absolute left-4 top-1/2 -translate-y-1/2 font-mono font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>+1</span>
                    <input
                      type="text"
                      placeholder="415"
                      maxLength={3}
                      value={searchAreaCode}
                      onChange={(e) => setSearchAreaCode(e.target.value.replace(/\D/g, ''))}
                      className={`w-36 pl-12 pr-4 py-3.5 rounded-xl border-2 outline-none focus:ring-2 focus:ring-blue-500 text-center font-mono font-bold text-xl ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-300 text-slate-900'}`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSearchNumbers}
                    disabled={searchingNumbers || searchAreaCode.length < 3}
                    className="flex-1 px-6 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 transition-all"
                  >
                    {searchingNumbers ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                    {searchingNumbers ? 'Searching...' : 'Find Numbers'}
                  </button>
                </div>

                {/* Error Message */}
                {searchError && (
                  <div className={`flex items-center gap-2 p-3 rounded-xl ${isDark ? 'bg-red-900/30 text-red-400' : 'bg-red-50 text-red-600'}`}>
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm">{searchError}</span>
                  </div>
                )}

                {/* Available Numbers Grid */}
                {availableNumbers.length > 0 && (
                  <div className="space-y-3">
                    <p className={`text-sm font-medium flex items-center gap-2 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                      <CheckCircle className="w-4 h-4" />
                      {availableNumbers.length} numbers found — click to select:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1">
                      {availableNumbers.map((num) => {
                        const phoneNumber = num.phoneNumber || num.phone_number || num;
                        const isSelected = formData.twilio_number === phoneNumber;
                        return (
                          <button
                            key={phoneNumber}
                            type="button"
                            onClick={() => selectNumber(phoneNumber)}
                            className={`p-4 rounded-xl border-2 text-left transition-all hover:scale-[1.02] ${isSelected
                              ? (isDark ? 'border-emerald-500 bg-emerald-900/40 ring-2 ring-emerald-500/50' : 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30')
                              : isDark
                                ? 'bg-slate-700/50 border-slate-600 hover:border-blue-500 hover:bg-slate-700'
                                : 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-md'
                              }`}
                          >
                            <div className={`font-mono font-bold text-base ${isDark ? 'text-white' : 'text-slate-900'}`}>
                              {phoneNumber}
                            </div>
                            <div className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                              {num.locality || num.location || 'USA'}{num.region ? `, ${num.region}` : ''}
                            </div>
                            {isSelected && (
                              <div className={`mt-2 text-xs font-medium flex items-center gap-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                                <CheckCircle className="w-3 h-3" /> Selected
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Selected Number Display */}
            {formData.twilio_number && (
              <div className={`p-4 rounded-xl border-2 ${formData.should_purchase
                ? (isDark ? 'border-amber-500/50 bg-amber-900/20' : 'border-amber-400 bg-amber-50')
                : (isDark ? 'border-emerald-500/50 bg-emerald-900/20' : 'border-emerald-400 bg-emerald-50')
                }`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2.5 rounded-xl ${formData.should_purchase ? 'bg-amber-500/20 text-amber-500' : 'bg-emerald-500/20 text-emerald-500'}`}>
                      <Phone className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className={`font-mono font-bold text-lg truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                        {formData.twilio_number}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {formData.should_purchase ? '⚡ Will purchase & auto-connect' : '✓ Already configured'}
                      </p>
                    </div>
                  </div>
                  {formData.should_purchase && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, twilio_number: '', should_purchase: false })}
                      className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${isDark ? 'text-red-400 hover:bg-red-900/30' : 'text-red-600 hover:bg-red-100'}`}
                    >
                      Clear
                    </button>
                  )}
                </div>
                {formData.should_purchase && (
                  <div className={`mt-3 p-3 rounded-lg text-sm ${isDark ? 'bg-amber-900/30 text-amber-300' : 'bg-amber-100 text-amber-700'}`}>
                    💳 ~$1/mo • Auto-connects to Twilio + Vapi + AI Assistant
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Additional Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Public Phone (Display)
              </label>
              <input
                type="text"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl border-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? 'bg-slate-800 border-slate-600 text-white placeholder-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400'}`}
                placeholder="(555) 123-4567"
              />
            </div>
            <div>
              <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Timezone
              </label>
              <select
                value={formData.timezone}
                onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                className={`w-full px-4 py-3 rounded-xl border-2 outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
              >
                <option value="">Select timezone...</option>
                <option value="America/New_York">Eastern (ET)</option>
                <option value="America/Chicago">Central (CT)</option>
                <option value="America/Denver">Mountain (MT)</option>
                <option value="America/Los_Angeles">Pacific (PT)</option>
                <option value="America/Phoenix">Arizona (AZ)</option>
                <option value="Pacific/Honolulu">Hawaii (HT)</option>
              </select>
            </div>
          </div>

          {/* Services Selection */}
          <div className="relative">
            <label className={`block text-sm font-semibold mb-2 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              Services Offered
            </label>
            <button
              type="button"
              onClick={() => setIsServicesDropdownOpen(!isServicesDropdownOpen)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border-2 transition-all ${isDark ? 'bg-slate-800 border-slate-600 text-white hover:border-slate-500' : 'bg-white border-slate-200 text-slate-900 hover:border-slate-300'} ${isServicesDropdownOpen ? (isDark ? '!border-blue-500' : '!border-blue-500') : ''}`}
            >
              <span className="truncate">
                {formData.serviceIds.length === 0
                  ? "Select services..."
                  : `${formData.serviceIds.length} service${formData.serviceIds.length > 1 ? 's' : ''} selected`}
              </span>
              <ChevronDown className={`w-5 h-5 transition-transform ${isServicesDropdownOpen ? 'rotate-180' : ''} ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />
            </button>

            {isServicesDropdownOpen && (
              <div className={`absolute z-10 w-full mt-2 rounded-xl border-2 shadow-xl overflow-hidden ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                <div className={`max-h-56 overflow-y-auto p-2 ${isDark ? 'bg-slate-800/90' : 'bg-slate-50'}`}>
                  {loadingServices ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                    </div>
                  ) : availableServices.length === 0 ? (
                    <p className={`text-sm italic p-4 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      No services found. Add services from the Services page.
                    </p>
                  ) : (
                    availableServices.map(svc => {
                      const svcId = svc.service_id || svc.id;
                      const isSelected = formData.serviceIds.includes(svcId);
                      return (
                        <button
                          key={svcId}
                          type="button"
                          onClick={() => {
                            const ids = isSelected
                              ? formData.serviceIds.filter(id => id !== svcId)
                              : [...formData.serviceIds, svcId];
                            setFormData({ ...formData, serviceIds: ids });
                          }}
                          className={`w-full flex items-center justify-between p-3 rounded-lg border-2 mb-1 transition-all ${isSelected
                            ? (isDark ? 'border-blue-500 bg-blue-900/40 text-blue-300' : 'border-blue-500 bg-blue-50 text-blue-700')
                            : (isDark ? 'border-transparent text-slate-300 hover:bg-slate-700' : 'border-transparent text-slate-600 hover:bg-slate-100')
                            }`}
                        >
                          <span className="text-sm font-semibold truncate pr-2 text-left">{svc.name}</span>
                          {isSelected ? (
                            <CheckSquare className="w-5 h-5 flex-shrink-0 text-blue-500" />
                          ) : (
                            <Square className={`w-5 h-5 flex-shrink-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className={`flex flex-col-reverse sm:flex-row justify-end gap-3 pt-6 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className={`w-full sm:w-auto px-6 py-3 font-semibold rounded-xl transition-all ${isDark ? 'text-slate-300 hover:text-white hover:bg-slate-700 border border-slate-600' : 'text-slate-600 hover:bg-slate-100 border border-slate-300'}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || (isOwner && !editingLoc && !formData.business_id)}
              className="w-full sm:w-auto px-8 py-3 font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 rounded-xl shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
            >
              {saving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {formData.should_purchase ? 'Purchasing...' : 'Saving...'}
                </>
              ) : (
                <>
                  {formData.should_purchase ? '💳 Purchase & Save' : '✓ Save Location'}
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
