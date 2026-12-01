import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Mail, MapPin, Phone, Plus, ShieldAlert } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import {
  formatBDT,
  formatDisplayDate,
  formatTime12h,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Avatar, StatusText } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';
import { ThemedSelect } from '../components/ui/select.jsx';

export default function ClientProfilePage() {
  const { id } = useParams();
  const {
    primaryDay,
    clients,
    therapists,
    services,
    appointments,
    openBookingDialog,
    updateClientStatus,
  } = useClinic();

  const client = clients.find((c) => c.id === id);

  const clientAppointments = useMemo(() => {
    if (!client) return [];
    return appointments
      .filter((a) => a.clientId === client.id)
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.startTime.localeCompare(a.startTime);
      });
  }, [appointments, client]);

  const upcomingAppointments = useMemo(
    () =>
      clientAppointments
        .filter(
          (a) =>
            a.date >= primaryDay &&
            a.status !== 'Cancelled' &&
            a.status !== 'Completed'
        )
        .sort((a, b) =>
          a.date !== b.date
            ? a.date.localeCompare(b.date)
            : a.startTime.localeCompare(b.startTime)
        ),
    [clientAppointments, primaryDay]
  );

  const therapyHistory = useMemo(
    () =>
      clientAppointments.filter(
        (a) =>
          a.status === 'Completed' ||
          a.status === 'Cancelled' ||
          a.date < primaryDay
      ),
    [clientAppointments, primaryDay]
  );

  if (!client) {
    return (
      <div className="space-y-5">
        <PageHeader title="Child Profile Not Found" backTo="/clients" />
        <div className="theme-card p-10 text-center">
          <p className="text-sm text-[var(--theme-text-muted)]">
            No matching client profile was found.
          </p>
        </div>
      </div>
    );
  }

  const assignedTherapist = therapists.find(
    (t) => t.id === client.primaryTherapistId
  );
  const primaryService = services.find((s) => s.id === client.primaryServiceId);

  return (
    <div className="space-y-6">
      <PageHeader
        title={client.childName}
        subtitle={`ID ${client.code} · ${client.ageYears} years (${client.gender}) · Enrolled ${formatDisplayDate(
          client.enrolledDate,
          { weekday: undefined }
        )}`}
        backTo="/clients"
        actions={
          <>
            <div className="w-40">
              <ThemedSelect
                value={client.status}
                onValueChange={(val) => updateClientStatus(client.id, val)}
                ariaLabel="Update client status"
                options={[
                  { value: 'Active', label: 'Status: Active' },
                  { value: 'Assessment', label: 'Status: Assessment' },
                  { value: 'On Hold', label: 'Status: On Hold' },
                  { value: 'Discharged', label: 'Status: Discharged' },
                ]}
              />
            </div>
            <Button
              onClick={() =>
                openBookingDialog({
                  clientId: client.id,
                  serviceId: client.primaryServiceId,
                  therapistId: client.primaryTherapistId,
                })
              }
            >
              <Plus className="h-4 w-4" />
              <span>Book Session</span>
            </Button>
          </>
        }
      />

      {/* Profile Summary */}
      <section className="theme-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <Avatar name={client.childName} size="xl" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-bold text-[var(--theme-text)]">
                Clinical Overview
              </h3>
              <span aria-hidden="true" className="text-[var(--theme-border)]">
                ·
              </span>
              <StatusText status={client.status} />
            </div>
            <p className="mt-1 text-xs text-[var(--theme-text-muted)] tabular-nums">
              DOB {formatDisplayDate(client.dob, { weekday: undefined })}
            </p>
            <p className="mt-2 text-sm text-[var(--theme-text)] max-w-2xl leading-relaxed">
              {client.clinicalSummary || client.diagnosisFocus}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-[var(--theme-border-soft)] pt-4">
          <div>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Primary Therapy Focus
            </p>
            <p className="mt-0.5 text-sm font-semibold text-[var(--theme-text)]">
              {client.diagnosisFocus || 'General developmental support'}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Primary Service
            </p>
            <Link
              to={`/services/${primaryService?.id}`}
              className="mt-0.5 block text-sm font-semibold text-[var(--theme-primary)] hover:underline"
            >
              {primaryService?.name || '—'}
            </Link>
          </div>
          <div>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Assigned Lead Therapist
            </p>
            <Link
              to={`/therapists/${assignedTherapist?.id}`}
              className="mt-0.5 block text-sm font-semibold text-[var(--theme-primary)] hover:underline"
            >
              {assignedTherapist?.name || '—'}
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Guardian Details */}
        <section className="lg:col-span-4 theme-card">
          <div className="border-b border-[var(--theme-border-soft)] px-5 py-4">
            <h3 className="text-sm font-bold text-[var(--theme-text)]">
              Guardian Information
            </h3>
          </div>
          <div className="space-y-4 p-5 text-sm">
            <div>
              <p className="text-xs text-[var(--theme-text-muted)]">
                Primary Guardian
              </p>
              <p className="mt-0.5 font-bold text-[var(--theme-text)]">
                {client.guardianName}
              </p>
              <p className="text-xs text-[var(--theme-text-muted)]">
                {client.guardianRelation}
              </p>
            </div>
            <div className="space-y-2.5 border-t border-[var(--theme-border-soft)] pt-3 text-xs text-[var(--theme-text)]">
              <p className="flex items-center gap-2 tabular-nums">
                <Phone className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                {client.phone}
              </p>
              {client.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0" />
                  <span className="truncate">{client.email}</span>
                </p>
              )}
              {client.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[var(--theme-primary)] shrink-0 mt-0.5" />
                  <span>{client.address}</span>
                </p>
              )}
              {client.emergencyContact && (
                <p className="flex items-start gap-2 pt-2 border-t border-[var(--theme-border-soft)]">
                  <ShieldAlert className="h-3.5 w-3.5 text-[#DC2626] shrink-0 mt-0.5" />
                  <span>
                    <strong className="font-semibold text-[var(--theme-text)]">
                      Emergency:{' '}
                    </strong>
                    {client.emergencyContact}
                  </span>
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Upcoming Appointments & Therapy History */}
        <div className="lg:col-span-8 space-y-6">
          <section className="theme-card">
            <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] px-5 py-4">
              <h3 className="text-sm font-bold text-[var(--theme-text)]">
                Upcoming Appointments ({upcomingAppointments.length})
              </h3>
            </div>
            {upcomingAppointments.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm text-[var(--theme-text-muted)]">
                  No upcoming sessions scheduled for {client.childName}.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  onClick={() =>
                    openBookingDialog({
                      clientId: client.id,
                      serviceId: client.primaryServiceId,
                      therapistId: client.primaryTherapistId,
                    })
                  }
                >
                  Schedule Next Session
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-[var(--theme-border-soft)]">
                {upcomingAppointments.map((appt) => {
                  const th = therapists.find((t) => t.id === appt.therapistId);
                  const srv = services.find((s) => s.id === appt.serviceId);
                  return (
                    <div
                      key={appt.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/appointments/${appt.id}`}
                            className="text-sm font-bold text-[var(--theme-primary)] hover:underline"
                          >
                            {srv?.name}
                          </Link>
                          <span aria-hidden="true" className="text-[var(--theme-border)]">
                            ·
                          </span>
                          <StatusText status={appt.status} />
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--theme-text-muted)] tabular-nums">
                          {formatDisplayDate(appt.date)} at{' '}
                          {formatTime12h(appt.startTime)} · {th?.name} ·{' '}
                          {formatBDT(appt.feeBDT)}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" asChild>
                        <Link to={`/appointments/${appt.id}`}>View Details</Link>
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="theme-card">
            <div className="border-b border-[var(--theme-border-soft)] px-5 py-4">
              <h3 className="text-sm font-bold text-[var(--theme-text)]">
                Therapy History &amp; Session Notes ({therapyHistory.length})
              </h3>
            </div>
            {therapyHistory.length === 0 ? (
              <p className="p-6 text-center text-sm text-[var(--theme-text-muted)]">
                Completed sessions and clinical progress notes will appear here.
              </p>
            ) : (
              <div className="divide-y divide-[var(--theme-border-soft)]">
                {therapyHistory.map((appt) => {
                  const th = therapists.find((t) => t.id === appt.therapistId);
                  const srv = services.find((s) => s.id === appt.serviceId);
                  return (
                    <div key={appt.id} className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/appointments/${appt.id}`}
                            className="text-sm font-bold text-[var(--theme-primary)] hover:underline"
                          >
                            {srv?.name}
                          </Link>
                          <span aria-hidden="true" className="text-[var(--theme-border)]">
                            ·
                          </span>
                          <StatusText status={appt.status} />
                        </div>
                        <span className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                          {formatDisplayDate(appt.date)} ·{' '}
                          {formatTime12h(appt.startTime)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--theme-text-muted)]">
                        Therapist: {th?.name} · Fee: {formatBDT(appt.feeBDT)}
                      </p>
                      {appt.notes && (
                        <p className="mt-2 text-xs text-[var(--theme-text)] leading-relaxed">
                          {appt.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
