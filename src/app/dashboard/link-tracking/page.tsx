/**
 * Link Tracking Dashboard Page
 * Main page for creating and managing tracking links
 */

'use client';

import { useState } from 'react';
import { useLinks, useCreateLink, useDeleteLink } from '@/lib/hooks/useLinkTracking';
import { Link2, Plus, Copy, BarChart3, Trash2, ExternalLink, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function LinkTrackingPage() {
  const [businessId, setBusinessId] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedLink, setSelectedLink] = useState<string | null>(null);

  // Get business ID from localStorage
  useState(() => {
    if (typeof window !== 'undefined') {
      const business = localStorage.getItem('business_info');
      if (business) {
        const parsed = JSON.parse(business);
        setBusinessId(parsed.business_id);
      }
    }
  });

  const { data: links, isLoading, error } = useLinks(businessId);
  const createMutation = useCreateLink(businessId);
  const deleteMutation = useDeleteLink(businessId);

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    // TODO: Show toast notification
    alert('Short URL copied to clipboard!');
  };

  const handleDelete = async (trackingId: string) => {
    if (confirm('Are you sure you want to delete this link?')) {
      try {
        await deleteMutation.mutateAsync(trackingId);
        // TODO: Show success toast
      } catch (err) {
        alert('Failed to delete link');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-600 dark:text-gray-400">Loading links...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <p className="text-red-800 dark:text-red-300">Failed to load links. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3">
            <Link2 className="w-8 h-8 text-blue-600" />
            Link Tracking
          </h1>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            Create short URLs and track click analytics
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md hover:shadow-lg"
        >
          <Plus className="w-5 h-5" />
          Create Link
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Links</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                {links?.length || 0}
              </p>
            </div>
            <Link2 className="w-12 h-12 text-blue-600 opacity-20" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Total Clicks</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                {links?.reduce((sum, link) => sum + (link.total_clicks || 0), 0) || 0}
              </p>
            </div>
            <BarChart3 className="w-12 h-12 text-green-600 opacity-20" />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Avg CTR</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                {links && links.length > 0
                  ? Math.round(
                    links.reduce((sum, link) => sum + (link.total_clicks || 0), 0) / links.length
                  )
                  : 0}
              </p>
            </div>
            <ExternalLink className="w-12 h-12 text-purple-600 opacity-20" />
          </div>
        </div>
      </div>

      {/* Links Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Short URL
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Original URL
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Clicks
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {links && links.length > 0 ? (
                links.map((link) => (
                  <tr key={link.tracking_id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <code className="text-sm font-mono text-blue-600 dark:text-blue-400">
                          {link.short_code}
                        </code>
                        <button
                          onClick={() => handleCopyUrl(link.short_url)}
                          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
                          title="Copy URL"
                        >
                          <Copy className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-gray-100 max-w-xs truncate">
                        {link.original_url}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                        {link.link_type || 'general'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 dark:text-gray-400">
                      {format(new Date(link.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm">
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {link.total_clicks || 0}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400 text-xs ml-1">
                          ({link.unique_visitors || 0} unique)
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setSelectedLink(link.tracking_id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                          title="View Analytics"
                        >
                          <BarChart3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(link.tracking_id)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <Link2 className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-500 dark:text-gray-400">No tracking links yet</p>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Create your first link →
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal - TODO: Extract to separate component */}
      {showCreateModal && (
        <CreateLinkModal
          businessId={businessId}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            // Links will auto-refresh via React Query
          }}
        />
      )}

      {/* Stats Modal - TODO: Extract to separate component */}
      {selectedLink && (
        <LinkStatsModal
          trackingId={selectedLink}
          onClose={() => setSelectedLink(null)}
        />
      )}
    </div>
  );
}

// Import modal components
import CreateLinkModal from '@/components/modals/CreateLinkModal';
import LinkStatsModal from '@/components/modals/LinkStatsModal';
