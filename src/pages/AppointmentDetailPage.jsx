import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import { getAvailableSlots } from '../lib/scheduling.js';
import {
  cn,
  formatBDT,
  formatDisplayDate,
  formatTime12h,
  minutesToTime,
  parseTimeToMinutes,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Avatar, StatusText } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';
import { Input, Label, Textarea } from '../components/ui/input.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

export default function AppointmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    appointments,
    clients,
    therapists,
    services,
    overrides,
    settings,
    completeAppointment,
    rescheduleAppointment,
    cancelAppointment,
    deleteAppointment,
  } = useClinic();

  const appointment = appointments.find((a) => a.id === id);
  const client = clients.find((c) => c.id === appointment?.clientId);
  const therapist = therapists.find((t) => t.id === appointment?.therapistId);
  const service = services.find((s) => s.id === appointment?.serviceId);

  const [sessionNote, setSessionNote] = useState(appointment?.notes || '');
  const [rescheduling, setRescheduling] = useState(false);
  const [newDate, setNewDate] = useState(appointment?.date || '');
  const [newTherapistId, setNewTherapistId] = useState(appointment?.therapistId || '');
  const [newSlot, setNewSlot] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelBox, setShowCancelBox] = useState(false);

  const qualifiedTherapists = useMemo(() => {
    if (!appointment) return [];
    return therapists.filter((t) => t.serviceIds.includes(appointment.serviceId));
  }, [therapists, appointment]);

  const openSlots = useMemo(() => {
    if (!appointment || !rescheduling) return [];
    const target = therapists.find((t) => t.id === newTherapistId);
    if (!target || !newDate) return [];
    return getAvailableSlots({
      therapist: target,
      dateStr: newDate,
      durationMinutes: appointment.durationMinutes,
      appointments,
      overrides,
      settings,
      excludeAppointmentId: appointment.id,
    });
  }, [appointment, rescheduling, therapists, newTherapistId, newDate, appointments, overrides, settings]);

  if (!appointment) {
    return (
      <div className="space-y-5">
        <PageHeader title="Appointment Not Found" backTo="/appointments" />
        <div className="theme-card p-8 text-center">
          <p className="text-sm text-[var(--theme-text-muted)]">
            This appointment record does not exist or has been removed.
          </p>
        </div>
      </div>
    );
  }

  const endTime = minutesToTime(
    parseTimeToMinutes(appointment.startTime) + Number(appointment.durationMinutes || 60)
  );
  const canModify =
    appointment.status !== 'Cancelled' && appointment.status !== 'Completed';
  const isRecurring =
    appointment.recurrence?.frequency && appointment.recurrence.frequency !== 'none';

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title={`Appointment · ${client?.childName || 'Session'}`}
        subtitle={`${service?.name} · ${formatDisplayDate(appointment.date)} · ${formatTime12h(
          appointment.startTime
        )} – ${formatTime12h(endTime)}`}
        backTo="/appointments"
        actions={
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              deleteAppointment(appointment.id);
              navigate('/appointments');
            }}
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete Record</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 theme-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] pb-4">
            <div>
              <p className="text-xs font-medium text-[var(--theme-text-muted)]">
                Session Status
              </p>
              <div className="mt-1 flex items-center gap-2">
                <StatusText status={appointment.status} className="text-sm" />
                {isRecurring && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--theme-primary)]">
                    · <Repeat className="h-3.5 w-3.5" /> {appointment.recurrence.frequency}{' '}
                    ({appointment.recurrence.index}/{appointment.recurrence.total})
                  </span>
                )}
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-[var(--theme-text-muted)]">Session Fee</p>
              <p className="text-xl font-bold text-[var(--theme-text)] tabular-nums">
                {formatBDT(appointment.feeBDT)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[var(--theme-text-muted)]">Date</p>
              <p className="mt-0.5 font-semibold text-[var(--theme-text)] flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-[var(--theme-primary)]" />
                {formatDisplayDate(appointment.date)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--theme-text-muted)]">Time &amp; Duration</p>
              <p className="mt-0.5 font-semibold text-[var(--theme-text)] flex items-center gap-1.5 tabular-nums">
                <Clock className="h-4 w-4 text-[var(--theme-primary)]" />
                {formatTime12h(appointment.startTime)} – {formatTime12h(endTime)} (
                {appointment.durationMinutes} min)
              </p>
            </div>
          </div>

          <div className="space-y-1.5 border-t border-[var(--theme-border-soft)] pt-4">
            <Label htmlFor="appt-page-note">Clinical &amp; Progress Notes</Label>
            <Textarea
              id="appt-page-note"
              rows={4}
              value={sessionNote}
              onChange={(e) => setSessionNote(e.target.value)}
              disabled={appointment.status === 'Cancelled'}
              placeholder="Write clinical observations or guardian feedback..."
            />
          </div>

          {canModify && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Button
                onClick={() => completeAppointment(appointment.id, sessionNote)}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Mark Completed</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setRescheduling((v) => !v);
                  setShowCancelBox(false);
                }}
              >
                <Calendar className="h-4 w-4" />
                <span>Reschedule</span>
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  setShowCancelBox((v) => !v);
                  setRescheduling(false);
                }}
              >
                <span>Cancel Session</span>
              </Button>
            </div>
          )}

          {rescheduling && (
            <div className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-4 space-y-3">
              <h4 className="text-sm font-bold text-[var(--theme-text)]">
                Choose New Non-Overlapping Slot
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  type="date"
                  value={newDate}
                  onChange={(e) => {
                    setNewDate(e.target.value);
                    setNewSlot('');
                  }}
                />
                <ThemedSelect
                  value={newTherapistId}
                  onValueChange={(v) => {
                    setNewTherapistId(v);
                    setNewSlot('');
                  }}
                  options={qualifiedTherapists.map((t) => ({
                    value: t.id,
                    label: t.name,
                  }))}
                  ariaLabel="Therapist"
                />
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {openSlots.map((s) => (
                  <button
                    key={s.startTime}
                    type="button"
                    onClick={() => setNewSlot(s.startTime)}
                    className={cn(
                      'rounded-[var(--theme-radius)] border px-2 py-2 text-xs font-semibold tabular-nums cursor-pointer',
                      newSlot === s.startTime
                        ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white'
                        : 'border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)]'
                    )}
                  >
                    {formatTime12h(s.startTime)}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setRescheduling(false)}
                >
                  Dismiss
                </Button>
                <Button
                  size="sm"
                  disabled={!newSlot}
                  onClick={() => {
                    rescheduleAppointment({
                      appointmentId: appointment.id,
                      newDate,
                      newStartTime: newSlot,
                      newTherapistId,
                    });
                    setRescheduling(false);
                  }}
                >
                  Save New Time
                </Button>
              </div>
            </div>
          )}

          {showCancelBox && (
            <div className="rounded-[var(--theme-radius)] border border-[#FCA5A5] bg-[#FEF2F2] p-4 space-y-3">
              <Label htmlFor="page-cancel-reason">Cancellation Reason</Label>
              <Input
                id="page-cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Optional reason for cancellation"
              />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowCancelBox(false)}
                >
                  Keep Session
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    cancelAppointment({
                      appointmentId: appointment.id,
                      reason: cancelReason,
                    });
                    setShowCancelBox(false);
                  }}
                >
                  Confirm Cancel
                </Button>
              </div>
            </div>
          )}
        </section>

        <div className="lg:col-span-5 space-y-5">
          <section className="theme-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--theme-text)]">
              Child &amp; Guardian
            </h3>
            <div className="flex items-center justify-between gap-3">
              <div>
                <Link
                  to={`/clients/${client?.id}`}
                  className="text-base font-bold text-[var(--theme-primary)] hover:underline"
                >
                  {client?.childName}
                </Link>
                <p className="text-xs text-[var(--theme-text-muted)]">
                  {client?.guardianName} ({client?.guardianRelation}) · {client?.phone}
                </p>
              </div>
              <Button size="sm" variant="outline" asChild>
                <Link to={`/clients/${client?.id}`}>Open Profile</Link>
              </Button>
            </div>
          </section>

          <section className="theme-card p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--theme-text)]">
              Therapist &amp; Service
            </h3>
            <div className="flex items-center gap-3">
              <Avatar src={therapist?.avatar} name={therapist?.name} size="md" />
              <div className="min-w-0">
                <Link
                  to={`/therapists/${therapist?.id}`}
                  className="text-sm font-bold text-[var(--theme-primary)] hover:underline block truncate"
                >
                  {therapist?.name}
                </Link>
                <p className="text-xs text-[var(--theme-text-muted)] truncate">
                  {therapist?.specialization}
                </p>
              </div>
            </div>
            <div className="border-t border-[var(--theme-border-soft)] pt-3">
              <Link
                to={`/services/${service?.id}`}
                className="text-sm font-semibold text-[var(--theme-primary)] hover:underline"
              >
                {service?.name}
              </Link>
              <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                {service?.room} · {service?.category}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
