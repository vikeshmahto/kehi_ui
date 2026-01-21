'use client';

import { useState, useEffect } from 'react';
import { Building2, Mail, Phone, MapPin, Clock, Save, Loader2, CheckCircle, Upload } from 'lucide-react';
import { businessService, scheduleService, Business } from '@/lib/api';

export default function BusinessProfilePage() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [businessId, setBusinessId] = useState<string | null>(null);

  const [profile, setProfile] = useState({
    businessName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    timezone: 'America/New_York',
    website: '',
  });

  const [hours, setHours] = useState({
    monday: { open: '09:00', close: '17:00', closed: false },
    tuesday: { open: '09:00', close: '17:00', closed: false },
    wednesday: { open: '09:00', close: '17:00', closed: false },
    thursday: { open: '09:00', close: '17:00', closed: false },
    friday: { open: '09:00', close: '17:00', closed: false },
    saturday: { open: '10:00', close: '14:00', closed: false },
    sunday: { open: '00:00', close: '00:00', closed: true },
  });

  // Fetch business profile on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        // Get business ID from localStorage
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;
          setBusinessId(bizId);

          if (!bizId) {
            console.error('No business ID found:', business);
            return;
          }

          // Fetch full profile from API
          const response = await businessService.getProfile(bizId);

          // Handle different API response formats
          const data = (response as any)?.data || (response as any)?.business || response || {};
          let address = data.address || data.address_json || {};

          // Handle case where address might be a JSON string
          if (typeof address === 'string') {
            try {
              address = JSON.parse(address);
            } catch (e) {
              console.log('Could not parse address string', e);
              // If it's a simple string, maybe it's just the street address?
              address = { street: address };
            }
          }

          console.log('Profile loaded:', data);
          console.log('Address object:', address);

          setProfile({
            businessName: data.name || data.business_name || data.businessName || '',
            email: data.email || '',
            phone: data.phone || data.phone_number || '',
            address: address.street || address.street_address || address.address || address.line1 || data.street || data.address_line_1 || '',
            city: address.city || data.city || '',
            state: address.state || address.province || address.region || data.state || '',
            zip: address.zip || address.zip_code || address.zipcode || address.postal_code || data.zip || data.zip_code || data.postal_code || '',
            timezone: data.timezone || 'America/Los_Angeles',
            website: data.website || data.url || data.homepage || '',
          });

          // Fetch schedule (business hours)
          try {
            // Check if schedule is already in the main response
            const mainSchedule = data.schedule_settings || data.schedule;
            if (mainSchedule?.weekly_hours) {
              setHours(prevHours => ({
                ...prevHours,
                ...mainSchedule.weekly_hours
              }));
            } else {
              // Otherwise fetch from separate endpoint
              const scheduleResponse = await scheduleService.get(bizId);
              const scheduleData = (scheduleResponse as any)?.data || (scheduleResponse as any)?.schedule || scheduleResponse || {};
              const weeklyHours = scheduleData.weekly_hours || scheduleData.weeklyHours || {};

              if (Object.keys(weeklyHours).length > 0) {
                setHours(prevHours => ({
                  ...prevHours,
                  ...weeklyHours
                }));
              }
            }
          } catch (scheduleErr) {
            console.log('Schedule API not available or failed:', scheduleErr);
          }
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
        // Use dummy data as fallback if API fails
        setProfile({
          businessName: 'ABC Dental Clinic',
          email: 'contact@abcdental.com',
          phone: '+1 (234) 567-8900',
          address: '123 Main St, Suite 100',
          city: 'New York',
          state: 'NY',
          zip: '10001',
          timezone: 'America/New_York',
          website: 'https://abcdental.com',
        });
      } finally {
        setIsLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleSave = async () => {
    if (!businessId) {
      setError('Business ID not found. Please log in again.');
      return;
    }

    setLoading(true);
    setSuccess(false);
    setError(null);

    try {
      // --- REAL API CALL ---
      // Send both flat and nested structure to be safe with different backend expectations
      const addressData = {
        street: profile.address,
        city: profile.city,
        state: profile.state,
        zip: profile.zip,
      };

      await businessService.updateProfile(businessId, {
        name: profile.businessName,
        email: profile.email,
        phone: profile.phone,
        website: profile.website,
        timezone: profile.timezone,
        // Send in multiple formats to catch all backend cases
        address: addressData,
        address_json: addressData, // Added this field
        ...addressData // Spread flat fields
      } as any);

      // Update Schedule
      await scheduleService.update(businessId, {
        weekly_hours: hours,
        timezone: profile.timezone // Also update timezone in schedule if needed
      } as any);

      // Update localStorage with new info
      const storedInfo = localStorage.getItem('business_info');
      if (storedInfo) {
        const business = JSON.parse(storedInfo);
        business.name = profile.businessName;
        localStorage.setItem('business_info', JSON.stringify(business));
      }

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Save Error:', err);
      setError(err.response?.data?.message || 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Business Profile</h1>
        <p className="text-gray-600">Manage your business information and settings</p>
      </div>

      {success && (
        <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-600" />
          <p className="text-green-800 font-semibold">Profile updated successfully!</p>
        </div>
      )}

      {/* Business Details */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Building2 className="w-6 h-6 text-blue-600" />
          Business Details
        </h2>

        <div className="space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Business Name</label>
              <input
                type="text"
                value={profile.businessName}
                onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Email</label>
              <input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Phone Number</label>
              <input
                type="tel"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">Website</label>
              <input
                type="url"
                value={profile.website}
                onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Street Address</label>
            <input
              type="text"
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">City</label>
              <input
                type="text"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">State</label>
              <input
                type="text"
                value={profile.state}
                onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-2">ZIP Code</label>
              <input
                type="text"
                value={profile.zip}
                onChange={(e) => setProfile({ ...profile, zip: e.target.value })}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-900 mb-2">Timezone</label>
            <select
              value={profile.timezone}
              onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            >
              <option value="America/New_York">Eastern Time (ET)</option>
              <option value="America/Chicago">Central Time (CT)</option>
              <option value="America/Denver">Mountain Time (MT)</option>
              <option value="America/Los_Angeles">Pacific Time (PT)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Business Hours */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Clock className="w-6 h-6 text-purple-600" />
          Business Hours
        </h2>

        <div className="space-y-4">
          {Object.entries(hours).map(([day, time]) => (
            <div key={day} className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 pb-4 border-b border-gray-100 last:border-0">
              <div className="min-w-[100px]">
                <p className="font-bold text-gray-900 capitalize">{day}</p>
              </div>

              {time.closed ? (
                <div className="flex-1">
                  <span className="text-gray-500">Closed</span>
                </div>
              ) : (
                <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                  <input
                    type="time"
                    value={time.open}
                    onChange={(e) => setHours({ ...hours, [day]: { ...time, open: e.target.value } })}
                    className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
                  />
                  <span className="text-gray-500 hidden sm:inline">to</span>
                  <input
                    type="time"
                    value={time.close}
                    onChange={(e) => setHours({ ...hours, [day]: { ...time, close: e.target.value } })}
                    className="w-full sm:w-auto px-3 py-2 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all text-sm"
                  />
                </div>
              )}

              <button
                onClick={() => setHours({ ...hours, [day]: { ...time, closed: !time.closed } })}
                className={`w-full sm:w-auto px-4 py-2 rounded-xl font-semibold transition-all text-sm ${time.closed
                  ? 'bg-green-100 text-green-700 hover:bg-green-200'
                  : 'bg-red-100 text-red-700 hover:bg-red-200'
                  }`}
              >
                {time.closed ? 'Open' : 'Close'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </div>
  );
}
