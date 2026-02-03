'use client';

import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Star, FlaskConical, Loader2, RefreshCw, Calendar } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface FunnelData {
  calls_started: number;
  intents_detected: number;
  appointments_offered: number;
  appointments_booked: number;
  booking_rate: number;
}

interface ReviewsSummary {
  total_reviews: number;
  avg_rating: number;
  positive_count: number;
  neutral_count: number;
  negative_count: number;
  avg_sentiment: number;
}

interface ABTest {
  test_id: string;
  name: string;
  description: string;
  status: string;
  created_at: string;
}

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [funnel, setFunnel] = useState<FunnelData | null>(null);
  const [reviews, setReviews] = useState<ReviewsSummary | null>(null);
  const [abTests, setAbTests] = useState<ABTest[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState('30');

  useEffect(() => {
    // Get businessId from business_info (same as other dashboard pages)
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadData(bizId);
        } else {
          setLoading(false);
        }
      } catch (e) {
        console.error('Error parsing business_info:', e);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, [dateRange]);

  const loadData = async (bizId: string) => {
    setLoading(true);
    try {
      const endDate = new Date().toISOString();
      const startDate = new Date(Date.now() - parseInt(dateRange) * 24 * 60 * 60 * 1000).toISOString();

      const [funnelRes, reviewsRes, testsRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/analytics/funnel?start_date=${startDate}&end_date=${endDate}`),
        apiClient.get(`/businesses/${bizId}/analytics/reviews?start_date=${startDate}&end_date=${endDate}`),
        apiClient.get(`/businesses/${bizId}/ab-tests`)
      ]);

      if (funnelRes.data.success) setFunnel(funnelRes.data.data.conversions);
      if (reviewsRes.data.success) setReviews(reviewsRes.data.data);
      if (testsRes.data.success) setAbTests(testsRes.data.data);
    } catch (err) {
      console.error('Analytics load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const FunnelBar = ({ label, value, max, color }: { label: string; value: number; max: number; color: string }) => {
    const width = max > 0 ? Math.max((value / max) * 100, 5) : 5;
    return (
      <div className="mb-4">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-slate-600 dark:text-slate-400">{label}</span>
          <span className="font-bold text-slate-800 dark:text-white">{value}</span>
        </div>
        <div className="h-8 bg-slate-100 dark:bg-slate-700 rounded-lg overflow-hidden">
          <div
            className={`h-full ${color} transition-all duration-500 rounded-lg flex items-center justify-end pr-2`}
            style={{ width: `${width}%` }}
          >
            {width > 20 && <span className="text-xs text-white font-medium">{Math.round(width)}%</span>}
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!businessId) {
    return (
      <div className="p-6 text-center text-slate-500">
        <p>No business selected. Please select a business from your profile.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-blue-600" />
            Advanced Analytics
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Track conversions, sentiment, and experiments</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="flex-1 md:flex-none px-3 py-2 border rounded-lg bg-white dark:bg-slate-800 dark:border-slate-600"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
          <button
            onClick={() => loadData(businessId!)}
            className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
              <TrendingUp className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Booking Rate</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{funnel?.booking_rate || 0}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
              <Calendar className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Appointments</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{funnel?.appointments_booked || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl">
              <Star className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Avg Rating</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{reviews?.avg_rating || '-'}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
              <FlaskConical className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Active Tests</p>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{abTests.filter(t => t.status === 'running').length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Funnel Visualization */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Conversion Funnel</h2>
        {funnel ? (
          <div className="max-w-xl">
            <FunnelBar label="Calls Started" value={funnel.calls_started} max={funnel.calls_started} color="bg-blue-500" />
            <FunnelBar label="Intent Detected" value={funnel.intents_detected} max={funnel.calls_started} color="bg-indigo-500" />
            <FunnelBar label="Appointment Offered" value={funnel.appointments_offered} max={funnel.calls_started} color="bg-purple-500" />
            <FunnelBar label="Appointment Booked" value={funnel.appointments_booked} max={funnel.calls_started} color="bg-green-500" />
          </div>
        ) : (
          <p className="text-slate-500">No funnel data available yet. Make some calls to see analytics.</p>
        )}
      </div>

      {/* Sentiment & Reviews */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Sentiment Analysis</h2>
          {reviews && reviews.total_reviews > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-green-600">Positive</span>
                    <span>{reviews.positive_count}</span>
                  </div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-green-500" style={{ width: `${(reviews.positive_count / reviews.total_reviews) * 100}%` }} />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-500">Neutral</span>
                    <span>{reviews.neutral_count}</span>
                  </div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-400" style={{ width: `${(reviews.neutral_count / reviews.total_reviews) * 100}%` }} />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-red-600">Negative</span>
                    <span>{reviews.negative_count}</span>
                  </div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-red-500" style={{ width: `${(reviews.negative_count / reviews.total_reviews) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-slate-500">No reviews yet. Collect feedback to see sentiment analysis.</p>
          )}
        </div>

        {/* A/B Tests */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">A/B Tests</h2>
          {abTests.length > 0 ? (
            <div className="space-y-3">
              {abTests.slice(0, 5).map((test) => (
                <div key={test.test_id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
                  <div>
                    <p className="font-medium text-slate-800 dark:text-white">{test.name}</p>
                    <p className="text-xs text-slate-500">{test.description || 'No description'}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${test.status === 'running' ? 'bg-green-100 text-green-700' :
                    test.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                    {test.status}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-500">No A/B tests yet. Create experiments to optimize your AI.</p>
          )}
        </div>
      </div>
    </div>
  );
}
