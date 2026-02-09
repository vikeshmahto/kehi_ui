'use client';

import { useState, useEffect } from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { integrationService } from '@/lib/api';
import { Link2, Trash2, Calendar, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useSearchParams } from 'next/navigation';

import { Suspense } from 'react';

function IntegrationsContent() {
  const { theme } = useTheme();
  const searchParams = useSearchParams();
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [connectingOutlook, setConnectingOutlook] = useState(false);

  // Check URL callback status
  const status = searchParams.get('status');

  const fetchIntegrations = async () => {
    try {
      setLoading(true);
      const data = await integrationService.list();
      setIntegrations(data);
    } catch (error) {
      console.error('Failed to fetch integrations', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const handleConnectGoogle = async () => {
    try {
      setConnecting(true);
      const { url } = await integrationService.getGoogleAuthUrl(); // Pass locationId if specific
      window.location.href = url;
    } catch (error) {
      console.error('Failed to get auth url', error);
      alert('Failed to initiate Google connection');
      setConnecting(false);
    }
  };

  const handleConnectOutlook = async () => {
    try {
      setConnectingOutlook(true);
      const { url } = await integrationService.getOutlookAuthUrl();
      window.location.href = url;
    } catch (error) {
      console.error('Failed to get outlook auth url', error);
      alert('Failed to initiate Outlook connection');
      setConnectingOutlook(false);
    }
  };

  const handleDisconnect = async (id: string) => {
    if (!confirm('Disconnect this calendar? Sync will stop.')) return;
    try {
      await integrationService.disconnect(id);
      fetchIntegrations();
    } catch (error) {
      console.error('Failed to disconnect', error);
      alert('Failed to disconnect');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className={`text-3xl font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
          Integrations
        </h1>
        <p className={`mt-2 ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
          Connect external tools to sync availability and data.
        </p>
      </div>

      {status === 'success' && (
        <div className="p-4 bg-green-100 text-green-700 rounded-xl flex items-center gap-2">
          <CheckCircle className="w-5 h-5" />
          Successfully connected Google Calendar!
        </div>
      )}
      {status === 'error' && (
        <div className="p-4 bg-red-100 text-red-700 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          Failed to connect Google Calendar.
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Google Calendar Card */}
        <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-4 mb-6">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm border ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
              <Calendar className="w-8 h-8 text-blue-500" />
            </div>
            <div>
              <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Google Calendar</h3>
              <p className="text-xs text-slate-500">Sync appointments & availability</p>
            </div>
          </div>

          {integrations.find(i => i.provider === 'google') ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-green-600 font-bold text-sm bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
                <CheckCircle className="w-4 h-4" />
                <span>Connected</span>
              </div>
              <p className="text-xs text-slate-500">
                Connected on {new Date(integrations.find(i => i.provider === 'google').created_at).toLocaleDateString()}
              </p>
              <button
                onClick={() => handleDisconnect(integrations.find(i => i.provider === 'google').id)}
                className="w-full py-2 flex items-center justify-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors font-bold text-sm"
              >
                <Trash2 className="w-4 h-4" />
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={handleConnectGoogle}
              disabled={connecting}
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
            >
              {connecting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Connect'}
            </button>
          )}

        </div>

        {/* Microsoft Outlook Card */}
        <div className={`p-6 rounded-2xl border ${theme === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="flex items-center gap-4 mb-6">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-sm border ${theme === 'dark' ? 'bg-slate-800 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
              <Calendar className="w-8 h-8 text-blue-600" />
            </div>
            <div>
              <h3 className={`text-lg font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Microsoft Outlook</h3>
              <p className="text-xs text-slate-500">Sync Office 365 appointments</p>
            </div>
          </div>

          {integrations.find(i => i.provider === 'outlook') ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-green-600 font-bold text-sm bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
                <CheckCircle className="w-4 h-4" />
                <span>Connected</span>
              </div>
              <p className="text-xs text-slate-500">
                Connected on {new Date(integrations.find(i => i.provider === 'outlook').created_at).toLocaleDateString()}
              </p>
              <button
                onClick={() => handleDisconnect(integrations.find(i => i.provider === 'outlook').id)}
                className="w-full py-2 flex items-center justify-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors font-bold text-sm"
              >
                <Trash2 className="w-4 h-4" />
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={handleConnectOutlook}
              disabled={connectingOutlook}
              className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
            >
              {connectingOutlook ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Connect'}
            </button>
          )}

        </div>
      </div>
    </div>
  );
}

export default function IntegrationsPage() {
  return (
    <Suspense fallback={<LoadingSpinner />}>
      <IntegrationsContent />
    </Suspense>
  );
}
