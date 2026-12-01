import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Repeat,
  RotateCcw,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import {
  getCalendarCellState,
  getTherapistDayPlan,
} from '../lib/scheduling.js';
import {
  addDays,
  cn,
  formatDisplayDate,
  formatShortDate,
  formatTime12h,
  getWeekDates,
  minutesToTime,
  parseTimeToMinutes,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Avatar } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

const SLOT_STEP = 30;
const SLOT_HEIGHT_PX = 52;

export default function CalendarPage() {
  const {
    primaryDay,
    therapists,
    services,
    clients,
    appointments,
    overrides,
    settings,
    openBookingDialog,
    openAppointmentDetail,
  } = useClinic();

  const [view, setView] = useState('day'); // 'day' | 'week'
  const [currentDate, setCurrentDate] = useState(primaryDay);
  const [therapistFilter, setTherapistFilter] = useState('all');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [mobileTherapistId, setMobileTherapistId] = useState(
    therapists[0]?.id || ''
  );

  const timeSlots = useMemo(() => {
    const startMin = parseTimeToMinutes(settings.operatingHours?.start || '09:00');
    const endMin = parseTimeToMinutes(settings.operatingHours?.end || '18:30');
    const rows = [];
    for (let t = startMin; t < endMin; t += SLOT_STEP) {
      rows.push(minutesToTime(t));
    }
    return rows;
  }, [settings.operatingHours]);

  const visibleTherapists = useMemo(() => {
    return therapists.filter((t) => {
      if (therapistFilter !== 'all' && t.id !== therapistFilter) return false;
      if (serviceFilter !== 'all' && !t.serviceIds.includes(serviceFilter)) {
        return false;
      }
      return true;
    });
  }, [therapists, therapistFilter, serviceFilter]);

  const activeMobileTherapist = useMemo(() => {
    if (visibleTherapists.length === 0) return null;
    if (therapistFilter !== 'all') {
      return visibleTherapists[0];
    }
    return (
      visibleTherapists.find((t) => t.id === mobileTherapistId) ||
      visibleTherapists[0]
    );
  }, [visibleTherapists, therapistFilter, mobileTherapistId]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((a) => {
      if (a.status === 'Cancelled') return false;
      if (therapistFilter !== 'all' && a.therapistId !== therapistFilter) {
        return false;
      }
      if (serviceFilter !== 'all' && a.serviceId !== serviceFilter) {
        return false;
      }
      return true;
    });
  }, [appointments, therapistFilter, serviceFilter]);

  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate]);

  const hasActiveFilters =
    therapistFilter !== 'all' || serviceFilter !== 'all';

  const handleResetFilters = () => {
    setTherapistFilter('all');
    setServiceFilter('all');
  };

  const handlePrev = () => {
    setCurrentDate((d) => addDays(d, view === 'week' ? -7 : -1));
  };

  const handleNext = () => {
    setCurrentDate((d) => addDays(d, view === 'week' ? 7 : 1));
  };

  const handleToday = () => {
    setCurrentDate(primaryDay);
  };

  const dateHeaderLabel =
    view === 'day'
      ? formatDisplayDate(currentDate, { weekday: 'long' })
      : `${formatShortDate(weekDates[0])} – ${formatDisplayDate(weekDates[6], {
          weekday: undefined,
        })}`;

  const therapistOptions = useMemo(
    () => [
      { value: 'all', label: 'All Therapists' },
      ...therapists.map((t) => ({ value: t.id, label: t.name })),
    ],
    [therapists]
  );

  const serviceOptions = useMemo(
    () => [
      { value: 'all', label: 'All Services' },
      ...services.map((s) => ({ value: s.id, label: s.name })),
    ],
    [services]
  );

  const mobileTherapistOptions = useMemo(
    () => visibleTherapists.map((t) => ({ value: t.id, label: t.name })),
    [visibleTherapists]
  );

  const activeMobilePlan = useMemo(() => {
    if (!activeMobileTherapist) return null;
    return getTherapistDayPlan({
      therapist: activeMobileTherapist,
      dateStr: currentDate,
      overrides,
      settings,
    });
  }, [activeMobileTherapist, currentDate, overrides, settings]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Calendar"
        subtitle="Therapist columns, live open slots, breaks, and daily schedule overrides"
        backTo="/"
        actions={
          <Button
            size="sm"
            onClick={() => openBookingDialog({ date: currentDate })}
          >
            <Plus className="h-4 w-4" />
            Book Session
          </Button>
        }
      />

      {/* Calendar Toolbar */}
      <div className="theme-card flex flex-col gap-3.5 p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          {/* Date Navigation + View Mode */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)]">
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label={view === 'week' ? 'Previous week' : 'Previous day'}
                  className="p-2 text-[var(--theme-primary)] hover:bg-[var(--theme-tint)] rounded-l-[var(--theme-radius)] cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToday}
                  className="border-x border-[var(--theme-border)] px-3 py-1.5 text-xs font-semibold text-[var(--theme-text)] hover:bg-[var(--theme-tint)] cursor-pointer whitespace-nowrap transition-colors"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label={view === 'week' ? 'Next week' : 'Next day'}
                  className="p-2 text-[var(--theme-primary)] hover:bg-[var(--theme-tint)] rounded-r-[var(--theme-radius)] cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--theme-text)] pl-1">
                {dateHeaderLabel}
              </h3>
            </div>

            <div
              role="group"
              aria-label="Calendar view mode"
              className="inline-flex rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-1"
            >
              <button
                type="button"
                onClick={() => setView('day')}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  view === 'day'
                    ? 'bg-[var(--theme-primary)] text-white shadow-xs'
                    : 'text-[var(--theme-text)] hover:text-[var(--theme-primary)]'
                )}
              >
                Day
              </button>
              <button
                type="button"
                onClick={() => setView('week')}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  view === 'week'
                    ? 'bg-[var(--theme-primary)] text-white shadow-xs'
                    : 'text-[var(--theme-text)] hover:text-[var(--theme-primary)]'
                )}
              >
                Week
              </button>
            </div>
          </div>

          {/* Symmetrical Dropdown Filters: 2 per row on mobile */}
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
            <div className="min-w-0 sm:w-48">
              <ThemedSelect
                ariaLabel="Filter by therapist"
                value={therapistFilter}
                onValueChange={setTherapistFilter}
                options={therapistOptions}
                placeholder="All Therapists"
              />
            </div>

            <div className="min-w-0 sm:w-48">
              <ThemedSelect
                ariaLabel="Filter by service"
                value={serviceFilter}
                onValueChange={setServiceFilter}
                options={serviceOptions}
                placeholder="All Services"
              />
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleResetFilters}
                className="col-span-2 sm:col-span-1 h-10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Clean Unboxed Slot Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--theme-border)] pt-3 text-xs text-[var(--theme-text-muted)]">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[var(--theme-primary)] bg-[var(--theme-tint)]" />
              Booked Session
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[var(--theme-border)] bg-[var(--theme-surface)]" />
              Available Slot
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[#9EC5D6] bg-[#E6F2F8]" />
              Break
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-[#E5C992] bg-[#FEF7E6]" />
              Blocked / Override
            </span>
          </div>
          <span className="text-[11px] text-[var(--theme-primary)] font-medium">
            Click any open slot to book · Click any session for details
          </span>
        </div>
      </div>

      {/* DAY VIEW */}
      {view === 'day' && (
        <>
          {visibleTherapists.length === 0 ? (
            <div className="theme-card p-10 text-center">
              <p className="text-sm font-semibold text-[var(--theme-text)]">
                No therapists match the selected filter
              </p>
              <Button
                variant="destructive"
                size="sm"
                className="mt-3"
                onClick={handleResetFilters}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </Button>
            </div>
          ) : (
            <>
              {/* MOBILE DAY VIEW: Zero Horizontal Scroll Single-Column Timeline */}
              {activeMobileTherapist && (
                <div className="md:hidden theme-card overflow-hidden">
                  <div className="border-b border-[var(--theme-border)] bg-[var(--theme-tint)]/60 p-3.5 space-y-3">
                    {visibleTherapists.length > 1 && (
                      <ThemedSelect
                        ariaLabel="Select clinician schedule"
                        value={activeMobileTherapist.id}
                        onValueChange={setMobileTherapistId}
                        options={mobileTherapistOptions}
                      />
                    )}
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={activeMobileTherapist.avatar}
                        name={activeMobileTherapist.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--theme-text)] truncate">
                          {activeMobileTherapist.name}
                        </p>
                        <p className="text-xs text-[var(--theme-text-muted)] truncate tabular-nums">
                          {activeMobilePlan?.isWorking
                            ? `${formatTime12h(
                                activeMobilePlan.workingHours.start
                              )} – ${formatTime12h(
                                activeMobilePlan.workingHours.end
                              )}`
                            : activeMobilePlan?.reason}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-[var(--theme-border)]">
                    {timeSlots.map((slotTime) => {
                      const cell = getCalendarCellState({
                        therapist: activeMobileTherapist,
                        dateStr: currentDate,
                        slotTime,
                        slotStepMinutes: SLOT_STEP,
                        appointments: filteredAppointments,
                        overrides,
                        settings,
                      });

                      if (cell.type === 'outside_hours') return null;

                      if (cell.type === 'off') {
                        if (slotTime !== timeSlots[0]) return null;
                        return (
                          <div
                            key={slotTime}
                            className="p-6 text-center text-xs font-medium text-[var(--theme-text-muted)] bg-[var(--theme-tint)]/30"
                          >
                            {cell.label}
                          </div>
                        );
                      }

                      if (!cell.isStart && cell.type !== 'available') {
                        return null;
                      }

                      return (
                        <div
                          key={slotTime}
                          className="flex items-stretch gap-3 px-3.5 py-2.5"
                        >
                          <div className="w-16 shrink-0 pt-1 text-xs font-semibold text-[var(--theme-text-muted)] tabular-nums">
                            {formatTime12h(slotTime)}
                          </div>

                          <div className="flex-1 min-w-0">
                            {cell.type === 'available' && (
                              <button
                                type="button"
                                onClick={() =>
                                  openBookingDialog({
                                    therapistId: activeMobileTherapist.id,
                                    date: currentDate,
                                    startTime: slotTime,
                                    serviceId:
                                      serviceFilter !== 'all'
                                        ? serviceFilter
                                        : activeMobileTherapist.serviceIds[0],
                                  })
                                }
                                className="flex w-full items-center justify-between rounded-[var(--theme-radius)] border border-dashed border-[var(--theme-border)] bg-[var(--theme-surface)] px-3 py-2 text-xs font-medium text-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:bg-[var(--theme-tint)]/45 cursor-pointer transition-colors"
                              >
                                <span>Available slot</span>
                                <span className="inline-flex items-center gap-1 font-semibold">
                                  <Plus className="h-3.5 w-3.5" />
                                  Book
                                </span>
                              </button>
                            )}

                            {cell.type === 'break' && (
                              <div className="calendar-break-pattern rounded-[var(--theme-radius)] border border-[#9EC5D6] bg-[#E6F2F8] px-3 py-2">
                                <p className="text-xs font-semibold text-[#184E68]">
                                  {cell.label}
                                </p>
                              </div>
                            )}

                            {cell.type === 'blocked' && (
                              <div className="rounded-[var(--theme-radius)] border border-[#E5C992] bg-[#FEF7E6] px-3 py-2">
                                <p className="text-xs font-semibold text-[#8A5A00]">
                                  {cell.label}
                                </p>
                                <p className="text-[11px] text-[#9E6B0C] tabular-nums">
                                  {formatTime12h(cell.block.start)} –{' '}
                                  {formatTime12h(cell.block.end)}
                                </p>
                              </div>
                            )}

                            {cell.type === 'booked' && (() => {
                              const appt = cell.appointment;
                              const client = clients.find(
                                (c) => c.id === appt.clientId
                              );
                              const service = services.find(
                                (s) => s.id === appt.serviceId
                              );
                              const isCompleted = appt.status === 'Completed';
                              return (
                                <button
                                  type="button"
                                  onClick={() => openAppointmentDetail(appt.id)}
                                  className={cn(
                                    'w-full rounded-[var(--theme-radius)] border p-2.5 text-left transition-colors cursor-pointer',
                                    isCompleted
                                      ? 'border-[#7EC6A0] bg-[#E2F6EA]'
                                      : 'border-[var(--theme-primary)]/45 bg-[var(--theme-tint)]'
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-[var(--theme-text)] truncate">
                                      {client?.childName}
                                    </span>
                                    <span className="text-[11px] font-semibold text-[var(--theme-primary)] shrink-0">
                                      {appt.durationMinutes}m · {appt.status}
                                    </span>
                                  </div>
                                  <p className="text-xs font-medium text-[var(--theme-text-muted)] truncate mt-0.5">
                                    {service?.name}
                                  </p>
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* DESKTOP DAY VIEW: Therapists as Columns, Time Slots as Rows */}
              <div className="hidden md:block theme-card overflow-x-auto">
                <div
                  className="min-w-[820px]"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `80px repeat(${visibleTherapists.length}, minmax(180px, 1fr))`,
                  }}
                >
                  {/* Header Row */}
                  <div className="sticky top-0 z-10 border-b border-r border-[var(--theme-border)] bg-[var(--theme-tint)]/75 px-3 py-3 text-[11px] font-bold text-[var(--theme-primary)] flex items-end">
                    Time
                  </div>
                  {visibleTherapists.map((therapist) => {
                    const plan = getTherapistDayPlan({
                      therapist,
                      dateStr: currentDate,
                      overrides,
                      settings,
                    });
                    return (
                      <div
                        key={therapist.id}
                        className="sticky top-0 z-10 border-b border-r last:border-r-0 border-[var(--theme-border)] bg-[var(--theme-tint)]/75 px-3 py-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar
                            src={therapist.avatar}
                            name={therapist.name}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[var(--theme-text)] truncate">
                              {therapist.name}
                            </p>
                            <p className="text-[11px] text-[var(--theme-text-muted)] truncate tabular-nums">
                              {plan.isWorking
                                ? `${formatTime12h(
                                    plan.workingHours.start
                                  )} – ${formatTime12h(plan.workingHours.end)}`
                                : plan.reason}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Time Gutter Column */}
                  <div className="border-r border-[var(--theme-border)] bg-[var(--theme-tint)]/35">
                    {timeSlots.map((slotTime) => (
                      <div
                        key={slotTime}
                        style={{ height: `${SLOT_HEIGHT_PX}px` }}
                        className="border-b last:border-b-0 border-[var(--theme-border)]/70 px-2.5 pt-1.5 text-right text-[11px] font-semibold text-[var(--theme-text-muted)] tabular-nums"
                      >
                        {slotTime.endsWith(':00') ? formatTime12h(slotTime) : ''}
                      </div>
                    ))}
                  </div>

                  {/* Therapist Columns */}
                  {visibleTherapists.map((therapist) => (
                    <div
                      key={therapist.id}
                      className="relative border-r last:border-r-0 border-[var(--theme-border)]"
                      style={{ height: `${timeSlots.length * SLOT_HEIGHT_PX}px` }}
                    >
                      {timeSlots.map((slotTime, rowIdx) => {
                        const cell = getCalendarCellState({
                          therapist,
                          dateStr: currentDate,
                          slotTime,
                          slotStepMinutes: SLOT_STEP,
                          appointments: filteredAppointments,
                          overrides,
                          settings,
                        });

                        const topPx = rowIdx * SLOT_HEIGHT_PX;

                        if (cell.type === 'available') {
                          return (
                            <button
                              key={slotTime}
                              type="button"
                              onClick={() =>
                                openBookingDialog({
                                  therapistId: therapist.id,
                                  date: currentDate,
                                  startTime: slotTime,
                                  serviceId:
                                    serviceFilter !== 'all'
                                      ? serviceFilter
                                      : therapist.serviceIds[0],
                                })
                              }
                              aria-label={`Book ${therapist.name} at ${formatTime12h(
                                slotTime
                              )} on ${currentDate}`}
                              style={{
                                top: `${topPx}px`,
                                height: `${SLOT_HEIGHT_PX}px`,
                              }}
                              className="group absolute left-0 right-0 border-b last:border-b-0 border-[var(--theme-border)]/70 bg-[var(--theme-surface)] px-2.5 text-left transition-colors hover:bg-[var(--theme-tint)]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--theme-primary)] cursor-pointer"
                            >
                              <span className="hidden group-hover:inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--theme-primary)]">
                                <Plus className="h-3 w-3" />
                                Book {formatTime12h(slotTime)}
                              </span>
                            </button>
                          );
                        }

                        if (cell.type === 'off' || cell.type === 'outside_hours') {
                          return (
                            <div
                              key={slotTime}
                              style={{
                                top: `${topPx}px`,
                                height: `${SLOT_HEIGHT_PX}px`,
                              }}
                              className="absolute left-0 right-0 border-b last:border-b-0 border-[var(--theme-border)]/70 bg-[var(--theme-tint)]/35 px-2.5 pt-1.5"
                            >
                              {rowIdx === 0 && cell.type === 'off' && (
                                <span className="text-[11px] font-semibold text-[var(--theme-text-muted)]">
                                  {cell.label}
                                </span>
                              )}
                            </div>
                          );
                        }

                        const bgLine = (
                          <div
                            key={`${slotTime}-bg`}
                            style={{
                              top: `${topPx}px`,
                              height: `${SLOT_HEIGHT_PX}px`,
                            }}
                            className="absolute left-0 right-0 border-b last:border-b-0 border-[var(--theme-border)]/70"
                          />
                        );

                        if (!cell.isStart) return bgLine;

                        const blockHeight = cell.spanSlots * SLOT_HEIGHT_PX - 6;

                        if (cell.type === 'break') {
                          return (
                            <React.Fragment key={slotTime}>
                              {bgLine}
                              <div
                                style={{
                                  top: `${topPx + 3}px`,
                                  height: `${blockHeight}px`,
                                }}
                                className="calendar-break-pattern absolute left-1.5 right-1.5 z-10 flex flex-col justify-center rounded-lg border border-[#9EC5D6] bg-[#E6F2F8] px-2.5 py-1.5"
                              >
                                <p className="text-xs font-semibold text-[#184E68] truncate">
                                  {cell.label}
                                </p>
                                <p className="text-[11px] text-[#286380] tabular-nums">
                                  {formatTime12h(slotTime)}
                                </p>
                              </div>
                            </React.Fragment>
                          );
                        }

                        if (cell.type === 'blocked') {
                          return (
                            <React.Fragment key={slotTime}>
                              {bgLine}
                              <div
                                style={{
                                  top: `${topPx + 3}px`,
                                  height: `${blockHeight}px`,
                                }}
                                className="absolute left-1.5 right-1.5 z-10 flex flex-col justify-center rounded-lg border border-[#E5C992] bg-[#FEF7E6] px-2.5 py-1.5"
                              >
                                <p className="text-xs font-semibold text-[#8A5A00] truncate">
                                  {cell.label}
                                </p>
                                <p className="text-[11px] text-[#9E6B0C] tabular-nums">
                                  Blocked · {formatTime12h(cell.block.start)} –{' '}
                                  {formatTime12h(cell.block.end)}
                                </p>
                              </div>
                            </React.Fragment>
                          );
                        }

                        if (cell.type === 'booked') {
                          const appt = cell.appointment;
                          const client = clients.find(
                            (c) => c.id === appt.clientId
                          );
                          const service = services.find(
                            (s) => s.id === appt.serviceId
                          );
                          const isCompleted = appt.status === 'Completed';
                          const isRescheduled = appt.status === 'Rescheduled';
                          const isRecurring =
                            appt.recurrence?.frequency &&
                            appt.recurrence.frequency !== 'none';

                          return (
                            <React.Fragment key={slotTime}>
                              {bgLine}
                              <button
                                type="button"
                                onClick={() => openAppointmentDetail(appt.id)}
                                aria-label={`${client?.childName} ${service?.name} at ${formatTime12h(
                                  appt.startTime
                                )}`}
                                style={{
                                  top: `${topPx + 3}px`,
                                  height: `${blockHeight}px`,
                                }}
                                className={cn(
                                  'absolute left-1.5 right-1.5 z-10 flex flex-col justify-between overflow-hidden rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary)] cursor-pointer',
                                  isCompleted
                                    ? 'border-[#7EC6A0] bg-[#E2F6EA] hover:bg-[#D2F0DF]'
                                    : isRescheduled
                                    ? 'border-[#89B5E2] bg-[#EBF4FD] hover:bg-[#DCEBFA]'
                                    : 'border-[var(--theme-primary)]/45 bg-[var(--theme-tint)] hover:brightness-95'
                                )}
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-bold text-[var(--theme-text)] truncate">
                                      {client?.childName}
                                    </span>
                                    {isRecurring && (
                                      <Repeat
                                        aria-label="Recurring appointment"
                                        className="h-3 w-3 shrink-0 text-[var(--theme-primary)]"
                                      />
                                    )}
                                  </div>
                                  <p className="text-[11px] font-semibold text-[var(--theme-primary)] truncate mt-0.5">
                                    {service?.name}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between gap-1 text-[11px] text-[var(--theme-text-muted)] tabular-nums">
                                  <span>
                                    {formatTime12h(appt.startTime)} ·{' '}
                                    {appt.durationMinutes}m
                                  </span>
                                  <span className="font-semibold">
                                    {appt.status}
                                  </span>
                                </div>
                              </button>
                            </React.Fragment>
                          );
                        }

                        return bgLine;
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* WEEK VIEW: Stacked vertical cards on mobile, 7-day Sat–Fri clinic week on desktop */}
      {view === 'week' && (
        <div className="theme-card overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-[var(--theme-border)]">
            {weekDates.map((dateStr) => {
              const isToday = dateStr === primaryDay;
              const holiday = (settings.holidays || []).find(
                (h) => h.date === dateStr
              );
              const dayOfWeek = new Date(`${dateStr}T00:00:00`).getDay();
              const isClosed =
                (settings.closedDays || [5]).includes(dayOfWeek) ||
                Boolean(holiday);

              const dayAppointments = filteredAppointments
                .filter((a) => a.date === dateStr)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));

              const dayOverrides = overrides.filter(
                (o) =>
                  o.date === dateStr &&
                  (therapistFilter === 'all' || o.therapistId === therapistFilter)
              );

              return (
                <div
                  key={dateStr}
                  className={cn(
                    'flex md:min-h-[440px] flex-col',
                    isClosed && 'bg-[var(--theme-tint)]/30'
                  )}
                >
                  <div
                    className={cn(
                      'border-b border-[var(--theme-border)] px-3.5 py-3',
                      isToday
                        ? 'bg-[var(--theme-primary)] text-white'
                        : 'bg-[var(--theme-tint)]/65 text-[var(--theme-text)]'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentDate(dateStr);
                          setView('day');
                        }}
                        className="text-left cursor-pointer group"
                      >
                        <p
                          className={cn(
                            'text-[11px] font-semibold',
                            isToday
                              ? 'text-white/85'
                              : 'text-[var(--theme-text-muted)]'
                          )}
                        >
                          {
                            formatDisplayDate(dateStr, {
                              weekday: 'short',
                              day: undefined,
                              month: undefined,
                              year: undefined,
                            }).split(',')[0]
                          }
                        </p>
                        <p
                          className={cn(
                            'text-sm font-bold tabular-nums',
                            isToday
                              ? 'text-white'
                              : 'text-[var(--theme-text)] group-hover:text-[var(--theme-primary)]'
                          )}
                        >
                          {formatShortDate(dateStr)}
                        </p>
                      </button>
                      {!isClosed && (
                        <button
                          type="button"
                          onClick={() => openBookingDialog({ date: dateStr })}
                          aria-label={`Book session on ${dateStr}`}
                          className={cn(
                            'rounded-md p-1.5 cursor-pointer transition-colors',
                            isToday
                              ? 'text-white hover:bg-white/20'
                              : 'text-[var(--theme-primary)] hover:bg-[var(--theme-surface)]'
                          )}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 p-3">
                    {isClosed ? (
                      <p className="py-5 text-center text-xs font-medium text-[var(--theme-text-muted)]">
                        {holiday ? holiday.name : 'Clinic Closed'}
                      </p>
                    ) : (
                      <>
                        {dayOverrides.map((ov) => {
                          const th = therapists.find(
                            (t) => t.id === ov.therapistId
                          );
                          return (
                            <div
                              key={ov.id}
                              className="rounded-lg border border-[#E5C992] bg-[#FEF7E6] p-2 text-[11px]"
                            >
                              <p className="font-semibold text-[#8A5A00] truncate">
                                {ov.type === 'leave'
                                  ? 'Leave'
                                  : ov.type === 'custom_hours'
                                  ? 'Custom Hours'
                                  : 'Blocked'}
                              </p>
                              <p className="text-[#9E6B0C] truncate">
                                {th?.name} · {ov.reason}
                              </p>
                            </div>
                          );
                        })}

                        {dayAppointments.length === 0 ? (
                          <button
                            type="button"
                            onClick={() => openBookingDialog({ date: dateStr })}
                            className="w-full rounded-lg border border-dashed border-[var(--theme-border)] py-4 text-center text-xs font-semibold text-[var(--theme-primary)] hover:border-[var(--theme-primary)] hover:bg-[var(--theme-tint)]/40 transition-colors cursor-pointer"
                          >
                            + Add session
                          </button>
                        ) : (
                          dayAppointments.map((appt) => {
                            const client = clients.find(
                              (c) => c.id === appt.clientId
                            );
                            const therapist = therapists.find(
                              (t) => t.id === appt.therapistId
                            );
                            const service = services.find(
                              (s) => s.id === appt.serviceId
                            );
                            return (
                              <button
                                key={appt.id}
                                type="button"
                                onClick={() => openAppointmentDetail(appt.id)}
                                className={cn(
                                  'w-full rounded-lg border p-2.5 text-left transition-colors cursor-pointer',
                                  appt.status === 'Completed'
                                    ? 'border-[#7EC6A0] bg-[#E2F6EA] hover:bg-[#D2F0DF]'
                                    : 'border-[var(--theme-primary)]/40 bg-[var(--theme-tint)] hover:brightness-95'
                                )}
                              >
                                <p className="text-[11px] font-bold text-[var(--theme-primary)] tabular-nums">
                                  {formatTime12h(appt.startTime)}
                                </p>
                                <p className="text-xs font-bold text-[var(--theme-text)] truncate mt-0.5">
                                  {client?.childName}
                                </p>
                                <p className="text-[11px] font-medium text-[var(--theme-text-muted)] truncate">
                                  {service?.name}
                                </p>
                                <p className="text-[11px] text-[var(--theme-text-muted)] truncate mt-0.5">
                                  {therapist?.name}
                                </p>
                              </button>
                            );
                          })
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
