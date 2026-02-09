'use client';

import React, { useState, useEffect } from 'react';
import { ListTodo, Plus, Trash2, Loader2, CheckCircle, Clock, AlertCircle, User, Calendar, ChevronDown, MessageSquare, X } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface Task {
  task_id: string;
  title: string;
  description: string;
  task_type: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  assignee_name: string | null;
  due_date: string | null;
  created_at: string;
}

interface Staff {
  staff_id: string;
  name: string;
  role: string;
}

interface TaskStats {
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
  urgent: number;
  overdue: number;
}

const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  high: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  normal: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  pending: <Clock className="w-4 h-4 text-yellow-500" />,
  in_progress: <AlertCircle className="w-4 h-4 text-blue-500" />,
  completed: <CheckCircle className="w-4 h-4 text-green-500" />
};

export default function TasksPage() {
  const [loading, setLoading] = useState(true);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [stats, setStats] = useState<TaskStats | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    task_type: 'general',
    priority: 'normal',
    assigned_to: '',
    due_date: ''
  });

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadData(bizId);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
    setLoading(false);
  }, []);

  const loadData = async (bizId: string, statusFilter?: string) => {
    try {
      const params = statusFilter && statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const [tasksRes, statsRes, staffRes] = await Promise.all([
        apiClient.get(`/businesses/${bizId}/tasks${params}`),
        apiClient.get(`/businesses/${bizId}/task-stats`),
        apiClient.get(`/businesses/${bizId}/staff`)
      ]);
      if (tasksRes.data.success) setTasks(tasksRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
      if (staffRes.data.success) setStaff(staffRes.data.data);
    } catch (err) {
      console.error('Load error:', err);
    }
  };

  const handleCreate = async () => {
    if (!businessId || !formData.title) return;
    try {
      await apiClient.post(`/businesses/${businessId}/tasks`, formData);
      loadData(businessId, filter);
      setShowForm(false);
      setFormData({ title: '', description: '', task_type: 'general', priority: 'normal', assigned_to: '', due_date: '' });
    } catch (err) {
      console.error('Create error:', err);
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      await apiClient.patch(`/tasks/${taskId}`, { status: newStatus });
      loadData(businessId!, filter);
    } catch (err) {
      console.error('Update error:', err);
    }
  };

  const handleAssignChange = async (taskId: string, staffId: string) => {
    try {
      await apiClient.patch(`/tasks/${taskId}`, { assigned_to: staffId || null });
      loadData(businessId!, filter);
    } catch (err) {
      console.error('Assign error:', err);
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!confirm('Delete this task?')) return;
    try {
      await apiClient.delete(`/tasks/${taskId}`);
      loadData(businessId!, filter);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleFilterChange = (newFilter: string) => {
    setFilter(newFilter);
    if (businessId) loadData(businessId, newFilter);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <ListTodo className="w-7 h-7 text-blue-600" />
            Task Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Assign and track staff tasks</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center justify-center w-full sm:w-auto gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          New Task
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Total</p>
            <p className="text-2xl font-bold text-slate-800 dark:text-white">{stats.total}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Pending</p>
            <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">In Progress</p>
            <p className="text-2xl font-bold text-blue-600">{stats.in_progress}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Urgent</p>
            <p className="text-2xl font-bold text-red-600">{stats.urgent}</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
            <p className="text-sm text-slate-500">Overdue</p>
            <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
          </div>
        </div>
      )}

      {/* Create Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-md mx-4 relative">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-4 right-4 z-10 p-2 bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-full hover:bg-slate-200 dark:hover:bg-slate-700 transition-all flex items-center justify-center border border-slate-200 dark:border-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="mb-4 pr-12">
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">Create Task</h2>
            </div>
            <div className="space-y-4">
              <input
                type="text"
                placeholder="Task title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />
              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />
              <div className="grid grid-cols-2 gap-4">
                <select
                  value={formData.task_type}
                  onChange={(e) => setFormData({ ...formData, task_type: e.target.value })}
                  className="px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                >
                  <option value="general">General</option>
                  <option value="callback">Callback</option>
                  <option value="follow_up">Follow Up</option>
                  <option value="review">Review</option>
                  <option value="escalation">Escalation</option>
                </select>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <select
                value={formData.assigned_to}
                onChange={(e) => setFormData({ ...formData, assigned_to: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              >
                <option value="">Unassigned</option>
                {staff.map(s => (
                  <option key={s.staff_id} value={s.staff_id}>{s.name} ({s.role})</option>
                ))}
              </select>
              <input
                type="datetime-local"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-600 dark:text-slate-400">
                Cancel
              </button>
              <button onClick={handleCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg">
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {['all', 'pending', 'in_progress', 'completed'].map((f) => (
          <button
            key={f}
            onClick={() => handleFilterChange(f)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filter === f ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
              }`}
          >
            {f === 'all' ? 'All' : f.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-8 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
            <ListTodo className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p>No tasks yet. Create one to get started.</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.task_id} className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex-1 w-full">
                  <div className="flex items-center gap-2 mb-1">
                    {STATUS_ICONS[task.status] || STATUS_ICONS.pending}
                    <h3 className={`font-medium ${task.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-800 dark:text-white'}`}>
                      {task.title}
                    </h3>
                    <span className={`px-2 py-0.5 text-xs rounded-full ${PRIORITY_COLORS[task.priority]}`}>
                      {task.priority}
                    </span>
                  </div>
                  {task.description && (
                    <p className="text-sm text-slate-500 mb-2">{task.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                    {task.assignee_name && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {task.assignee_name}
                      </span>
                    )}
                    {task.due_date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(task.due_date).toLocaleDateString()}
                      </span>
                    )}
                    <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-700 rounded">{task.task_type}</span>
                  </div>
                </div>
                <div className="flex items-center justify-end w-full sm:w-auto gap-2">
                  <select
                    value={task.assigned_to || ''}
                    onChange={(e) => handleAssignChange(task.task_id, e.target.value)}
                    className="text-xs px-2 py-1 border rounded dark:bg-slate-700 dark:border-slate-600 max-w-[120px]"
                  >
                    <option value="">Unassigned</option>
                    {staff.map(s => (
                      <option key={s.staff_id} value={s.staff_id}>{s.name}</option>
                    ))}
                  </select>
                  {task.status !== 'completed' && (
                    <select
                      value={task.status}
                      onChange={(e) => handleStatusChange(task.task_id, e.target.value)}
                      className="text-sm px-2 py-1 border rounded dark:bg-slate-700 dark:border-slate-600"
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  )}
                  <button onClick={() => handleDelete(task.task_id)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
