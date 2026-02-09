'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Edit2, Trash2, Save, X, CheckCircle, Loader2, MapPin, CheckSquare, Square, ArrowLeft } from 'lucide-react';
import { servicesService, Service as ApiService, locationService } from '@/lib/api';

interface Service {
  id: string;
  service_id?: string;
  name: string;
  description: string;
  duration: number;
  active: boolean;
  locationIds?: number[];
  location_ids?: number[];
}

export default function ServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);

  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', duration: 30, locationIds: [] as number[] });
  const [locations, setLocations] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);

  // Fetch services on mount
  useEffect(() => {
    const loadServices = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;
          setBusinessId(bizId);

          if (!bizId) {
            console.error('No business ID found:', business);
            return;
          }

          // Fetch services from API
          const [response, locResponse] = await Promise.all([
            servicesService.list(bizId),
            locationService.list()
          ]);
          console.log('Services loaded:', response);
          setLocations(locResponse);

          // Handle different API response formats
          const data = Array.isArray(response) ? response : ((response as any)?.data || (response as any)?.services || []);
          if (Array.isArray(data)) {
            setServices(data.map((s: any, idx: number) => ({
              id: s.service_id || s.id || s._id || `temp-${idx}`,
              name: s.name || 'Unnamed Service',
              description: s.description || '',
              duration: s.duration_minutes || s.duration || 30,
              active: s.active !== false,
              location_ids: s.location_ids || []
            })));
          }
        }
      } catch (err) {
        console.error('Failed to load services:', err);
        // Fallback to dummy data
        setServices([
          { id: '1', name: 'General Checkup', description: 'Routine examination', duration: 30, active: true },
          { id: '2', name: 'Teeth Cleaning', description: 'Professional cleaning', duration: 45, active: true },
        ]);
      } finally {
        setIsLoading(false);
      }
    };
    loadServices();
  }, []);

  const handleAdd = async () => {
    if (!businessId) return;
    setSaving(true);

    try {
      // --- REAL API CALL ---
      const created = await servicesService.create(businessId, {
        name: formData.name,
        description: formData.description,
        duration_minutes: formData.duration,
        active: true,
        locationIds: formData.locationIds
      });

      const newService: Service = {
        id: created.service_id || created.id,
        name: created.name,
        description: created.description || '',
        duration: created.duration_minutes,
        active: created.active,
        location_ids: formData.locationIds
      };
      setServices([...services, newService]);
    } catch (err) {
      console.error('Failed to add service:', err);
      // Fallback: Add locally with temp ID
      const newService: Service = {
        id: Date.now().toString(),
        name: formData.name,
        description: formData.description,
        duration: formData.duration,
        active: true,
      };
      setServices([...services, newService]);
    } finally {
      setFormData({ name: '', description: '', duration: 30, locationIds: [] });
      setAdding(false);
      setSaving(false);
    }
  };

  const handleEdit = (id: string) => {
    const service = services.find(s => s.id === id);
    if (service) {
      setFormData({
        name: service.name,
        description: service.description,
        duration: service.duration,
        locationIds: service.location_ids || []
      });
      setEditing(id);
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    setSaving(true);

    try {
      // --- REAL API CALL ---
      await servicesService.update(editing, {
        name: formData.name,
        description: formData.description,
        duration_minutes: formData.duration,
        locationIds: formData.locationIds
      });

      setServices(services.map(s =>
        s.id === editing
          ? { ...s, name: formData.name, description: formData.description, duration: formData.duration, location_ids: formData.locationIds }
          : s
      ));
    } catch (err) {
      console.error('Failed to update service:', err);
      // Update locally anyway
      setServices(services.map(s =>
        s.id === editing
          ? { ...s, name: formData.name, description: formData.description, duration: formData.duration }
          : s
      ));
    } finally {
      setEditing(null);
      setFormData({ name: '', description: '', duration: 30, locationIds: [] });
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this service?')) return;

    try {
      // --- REAL API CALL ---
      await servicesService.delete(id);
      setServices(services.filter(s => s.id !== id));
    } catch (err) {
      console.error('Failed to delete service:', err);
      // Remove locally anyway
      setServices(services.filter(s => s.id !== id));
    }
  };

  const handleToggleActive = async (id: string) => {
    const service = services.find(s => s.id === id);
    if (!service) return;

    try {
      // --- REAL API CALL ---
      await servicesService.update(id, { active: !service.active });
      setServices(services.map(s => s.id === id ? { ...s, active: !s.active } : s));
    } catch (err) {
      console.error('Failed to toggle service:', err);
      // Toggle locally anyway
      setServices(services.map(s => s.id === id ? { ...s, active: !s.active } : s));
    }
  };

  return (
    <div className="max-w-6xl space-y-6 relative">
      {/* Back Button - Top Left Corner */}
      <button
        onClick={() => router.push('/dashboard')}
        className="absolute -top-12 -left-2 group flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 hover:from-indigo-50 hover:to-blue-50 dark:hover:from-indigo-900/30 dark:hover:to-blue-900/30 border border-slate-200 dark:border-slate-600 rounded-xl shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105 z-10"
        title="Back to Dashboard"
      >
        <ArrowLeft className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">Back</span>
      </button>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1">
          <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-tight">Services Management</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm md:text-base font-medium">Manage the services your AI secretary can book</p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 whitespace-nowrap"
        >
          <Plus className="w-5 h-5" />
          Add Service
        </button>
      </div>

      {/* Add/Edit Form Modal */}
      {(adding || editing) && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] p-8 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 relative">
            <button
              onClick={() => {
                setAdding(false);
                setEditing(null);
                setFormData({ name: '', description: '', duration: 30, locationIds: [] });
              }}
              className="absolute top-4 right-4 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-6 uppercase tracking-tight pr-12">
              {adding ? 'Add New Service' : 'Edit Service'}
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">Service Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                  placeholder="General Checkup"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none dark:text-white font-medium"
                  placeholder="Brief description of the service"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">Duration (minutes)</label>
                <select
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white font-bold"
                >
                  <option value={15}>15 minutes</option>
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={90}>1.5 hours</option>
                  <option value={120}>2 hours</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-widest">Available At</label>
                <div className="space-y-2 max-h-40 overflow-y-auto p-1 bg-slate-50 dark:bg-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-700">
                  {locations.length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic p-2">No locations. Services will be global.</p>
                  ) : (
                    locations.map(loc => (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          const ids = formData.locationIds.includes(loc.id)
                            ? formData.locationIds.filter(id => id !== loc.id)
                            : [...formData.locationIds, loc.id];
                          setFormData({ ...formData, locationIds: ids });
                        }}
                        className={`w-full flex items-center justify-between p-2 rounded-lg border-2 transition-all ${formData.locationIds.includes(loc.id)
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
                          : 'border-transparent text-slate-600 dark:text-slate-400'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3 h-3" />
                          <span className="text-xs font-bold">{loc.name}</span>
                        </div>
                        {formData.locationIds.includes(loc.id) ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 opacity-20" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setAdding(false);
                  setEditing(null);
                  setFormData({ name: '', description: '', duration: 30, locationIds: [] });
                }}
                className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={adding ? handleAdd : handleSaveEdit}
                disabled={!formData.name}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                {adding ? 'Add' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Services Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {services.map((service, index) => (
          <div
            key={service.id || `service-${index}`}
            className={`bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-slate-200/50 dark:border-slate-800 hover:shadow-xl transition-all ${!service.active ? 'opacity-60 grayscale' : ''
              }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">{service.name}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{service.description}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${service.active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}>
                {service.active ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-6">
              <div className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-lg text-xs font-black uppercase tracking-wider border border-blue-200 dark:border-blue-800">
                {service.duration} min
              </div>
              {service.location_ids && service.location_ids.length > 0 && (
                <div className="flex -space-x-2">
                  {service.location_ids.map((locId, i) => {
                    const loc = locations.find(l => l.id === locId);
                    if (!loc) return null;
                    return (
                      <div
                        key={locId}
                        className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center"
                        title={loc.name}
                      >
                        <MapPin className="w-3 h-3 text-slate-500" />
                      </div>
                    );
                  })}
                </div>
              )}
              {service.location_ids && service.location_ids.length > 0 && (
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {service.location_ids.length === locations.length ? 'All Sites' : `${service.location_ids.length} Sites`}
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(service.id)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-all text-sm"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={() => handleToggleActive(service.id)}
                className={`flex-1 px-4 py-2 rounded-xl font-bold transition-all text-sm ${service.active
                  ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50'
                  : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50'
                  }`}
              >
                {service.active ? 'Deactivate' : 'Activate'}
              </button>
              <button
                onClick={() => handleDelete(service.id)}
                className="px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl font-bold hover:bg-red-200 dark:hover:bg-red-900/50 transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {services.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-500 dark:text-slate-400 mb-4 font-medium">No services yet. Add your first service to get started!</p>
        </div>
      )}
    </div>
  );
}
