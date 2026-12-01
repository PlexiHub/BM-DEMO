import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Repeat,
  Search,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext.jsx';
import {
  getAvailableSlots,
  getTherapistDayPlan,
  validateRecurringBooking,
} from '../../lib/scheduling.js';
import {
  cn,
  formatBDT,
  formatDisplayDate,
  formatTime12h,
} from '../../lib/utils.js';
import { Avatar } from '../ui/avatar.jsx';
import { Button } from '../ui/button.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog.jsx';
import { Input, Label, Textarea } from '../ui/input.jsx';
import { ThemedSelect } from '../ui/select.jsx';

const STEPS = [
  { id: 1, label: 'Child' },
  { id: 2, label: 'Service' },
  { id: 3, label: 'Therapist' },
  { id: 4, label: 'Date & Slot' },
  { id: 5, label: 'Confirm' },
];

export default function BookingDialog() {
  const {
    primaryDay,
    clients,
    services,
    therapists,
    appointments,
    overrides,
    settings,
    bookingModal,
    closeBookingDialog,
    bookAppointments,
  } = useClinic();

  const [step, setStep] = useState(1);
  const [childSearch, setChildSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedTherapistId, setSelectedTherapistId] = useState('');
  const [selectedDate, setSelectedDate] = useState(primaryDay);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [frequency, setFrequency] = useState('none');
  const [occurrences, setOccurrences] = useState(4);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!bookingModal.open) return;
    const pre = bookingModal.prefill || {};
    setErrorMsg('');
    setChildSearch('');
    setNotes('');
    setFrequency('none');
    setOccurrences(4);

    const preClientId = pre.clientId || '';
    const preTherapistId = pre.therapistId || '';
    const preDate = pre.date || primaryDay;
    const preSlot = pre.startTime || '';

    let preServiceId = pre.serviceId || '';
    if (!preServiceId && preTherapistId) {
      const th = therapists.find((t) => t.id === preTherapistId);
      if (th?.serviceIds?.length) preServiceId = th.serviceIds[0];
    } else if (!preServiceId && preClientId) {
      const cl = clients.find((c) => c.id === preClientId);
      if (cl?.primaryServiceId) preServiceId = cl.primaryServiceId;
    }

    setSelectedClientId(preClientId);
    setSelectedServiceId(preServiceId);
    setSelectedTherapistId(preTherapistId);
    setSelectedDate(preDate);
    setSelectedSlot(preSlot);

    if (preClientId && preServiceId && preTherapistId && preSlot) {
      setStep(5);
    } else if (preClientId && preServiceId && preTherapistId) {
      setStep(4);
    } else if (preClientId) {
      setStep(2);
    } else {
      setStep(1);
    }
  }, [bookingModal.open, bookingModal.prefill, primaryDay, therapists, clients]);

  const activeServices = useMemo(
    () => services.filter((s) => s.active),
    [services]
  );

  const selectedClient = clients.find((c) => c.id === selectedClientId);
  const selectedService = services.find((s) => s.id === selectedServiceId);
  const selectedTherapist = therapists.find((t) => t.id === selectedTherapistId);

  const filteredClients = useMemo(() => {
    const q = childSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.childName.toLowerCase().includes(q) ||
        c.guardianName.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [clients, childSearch]);

  const qualifiedTherapists = useMemo(() => {
    if (!selectedServiceId) return therapists;
    return therapists.filter((t) => t.serviceIds.includes(selectedServiceId));
  }, [therapists, selectedServiceId]);

  const dayPlan = useMemo(
    () =>
      getTherapistDayPlan({
        therapist: selectedTherapist,
        dateStr: selectedDate,
        overrides,
        settings,
      }),
    [selectedTherapist, selectedDate, overrides, settings]
  );

  const availableSlots = useMemo(() => {
    if (!selectedTherapist || !selectedService) return [];
    return getAvailableSlots({
      therapist: selectedTherapist,
      dateStr: selectedDate,
      durationMinutes: selectedService.durationMinutes,
      appointments,
      overrides,
      settings,
    });
  }, [
    selectedTherapist,
    selectedService,
    selectedDate,
    appointments,
    overrides,
    settings,
  ]);

  useEffect(() => {
    if (
      selectedSlot &&
      availableSlots.length > 0 &&
      !availableSlots.some((s) => s.startTime === selectedSlot)
    ) {
      setSelectedSlot('');
    } else if (selectedSlot && availableSlots.length === 0 && step === 4) {
      setSelectedSlot('');
    }
  }, [availableSlots, selectedSlot, step]);

  const recurringCheck = useMemo(() => {
    if (!selectedTherapist || !selectedService || !selectedSlot) return null;
    return validateRecurringBooking({
      therapist: selectedTherapist,
      startDateStr: selectedDate,
      startTime: selectedSlot,
      durationMinutes: selectedService.durationMinutes,
      frequency,
      occurrences: frequency === 'none' ? 1 : occurrences,
      appointments,
      overrides,
      settings,
    });
  }, [
    selectedTherapist,
    selectedService,
    selectedDate,
    selectedSlot,
    frequency,
    occurrences,
    appointments,
    overrides,
    settings,
  ]);

  const canProceed = () => {
    if (step === 1) return Boolean(selectedClientId);
    if (step === 2) return Boolean(selectedServiceId);
    if (step === 3) return Boolean(selectedTherapistId);
    if (step === 4) return Boolean(selectedDate && selectedSlot);
    return true;
  };

  const handleNext = () => {
    setErrorMsg('');
    if (!canProceed()) {
      setErrorMsg('Please make a selection before continuing.');
      return;
    }
    if (step === 2 && selectedTherapistId) {
      const stillValid = qualifiedTherapists.some((t) => t.id === selectedTherapistId);
      if (!stillValid) setSelectedTherapistId('');
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleConfirm = () => {
    setErrorMsg('');
    const result = bookAppointments({
      clientId: selectedClientId,
      serviceId: selectedServiceId,
      therapistId: selectedTherapistId,
      date: selectedDate,
      startTime: selectedSlot,
      frequency,
      occurrences: frequency === 'none' ? 1 : occurrences,
      notes,
    });
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    closeBookingDialog();
  };

  const totalSessions = recurringCheck?.availableCount || 1;
  const totalFeeBDT = (selectedService?.feeBDT || 0) * totalSessions;

  return (
    <Dialog open={bookingModal.open} onOpenChange={(o) => !o && closeBookingDialog()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Book Therapy Appointment</DialogTitle>
          <DialogDescription>
            {bookingModal.prefill?.startTime && bookingModal.prefill?.therapistId
              ? `Pre-filled for ${
                  therapists.find((t) => t.id === bookingModal.prefill.therapistId)?.name
                } · ${formatDisplayDate(bookingModal.prefill.date || primaryDay)} at ${formatTime12h(
                  bookingModal.prefill.startTime
                )}`
              : 'Follow the steps below to schedule an overlap-free clinical session.'}
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <ol
          aria-label="Booking steps"
          className="grid grid-cols-5 gap-1.5 border-b border-[var(--theme-border-soft)] pb-4"
        >
          {STEPS.map((s) => {
            const isCompleted = step > s.id;
            const isCurrent = step === s.id;
            return (
              <li key={s.id} className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={s.id > step}
                  onClick={() => s.id < step && setStep(s.id)}
                  className={cn(
                    'flex items-center gap-1.5 text-left text-xs font-semibold transition-colors',
                    s.id < step
                      ? 'cursor-pointer text-[var(--theme-primary)]'
                      : 'cursor-default',
                    isCurrent && 'text-[var(--theme-text)]',
                    s.id > step && 'text-[var(--theme-text-muted)]/60'
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums',
                      isCompleted && 'bg-[var(--theme-primary)] text-white',
                      isCurrent && 'bg-[#132B47] text-white',
                      s.id > step && 'bg-[var(--theme-tint)] text-[var(--theme-text-muted)]'
                    )}
                  >
                    {isCompleted ? <Check className="h-3 w-3" /> : s.id}
                  </span>
                  <span className="truncate hidden sm:inline">{s.label}</span>
                </button>
                <div
                  className={cn(
                    'h-0.5 rounded-full',
                    isCompleted || isCurrent
                      ? 'bg-[var(--theme-primary)]'
                      : 'bg-[var(--theme-border-soft)]'
                  )}
                />
              </li>
            );
          })}
        </ol>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[var(--theme-radius)] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Step 1: Select Child */}
        {step === 1 && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--theme-primary)]" />
              <Input
                value={childSearch}
                onChange={(e) => setChildSearch(e.target.value)}
                placeholder="Filter by child name, guardian, or phone..."
                className="pl-9"
                aria-label="Filter children"
              />
            </div>
            <div className="max-h-72 divide-y divide-[var(--theme-border-soft)] overflow-y-auto rounded-[var(--theme-radius)] border border-[var(--theme-border)]">
              {filteredClients.length === 0 ? (
                <p className="p-6 text-center text-sm text-[var(--theme-text-muted)]">
                  No children match your search.
                </p>
              ) : (
                filteredClients.map((client) => {
                  const selected = selectedClientId === client.id;
                  const primarySrv = services.find(
                    (s) => s.id === client.primaryServiceId
                  );
                  return (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => {
                        setSelectedClientId(client.id);
                        if (!selectedServiceId && client.primaryServiceId) {
                          setSelectedServiceId(client.primaryServiceId);
                        }
                        if (!selectedTherapistId && client.primaryTherapistId) {
                          setSelectedTherapistId(client.primaryTherapistId);
                        }
                        setErrorMsg('');
                      }}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer',
                        selected ? 'bg-[var(--theme-tint-strong)]' : 'hover:bg-[var(--theme-tint)]'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--theme-text)]">
                            {client.childName}
                          </span>
                          <span className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                            {client.ageYears} yrs · {client.code}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 truncate">
                          Guardian: {client.guardianName} · {client.phone}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-medium text-[var(--theme-text)]">
                          {primarySrv?.name || 'General'}
                        </p>
                        {selected && (
                          <span className="text-[11px] font-bold text-[var(--theme-primary)]">
                            Selected
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Step 2: Select Service */}
        {step === 2 && (
          <div className="max-h-80 space-y-2 overflow-y-auto pr-0.5">
            {activeServices.map((service) => {
              const selected = selectedServiceId === service.id;
              const therapistCount = therapists.filter((t) =>
                t.serviceIds.includes(service.id)
              ).length;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(service.id);
                    const stillValid = therapists.some(
                      (t) =>
                        t.id === selectedTherapistId &&
                        t.serviceIds.includes(service.id)
                    );
                    if (!stillValid) setSelectedTherapistId('');
                    setErrorMsg('');
                  }}
                  className={cn(
                    'flex w-full items-start justify-between gap-4 rounded-[var(--theme-radius)] border p-3.5 text-left transition-colors cursor-pointer',
                    selected
                      ? 'border-[var(--theme-primary)] bg-[var(--theme-tint-strong)]'
                      : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:bg-[var(--theme-tint)]'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--theme-text)]">
                        {service.name}
                      </span>
                      <span className="text-xs text-[var(--theme-text-muted)]">
                        · {service.category}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--theme-text-muted)] leading-relaxed">
                      {service.description}
                    </p>
                    <p className="mt-1.5 text-xs text-[var(--theme-text)] tabular-nums">
                      {service.durationMinutes} min · {service.room} · {therapistCount}{' '}
                      qualified {therapistCount === 1 ? 'therapist' : 'therapists'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[var(--theme-text)] tabular-nums">
                      {formatBDT(service.feeBDT)}
                    </p>
                    <p className="text-[11px] text-[var(--theme-text-muted)]">
                      per session
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Step 3: Select Therapist */}
        {step === 3 && (
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {qualifiedTherapists.length === 0 ? (
              <p className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] p-6 text-center text-sm text-[var(--theme-text-muted)]">
                No therapists are currently assigned to {selectedService?.name}.
              </p>
            ) : (
              qualifiedTherapists.map((therapist) => {
                const selected = selectedTherapistId === therapist.id;
                const openToday = getAvailableSlots({
                  therapist,
                  dateStr: selectedDate,
                  durationMinutes: selectedService?.durationMinutes || 60,
                  appointments,
                  overrides,
                  settings,
                });
                return (
                  <button
                    key={therapist.id}
                    type="button"
                    onClick={() => {
                      setSelectedTherapistId(therapist.id);
                      setErrorMsg('');
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-4 rounded-[var(--theme-radius)] border p-3.5 text-left transition-colors cursor-pointer',
                      selected
                        ? 'border-[var(--theme-primary)] bg-[var(--theme-tint-strong)]'
                        : 'border-[var(--theme-border)] bg-[var(--theme-surface)] hover:bg-[var(--theme-tint)]'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={therapist.avatar} name={therapist.name} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--theme-text)]">
                          {therapist.name}
                        </p>
                        <p className="text-xs text-[var(--theme-text-muted)] truncate">
                          {therapist.specialization} · {therapist.room}
                        </p>
                        <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 tabular-nums">
                          Hours {formatTime12h(therapist.workingHours.start)} –{' '}
                          {formatTime12h(therapist.workingHours.end)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-[var(--theme-primary)] tabular-nums">
                        {openToday.length} open{' '}
                        {openToday.length === 1 ? 'slot' : 'slots'}
                      </p>
                      <p className="text-[11px] text-[var(--theme-text-muted)]">
                        on {formatDisplayDate(selectedDate, { year: undefined })}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}

        {/* Step 4: Date, Available Slots & Recurrence */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="booking-date">Session Date</Label>
                <Input
                  id="booking-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedSlot('');
                    setErrorMsg('');
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Recurrence</Label>
                <div className="grid grid-cols-2 gap-2">
                  <ThemedSelect
                    value={frequency}
                    onValueChange={setFrequency}
                    ariaLabel="Recurrence frequency"
                    options={[
                      { value: 'none', label: 'Single' },
                      { value: 'weekly', label: 'Weekly' },
                      { value: 'biweekly', label: 'Bi-weekly' },
                    ]}
                  />
                  {frequency !== 'none' && (
                    <ThemedSelect
                      value={String(occurrences)}
                      onValueChange={(v) => setOccurrences(Number(v))}
                      ariaLabel="Number of sessions"
                      options={[2, 3, 4, 6, 8].map((n) => ({
                        value: String(n),
                        label: `${n} sessions`,
                      }))}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>
                  Available {selectedService?.durationMinutes}-min Slots for{' '}
                  {selectedTherapist?.name}
                </Label>
                <span className="text-xs font-semibold text-[var(--theme-primary)] tabular-nums">
                  {availableSlots.length} available
                </span>
              </div>

              {!dayPlan.isWorking ? (
                <div className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-5 text-center">
                  <p className="text-sm font-semibold text-[var(--theme-text)]">
                    No sessions available on {formatDisplayDate(selectedDate)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--theme-text-muted)]">
                    Reason: {dayPlan.reason}. Choose another working day.
                  </p>
                </div>
              ) : availableSlots.length === 0 ? (
                <div className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-5 text-center">
                  <p className="text-sm font-semibold text-[var(--theme-text)]">
                    Fully booked on {formatDisplayDate(selectedDate)}
                  </p>
                  <p className="mt-1 text-xs text-[var(--theme-text-muted)]">
                    All working slots overlap existing sessions, breaks, or blocked
                    time.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {availableSlots.map((slot) => {
                    const active = selectedSlot === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        onClick={() => {
                          setSelectedSlot(slot.startTime);
                          setErrorMsg('');
                        }}
                        className={cn(
                          'rounded-[var(--theme-radius)] border px-2.5 py-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer whitespace-nowrap',
                          active
                            ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white'
                            : 'border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] hover:border-[var(--theme-primary)] hover:bg-[var(--theme-tint)]'
                        )}
                      >
                        {formatTime12h(slot.startTime)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {frequency !== 'none' && selectedSlot && recurringCheck && (
              <div className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--theme-text)] flex items-center gap-1.5">
                    <Repeat className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                    Recurring Series Check ({frequency === 'weekly' ? 'Weekly' : 'Bi-weekly'})
                  </span>
                  <span className="text-[var(--theme-text-muted)] tabular-nums">
                    {recurringCheck.availableCount} of {recurringCheck.dates.length}{' '}
                    open
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {recurringCheck.dates.map((item) => (
                    <div
                      key={item.dateStr}
                      className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded bg-[var(--theme-surface)] border border-[var(--theme-border-soft)]"
                    >
                      <span className="tabular-nums text-[var(--theme-text)]">
                        {formatDisplayDate(item.dateStr, { year: undefined })}
                      </span>
                      <span
                        className={
                          item.available
                            ? 'font-semibold text-[#156A40]'
                            : 'font-semibold text-[#DC2626]'
                        }
                      >
                        {item.available ? 'Available' : 'Conflict (skipped)'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 5: Confirm Booking */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] divide-y divide-[var(--theme-border-soft)]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                <div>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    Child &amp; Guardian
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--theme-text)]">
                    {selectedClient?.childName}
                  </p>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {selectedClient?.guardianName} · {selectedClient?.phone}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--theme-text-muted)]">Therapist</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--theme-text)]">
                    {selectedTherapist?.name}
                  </p>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {selectedTherapist?.specialization}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                <div>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    Therapy Service
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--theme-text)]">
                    {selectedService?.name}
                  </p>
                  <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                    {selectedService?.durationMinutes} min · {selectedService?.room}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--theme-text-muted)]">Schedule</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--theme-text)] flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                    {formatDisplayDate(selectedDate)}
                  </p>
                  <p className="text-xs text-[var(--theme-text)] flex items-center gap-1.5 mt-0.5 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                    {selectedSlot ? formatTime12h(selectedSlot) : '—'}
                    {frequency !== 'none' && ` · ${totalSessions} ${frequency} sessions`}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between px-4 py-3 bg-[var(--theme-surface)] rounded-b-[var(--theme-radius)]">
                <span className="text-xs font-semibold text-[var(--theme-text-muted)]">
                  Total Session Fee ({totalSessions}{' '}
                  {totalSessions === 1 ? 'session' : 'sessions'})
                </span>
                <span className="text-base font-bold text-[var(--theme-text)] tabular-nums">
                  {formatBDT(totalFeeBDT)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="booking-notes">Session Note (Optional)</Label>
              <Textarea
                id="booking-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add clinical focus, guardian requests, or preparation reminders..."
              />
            </div>
          </div>
        )}

        <DialogFooter className="border-t border-[var(--theme-border-soft)] pt-4 sm:justify-between">
          <div>
            {step > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setErrorMsg('');
                  setStep((s) => s - 1);
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="destructive" onClick={closeBookingDialog}>
              Cancel
            </Button>
            {step < 5 ? (
              <Button type="button" onClick={handleNext} disabled={!canProceed()}>
                Continue
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleConfirm}>
                Confirm Booking
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
