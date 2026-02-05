/**
 * SlotPicker Component
 * Displays available appointment slots from calendar sync
 */

'use client';

import { useState, useEffect } from 'react';
import { Calendar, Clock, Loader2, AlertCircle } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface Slot {
  start: string;
  end: string;
}

interface SlotPickerProps {
  businessId: string;
  locationId: string;
  duration?: number;
  buffer?: number;
  onSelectSlot: (slot: Slot) => void;
  selectedDate?: Date;
}

export default function SlotPicker({
  businessId,
  locationId,
  duration = 30,
  buffer = 0,
  onSelectSlot,
  selectedDate: initialDate
}: SlotPickerProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(initialDate || new Date());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);

  useEffect(() => {
    loadSlots();
  }, [selectedDate, businessId, locationId]);

  const loadSlots = async () => {
    setLoading(true);
    setError(null);

    try {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const response = await apiClient.get('/portal/calendar/slots', {
        params: {
          business_id: businessId,
          location_id: locationId,
          date: dateStr,
          duration,
          buffer
        }
      });

      setSlots(response.data.slots || []);
    } catch (err: any) {
      console.error('Failed to load slots:', err);
      setError(err.response?.data?.error || 'Failed to load available times');
      setSlots([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (days: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
    setSelectedSlot(null);
  };

  const handleSlotSelect = (slot: Slot) => {
    setSelectedSlot(slot);
    onSelectSlot(slot);
  };

  const formatTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const isToday = selectedDate.toDateString() === new Date().toDateString();
  const isPast = selectedDate < new Date(new Date().setHours(0, 0, 0, 0));

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Date Selector */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Select Date & Time
          </h3>
        </div>

        <div className="flex items-center justify-between bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
          <button
            onClick={() => handleDateChange(-1)}
            disabled={isPast}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ← Previous
          </button>

          <div className="flex flex-col items-center">
            <span className="text-lg font-bold text-gray-900 dark:text-white">
              {formatDate(selectedDate)}
            </span>
            {isToday && (
              <span className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                Today
              </span>
            )}
          </div>

          <button
            onClick={() => handleDateChange(1)}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition"
          >
            Next →
          </button>
        </div>
      </div>

      {/* Slots Grid */}
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400" />
          <h4 className="font-semibold text-gray-900 dark:text-white">
            Available Times
          </h4>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mb-3" />
            <p className="text-gray-600 dark:text-gray-400">Loading available times...</p>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            <p className="text-red-800 dark:text-red-200">{error}</p>
          </div>
        )}

        {!loading && !error && slots.length === 0 && (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 dark:text-gray-400 font-medium">
              No available times on this day
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
              Try selecting a different date
            </p>
          </div>
        )}

        {!loading && !error && slots.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
            {slots.map((slot, index) => {
              const isSelected = selectedSlot?.start === slot.start;

              return (
                <button
                  key={index}
                  onClick={() => handleSlotSelect(slot)}
                  className={`
                    px-3 py-2.5 rounded-lg font-medium text-sm transition-all
                    ${isSelected
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:border-blue-300 dark:hover:border-blue-700'
                    }
                    border ${isSelected ? 'border-blue-600' : 'border-gray-200 dark:border-gray-600'}
                  `}
                >
                  {formatTime(slot.start)}
                </button>
              );
            })}
          </div>
        )}

        {!loading && !error && slots.length > 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-4 text-center">
            {slots.length} slots available • {duration} min appointments
          </p>
        )}
      </div>

      {/* Selected Slot Info */}
      {selectedSlot && (
        <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-sm text-blue-900 dark:text-blue-200">
            <strong>Selected:</strong> {formatDate(selectedDate)} at {formatTime(selectedSlot.start)}
          </p>
        </div>
      )}
    </div>
  );
}
