'use client';

import { useEffect, useState } from 'react';
import { Activity, Building2, UserPlus, Calendar, PhoneCall, DollarSign, Filter, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface ActivityItem {
  id: string;
  type: 'business_created' | 'agent_added' | 'appointment_booked' | 'call_completed' | 'payment_received';
  title: string;
  description: string;
  timestamp: string;
  businessName?: string;
  agentName?: string;
}

const activityIcons = {
  business_created: Building2,
  agent_added: UserPlus,
  appointment_booked: Calendar,
  call_completed: PhoneCall,
  payment_received: DollarSign,
};

const activityColors = {
  business_created: 'text-blue-600 bg-blue-100',
  agent_added: 'text-green-600 bg-green-100',
  appointment_booked: 'text-purple-600 bg-purple-100',
  call_completed: 'text-orange-600 bg-orange-100',
  payment_received: 'text-emerald-600 bg-emerald-100',
};

export default function OwnerActivityPage() {
  const { showToast } = useToast();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    fetchActivities();
  }, [filter]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      // TODO: Replace with actual API call
      // const response = await ownerService.getActivity({ filter });

      // Mock data for now
      await new Promise(resolve => setTimeout(resolve, 1000));

      const mockActivities: ActivityItem[] = [
        {
          id: '1',
          type: 'agent_added',
          title: 'New Agent Added',
          description: 'Dr. John Smith was added as a new agent for Smith Medical Clinic',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          businessName: 'Smith Medical Clinic',
          agentName: 'Dr. John Smith',
        },
        {
          id: '2',
          type: 'business_created',
          title: 'New Business Created',
          description: 'Test Dental Practice was successfully onboarded to the platform',
          timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
          businessName: 'Test Dental Practice',
        },
        {
          id: '3',
          type: 'appointment_booked',
          title: 'Appointment Booked',
          description: 'New appointment scheduled for Alice Brown at Test Medical Clinic',
          timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
          businessName: 'Test Medical Clinic',
        },
        {
          id: '4',
          type: 'call_completed',
          title: 'Call Completed',
          description: 'AI handled call successfully for Test Dental Practice (Duration: 5m 23s)',
          timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
          businessName: 'Test Dental Practice',
        },
        {
          id: '5',
          type: 'payment_received',
          title: 'Payment Received',
          description: 'Monthly subscription payment of $99 received from Test Medical Clinic',
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
          businessName: 'Test Medical Clinic',
        },
      ];

      setActivities(mockActivities);
    } catch (error: any) {
      showToast('error', error.message || 'Failed to load activities');
    } finally {
      setLoading(false);
    }
  };

  const getRelativeTime = (timestamp: string) => {
    const now = new Date();
    const then = new Date(timestamp);
    const diffMs = now.getTime() - then.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const filteredActivities = filter === 'all'
    ? activities
    : activities.filter(a => a.type === filter);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Platform Activity</h1>
              <p className="text-gray-600">Real-time activity feed across all businesses</p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Today</p>
                <p className="text-2xl font-bold text-gray-900">12</p>
              </div>
              <Activity className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">This Week</p>
                <p className="text-2xl font-bold text-gray-900">87</p>
              </div>
              <Activity className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">This Month</p>
                <p className="text-2xl font-bold text-gray-900">342</p>
              </div>
              <Activity className="w-8 h-8 text-purple-600" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">All Time</p>
                <p className="text-2xl font-bold text-gray-900">1,248</p>
              </div>
              <Activity className="w-8 h-8 text-orange-600" />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 mb-6">
          <div className="flex items-center gap-3 flex-wrap">
            <Filter className="w-5 h-5 text-gray-600" />
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              All Activity
            </button>
            <button
              onClick={() => setFilter('business_created')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${filter === 'business_created'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              Businesses
            </button>
            <button
              onClick={() => setFilter('agent_added')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${filter === 'agent_added'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              Agents
            </button>
            <button
              onClick={() => setFilter('appointment_booked')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${filter === 'appointment_booked'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              Appointments
            </button>
            <button
              onClick={() => setFilter('call_completed')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${filter === 'call_completed'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              Calls
            </button>
            <button
              onClick={() => setFilter('payment_received')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${filter === 'payment_received'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              Payments
            </button>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="text-center py-20">
              <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 font-medium">No activities found</p>
              <p className="text-sm text-gray-400 mt-2">Activity will appear here as actions occur</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredActivities.map((activity) => {
                const Icon = activityIcons[activity.type];
                const colorClass = activityColors[activity.type];

                return (
                  <div key={activity.id} className="p-6 hover:bg-gray-50 transition-all">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClass}`}>
                        <Icon className="w-6 h-6" />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-semibold text-gray-900">{activity.title}</h3>
                            <p className="text-gray-600 mt-1">{activity.description}</p>

                            {activity.businessName && (
                              <div className="mt-2 flex items-center gap-2">
                                <Building2 className="w-4 h-4 text-gray-400" />
                                <span className="text-sm text-gray-500">{activity.businessName}</span>
                              </div>
                            )}
                          </div>

                          <span className="text-sm text-gray-400 whitespace-nowrap">
                            {getRelativeTime(activity.timestamp)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
