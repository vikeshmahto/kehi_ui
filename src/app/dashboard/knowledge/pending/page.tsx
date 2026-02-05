'use client';

import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Edit3, Loader2, AlertCircle, Clock, Sparkles } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface ExtractedFAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  confidence: number;
  autoExtracted: boolean;
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  extractedAt: string;
}

interface PendingApproval {
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  faqs: ExtractedFAQ[];
  businessHours?: any;
  services?: any[];
  policies?: any[];
  extractedAt: string;
  tokensUsed: number;
}

export default function KnowledgeApprovalPage() {
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editedContent, setEditedContent] = useState({ question: '', answer: '' });

  // Fetch pending approvals
  const { data: pending, isLoading } = useQuery({
    queryKey: ['knowledge-pending'],
    queryFn: async () => {
      const response = await apiClient.get('/portal/knowledge/pending');
      return response.data as PendingApproval[];
    }
  });

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: async (faqIds: string[]) => {
      await apiClient.post('/portal/knowledge/approve', { faqIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-pending'] });
      setSelectedIds(new Set());
    }
  });

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: async ({ faqIds, reason }: { faqIds: string[]; reason: string }) => {
      await apiClient.post('/portal/knowledge/reject', { faqIds, reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-pending'] });
      setSelectedIds(new Set());
    }
  });

  // Update mutation (for inline edits)
  const updateMutation = useMutation({
    mutationFn: async ({ id, question, answer }: { id: string; question: string; answer: string }) => {
      await apiClient.patch(`/portal/knowledge/${id}`, { question, answer });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['knowledge-pending'] });
      setEditingId(null);
    }
  });

  const handleApprove = (faqId: string) => {
    approveMutation.mutate([faqId]);
  };

  const handleReject = (faqId: string) => {
    const reason = prompt('Reason for rejection (optional):');
    rejectMutation.mutate({ faqIds: [faqId], reason: reason || 'Not relevant' });
  };

  const handleBulkApprove = () => {
    if (selectedIds.size === 0) return;
    if (confirm(`Approve ${selectedIds.size} items?`)) {
      approveMutation.mutate(Array.from(selectedIds));
    }
  };

  const handleBulkReject = () => {
    if (selectedIds.size === 0) return;
    const reason = prompt(`Reject ${selectedIds.size} items. Reason:`);
    if (reason) {
      rejectMutation.mutate({ faqIds: Array.from(selectedIds), reason });
    }
  };

  const handleEdit = (faq: ExtractedFAQ) => {
    setEditingId(faq.id);
    setEditedContent({ question: faq.question, answer: faq.answer });
  };

  const handleSaveEdit = () => {
    if (!editingId) return;
    updateMutation.mutate({
      id: editingId,
      question: editedContent.question,
      answer: editedContent.answer
    });
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-50';
    if (confidence >= 0.5) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      services: '🏥',
      hours: '🕐',
      pricing: '💰',
      policies: '📋',
      contact: '📞',
      general: '❓'
    };
    return icons[category] || '❓';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <span className="ml-3 text-gray-600">Loading pending approvals...</span>
      </div>
    );
  }

  const totalPending = pending?.reduce((sum, p) => sum + p.faqs.length, 0) || 0;
  const highConfidence = pending?.reduce((sum, p) =>
    sum + p.faqs.filter(f => f.confidence >= 0.8).length, 0) || 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <Sparkles className="w-8 h-8 text-indigo-600" />
              Knowledge Approval Queue
            </h1>
            <p className="mt-2 text-gray-600 dark:text-gray-400">
              Review AI-extracted knowledge before it goes live
            </p>
          </div>

          {/* Stats */}
          <div className="flex gap-6">
            <div className="text-center">
              <div className="text-3xl font-bold text-indigo-600">{totalPending}</div>
              <div className="text-sm text-gray-600">Pending</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600">{highConfidence}</div>
              <div className="text-sm text-gray-600">High Confidence</div>
            </div>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedIds.size > 0 && (
          <div className="mt-4 p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg flex items-center justify-between">
            <span className="text-sm font-medium text-indigo-900 dark:text-indigo-100">
              {selectedIds.size} items selected
            </span>
            <div className="flex gap-3">
              <button
                onClick={handleBulkApprove}
                disabled={approveMutation.isPending}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Approve All
              </button>
              <button
                onClick={handleBulkReject}
                disabled={rejectMutation.isPending}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                Reject All
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Approval Cards */}
      {totalPending === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            All caught up!
          </h3>
          <p className="text-gray-600 dark:text-gray-400">
            No pending knowledge approvals at the moment.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {pending?.map((source) => (
            <div key={source.sourceId} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
              {/* Source Header */}
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {source.sourceName}
                    </h2>
                    <a
                      href={source.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-indigo-600 hover:underline"
                    >
                      {source.sourceUrl}
                    </a>
                    <div className="mt-2 flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {new Date(source.extractedAt).toLocaleString()}
                      </span>
                      <span>{source.faqs.length} FAQs</span>
                      <span>{source.tokensUsed} tokens used</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* FAQ List */}
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {source.faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className={`p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${selectedIds.has(faq.id) ? 'bg-indigo-50 dark:bg-indigo-900/20' : ''
                      }`}
                  >
                    <div className="flex gap-4">
                      {/* Checkbox */}
                      <input
                        type="checkbox"
                        checked={selectedIds.has(faq.id)}
                        onChange={() => toggleSelect(faq.id)}
                        className="mt-1 w-5 h-5 text-indigo-600 rounded"
                      />

                      {/* Content */}
                      <div className="flex-1">
                        {editingId === faq.id ? (
                          // Edit Mode
                          <div className="space-y-3">
                            <input
                              type="text"
                              value={editedContent.question}
                              onChange={(e) => setEditedContent(prev => ({ ...prev, question: e.target.value }))}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                              placeholder="Question"
                            />
                            <textarea
                              value={editedContent.answer}
                              onChange={(e) => setEditedContent(prev => ({ ...prev, answer: e.target.value }))}
                              rows={4}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                              placeholder="Answer"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={handleSaveEdit}
                                disabled={updateMutation.isPending}
                                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingId(null)}
                                className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          // View Mode
                          <>
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="text-2xl">{getCategoryIcon(faq.category)}</span>
                                <span className="text-xs font-medium text-gray-500 uppercase">
                                  {faq.category}
                                </span>
                                <span className={`text-xs font-semibold px-2 py-1 rounded-full ${getConfidenceColor(faq.confidence)}`}>
                                  {(faq.confidence * 100).toFixed(0)}% confidence
                                </span>
                              </div>
                            </div>

                            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                              Q: {faq.question}
                            </h3>
                            <p className="text-gray-700 dark:text-gray-300 mb-4">
                              A: {faq.answer}
                            </p>

                            {/* Actions */}
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleApprove(faq.id)}
                                disabled={approveMutation.isPending}
                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2 text-sm"
                              >
                                <CheckCircle className="w-4 h-4" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleEdit(faq)}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 text-sm"
                              >
                                <Edit3 className="w-4 h-4" />
                                Edit
                              </button>
                              <button
                                onClick={() => handleReject(faq.id)}
                                disabled={rejectMutation.isPending}
                                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2 text-sm"
                              >
                                <XCircle className="w-4 h-4" />
                                Reject
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
