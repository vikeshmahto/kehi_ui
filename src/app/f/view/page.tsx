'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams, useParams } from 'next/navigation'
import { FileText, Loader2, CheckCircle, AlertCircle, Save } from 'lucide-react'
import { apiClient } from '@/lib/api'

interface FormField {
  id: string
  type: string
  label: string
  required?: boolean
  options?: string[]
  placeholder?: string
}

interface IntakeForm {
  form_id: string
  name: string
  description: string
  fields: FormField[]
  business_id: string
}

function PublicFormContent() {
  const searchParams = useSearchParams()
  // Support both param (if we could) or search param. Here we prioritize search param.
  const formId = searchParams.get('formId')
  const patientId = searchParams.get('patientId')
  const appointmentId = searchParams.get('appointmentId')
  const callId = searchParams.get('callId')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState<IntakeForm | null>(null)
  const [responses, setResponses] = useState<Record<string, any>>({})
  const [submitted, setSubmitted] = useState(false)
  const [alreadySubmitted, setAlreadySubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (formId) {
      loadForm()
    } else {
      setError('No form ID provided.')
      setLoading(false)
    }
  }, [formId])

  const loadForm = async () => {
    try {
      const res = await apiClient.get(`/public/forms/${formId}`)
      if (res.data.success) {
        setForm(res.data.data)
        // Initialize responses
        const initialResponses: Record<string, any> = {}
        res.data.data.fields.forEach((f: FormField) => {
          if (f.type === 'checkbox') initialResponses[f.id] = false
          else initialResponses[f.id] = ''
        })
        setResponses(initialResponses)

        // ✅ Check if patient already submitted (only if patientId in URL)
        if (patientId) {
          try {
            const statusRes = await apiClient.get(
              `/public/forms/${formId}/status?patientId=${patientId}`
            )
            if (statusRes.data.alreadySubmitted) {
              setAlreadySubmitted(true)
            }
          } catch {
            // Fail safe — just show the form
          }
        }
      } else {
        setError('Form not found or is no longer active.')
      }
    } catch (err) {
      console.error('Load form error:', err)
      setError('Failed to load the form. Please check your link.')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (fieldId: string, value: any) => {
    setResponses({ ...responses, [fieldId]: value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const payload = {
        patient_id: patientId,
        appointment_id: appointmentId,
        call_id: callId,
        responses: responses,
        complete: true,
      }

      const res = await apiClient.post(
        `/public/forms/${formId}/submit`,
        payload
      )

      if (res.data.success) {
        if (res.data.alreadySubmitted) {
          setAlreadySubmitted(true) // Show already submitted screen
        } else {
          setSubmitted(true)
        }
      } else {
        setError(res.data.error || 'Failed to submit form.')
      }
    } catch (err) {
      console.error('Submit error:', err)
      setError('An error occurred while submitting. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            Oops!
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">{error}</p>
          <button
            onClick={() => {
              setError(null)
              setLoading(true)
              loadForm()
            }}
            className="w-full py-3 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Thank You!
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-8">
            Your intake form has been successfully submitted. We look forward to
            seeing you!
          </p>
          <p className="text-sm text-slate-400">
            You can safely close this window.
          </p>
        </div>
      </div>
    )
  }

  // ✅ Already submitted screen (shown when patient tries to fill form again)
  if (alreadySubmitted) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl max-w-md w-full text-center">
          <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-12 h-12 text-blue-500" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Already Submitted ✓
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            You have already filled out this form. No need to submit again!
          </p>
          <p className="text-sm text-slate-400">
            We have your information on file. See you at your appointment!
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 py-12 px-4">
      <div className="max-w-2xl mx-auto bg-white dark:bg-slate-800 rounded-3xl shadow-xl overflow-hidden">
        {/* Header */}
        <div className="bg-purple-600 p-8 text-white relative overflow-hidden">
          <div className="relative z-10 text-center">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold mb-2">{form?.name}</h1>
            <p className="text-purple-100 opacity-90">{form?.description}</p>
          </div>
          {/* Decorative circles */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full -ml-12 -mb-12" />
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="space-y-6">
            {form?.fields.map((field) => (
              <div key={field.id} className="space-y-2">
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {field.label}
                  {field.required && (
                    <span className="text-red-500 ml-1">*</span>
                  )}
                </label>

                {field.type === 'textarea' ? (
                  <textarea
                    required={field.required}
                    value={responses[field.id]}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    placeholder={field.placeholder}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all min-h-[120px]"
                  />
                ) : field.type === 'select' ? (
                  <select
                    required={field.required}
                    value={responses[field.id]}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all"
                  >
                    <option value="">Select an option</option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'checkbox' ? (
                  <div className="flex items-center gap-3 p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                    <input
                      type="checkbox"
                      required={field.required}
                      checked={responses[field.id]}
                      onChange={(e) =>
                        handleInputChange(field.id, e.target.checked)
                      }
                      className="w-5 h-5 rounded text-purple-600 focus:ring-purple-600 border-slate-300"
                    />
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      I agree to the terms
                    </span>
                  </div>
                ) : field.type === 'radio' ? (
                  <div className="space-y-3 p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
                    {field.options?.map((opt) => (
                      <label
                        key={opt}
                        className="flex items-center gap-3 cursor-pointer group"
                      >
                        <input
                          type="radio"
                          name={field.id}
                          required={field.required}
                          value={opt}
                          checked={responses[field.id] === opt}
                          onChange={(e) =>
                            handleInputChange(field.id, e.target.value)
                          }
                          className="w-4 h-4 text-purple-600 focus:ring-purple-600 border-slate-300"
                        />
                        <span className="text-sm text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">
                          {opt}
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <input
                    type={field.type}
                    required={field.required}
                    value={responses[field.id]}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    placeholder={field.placeholder}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 dark:bg-slate-900 focus:ring-2 focus:ring-purple-600 focus:border-transparent transition-all"
                  />
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-purple-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-purple-200 dark:shadow-none hover:bg-purple-700 transform hover:-translate-y-0.5 transition-all flex items-center justify-center gap-3 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                Submitting Form...
              </>
            ) : (
              <>
                <Save className="w-6 h-6" />
                Submit Information
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-400">
            Securely processed. Your information is protected under HIPAA
            guidelines.
          </p>
        </form>
      </div>
    </div>
  )
}

export default function PublicFormPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
        </div>
      }
    >
      <PublicFormContent />
    </Suspense>
  )
}
