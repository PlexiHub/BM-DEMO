import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import {
  CLINIC_WEEK_ORDER,
  cn,
  DAY_NAMES_FULL,
  formatDisplayDate,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Button } from '../components/ui/button.jsx';
import { Input, Label } from '../components/ui/input.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

const SLOT_INTERVAL_OPTIONS = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '60', label: '60 minutes' },
];

const BUFFER_OPTIONS = [
  { value: '0', label: 'No buffer (0 min)' },
  { value: '10', label: '10 minutes' },
  { value: '15', label: '15 minutes' },
];

export default function ScheduleSettingsPage() {
  const { settings, updateScheduleSettings } = useClinic();

  const [openTime, setOpenTime] = useState(settings.operatingHours.start);
  const [closeTime, setCloseTime] = useState(settings.operatingHours.end);
  const [slotInterval, setSlotInterval] = useState(
    String(settings.slotIntervalMinutes)
  );
  const [bufferMinutes, setBufferMinutes] = useState(
    String(settings.bufferMinutes || 0)
  );
  const [maxAdvanceDays, setMaxAdvanceDays] = useState(
    String(settings.maxAdvanceBookingDays || 60)
  );
  const [cancelNoticeHours, setCancelNoticeHours] = useState(
    String(settings.cancellationNoticeHours || 12)
  );
  const [closedDays, setClosedDays] = useState(settings.closedDays || [5]);
  const [holidays, setHolidays] = useState(settings.holidays || []);

  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');

  const toggleClosedDay = (dayIdx) => {
    setClosedDays((prev) =>
      prev.includes(dayIdx)
        ? prev.filter((d) => d !== dayIdx)
        : [...prev, dayIdx]
    );
  };

  const handleAddHoliday = () => {
    if (!newHolidayDate || !newHolidayName.trim()) return;
    const next = [
      ...holidays,
      {
        id: `hol-${Date.now()}`,
        date: newHolidayDate,
        name: newHolidayName.trim(),
      },
    ].sort((a, b) => a.date.localeCompare(b.date));
    setHolidays(next);
    setNewHolidayDate('');
    setNewHolidayName('');
    updateScheduleSettings({ holidays: next });
  };

  const handleRemoveHoliday = (id) => {
    const next = holidays.filter((h) => h.id !== id);
    setHolidays(next);
    updateScheduleSettings({ holidays: next });
  };

  const handleSaveGeneral = (e) => {
    e.preventDefault();
    updateScheduleSettings({
      operatingHours: { start: openTime, end: closeTime },
      slotIntervalMinutes: Number(slotInterval),
      bufferMinutes: Number(bufferMinutes),
      maxAdvanceBookingDays: Number(maxAdvanceDays),
      cancellationNoticeHours: Number(cancelNoticeHours),
      closedDays,
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Schedule Settings"
        subtitle="Configure center-wide operating hours, booking slot rules, and official Dhaka clinic holidays."
        backTo="/"
      />

      {/* General Operating & Slot Rules */}
      <form onSubmit={handleSaveGeneral} className="theme-card overflow-hidden">
        <div className="border-b border-[var(--theme-border)] bg-[var(--theme-tint)]/55 px-5 sm:px-6 py-4">
          <h3 className="text-sm font-bold text-[var(--theme-text)]">
            Operating Hours &amp; Slot Rules
          </h3>
          <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
            {settings.clinicName} · {settings.branchAddress}
          </p>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="clinic-open">Center Opens</Label>
              <Input
                id="clinic-open"
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clinic-close">Center Closes</Label>
              <Input
                id="clinic-close"
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Calendar Grid Step</Label>
              <ThemedSelect
                ariaLabel="Calendar grid step"
                value={slotInterval}
                onValueChange={setSlotInterval}
                options={SLOT_INTERVAL_OPTIONS}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Session Buffer</Label>
              <ThemedSelect
                ariaLabel="Between-session buffer"
                value={bufferMinutes}
                onValueChange={setBufferMinutes}
                options={BUFFER_OPTIONS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="max-advance">
                Max Advance Booking Window (Days)
              </Label>
              <Input
                id="max-advance"
                type="number"
                min="7"
                max="180"
                value={maxAdvanceDays}
                onChange={(e) => setMaxAdvanceDays(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cancel-notice">
                Guardian Cancellation Notice (Hours)
              </Label>
              <Input
                id="cancel-notice"
                type="number"
                min="1"
                max="72"
                value={cancelNoticeHours}
                onChange={(e) => setCancelNoticeHours(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-[var(--theme-border)] pt-4">
            <Label>Weekly Closed Days</Label>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Select weekdays when the clinic is closed for regular booking
              (Friday is closed by default in Bangladesh).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
              {CLINIC_WEEK_ORDER.map((dayIdx) => {
                const isClosed = closedDays.includes(dayIdx);
                return (
                  <button
                    key={dayIdx}
                    type="button"
                    onClick={() => toggleClosedDay(dayIdx)}
                    className={cn(
                      'rounded-[var(--theme-radius)] border px-2.5 py-2 text-xs font-semibold transition-colors cursor-pointer',
                      isClosed
                        ? 'border-[#DC2626] bg-[#DC2626] text-white'
                        : 'border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] hover:border-[var(--theme-primary)] hover:bg-[var(--theme-tint)]/50'
                    )}
                  >
                    {DAY_NAMES_FULL[dayIdx].slice(0, 3)}
                    <span className="block text-[10px] font-medium opacity-90">
                      {isClosed ? 'Closed' : 'Open'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-[var(--theme-border)] bg-[var(--theme-tint)]/40 px-5 sm:px-6 py-3.5">
          <Button type="submit">Save Schedule Settings</Button>
        </div>
      </form>

      {/* Clinic Holidays */}
      <section className="theme-card overflow-hidden">
        <div className="border-b border-[var(--theme-border)] bg-[var(--theme-tint)]/55 px-5 sm:px-6 py-4">
          <h3 className="text-sm font-bold text-[var(--theme-text)]">
            Clinic Holidays &amp; Closed Dates
          </h3>
          <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
            Public holidays automatically block therapist availability across
            the booking calendar.
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              type="date"
              aria-label="Holiday date"
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              className="sm:w-48"
            />
            <Input
              aria-label="Holiday name"
              value={newHolidayName}
              onChange={(e) => setNewHolidayName(e.target.value)}
              placeholder="e.g., Independence Day, Eid-ul-Fitr Holiday"
              className="flex-1"
            />
            <Button
              type="button"
              onClick={handleAddHoliday}
              disabled={!newHolidayDate || !newHolidayName.trim()}
            >
              <Plus className="h-4 w-4" />
              Add Holiday
            </Button>
          </div>

          <div className="divide-y divide-[var(--theme-border)] rounded-[var(--theme-radius)] border border-[var(--theme-border)] overflow-hidden">
            {holidays.length === 0 ? (
              <p className="p-5 text-center text-xs text-[var(--theme-text-muted)]">
                No upcoming clinic holidays configured.
              </p>
            ) : (
              holidays.map((hol) => (
                <div
                  key={hol.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm bg-[var(--theme-surface)]"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--theme-text)] truncate">
                      {hol.name}
                    </p>
                    <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                      {formatDisplayDate(hol.date)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    onClick={() => handleRemoveHoliday(hol.id)}
                    aria-label={`Remove holiday ${hol.name}`}
                    className="h-8 w-8 shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
