'use client';

import React from 'react';
import { AlertTriangle, X, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';

interface MasterResetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export default function MasterResetModal({
    isOpen,
    onClose,
    onConfirm,
}: MasterResetModalProps) {
    const [step, setStep] = React.useState<'warning' | 'password'>('warning');
    const [password, setPassword] = React.useState('');
    const [showPassword, setShowPassword] = React.useState(false);
    const [isVerifying, setIsVerifying] = React.useState(false);
    const [error, setError] = React.useState('');

    // Reset state when modal closes
    React.useEffect(() => {
        if (!isOpen) {
            setStep('warning');
            setPassword('');
            setError('');
            setIsVerifying(false);
        }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleContinue = (e: React.MouseEvent) => {
        e.stopPropagation();
        setStep('password');
    };

    const handleConfirm = async () => {
        if (!password) {
            setError('Password is required');
            return;
        }

        setIsVerifying(true);
        setError('');

        try {
            // Simulate verification delay
            await new Promise(resolve => setTimeout(resolve, 800));
            onConfirm();
        } catch (err) {
            setError('Incorrect password. Please try again.');
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div
                className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2rem] shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-300"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors z-10"
                >
                    <X className="w-5 h-5 text-slate-400" />
                </button>

                <div className="p-8 md:p-10">
                    {step === 'warning' ? (
                        <>
                            {/* Header Icon */}
                            <div className="flex justify-center mb-8">
                                <div className="w-20 h-20 rounded-3xl bg-red-50 dark:bg-red-500/10 flex items-center justify-center border border-red-100 dark:border-red-500/20 shadow-inner">
                                    <AlertTriangle className="w-10 h-10 text-red-500" />
                                </div>
                            </div>

                            {/* Title & Description */}
                            <div className="text-center space-y-4 mb-8">
                                <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                                    Master Reset AI Receptionist
                                </h2>
                                <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                    This action will completely rebuild your AI receptionist.
                                </p>
                            </div>

                            {/* Points List */}
                            <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 mb-8 border border-slate-100 dark:border-slate-800">
                                <p className="text-xs font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4">
                                    The following will be reset:
                                </p>
                                <ul className="grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-6">
                                    {[
                                        'AI configuration',
                                        'Automations & triggers',
                                        'Intake mappings',
                                        'Conversation logic',
                                        'AI prompts',
                                    ].map((item) => (
                                        <li key={item} className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
                                            <div className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            {/* Warning Message */}
                            <div className="text-center space-y-2 mb-10">
                                <p className="text-sm font-black text-red-500 bg-red-50 dark:bg-red-500/10 py-2 px-4 rounded-full inline-block border border-red-100 dark:border-red-500/20">
                                    This action cannot be undone.
                                </p>
                                <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                                    Your account, billing, and analytics will <span className="text-slate-900 dark:text-white">NOT</span> be affected.
                                </p>
                            </div>

                            {/* Footer Actions */}
                            <div className="flex flex-col sm:flex-row gap-4">
                                <button
                                    onClick={onClose}
                                    className="flex-1 px-8 py-4 rounded-2xl text-sm font-black border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95"
                                >
                                    CANCEL
                                </button>
                                <button
                                    onClick={handleContinue}
                                    className="flex-1 px-8 py-4 rounded-2xl text-sm font-black bg-red-600 text-white shadow-lg shadow-red-500/20 hover:bg-red-700 transition-all active:scale-95"
                                >
                                    CONTINUE
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            {/* Password Step Header Icon */}
                            <div className="flex justify-center mb-8">
                                <div className="w-20 h-20 rounded-3xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center border border-blue-100 dark:border-blue-500/20 shadow-inner">
                                    <Lock className="w-10 h-10 text-blue-600" />
                                </div>
                            </div>

                            {/* Title & Description */}
                            <div className="text-center space-y-4 mb-8">
                                <h2 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                                    Verify Password
                                </h2>
                                <p className="text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                                    Please enter your password to confirm reset.
                                </p>
                            </div>

                            {/* Password Input Area */}
                            <div className="space-y-4 mb-8">
                                <div className="relative group">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Account password"
                                        value={password}
                                        onChange={(e) => {
                                            setPassword(e.target.value);
                                            setError('');
                                        }}
                                        className={`w-full px-5 py-4 bg-slate-50 dark:bg-slate-800/50 border ${error ? 'border-red-500' : 'border-slate-200 dark:border-slate-800'
                                            } rounded-2xl outline-none text-slate-900 dark:text-white font-bold transition-all placeholder:text-slate-400`}
                                        autoFocus
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleConfirm();
                                        }}
                                    />
                                    <button
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>
                                {error && (
                                    <p className="text-xs font-bold text-red-500 text-center">
                                        {error}
                                    </p>
                                )}
                            </div>

                            {/* Footer Actions */}
                            <div className="flex flex-col sm:flex-row gap-4">
                                <button
                                    onClick={() => setStep('warning')}
                                    className="flex-1 px-8 py-4 rounded-2xl text-sm font-black border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-all active:scale-95"
                                    disabled={isVerifying}
                                >
                                    BACK
                                </button>
                                <button
                                    onClick={handleConfirm}
                                    disabled={!password || isVerifying}
                                    className="flex-1 px-8 py-4 rounded-2xl text-sm font-black bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-xl shadow-slate-500/10 hover:bg-slate-800 dark:hover:bg-slate-50 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isVerifying ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            VERIFYING...
                                        </>
                                    ) : (
                                        'CONFIRM'
                                    )}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
