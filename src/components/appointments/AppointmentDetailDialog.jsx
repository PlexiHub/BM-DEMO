import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext.jsx';
import { getAvailableSlots } from '../../lib/scheduling.js';
import {
  cn,
  formatBDT,
  formatDisplayDate,
  formatTime12h,
  minutesToTime,
  parseTimeToMinutes,
} from '../../lib/utils.js';
import { Avatar, StatusText } from '../ui/avatar.jsx';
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

export default function AppointmentDetailDialog() {
  const {
    appointments,
    clients,
    therapists,
    services,
    overrides,
    settings,
    detailAppointmentId,
    closeAppointmentDetail,
    rescheduleAppointment,
    cancelAppointment,
    completeAppointment,
  } = useClinic();

  const navigate = useNavigate();
  const [mode, setMode] = useState('view');
  const [newDate, setNewDate] = useState('');
  const [newTherapistId, setNewTherapistId] = useState('');
  const [newSlot, setNewSlot] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelSeries, setCancelSeries] = useState(false);
  const [sessionNote, setSessionNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const appointment = appointments.find((a) => a.id === detailAppointmentId);
  const client = clients.find((c) => c.id === appointment?.clientId);
  const therapist = therapists.find((t) => t.id === appointment?.therapistId);
  const service = services.find((s) => s.id === appointment?.serviceId);

  useEffect(() => {
    if (!appointment) return;
    setMode('view');
    setNewDate(appointment.date);
    setNewTherapistId(appointment.therapistId);
    setNewSlot('');
    setCancelReason('');
    setCancelSeries(false);
    setSessionNote(appointment.notes || '');
    setErrorMsg('');
  }, [appointment?.id]);

  const qualifiedTherapists = useMemo(() => {
    if (!appointment) return [];
    return therapists.filter((t) => t.serviceIds.includes(appointment.serviceId));
  }, [therapists, appointment]);

  const rescheduleSlots = useMemo(() => {
    if (!appointment || mode !== 'reschedule') return [];
    const targetTherapist = therapists.find((t) => t.id === newTherapistId);
    if (!targetTherapist || !newDate) return [];
    return getAvailableSlots({
      therapist: targetTherapist,
      dateStr: newDate,
      durationMinutes: appointment.durationMinutes,
      appointments,
      overrides,
      settings,
      excludeAppointmentId: appointment.id,
    });
  }, [
    appointment,
    mode,
    therapists,
    newTherapistId,
    newDate,
    appointments,
    overrides,
    settings,
  ]);

  if (!appointment) return null;

  const endTime = minutesToTime(
    parseTimeToMinutes(appointment.startTime) + Number(appointment.durationMinutes || 60)
  );
  const isRecurring =
    appointment.recurrence?.frequency && appointment.recurrence.frequency !== 'none';
  const canModify =
    appointment.status !== 'Cancelled' && appointment.status !== 'Completed';

  const handleSaveReschedule = () => {
    setErrorMsg('');
    if (!newDate || !newSlot) {
      setErrorMsg('Select a date and an available time slot.');
      return;
    }
    const res = rescheduleAppointment({
      appointmentId: appointment.id,
      newDate,
      newStartTime: newSlot,
      newTherapistId,
    });
    if (!res.ok) {
      setErrorMsg(res.error);
      return;
    }
    closeAppointmentDetail();
  };

  const handleConfirmCancel = () => {
    cancelAppointment({
      appointmentId: appointment.id,
      cancelSeries,
      reason: cancelReason,
    });
    closeAppointmentDetail();
  };

  return (
    <Dialog
      open={Boolean(detailAppointmentId)}
      onOpenChange={(o) => !o && closeAppointmentDetail()}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <DialogTitle>{service?.name || 'Therapy Session'}</DialogTitle>
            <span aria-hidden="true" className="text-[var(--theme-border)]">
              ·
            </span>
            <StatusText status={appointment.status} />
          </div>
          <DialogDescription className="tabular-nums">
            {formatDisplayDate(appointment.date)} · {formatTime12h(appointment.startTime)}{' '}
            – {formatTime12h(endTime)} ({appointment.durationMinutes} min)
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-[var(--theme-radius)] border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {mode === 'view' && (
          <div className="space-y-4">
            <div className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border-soft)]">
              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="min-w-0">
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    Child &amp; Guardian
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeAppointmentDetail();
                      navigate(`/clients/${client?.id}`);
                    }}
                    className="mt-0.5 text-sm font-bold text-[var(--theme-primary)] hover:underline cursor-pointer"
                  >
                    {client?.childName}
                  </button>
                  <p className="text-xs text-[var(--theme-text-muted)]">
                    {client?.guardianName} · {client?.phone}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    closeAppointmentDetail();
                    navigate(`/appointments/${appointment.id}`);
                  }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Full Details
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={therapist?.avatar} name={therapist?.name} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--theme-text-muted)]">
                      Assigned Therapist
                    </p>
                    <p className="text-sm font-bold text-[var(--theme-text)]">
                      {therapist?.name}
                    </p>
                    <p className="text-xs text-[var(--theme-text-muted)]">
                      {therapist?.specialization} · {service?.room}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-[var(--theme-text-muted)]">Fee</p>
                  <p className="text-sm font-bold text-[var(--theme-text)] tabular-nums">
                    {formatBDT(appointment.feeBDT)}
                  </p>
                </div>
              </div>

              {isRecurring && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 bg-[var(--theme-tint)] text-xs text-[var(--theme-text)]">
                  <Repeat className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
                  <span>
                    Recurring ({appointment.recurrence.frequency}) · Session{' '}
                    {appointment.recurrence.index} of {appointment.recurrence.total}
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="detail-session-note">Clinical / Session Notes</Label>
              <Textarea
                id="detail-session-note"
                rows={3}
                value={sessionNote}
                onChange={(e) => setSessionNote(e.target.value)}
                disabled={appointment.status === 'Cancelled'}
                placeholder="Record brief session notes or guardian updates..."
              />
            </div>

            {appointment.status === 'Cancelled' && appointment.cancelReason && (
              <p className="text-xs font-medium text-[#DC2626]">
                Cancellation reason: {appointment.cancelReason}
              </p>
            )}

            <DialogFooter className="border-t border-[var(--theme-border-soft)] pt-4 sm:justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                {canModify && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setMode('reschedule')}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Reschedule
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={() => setMode('cancel')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Cancel Session
                    </Button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2">
                {canModify ? (
                  <Button
                    type="button"
                    onClick={() => {
                      completeAppointment(appointment.id, sessionNote);
                      closeAppointmentDetail();
                    }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Completed
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeAppointmentDetail}
                  >
                    Close
                  </Button>
                )}
              </div>
            </DialogFooter>
          </div>
        )}

        {mode === 'reschedule' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="reschedule-date">New Date</Label>
                <Input
                  id="reschedule-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => {
                    setNewDate(e.target.value);
                    setNewSlot('');
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Therapist</Label>
                <ThemedSelect
                  value={newTherapistId}
                  onValueChange={(val) => {
                    setNewTherapistId(val);
                    setNewSlot('');
                  }}
                  ariaLabel="Select therapist"
                  options={qualifiedTherapists.map((t) => ({
                    value: t.id,
                    label: t.name,
                  }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Available Non-Overlapping Slots</Label>
              {rescheduleSlots.length === 0 ? (
                <p className="rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-4 text-center text-xs text-[var(--theme-text-muted)]">
                  No open slots on {formatDisplayDate(newDate)}. Select another date.
                </p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                  {rescheduleSlots.map((slot) => (
                    <button
                      key={slot.startTime}
                      type="button"
                      onClick={() => setNewSlot(slot.startTime)}
                      className={cn(
                        'rounded-[var(--theme-radius)] border px-2.5 py-2 text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap',
                        newSlot === slot.startTime
                          ? 'border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white'
                          : 'border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-text)] hover:border-[var(--theme-primary)]'
                      )}
                    >
                      {formatTime12h(slot.startTime)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter className="border-t border-[var(--theme-border-soft)] pt-4">
              <Button type="button" variant="outline" onClick={() => setMode('view')}>
                Back
              </Button>
              <Button type="button" onClick={handleSaveReschedule} disabled={!newSlot}>
                <Clock className="h-4 w-4" />
                Save New Time
              </Button>
            </DialogFooter>
          </div>
        )}

        {mode === 'cancel' && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--theme-text-muted)]">
              Cancelling this appointment will immediately reopen{' '}
              <span className="font-bold text-[var(--theme-text)] tabular-nums">
                {formatTime12h(appointment.startTime)}
              </span>{' '}
              on {therapist?.name}&apos;s calendar.
            </p>

            <div className="space-y-1.5">
              <Label htmlFor="cancel-reason">Cancellation Reason</Label>
              <Input
                id="cancel-reason"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g., Guardian requested change, Child unwell"
              />
            </div>

            {isRecurring && (
              <label className="flex items-start gap-2.5 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] p-3 text-xs text-[var(--theme-text)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cancelSeries}
                  onChange={(e) => setCancelSeries(e.target.checked)}
                  className="mt-0.5 accent-[var(--theme-primary)]"
                />
                <span>
                  Also cancel all remaining future appointments in this recurring series
                </span>
              </label>
            )}

            <DialogFooter className="border-t border-[var(--theme-border-soft)] pt-4">
              <Button type="button" variant="outline" onClick={() => setMode('view')}>
                Keep Appointment
              </Button>
              <Button type="button" variant="destructive" onClick={handleConfirmCancel}>
                Confirm Cancellation
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
