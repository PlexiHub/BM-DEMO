import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mail, Phone, Plus, Trash2 } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import { getTherapistDayPlan } from '../lib/scheduling.js';
import {
  CLINIC_WEEK_ORDER,
  DAY_NAMES_SHORT,
  formatDisplayDate,
  formatTime12h,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Avatar, StatusText } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';
import { Input, Label } from '../components/ui/input.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

export default function TherapistDetailPage() {
  const { id } = useParams();
  const {
    primaryDay,
    therapists,
    services,
    clients,
    appointments,
    overrides,
    settings,
    openBookingDialog,
    addTherapistOverride,
    removeTherapistOverride,
  } = useClinic();

  const therapist = therapists.find((t) => t.id === id);

  const [ovDate, setOvDate] = useState(primaryDay);
  const [ovType, setOvType] = useState('blocked_slot');
  const [ovStart, setOvStart] = useState('15:00');
  const [ovEnd, setOvEnd] = useState('16:00');
  const [ovReason, setOvReason] = useState('');

  const upcomingSessions = useMemo(() => {
    if (!therapist) return [];
    return appointments
      .filter(
        (a) =>
          a.therapistId === therapist.id &&
          a.date >= primaryDay &&
          a.status !== 'Cancelled'
      )
      .sort((a, b) =>
        a.date !== b.date
          ? a.date.localeCompare(b.date)
          : a.startTime.localeCompare(b.startTime)
      );
  }, [appointments, therapist, primaryDay]);

  if (!therapist) {
    return (
      <div className="space-y-5">
        <PageHeader title="Therapist Not Found" backTo="/therapists" />
        <div className="theme-card p-8 text-center">
          <p className="text-sm text-[var(--theme-text-muted)]">
            Therapist profile could not be located.
          </p>
        </div>
      </div>
    );
  }

  const todayPlan = getTherapistDayPlan({
    therapist,
    dateStr: primaryDay,
    overrides,
    settings,
  });
  const therapistServices = services.filter((s) =>
    therapist.serviceIds.includes(s.id)
  );
  const therapistOverrides = overrides.filter(
    (o) => o.therapistId === therapist.id
  );

  const handleAddOverride = (e) => {
    e.preventDefault();
    if (!ovDate) return;
    addTherapistOverride({
      therapistId: therapist.id,
      date: ovDate,
      type: ovType,
      startTime: ovType === 'leave' ? undefined : ovStart,
      endTime: ovType === 'leave' ? undefined : ovEnd,
      reason:
        ovReason.trim() ||
        (ovType === 'leave'
          ? 'Approved Leave'
          : ovType === 'custom_hours'
          ? 'Adjusted Working Hours'
          : 'Blocked Time'),
    });
    setOvReason('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={therapist.name}
        subtitle={`${therapist.specialization} · ${therapist.room} · ${therapist.experienceYears} years experience`}
        backTo="/therapists"
        actions={
          <Button
            onClick={() =>
              openBookingDialog({
                therapistId: therapist.id,
                serviceId: therapist.serviceIds[0],
              })
            }
          >
            <Plus className="h-4 w-4" />
            <span>Book with {therapist.name.split(' ')[0]}</span>
          </Button>
        }
      />

      <section className="theme-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <Avatar src={therapist.avatar} name={therapist.name} size="xl" />
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-[var(--theme-text)]">
                {therapist.name}
              </h3>
              <span aria-hidden="true" className="text-[var(--theme-border)]">
                ·
              </span>
              <StatusText status={todayPlan.isWorking ? 'Available' : 'Off Duty'} />
            </div>
            <p className="text-sm text-[var(--theme-text-muted)]">
              {therapist.credentials}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[var(--theme-text)]">
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Phone className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                {therapist.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                {therapist.email}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[var(--theme-border-soft)] pt-4 text-xs">
          <div>
            <p className="text-[var(--theme-text-muted)]">Weekly Working Days</p>
            <p className="mt-1 font-semibold text-[var(--theme-text)]">
              {CLINIC_WEEK_ORDER.filter((d) => therapist.workingDays.includes(d))
                .map((d) => DAY_NAMES_SHORT[d])
                .join(' · ')}
            </p>
          </div>
          <div>
            <p className="text-[var(--theme-text-muted)]">Working Hours &amp; Break</p>
            <p className="mt-1 font-semibold text-[var(--theme-text)] tabular-nums">
              {formatTime12h(therapist.workingHours.start)} –{' '}
              {formatTime12h(therapist.workingHours.end)}
              {therapist.breaks[0]
                ? ` · Break ${formatTime12h(therapist.breaks[0].start)}–${formatTime12h(
                    therapist.breaks[0].end
                  )}`
                : ''}
            </p>
          </div>
          <div>
            <p className="text-[var(--theme-text-muted)]">Assigned Services</p>
            <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 font-semibold">
              {therapistServices.map((s) => (
                <Link
                  key={s.id}
                  to={`/services/${s.id}`}
                  className="text-[var(--theme-primary)] hover:underline"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 theme-card p-5 space-y-4">
          <h3 className="text-sm font-bold text-[var(--theme-text)]">
            Date-Specific Schedule Overrides ({therapistOverrides.length})
          </h3>

          <form
            onSubmit={handleAddOverride}
            className="space-y-3 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-3.5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="detail-ov-date">Date</Label>
                <Input
                  id="detail-ov-date"
                  type="date"
                  value={ovDate}
                  onChange={(e) => setOvDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Type</Label>
                <ThemedSelect
                  value={ovType}
                  onValueChange={setOvType}
                  ariaLabel="Override type"
                  options={[
                    { value: 'blocked_slot', label: 'Blocked Slot' },
                    { value: 'leave', label: 'Full Day Leave' },
                    { value: 'custom_hours', label: 'Custom Hours' },
                  ]}
                />
              </div>
            </div>
            {ovType !== 'leave' && (
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  type="time"
                  value={ovStart}
                  onChange={(e) => setOvStart(e.target.value)}
                />
                <Input
                  type="time"
                  value={ovEnd}
                  onChange={(e) => setOvEnd(e.target.value)}
                />
              </div>
            )}
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                value={ovReason}
                onChange={(e) => setOvReason(e.target.value)}
                placeholder="Reason (e.g., Case Conference, Leave)"
                className="flex-1"
              />
              <Button type="submit" size="sm" className="h-10">
                Add Override
              </Button>
            </div>
          </form>

          <div className="divide-y divide-[var(--theme-border-soft)] rounded-[var(--theme-radius)] border border-[var(--theme-border)]">
            {therapistOverrides.length === 0 ? (
              <p className="p-5 text-center text-xs text-[var(--theme-text-muted)]">
                No overrides configured.
              </p>
            ) : (
              therapistOverrides.map((ov) => (
                <div
                  key={ov.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[var(--theme-text)] tabular-nums">
                      {formatDisplayDate(ov.date)} · {ov.reason}
                    </p>
                    {ov.startTime && (
                      <p className="text-[var(--theme-text-muted)] tabular-nums">
                        {formatTime12h(ov.startTime)} – {formatTime12h(ov.endTime)}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => removeTherapistOverride(ov.id)}
                    aria-label={`Delete override on ${ov.date}`}
                    className="h-8 w-8 p-0 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="lg:col-span-6 theme-card">
          <div className="border-b border-[var(--theme-border-soft)] px-5 py-4">
            <h3 className="text-sm font-bold text-[var(--theme-text)]">
              Upcoming Sessions ({upcomingSessions.length})
            </h3>
          </div>
          {upcomingSessions.length === 0 ? (
            <p className="p-6 text-center text-xs text-[var(--theme-text-muted)]">
              No upcoming sessions assigned.
            </p>
          ) : (
            <div className="divide-y divide-[var(--theme-border-soft)]">
              {upcomingSessions.map((appt) => {
                const child = clients.find((c) => c.id === appt.clientId);
                const srv = services.find((s) => s.id === appt.serviceId);
                return (
                  <div
                    key={appt.id}
                    className="flex items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`/appointments/${appt.id}`}
                        className="text-sm font-bold text-[var(--theme-primary)] hover:underline block truncate"
                      >
                        {child?.childName}
                      </Link>
                      <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                        {formatDisplayDate(appt.date, { year: undefined })} ·{' '}
                        {formatTime12h(appt.startTime)} · {srv?.name}
                      </p>
                    </div>
                    <StatusText status={appt.status} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
