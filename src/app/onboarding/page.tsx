'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, ArrowRight, Building2, Phone, Bot, Calendar, Loader2 } from 'lucide-react';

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
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 px-4 py-12">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 mb-6 shadow-xl">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Welcome, {businessName}! 🎉
          </h1>
          <p className="text-xl text-gray-600">
            Your AI Secretary account is ready. Let's set things up!
          </p>
        </div>

        {/* Progress */}
        <div className="flex justify-center gap-2 mb-12">
          {steps.map((_, index) => (
            <div
              key={index}
              className={`h-2 rounded-full transition-all ${index <= currentStep ? 'w-12 bg-blue-600' : 'w-8 bg-gray-200'
                }`}
            />
          ))}
        </div>

        {/* Steps Card */}
        <div className="bg-white rounded-3xl shadow-2xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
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
                  className={`w-full flex items-center gap-4 p-4 rounded-xl transition-all text-left ${isActive
                      ? 'bg-blue-50 border-2 border-blue-500'
                      : isCompleted
                        ? 'bg-green-50 border-2 border-green-200'
                        : 'bg-gray-50 border-2 border-gray-100 hover:border-gray-200'
                    }`}
                >
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${isActive
                        ? 'bg-blue-600 text-white'
                        : isCompleted
                          ? 'bg-green-600 text-white'
                          : 'bg-gray-200 text-gray-500'
                      }`}
                  >
                    {isCompleted ? (
                      <CheckCircle className="w-6 h-6" />
                    ) : (
                      <Icon className="w-6 h-6" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-bold ${isActive ? 'text-blue-900' : 'text-gray-900'}`}>
                      {step.title}
                    </h3>
                    <p className="text-sm text-gray-600">{step.description}</p>
                  </div>
                  <ArrowRight className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-gray-400'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-between">
          <button
            onClick={handleSkip}
            className="px-6 py-3 text-gray-600 font-semibold hover:text-gray-800 transition-all"
          >
            Skip for now
          </button>
          <button
            onClick={handleNext}
            className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
          >
            {currentStep < steps.length - 1 ? 'Next Step' : 'Go to Dashboard'}
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Or go directly */}
        <div className="text-center mt-8">
          <button
            onClick={() => router.push('/dashboard')}
            className="text-blue-600 font-semibold hover:text-blue-700 underline"
          >
            Or go directly to Dashboard →
          </button>
        </div>
      </div>
    </div>
  );
}
