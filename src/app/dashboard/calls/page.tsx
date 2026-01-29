'use client';

import { useState, useEffect } from 'react';
import { Phone, Search, Filter, Download, Eye, PhoneCall, Clock, User, Loader2 } from 'lucide-react';
import { dashboardService } from '@/lib/api';

interface Call {
  id: string;
  caller: string;
  callerName?: string;
  time: string;
  duration: string;
  outcome: 'Booked' | 'Voicemail' | 'Transferred' | 'FAQ' | 'Failed';
  transcript?: string;
  appointmentBooked?: boolean;
}

export default function CallLogsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterOutcome, setFilterOutcome] = useState('all');
  const [selectedCall, setSelectedCall] = useState<Call | null>(null);
  const [calls, setCalls] = useState<Call[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [pagination, setPagination] = useState<{ total: number, totalPages: number } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch calls on mount
  useEffect(() => {
    const loadCalls = async () => {
      try {
        const storedInfo = localStorage.getItem('business_info');
        if (storedInfo) {
          const business = JSON.parse(storedInfo);
          const bizId = business.id || business._id || business.business_id;

          if (!bizId) {
            console.error('No business ID found:', business);
            return;
          }

          setIsLoading(true);
          const response = await dashboardService.getCalls(bizId, { limit: 10, page: currentPage, search: searchQuery || undefined });

          // Handle new paginated response format
          let data = [];

          if (response && response.calls && Array.isArray(response.calls)) {
            // New Format
            data = response.calls;
            setPagination({
              total: response.pagination.total,
              totalPages: response.pagination.totalPages
            });
          } else if (Array.isArray(response)) {
            // Old Format/Fallback
            data = response;
          } else if ((response as any)?.data || (response as any)?.calls) {
            data = (response as any).data || (response as any).calls || [];
          }

          if (Array.isArray(data)) {
            // Map API response to local format
            setCalls(data.map((c: any) => ({
              id: c.id,
              // Prioritize phone number for display
              caller: c.phone_number || c.caller_phone || '',
              // Prioritize patient name, then fallback
              callerName: c.patient_name || c.caller_name || c.caller_phone || 'Unknown Caller',
              time: c.start_time ? new Date(c.start_time).toLocaleString() : 'Unknown',
              duration: formatDuration(c.duration_seconds || 0),
              outcome: mapOutcome(c.outcome),
              transcript: c.transcript || c.summary,
              appointmentBooked: c.outcome === 'booked',
            })));
          }
        }
      } catch (err) {
        console.error('Failed to load calls:', err);
        // Fallback to empty array
        setCalls([]);
      } finally {
        setIsLoading(false);
      }
    };
    loadCalls();
  }, [searchQuery, currentPage]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const mapOutcome = (outcome: string): Call['outcome'] => {
    const mapping: Record<string, Call['outcome']> = {
      'booked': 'Booked',
      'voicemail': 'Voicemail',
      'transferred': 'Transferred',
      'faq': 'FAQ',
      'failed': 'Failed',
    };
    return mapping[outcome?.toLowerCase()] || 'FAQ';
  };

  const filteredCalls = calls.filter(call => {
    const matchesSearch =
      call.caller.includes(searchQuery) ||
      call.callerName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterOutcome === 'all' || call.outcome === filterOutcome;
    return matchesSearch && matchesFilter;
  });

  const getOutcomeColor = (outcome: string) => {
    switch (outcome) {
      case 'Booked':
        return 'bg-green-100 text-green-700';
      case 'Transferred':
        return 'bg-blue-100 text-blue-700';
      case 'FAQ':
        return 'bg-purple-100 text-purple-700';
      case 'Voicemail':
        return 'bg-gray-100 text-gray-700';
      case 'Failed':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Call Logs</h1>
          <p className="text-gray-600">View all calls handled by your AI secretary</p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-blue-100 text-blue-700 rounded-xl font-semibold hover:bg-blue-200 transition-all">
          <Download className="w-5 h-5" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-6 shadow-lg">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by phone or name..."
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            />
          </div>

          {/* Filter by Outcome */}
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <select
              value={filterOutcome}
              onChange={(e) => setFilterOutcome(e.target.value)}
              className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
            >
              <option value="all">All Outcomes</option>
              <option value="Booked">Booked</option>
              <option value="Transferred">Transferred</option>
              <option value="FAQ">FAQ</option>
              <option value="Voicemail">Voicemail</option>
              <option value="Failed">Failed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Calls List */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Caller</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Time</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Duration</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Outcome</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCalls.map((call) => (
                <tr key={call.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                        <User className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{call.callerName || 'Unknown'}</p>
                        <p className="text-sm text-gray-500">{call.caller}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="w-4 h-4" />
                      {call.time}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-600">{call.duration}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getOutcomeColor(call.outcome)}`}>
                      {call.outcome}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => setSelectedCall(call)}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg font-semibold hover:bg-blue-100 transition-all"
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredCalls.length === 0 && (
            <div className="text-center py-12">
              <PhoneCall className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No calls found matching your criteria</p>
            </div>
          )}
        </div>

        {/* Pagination Controls */}
        <div className="px-6 py-4 flex items-center justify-between border-t border-gray-100">
          <div className="text-sm text-gray-500">
            Showing <span className="font-medium">{calls.length}</span> of <span className="font-medium">{pagination?.total || 0}</span> results
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="px-4 py-2 text-sm font-medium border rounded-lg bg-gray-50">
              Page {currentPage} of {pagination?.totalPages || 1}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(pagination?.totalPages || 1, p + 1))}
              disabled={currentPage >= (pagination?.totalPages || 1)}
              className="px-4 py-2 border rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Call Detail Modal */}
      {selectedCall && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900">Call Details</h3>
              <button
                onClick={() => setSelectedCall(null)}
                className="px-4 py-2 bg-gray-100 rounded-xl hover:bg-gray-200 transition-all"
              >
                Close
              </button>
            </div>

            <div className="space-y-6">
              {/* Caller Info */}
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Caller</p>
                  <p className="text-lg font-bold text-gray-900">{selectedCall.callerName || 'Unknown'}</p>
                  <p className="text-sm text-gray-500">{selectedCall.caller}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Outcome</p>
                  <span className={`inline-block px-4 py-2 rounded-xl text-sm font-semibold ${getOutcomeColor(selectedCall.outcome)}`}>
                    {selectedCall.outcome}
                  </span>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Time</p>
                  <p className="text-gray-900">{selectedCall.time}</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-1">Duration</p>
                  <p className="text-gray-900">{selectedCall.duration}</p>
                </div>
              </div>

              {/* Transcript */}
              {selectedCall.transcript && (
                <div>
                  <p className="text-sm font-semibold text-gray-600 mb-2">Transcript</p>
                  <div className="bg-gray-50 rounded-xl p-4 border-2 border-gray-200">
                    <p className="text-gray-700">{selectedCall.transcript}</p>
                  </div>
                </div>
              )}

              {/* Appointment Info */}
              {selectedCall.appointmentBooked && (
                <div className="bg-green-50 border-2 border-green-200 rounded-xl p-4">
                  <p className="text-green-800 font-semibold">✓ Appointment Booked</p>
                  <p className="text-sm text-green-700 mt-1">This call resulted in a successful appointment booking</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
