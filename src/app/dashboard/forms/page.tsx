'use client';

import { useState, useEffect } from 'react';
import { FileText, Plus, Trash2, Edit2, Loader2, GripVertical, Eye, Save, ChevronDown, X, Link2 } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useRouter } from 'next/navigation';

interface FormField {
  id: string;
  type: string;
  label: string;
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

interface IntakeForm {
  form_id: string;
  name: string;
  description: string;
  form_type: string;
  fields: FormField[];
  is_active: boolean;
  is_default: boolean;
  submission_count: number;
}

const FIELD_TYPES = [
  { value: 'text', label: 'Text', icon: '📝' },
  { value: 'email', label: 'Email', icon: '📧' },
  { value: 'phone', label: 'Phone', icon: '📱' },
  { value: 'number', label: 'Number', icon: '🔢' },
  { value: 'date', label: 'Date', icon: '📅' },
  { value: 'select', label: 'Dropdown', icon: '📋' },
  { value: 'radio', label: 'Radio Buttons', icon: '🔘' },
  { value: 'checkbox', label: 'Checkbox', icon: '☑️' },
  { value: 'textarea', label: 'Long Text', icon: '📄' },
];

export default function FormsPage() {
  const [loading, setLoading] = useState(true);
  const [forms, setForms] = useState<IntakeForm[]>([]);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [editingForm, setEditingForm] = useState<IntakeForm | null>(null);
  const [showBuilder, setShowBuilder] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', form_type: 'intake', fields: [] as FormField[] });
  const router = useRouter();

  useEffect(() => {
    const storedInfo = localStorage.getItem('business_info');
    if (storedInfo) {
      try {
        const business = JSON.parse(storedInfo);
        const bizId = business.id || business._id || business.business_id;
        if (bizId) {
          setBusinessId(bizId);
          loadForms(bizId);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
    setLoading(false);
  }, []);

  const loadForms = async (bizId: string) => {
    try {
      const res = await apiClient.get(`/businesses/${bizId}/forms`);
      if (res.data.success) setForms(res.data.data);
    } catch (err) {
      console.error('Load forms error:', err);
    }
  };

  const handleSave = async () => {
    if (!businessId || !formData.name) return;
    try {
      if (editingForm) {
        await apiClient.patch(`/forms/${editingForm.form_id}`, formData);
      } else {
        await apiClient.post(`/businesses/${businessId}/forms`, formData);
      }
      loadForms(businessId);
      resetForm();
    } catch (err) {
      console.error('Save error:', err);
    }
  };

  const handleDelete = async (formId: string) => {
    if (!confirm('Delete this form?')) return;
    try {
      await apiClient.delete(`/forms/${formId}`);
      loadForms(businessId!);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleEdit = (form: IntakeForm) => {
    setEditingForm(form);
    setFormData({
      name: form.name,
      description: form.description || '',
      form_type: form.form_type,
      fields: form.fields || []
    });
    setShowBuilder(true);
  };

  const resetForm = () => {
    setEditingForm(null);
    setFormData({ name: '', description: '', form_type: 'intake', fields: [] });
    setShowBuilder(false);
  };

  const handleViewSubmissions = (formId: string) => {
    router.push(`/dashboard/forms/submissions/?formId=${formId}`);
  };

  const addField = (type: string) => {
    const newField: FormField = {
      id: `field_${Date.now()}`,
      type,
      label: `New ${type} field`,
      required: false,
      options: type === 'select' || type === 'radio' ? ['Option 1', 'Option 2'] : undefined
    };
    setFormData({ ...formData, fields: [...formData.fields, newField] });
  };

  const updateField = (index: number, updates: Partial<FormField>) => {
    const newFields = [...formData.fields];
    newFields[index] = { ...newFields[index], ...updates };
    setFormData({ ...formData, fields: newFields });
  };

  const removeField = (index: number) => {
    setFormData({ ...formData, fields: formData.fields.filter((_, i) => i !== index) });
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-0">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <FileText className="w-7 h-7 text-purple-600" />
            Intake Forms
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Build custom forms for patient intake</p>
        </div>
        <button
          onClick={() => setShowBuilder(true)}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 w-full sm:w-auto"
        >
          <Plus className="w-4 h-4" />
          New Form
        </button>
      </div>

      {/* Form Builder Modal */}
      {showBuilder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto py-8">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-xl w-full max-w-3xl mx-4 max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={resetForm}
              className="absolute top-4 right-4 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors border border-slate-200 dark:border-slate-700 rounded-lg p-1 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-lg font-bold mb-4 text-slate-800 dark:text-white">
              {editingForm ? 'Edit Form' : 'Create Form'}
            </h2>

            {/* Form Details */}
            <div className="space-y-4 mb-6">
              <input
                type="text"
                placeholder="Form Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <textarea
                  placeholder="Description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                />
                <select
                  value={formData.form_type}
                  onChange={(e) => setFormData({ ...formData, form_type: e.target.value })}
                  className="px-4 py-2 border rounded-lg dark:bg-slate-700 dark:border-slate-600"
                >
                  <option value="intake">Intake Form</option>
                  <option value="feedback">Feedback Form</option>
                  <option value="consent">Consent Form</option>
                  <option value="survey">Survey</option>
                </select>
              </div>
            </div>

            {/* Field Types */}
            <div className="mb-4">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">Add Field</p>
              <div className="flex flex-wrap gap-2">
                {FIELD_TYPES.map((type) => (
                  <button
                    key={type.value}
                    onClick={() => addField(type.value)}
                    className="px-3 py-1.5 bg-slate-100 dark:bg-slate-700 rounded-lg text-sm hover:bg-slate-200 dark:hover:bg-slate-600"
                  >
                    {type.icon} {type.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Fields */}
            <div className="space-y-3 mb-6">
              {formData.fields.length === 0 ? (
                <div className="text-center p-8 border-2 border-dashed rounded-lg text-slate-400">
                  Click a field type above to add fields
                </div>
              ) : (
                formData.fields.map((field, index) => (
                  <div key={field.id} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg border border-slate-200 dark:border-slate-600">
                    <div className="flex items-start gap-3">
                      <GripVertical className="w-5 h-5 text-slate-400 mt-2 cursor-move" />
                      <div className="flex-1 space-y-2">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={field.label}
                            onChange={(e) => updateField(index, { label: e.target.value })}
                            className="flex-1 px-3 py-1.5 border rounded dark:bg-slate-700 dark:border-slate-600"
                            placeholder="Field label"
                          />
                          <span className="self-start sm:self-center px-2 py-1.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded text-sm whitespace-nowrap">
                            {field.type}
                          </span>
                        </div>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 text-sm">
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={field.required || false}
                              onChange={(e) => updateField(index, { required: e.target.checked })}
                              className="rounded scale-50"
                            />
                            <span className="text-slate-600 dark:text-slate-400">Required</span>
                          </label>
                          <input
                            type="text"
                            value={field.placeholder || ''}
                            onChange={(e) => updateField(index, { placeholder: e.target.value })}
                            className="flex-1 w-full sm:w-auto px-2 py-1 border rounded text-sm dark:bg-slate-700 dark:border-slate-600"
                            placeholder="Placeholder text"
                          />
                        </div>
                        {(field.type === 'select' || field.type === 'radio') && (
                          <input
                            type="text"
                            value={(field.options || []).join(', ')}
                            onChange={(e) => updateField(index, { options: e.target.value.split(',').map(o => o.trim()) })}
                            className="w-full px-2 py-1 border rounded text-sm dark:bg-slate-700 dark:border-slate-600"
                            placeholder="Options (comma separated)"
                          />
                        )}
                      </div>
                      <button onClick={() => removeField(index)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 mt-6">
              <button onClick={resetForm} className="px-4 py-2 text-slate-600 dark:text-slate-400 w-full sm:w-auto">
                Cancel
              </button>
              <button onClick={handleSave} className="flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg w-full sm:w-auto">
                <Save className="w-4 h-4" />
                Save Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Forms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {forms.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 bg-white dark:bg-slate-800 p-8 rounded-xl text-center text-slate-500 border border-slate-200 dark:border-slate-700">
            <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p>No forms yet. Create one to collect patient information.</p>
          </div>
        ) : (
          forms.map((form) => (
            <div key={form.form_id} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-medium text-slate-800 dark:text-white">{form.name}</h3>
                  <p className="text-sm text-slate-500">{form.description || 'No description'}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      const url = `${window.location.origin}/f/view?formId=${form.form_id}`;
                      navigator.clipboard.writeText(url);
                      alert('Public form link copied to clipboard!');
                    }}
                    className="p-1.5 text-blue-500 hover:bg-blue-50 rounded"
                    title="Copy Public Link"
                  >
                    <Link2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleViewSubmissions(form.form_id)}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded"
                    title="View Submissions"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleEdit(form)} className="p-1.5 text-slate-500 hover:bg-slate-100 rounded">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(form.form_id)} className="p-1.5 text-red-500 hover:bg-red-50 rounded">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400 mb-3">
                <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded">
                  {form.form_type}
                </span>
                <span>{form.fields?.length || 0} fields</span>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500">
                <span>{form.submission_count || 0} submissions</span>
                {form.is_default && (
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded">Default</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
