import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, MapPin, Plus, Trash2 } from 'lucide-react';
import { useClinic } from '../context/ClinicContext.jsx';
import {
  formatBDT,
  formatDisplayDate,
  formatTime12h,
} from '../lib/utils.js';
import PageHeader from '../components/layout/PageHeader.jsx';
import { Avatar, StatusText } from '../components/ui/avatar.jsx';
import { Button } from '../components/ui/button.jsx';

export default function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    services,
    therapists,
    clients,
    appointments,
    openBookingDialog,
    deleteService,
  } = useClinic();

  const service = services.find((s) => s.id === id);

  const qualifiedTherapists = useMemo(() => {
    if (!service) return [];
    return therapists.filter((t) => t.serviceIds.includes(service.id));
  }, [therapists, service]);

  const serviceAppointments = useMemo(() => {
    if (!service) return [];
    return appointments
      .filter((a) => a.serviceId === service.id)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
  }, [appointments, service]);

  if (!service) {
    return (
      <div className="space-y-5">
        <PageHeader title="Service Not Found" backTo="/services" />
        <div className="theme-card p-8 text-center">
          <p className="text-sm text-[var(--theme-text-muted)]">
            This therapy service does not exist.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        title={service.name}
        subtitle={`${service.code} · ${service.category} · ${service.room}`}
        backTo="/services"
        actions={
          <>
            <Button onClick={() => openBookingDialog({ serviceId: service.id })}>
              <Plus className="h-4 w-4" />
              <span>Book Service</span>
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                deleteService(service.id);
                navigate('/services');
              }}
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </Button>
          </>
        }
      />

      <section className="theme-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--theme-border-soft)] pb-4">
          <div className="flex items-center gap-2">
            <StatusText status={service.active ? 'Active' : 'Inactive'} />
            <span aria-hidden="true" className="text-[var(--theme-border)]">
              ·
            </span>
            <span className="text-xs font-medium text-[var(--theme-text-muted)] inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
              {service.durationMinutes} min
            </span>
            <span aria-hidden="true" className="text-[var(--theme-border)]">
              ·
            </span>
            <span className="text-xs font-medium text-[var(--theme-text-muted)] inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[var(--theme-primary)]" />
              {service.room}
            </span>
          </div>
          <p className="text-xl font-bold text-[var(--theme-text)] tabular-nums">
            {formatBDT(service.feeBDT)}
          </p>
        </div>
        <p className="text-sm text-[var(--theme-text)] leading-relaxed">
          {service.description}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-5 theme-card">
          <div className="border-b border-[var(--theme-border-soft)] px-5 py-4">
            <h3 className="text-sm font-bold text-[var(--theme-text)]">
              Qualified Therapists ({qualifiedTherapists.length})
            </h3>
          </div>
          <div className="divide-y divide-[var(--theme-border-soft)]">
            {qualifiedTherapists.map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-5 py-3.5">
                <Avatar src={t.avatar} name={t.name} size="sm" />
                <div className="min-w-0">
                  <Link
                    to={`/therapists/${t.id}`}
                    className="text-sm font-bold text-[var(--theme-primary)] hover:underline block truncate"
                  >
                    {t.name}
                  </Link>
                  <p className="text-xs text-[var(--theme-text-muted)] truncate">
                    {t.specialization}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 theme-card">
          <div className="border-b border-[var(--theme-border-soft)] px-5 py-4">
            <h3 className="text-sm font-bold text-[var(--theme-text)]">
              Recent &amp; Scheduled Sessions ({serviceAppointments.length})
            </h3>
          </div>
          <div className="divide-y divide-[var(--theme-border-soft)]">
            {serviceAppointments.map((a) => {
              const child = clients.find((c) => c.id === a.clientId);
              const th = therapists.find((t) => t.id === a.therapistId);
              return (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <Link
                      to={`/appointments/${a.id}`}
                      className="text-sm font-bold text-[var(--theme-primary)] hover:underline block truncate"
                    >
                      {child?.childName}
                    </Link>
                    <p className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                      {formatDisplayDate(a.date, { year: undefined })} ·{' '}
                      {formatTime12h(a.startTime)} · {th?.name}
                    </p>
                  </div>
                  <StatusText status={a.status} />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
