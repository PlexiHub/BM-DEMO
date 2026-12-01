import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, CheckCircle2, Eye, Plus } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import {
  calculateDashboardMetrics,
  getAvailableSlots,
  getTherapistDayPlan,
} from '../lib/scheduling.js';
import {
  formatBDT,
  formatDisplayDate,
  formatTime12h,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Avatar, StatusText } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';

export default function OverviewPage() {
  const {
    primaryDay,
    appointments,
    clients,
    therapists,
    services,
    overrides,
    settings,
    activities,
    openBookingDialog,
    completeAppointment,
  } = useClinic();

  const metrics = useMemo(
    () =>
      calculateDashboardMetrics({
        todayStr: primaryDay,
        appointments,
        clients,
        therapists,
        overrides,
        settings,
      }),
    [primaryDay, appointments, clients, therapists, overrides, settings]
  );

  const todaysAppointments = useMemo(() => {
    return appointments
      .filter((a) => a.date === primaryDay && a.status !== 'Cancelled')
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [appointments, primaryDay]);

  const therapistSummary = useMemo(() => {
    return therapists.map((therapist) => {
      const plan = getTherapistDayPlan({
        therapist,
        dateStr: primaryDay,
        overrides,
        settings,
      });
      const bookedCount = todaysAppointments.filter(
        (a) => a.therapistId === therapist.id
      ).length;
      const openSlots = plan.isWorking
        ? getAvailableSlots({
            therapist,
            dateStr: primaryDay,
            durationMinutes: 60,
            appointments,
            overrides,
            settings,
          })
        : [];
      let status = 'Off Duty';
      if (plan.isWorking) {
        status = openSlots.length > 0 ? 'Available' : 'In Session';
      } else if (plan.reason?.toLowerCase().includes('leave')) {
        status = 'On Leave';
      }
      return {
        therapist,
        plan,
        bookedCount,
        openSlotsCount: openSlots.length,
        status,
      };
    });
  }, [therapists, primaryDay, overrides, settings, todaysAppointments, appointments]);

  const kpiItems = [
    {
      label: "Today's Appointments",
      value: metrics.todaysAppointmentsCount,
      subtext: `${metrics.scheduledRemainingCount} remaining today`,
    },
    {
      label: 'Active Clients',
      value: metrics.activeClientsCount,
      subtext: `${metrics.totalClientsCount} enrolled total`,
    },
    {
      label: 'Available Therapists',
      value: `${metrics.availableTherapistsCount}/${metrics.totalTherapistsCount}`,
      subtext: 'On roster today',
    },
    {
      label: 'Completed Sessions',
      value: metrics.completedSessionsCount,
      subtext: `${formatBDT(metrics.collectedRevenueBDT)} collected`,
    },
    {
      label: 'Daily Revenue',
      value: formatBDT(metrics.dailyRevenueBDT),
      subtext: 'Scheduled BDT total',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle={`${settings.branchName} · ${formatDisplayDate(primaryDay)}`}
        backTo="/calendar"
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link to="/calendar">
                <CalendarDays className="h-4 w-4 text-[var(--theme-primary)]" />
                Open Calendar
              </Link>
            </Button>
            <Button size="sm" onClick={() => openBookingDialog()}>
              <Plus className="h-4 w-4" />
              Book Appointment
            </Button>
          </>
        }
      />

      {/* Compact Unified KPI Strip */}
      <section
        aria-label="Daily clinic summary statistics"
        className="theme-card grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 overflow-hidden"
      >
        {kpiItems.map((kpi, idx) => (
          <div
            key={kpi.label}
            className={`px-4 sm:px-5 py-4 border-[var(--theme-border)] ${
              idx === 4 ? 'col-span-2 md:col-span-1 border-t md:border-t-0' : ''
            } ${idx % 2 === 1 ? 'border-l' : ''} ${
              idx >= 2 && idx < 4 ? 'border-t md:border-t-0' : ''
            } ${idx > 0 ? 'lg:border-l lg:border-t-0' : ''}`}
          >
            <p className="text-xs font-medium text-[var(--theme-text-muted)]">
              {kpi.label}
            </p>
            <p className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-[var(--theme-text)] tabular-nums">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-[var(--theme-primary)] font-medium tabular-nums">
              {kpi.subtext}
            </p>
          </div>
        ))}
      </section>

      {/* Main Operational Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Today's Upcoming Appointments */}
        <section className="theme-card lg:col-span-7 overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--theme-border)] bg-[var(--theme-tint)]/55 px-5 py-4">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[var(--theme-text)]">
                Today&apos;s Schedule
              </h3>
              <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 tabular-nums">
                {todaysAppointments.length} active sessions for{' '}
                {formatDisplayDate(primaryDay, { year: undefined })}
              </p>
            </div>
            <Link
              to="/appointments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--theme-primary)] hover:underline whitespace-nowrap shrink-0"
            >
              All appointments
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {todaysAppointments.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-semibold text-[var(--theme-text)]">
                No sessions scheduled today
              </p>
              <p className="mt-1 text-xs text-[var(--theme-text-muted)]">
                Book a new therapy session to populate today&apos;s clinic roster.
              </p>
              <Button
                size="sm"
                className="mt-4"
                onClick={() => openBookingDialog({ date: primaryDay })}
              >
                Book First Session
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--theme-border)]">
              {todaysAppointments.map((appt) => {
                const client = clients.find((c) => c.id === appt.clientId);
                const therapist = therapists.find((t) => t.id === appt.therapistId);
                const service = services.find((s) => s.id === appt.serviceId);
                return (
                  <div
                    key={appt.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--theme-tint)]/35"
                  >
                    <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                      <div className="w-20 shrink-0 tabular-nums">
                        <p className="text-xs font-bold text-[var(--theme-primary)]">
                          {formatTime12h(appt.startTime)}
                        </p>
                        <p className="text-[11px] text-[var(--theme-text-muted)]">
                          {appt.durationMinutes} min
                        </p>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            to={`/clients/${client?.id}`}
                            className="text-sm font-semibold text-[var(--theme-text)] hover:text-[var(--theme-primary)] truncate"
                          >
                            {client?.childName}
                          </Link>
                          <span aria-hidden="true" className="text-[var(--theme-border)]">
                            ·
                          </span>
                          <StatusText status={appt.status} />
                        </div>
                        <p className="text-xs text-[var(--theme-text-muted)] mt-0.5 truncate">
                          {service?.name} ·{' '}
                          <Link
                            to={`/therapists/${therapist?.id}`}
                            className="hover:text-[var(--theme-primary)] hover:underline"
                          >
                            {therapist?.name}
                          </Link>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t border-[var(--theme-border)] pt-2 sm:border-t-0 sm:pt-0">
                      <span className="text-xs font-bold text-[var(--theme-text)] tabular-nums">
                        {formatBDT(appt.feeBDT)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {appt.status !== 'Completed' && (
                          <button
                            type="button"
                            onClick={() => completeAppointment(appt.id)}
                            aria-label={`Mark ${client?.childName}'s session completed`}
                            title="Mark completed"
                            className="rounded-md p-1.5 text-[var(--theme-primary)] hover:bg-[var(--theme-tint)] transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                        )}
                        <Button size="sm" variant="outline" asChild>
                          <Link to={`/appointments/${appt.id}`}>
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Therapist Availability & Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          <section className="theme-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--theme-border)] bg-[var(--theme-tint)]/55 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--theme-text)]">
                  Therapist Availability
                </h3>
                <p className="text-xs text-[var(--theme-text-muted)] mt-0.5">
                  Daily roster and open 60-min capacity
                </p>
              </div>
              <Link
                to="/therapists"
                className="text-xs font-semibold text-[var(--theme-primary)] hover:underline whitespace-nowrap"
              >
                Manage roster
              </Link>
            </div>

            <div className="divide-y divide-[var(--theme-border)]">
              {therapistSummary.map(
                ({ therapist, plan, bookedCount, openSlotsCount, status }) => (
                  <div
                    key={therapist.id}
                    className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--theme-tint)]/30 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={therapist.avatar}
                        name={therapist.name}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/therapists/${therapist.id}`}
                          className="block text-sm font-semibold text-[var(--theme-text)] hover:text-[var(--theme-primary)] truncate"
                        >
                          {therapist.name}
                        </Link>
                        <p className="text-xs text-[var(--theme-text-muted)] truncate tabular-nums">
                          {plan.isWorking
                            ? `${formatTime12h(plan.workingHours.start)} – ${formatTime12h(
                                plan.workingHours.end
                              )} · ${bookedCount} booked`
                            : plan.reason}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <StatusText status={status} />
                      {plan.isWorking && (
                        <p className="text-[11px] text-[var(--theme-text-muted)] tabular-nums">
                          {openSlotsCount} open{' '}
                          {openSlotsCount === 1 ? 'slot' : 'slots'}
                        </p>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </section>

          <section className="theme-card overflow-hidden">
            <div className="border-b border-[var(--theme-border)] bg-[var(--theme-tint)]/55 px-5 py-4">
              <h3 className="text-sm font-bold text-[var(--theme-text)]">
                Recent Clinic Activity
              </h3>
            </div>
            <div className="divide-y divide-[var(--theme-border)]">
              {activities.slice(0, 6).map((item) => (
                <div key={item.id} className="px-5 py-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-semibold text-[var(--theme-text)]">
                      {item.title}
                    </p>
                    <span className="text-[11px] font-medium text-[var(--theme-primary)] shrink-0 whitespace-nowrap">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--theme-text-muted)]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
