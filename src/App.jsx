import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ClinicProvider } from './context/ClinicContext.jsx';
import AppShell from './components/layout/AppShell.jsx';
import OverviewPage from './pages/OverviewPage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import AppointmentsPage from './pages/AppointmentsPage.jsx';
import AppointmentDetailPage from './pages/AppointmentDetailPage.jsx';
import ClientsPage from './pages/ClientsPage.jsx';
import ClientProfilePage from './pages/ClientProfilePage.jsx';
import TherapistsPage from './pages/TherapistsPage.jsx';
import TherapistDetailPage from './pages/TherapistDetailPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import ServiceDetailPage from './pages/ServiceDetailPage.jsx';
import ScheduleSettingsPage from './pages/ScheduleSettingsPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ClinicProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/appointments" element={<AppointmentsPage />} />
            <Route path="/appointments/:id" element={<AppointmentDetailPage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/clients/:id" element={<ClientProfilePage />} />
            <Route path="/therapists" element={<TherapistsPage />} />
            <Route path="/therapists/:id" element={<TherapistDetailPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:id" element={<ServiceDetailPage />} />
            <Route path="/schedule-settings" element={<ScheduleSettingsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </ClinicProvider>
    </BrowserRouter>
  );
}
