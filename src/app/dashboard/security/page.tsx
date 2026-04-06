'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Shield,
  Trash2,
  AlertTriangle,
  Eye,
  EyeOff,
  Loader2,
  X,
  Info,
  Lock,
  ArrowRight,
  User,
  Mail,
  CheckCircle2,
} from 'lucide-react'
import { authService } from '@/lib/api'
import { useToast } from '@/components/ui/ToastProvider'

export default function SecurityPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [confirming, setConfirming] = useState(false)

  // Change Password State
  const [showChangePassword, setShowChangePassword] = useState(false)
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const handleChangePassword = async () => {
    setPasswordError(null)
    setPasswordSuccess(null)

    // Validation
    if (
      !passwordData.currentPassword ||
      !passwordData.newPassword ||
      !passwordData.confirmPassword
    ) {
      setPasswordError('All password fields are required')
      return
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters')
      return
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      setPasswordError('New password must be different from current password')
      return
    }

    setIsChangingPassword(true)
    try {
      await authService.changePassword(
        passwordData.currentPassword,
        passwordData.newPassword
      )
      setPasswordSuccess('Password changed successfully!')
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      })

      // Auto-close after 3 seconds
      setTimeout(() => {
        setShowChangePassword(false)
        setPasswordSuccess(null)
      }, 3000)
    } catch (err: any) {
      setPasswordError(
        err.response?.data?.error ||
        'Failed to change password. Please try again.'
      )
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (!password) {
      showToast('Please enter your password to continue', 'error')
      return
    }

    if (!confirming) {
      setConfirming(true)
      return
    }

    setLoading(true)
    try {
      // First verify password
      const verifyResult = await authService.verifyPassword(password)

      if (!verifyResult.valid) {
        showToast('Incorrect password', 'error')
        setLoading(false)
        return
      }

      // Then delete account
      const result = await authService.deleteAccount(password)

      showToast(
        `Account deleted. You can recover it within ${result.recovery_days} days.`,
        'success'
      )

      // Clear session and redirect
      if (typeof window !== 'undefined') {
        localStorage.clear()
        sessionStorage.clear()
        document.cookie.split(';').forEach((c) => {
          document.cookie = c
            .replace(/^ +/, '')
            .replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/')
        })
      }

      setTimeout(() => {
        router.push('/login')
      }, 2000)
    } catch (error: any) {
      const errorMsg =
        error.response?.data?.error ||
        error.message ||
        'Failed to delete account'
      showToast(errorMsg, 'error')
    } finally {
      setLoading(false)
    }
  }

  const userEmail =
    typeof window !== 'undefined'
      ? JSON.parse(localStorage.getItem('user_info') || '{}')?.email
      : ''

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 px-4 py-8 sm:p-8 transition-colors duration-500 relative overflow-hidden">
      {/* Background Decorative Blurs */}
      <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-[500px] h-[500px] bg-indigo-50 dark:bg-indigo-900/10 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-[400px] h-[400px] bg-blue-50 dark:bg-blue-900/10 rounded-full blur-[100px] pointer-events-none -z-10" />

      <div className="max-w-2xl mx-auto space-y-6 sm:space-y-8 relative z-10">
        {/* Header Section - Minimal */}
        <header className="flex items-center gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            <Shield className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-950 dark:text-white tracking-tight">
              Account Security
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 font-medium tracking-tight">
              Keep your account protected and your data secure
            </p>
          </div>
        </header>

        {/* Profile Card - Single Container, No Nested Borders */}
        <section className="bg-slate-50/50 dark:bg-slate-900/50 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 mb-6">
            <User className="w-4 h-4 text-slate-400" />
            <h2 className="text-sm font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
              Profile Information
            </h2>
          </div>

          <div className="space-y-4">
            {/* Email Row */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/50">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-slate-300" />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Email</p>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{userEmail || 'Not set'}</p>
                </div>
              </div>
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 font-black uppercase border border-blue-100/50 dark:border-blue-500/20">
                Primary
              </span>
            </div>

            {/* Status Row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-4 h-4 text-slate-300" />
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Status</p>
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Active</p>
                </div>
              </div>
              <span className="text-[9px] px-2 py-0.5 rounded-full bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400 font-black uppercase border border-green-100/50 dark:border-green-500/20">
                Verified
              </span>
            </div>
          </div>
        </section>

        {/* Credentials Section - Simplified */}
        <section className="bg-slate-50/50 dark:bg-slate-900/50 rounded-2xl p-5 sm:p-6 border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-slate-400" />
              <h2 className="text-sm font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                Security Options
              </h2>
            </div>
            {!showChangePassword && (
              <button
                onClick={() => setShowChangePassword(true)}
                className="text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400 hover:underline tracking-widest"
              >
                Change Password
              </button>
            )}
          </div>

          {showChangePassword ? (
            <div className="space-y-5 animate-in fade-in duration-300">
              <div className="grid gap-4">
                {/* Status Messages */}
                {(passwordError || passwordSuccess) && (
                  <div className={`p-3 rounded-xl border text-xs font-medium ${passwordError ? 'bg-red-50 dark:bg-red-900/20 border-red-100 dark:border-red-900/30 text-red-600 dark:text-red-400' : 'bg-green-50 dark:bg-green-900/20 border-green-100 dark:border-green-900/30 text-green-600/80 dark:text-green-400'
                    }`}>
                    {passwordError || passwordSuccess}
                  </div>
                )}

                {/* Input Groups - Single Border focus */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Current Password</label>
                  <div className="relative group">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      className="w-full px-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all dark:text-white text-sm"
                      placeholder="••••••••"
                    />
                    <button type="button" onClick={() => setShowCurrentPassword(!showCurrentPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300">
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">New Password</label>
                    <div className="relative group">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        className="w-full px-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all dark:text-white text-sm"
                        placeholder="Min 8 chars"
                      />
                      <button type="button" onClick={() => setShowNewPassword(!showNewPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300">
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Confirm New</label>
                    <div className="relative group">
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        className="w-full px-4 py-2.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all dark:text-white text-sm"
                        placeholder="Repeat new"
                      />
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-300">
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={handleChangePassword}
                  disabled={isChangingPassword}
                  className="flex-1 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/10"
                >
                  {isChangingPassword ? <Loader2 className="w-3.5 h-3.5 animate-spin mx-auto" /> : 'Confirm Change'}
                </button>
                <button
                  onClick={() => setShowChangePassword(false)}
                  className="px-4 py-3 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 font-medium">Update your account credentials to keep your access secure.</p>
          )}
        </section>

        {/* Danger Area - Much Slimmer */}
        <section className="bg-red-50/5 dark:bg-red-950/5 rounded-2xl p-5 border border-red-100/20 dark:border-red-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-red-500">
            <AlertTriangle className="w-4 h-4" />
            <p className="text-xs font-bold uppercase tracking-widest">Permanent Account Deletion</p>
          </div>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="text-[10px] font-black uppercase text-red-600 hover:underline tracking-widest"
          >
            Delete Account
          </button>
        </section>

        {/* Delete Confirmation Modal - Simplified */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[999] p-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-sm w-full p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-2xl animate-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-red-600">
                  <Trash2 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-black text-slate-950 dark:text-white tracking-tight">Final Check</h3>
              </div>

              <div className="space-y-6">
                <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                  Your data will be frozen for 90 days. During this period, you can restore your account by logging in. After 90 days, data is removed <span className="text-red-500 underline decoration-red-500/20 underline-offset-2">permanently</span>.
                </p>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Password Required</label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:border-red-500 focus:ring-4 focus:ring-red-500/5 outline-none transition-all dark:text-white text-sm"
                    placeholder="Enter password"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={handleDeleteAccount}
                    disabled={loading || !password}
                    className="w-full py-3.5 bg-red-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-xl shadow-red-600/10 transition-all hover:bg-red-700 active:scale-95 disabled:opacity-50"
                  >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : confirming ? 'Click again to confirm' : 'Request Deletion'}
                  </button>
                  <button
                    onClick={() => { setShowDeleteModal(false); setConfirming(false); }}
                    className="w-full py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-[10px] uppercase tracking-widest"
                  >
                    Keep Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
