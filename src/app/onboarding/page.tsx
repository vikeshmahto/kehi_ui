'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, ArrowRight, Building2, Phone, Bot, Calendar, Loader2 } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [businessName, setBusinessName] = useState('Your Business');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('auth_token');
    if (!token) {
      router.push('/login');
      return;
    }

    // Get business name from localStorage
    const businessInfo = localStorage.getItem('business_info');
    if (businessInfo) {
      try {
        const parsed = JSON.parse(businessInfo);
        setBusinessName(parsed.name || 'Your Business');
      } catch (e) {
        console.error('Failed to parse business info');
      }
    }
    setIsLoading(false);
  }, [router]);

  const steps = [
    {
      icon: Building2,
      title: 'Complete Your Profile',
      description: 'Add your business details, address, and contact information.',
      action: '/dashboard/profile',
    },
    {
      icon: Calendar,
      title: 'Set Your Schedule',
      description: 'Configure your business hours, breaks, and holidays.',
      action: '/dashboard/schedule',
    },
    {
      icon: Phone,
      title: 'Add Your Services',
      description: 'List the services your AI secretary can book appointments for.',
      action: '/dashboard/services',
    },
    {
      icon: Bot,
      title: 'Configure AI Voice',
      description: 'Customize greetings, voice persona, and pronunciation.',
      action: '/dashboard/ai-config',
    },
  ];

  const handleSkip = () => {
    router.push('/dashboard');
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      router.push('/dashboard');
    }
  };

  const handleGoToStep = (action: string) => {
    router.push(action);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center transition-colors duration-300">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-12 relative transition-colors duration-300">
      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 z-50">
        <ThemeToggle />
      </div>

      {/* Decorative Background */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full animate-pulse -z-10" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/10 blur-[120px] rounded-full animate-pulse -z-10" />

      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-[2rem] bg-gradient-to-br from-blue-600 to-purple-600 mb-6 shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-500">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-black text-slate-950 dark:text-white mb-4 uppercase tracking-tight">
            Welcome, {businessName}! 🎉
          </h1>
          <p className="text-xl text-slate-500 dark:text-slate-400 font-medium italic">
            Your AI Secretary account is ready. Let's set things up!
          </p>
        </div>

        {/* Progress */}
        <div className="flex justify-center gap-2 mb-12">
          {steps.map((_, index) => (
            <div
              key={index}
              className={`h-2 rounded-full transition-all ${index <= currentStep ? 'w-12 bg-blue-600 dark:bg-blue-500' : 'w-8 bg-slate-200 dark:bg-slate-800'
                }`}
            />
          ))}
        </div>

        {/* Steps Card */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-[2.5rem] shadow-2xl p-8 mb-8 border border-slate-200/50 dark:border-slate-800">
          <h2 className="text-2xl font-black text-slate-950 dark:text-white mb-6 uppercase tracking-tight">
            Quick Setup Steps
          </h2>

          <div className="space-y-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === currentStep;
              const isCompleted = index < currentStep;

              return (
                <button
                  key={index}
                  onClick={() => handleGoToStep(step.action)}
                  className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all text-left ${isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500'
                    : isCompleted
                      ? 'bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-800'
                      : 'bg-slate-50 dark:bg-slate-800/30 border-2 border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600'
                    }`}
                >
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isActive
                      ? 'bg-blue-600 text-white'
                      : isCompleted
                        ? 'bg-green-600 dark:bg-green-500 text-white'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                      }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <Icon className="w-6 h-6" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-black ${isActive ? 'text-blue-900 dark:text-blue-300' : 'text-slate-900 dark:text-white'}`}>
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400 font-medium">{step.description}</p>
                  </div>
                  <ArrowRight className={`w-5 h-5 ${isActive ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-600'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between">
          <button
            onClick={handleSkip}
            className="px-6 py-3 text-slate-600 dark:text-slate-400 font-bold hover:text-slate-800 dark:hover:text-slate-200 transition-all uppercase tracking-wide"
          >
            Skip for now
          </button>
          <button
            onClick={handleNext}
            className="flex items-center gap-2 px-8 py-3 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-2xl font-black shadow-xl hover:shadow-2xl transition-all hover:scale-105 uppercase tracking-wide"
          >
            {currentStep < steps.length - 1 ? 'Next Step' : 'Go to Dashboard'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Or go directly */}
        <div className="text-center mt-8">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-blue-600 dark:text-blue-400 font-bold hover:text-blue-700 dark:hover:text-blue-300 underline underline-offset-4 decoration-2"
          >
            Or go directly to Dashboard →
          </button>
        </div>
      </div>
    </div>
  );
}
