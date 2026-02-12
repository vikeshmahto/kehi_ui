'use client';

import { useState, useEffect } from 'react';
import { ShieldX, Search, Filter, Download, Upload, Plus, Trash2, Loader2, AlertCircle, X } from 'lucide-react';
import { getDNCList, addToDNC, bulkImportDNC, removeDNC, exportDNC, downloadDNCExport, DNCEntry } from '@/lib/dncService';

export default function DNCListPage() {
  const [dncList, setDncList] = useState<DNCEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSource, setFilterSource] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState<{ total: number; totalPages: number } | null>(null);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [newNumber, setNewNumber] = useState('');
  const [newReason, setNewReason] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);

  useEffect(() => {
    loadDNCList();
  }, [currentPage, searchQuery, filterSource]);

  const loadDNCList = async () => {
    try {
      setIsLoading(true);
      const response = await getDNCList({
        page: currentPage,
        limit: 10,
        source: filterSource !== 'all' ? filterSource : undefined,
        search: searchQuery || undefined,
        sortBy: 'added_at',
        sortOrder: 'DESC'
      });

      setDncList(response.data);
      setPagination(response.pagination);
    } catch (error) {
      console.error('Failed to load DNC list:', error);
      setDncList([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddNumber = async () => {
    if (!newNumber.trim()) {
      alert('Phone number is required');
      return;
    }

    try {
      setIsSubmitting(true);
      await addToDNC(newNumber, newReason || 'Manually added', 'manual', newNotes);
      setShowAddModal(false);
      setNewNumber('');
      setNewReason('');
      setNewNotes('');
      await loadDNCList();
    } catch (error: any) {
      console.error('Failed to add number:', error);
      alert(error.response?.data?.error || 'Failed to add number to DNC list');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkImport = async () => {
    if (!csvFile) {
      alert('Please select a CSV file');
      return;
    }

    try {
      setIsSubmitting(true);
      const csvData = await csvFile.text();
      const result = await bulkImportDNC(csvData, 'manual', 'Bulk CSV import');

      alert(`Import completed:\nSuccess: ${result.results.success}\nSkipped: ${result.results.skipped}\nFailed: ${result.results.failed}`);

      setShowBulkModal(false);
      setCsvFile(null);
      await loadDNCList();
    } catch (error: any) {
      console.error('Failed to import:', error);
      alert(error.response?.data?.error || 'Failed to import DNC list');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (id: number) => {
    if (!confirm('Are you sure you want to remove this number from the DNC list?')) {
      return;
    }

    try {
      await removeDNC(id);
      await loadDNCList();
    } catch (error: any) {
      console.error('Failed to remove:', error);
      alert(error.response?.data?.error || 'Failed to remove number from DNC list');
    }
  };

  const handleExport = async () => {
    try {
      console.log('Starting DNC export...');
      const csvBlob = await exportDNC();
      console.log('Export successful, downloading file...');
      downloadDNCExport(csvBlob);
    } catch (error: any) {
      console.error('Failed to export:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to export DNC list';
      alert(`Export failed: ${errorMessage}`);
    }
  };

  const getSourceColor = (source: string) => {
    switch (source) {
      case 'manual':
        return 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-500/20';
      case 'opt_out':
        return 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border-red-100 dark:border-red-500/20';
      case 'campaign':
        return 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-500/20';
      case 'complaint':
        return 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-100 dark:border-orange-500/20';
      default:
        return 'bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fadeIn space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 tracking-tight uppercase">DNC List</h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium italic">Manage Do Not Call list for compliance</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowBulkModal(true)}
            className="flex items-center gap-3 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
          >
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-3 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-2xl font-black uppercase tracking-widest text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
          >
            <Download className="w-4 h-4" />
            Export
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-3 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" />
            Add Number
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2rem] p-4 shadow-sm border border-slate-200/50 dark:border-slate-800">
        <div className="grid md:grid-cols-2 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by phone number or notes..."
              className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white placeholder:text-slate-400"
            />
          </div>

          {/* Filter by Source */}
          <div className="flex items-center gap-4">
            <div className="flex-1 relative">
              <Filter className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-600" />
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="w-full pl-14 pr-10 py-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-[11px] font-black uppercase tracking-widest appearance-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white cursor-pointer"
              >
                <option value="all">All Sources</option>
                <option value="manual">Manual</option>
                <option value="opt_out">Opt-Out</option>
                <option value="campaign">Campaign</option>
                <option value="complaint">Complaint</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* DNC List Table */}
      <div className="bg-white/90 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-lg border border-slate-200/50 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Phone Number</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Reason</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Source</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest">Added</th>
                <th className="px-8 py-5 text-left text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-8 py-12 text-center">
                    <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                    <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest mt-4">Loading DNC list...</p>
                  </td>
                </tr>
              ) : dncList.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="text-center py-24 border-2 border-dashed border-slate-200 dark:border-slate-800/50 rounded-[2.5rem] m-4 md:m-8">
                      <ShieldX className="w-16 h-16 text-slate-200 dark:text-slate-800 mx-auto mb-6" />
                      <p className="text-sm font-black text-slate-400 dark:text-slate-600 uppercase tracking-widest">No DNC entries found</p>
                      <p className="text-xs font-bold text-slate-300 dark:text-slate-700 italic mt-2">Add numbers manually or import from CSV</p>
                    </div>
                  </td>
                </tr>
              ) : (
                dncList.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="px-8 py-5">
                      <p className="font-black text-slate-950 dark:text-white tracking-tight">{entry.phone_number}</p>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{entry.reason || 'No reason provided'}</p>
                      {entry.notes && (
                        <p className="text-xs text-slate-400 dark:text-slate-600 mt-1 italic">{entry.notes}</p>
                      )}
                    </td>
                    <td className="px-8 py-5">
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border ${getSourceColor(entry.source)}`}>
                        {entry.source}
                      </span>
                    </td>
                    <td className="px-8 py-5">
                      <p className="text-[10px] font-black text-slate-600 dark:text-slate-400 uppercase tracking-widest">
                        {new Date(entry.added_at).toLocaleDateString()}
                      </p>
                      {entry.added_by_email && (
                        <p className="text-[9px] text-slate-400 dark:text-slate-600 mt-1">{entry.added_by_email}</p>
                      )}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <button
                        onClick={() => handleRemove(entry.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-red-100 dark:border-red-500/20 hover:bg-red-100 dark:hover:bg-red-500/20 transition-all hover:scale-105"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40 backdrop-blur-md">
          <div className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em]">
            Showing <span className="text-slate-900 dark:text-white">{dncList.length}</span> of <span className="text-slate-900 dark:text-white">{pagination?.total || 0}</span> entries
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-full sm:w-auto px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm whitespace-nowrap"
            >
              Previous
            </button>
            <div className="w-full sm:w-auto px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] border border-blue-500/30 dark:border-blue-500/20 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)] min-w-[100px] text-center whitespace-nowrap">
              Page {currentPage} of {pagination?.totalPages || 1}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(pagination?.totalPages || 1, p + 1))}
              disabled={currentPage >= (pagination?.totalPages || 1)}
              className="w-full sm:w-auto px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-20 disabled:cursor-not-allowed transition-all shadow-sm whitespace-nowrap"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Add Number Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200 relative">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-2xl font-black text-slate-950 dark:text-white uppercase tracking-tight mb-6 pr-12">Add to DNC List</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value)}
                  placeholder="+15555551234"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                  Reason
                </label>
                <input
                  type="text"
                  value={newReason}
                  onChange={(e) => setNewReason(e.target.value)}
                  placeholder="Customer requested removal"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                  Notes
                </label>
                <textarea
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Additional notes..."
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white resize-none"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => setShowAddModal(false)}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleAddNumber}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Adding...' : 'Add Number'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200 relative">
            <button
              onClick={() => { setShowBulkModal(false); setCsvFile(null); }}
              className="absolute top-6 right-6 p-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-2xl font-black text-slate-950 dark:text-white uppercase tracking-tight mb-6 pr-12">Bulk Import from CSV</h3>

            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-blue-900 dark:text-blue-300">CSV Format</p>
                    <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                      Your CSV should have a column named 'phone', 'phoneNumber', 'phone_number', or 'Phone Number'
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 dark:text-slate-500 uppercase tracking-widest mb-2">
                  Select CSV File
                </label>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all dark:text-white file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-black file:uppercase file:bg-blue-600 file:text-white hover:file:bg-blue-700 file:cursor-pointer"
                />
                {csvFile && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Selected: {csvFile.name}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={() => { setShowBulkModal(false); setCsvFile(null); }}
                disabled={isSubmitting}
                className="flex-1 px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl text-xs font-black uppercase tracking-widest border border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkImport}
                disabled={isSubmitting || !csvFile}
                className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-xl text-xs font-black uppercase tracking-widest border border-blue-700 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSubmitting ? 'Importing...' : 'Import CSV'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
