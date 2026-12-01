import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BriefcaseMedical,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext.jsx';
import { applyThemeToDocument, useThemeStore } from '../../store/useThemeStore.js';
import { cn, formatShortDate, formatTime12h } from '../../lib/utils.js';
import { Avatar } from '../ui/avatar.jsx';
import { Button } from '../ui/button.jsx';
import { Input, Label } from '../ui/input.jsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/overlays.jsx';
import BookingDialog from '../appointments/BookingDialog.jsx';
import AppointmentDetailDialog from '../appointments/AppointmentDetailDialog.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/appointments', label: 'Appointments', icon: Clock },
  { to: '/clients', label: 'Clients / Children', icon: Users },
  { to: '/therapists', label: 'Therapists & Staff', icon: Stethoscope },
  { to: '/services', label: 'Services', icon: BriefcaseMedical },
  { to: '/schedule-settings', label: 'Schedule Settings', icon: SlidersHorizontal },
  { to: '/settings', label: 'Settings', icon: Palette },
];

const ROUTE_TITLES = [
  { match: /^\/$/, title: 'Overview' },
  { match: /^\/calendar/, title: 'Calendar' },
  { match: /^\/appointments\/.+/, title: 'Appointment Details' },
  { match: /^\/appointments/, title: 'Appointments' },
  { match: /^\/clients\/.+/, title: 'Child Profile' },
  { match: /^\/clients/, title: 'Clients & Children' },
  { match: /^\/therapists\/.+/, title: 'Therapist Profile' },
  { match: /^\/therapists/, title: 'Therapists & Staff' },
  { match: /^\/services\/.+/, title: 'Service Details' },
  { match: /^\/services/, title: 'Services' },
  { match: /^\/schedule-settings/, title: 'Schedule Settings' },
  { match: /^\/settings/, title: 'Settings' },
];

function BloomingMindMark({ className = 'h-8 w-8', inverted = true }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <rect
        width="36"
        height="36"
        rx="9"
        fill={inverted ? 'rgba(255,255,255,0.18)' : 'var(--theme-primary)'}
      />
      <path
        d="M18 9C15.2 12.2 14.5 16.5 18 22.2C21.5 16.5 20.8 12.2 18 9Z"
        fill="#FFFFFF"
      />
      <path
        d="M10.5 15.8C11.8 19.6 14.5 22.3 18 23.8C16.2 19.8 13.7 16.9 10.5 15.8Z"
        fill="#8EE5DF"
      />
      <path
        d="M25.5 15.8C24.2 19.6 21.5 22.3 18 23.8C19.8 19.8 22.3 16.9 25.5 15.8Z"
        fill="#E5F8EF"
      />
      <path
        d="M13 26.2C14.7 25.4 16.3 25 18 25C19.7 25 21.3 25.4 23 26.2"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ClinicSignInScreen({ currentUser, onSignIn }) {
  const [email, setEmail] = useState(currentUser.email);
  const [password, setPassword] = useState('••••••••••••');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSignIn();
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[var(--theme-bg)] px-4 py-10">
      <div className="theme-card w-full max-w-md p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-3">
          <BloomingMindMark className="h-10 w-10" inverted={false} />
          <div>
            <h1 className="text-lg font-bold text-[var(--theme-text)]">
              Blooming Mind
            </h1>
            <p className="text-xs text-[var(--theme-text-muted)]">
              Therapy & Wellness Center Ltd. · Dhaka
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-[var(--theme-text)]">
            Sign in to Clinic Portal
          </h2>
          <p className="mt-1 text-sm text-[var(--theme-text-muted)]">
            You have signed out. Re-enter the clinic workspace below.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Clinic Email</Label>
            <Input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full">
            Sign In as {currentUser.name}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function AppShell({ children }) {
  const themeState = useThemeStore();
  const {
    currentUser,
    isAuthenticated,
    login,
    logout,
    clients,
    therapists,
    services,
    appointments,
    notifications,
    markAllNotificationsRead,
    resetDemoData,
    toast,
  } = useClinic();

  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  // Keep document theme variables synced with Zustand store
  useEffect(() => {
    applyThemeToDocument(themeState);
  }, [
    themeState.primaryColor,
    themeState.accentColor,
    themeState.canvasBg,
    themeState.surfaceBg,
    themeState.borderColor,
    themeState.textColor,
    themeState.textMutedColor,
    themeState.fontId,
    themeState.radiusId,
    themeState.density,
  ]);

  const pageTitle = useMemo(() => {
    const found = ROUTE_TITLES.find((r) => r.match.test(location.pathname));
    return found ? found.title : 'Overview';
  }, [location.pathname]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;

    const matchedClients = clients
      .filter(
        (c) =>
          c.childName.toLowerCase().includes(q) ||
          c.guardianName.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedTherapists = therapists
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.specialization.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchedServices = services
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchedAppointments = appointments
      .filter((a) => {
        const client = clients.find((c) => c.id === a.clientId);
        const therapist = therapists.find((t) => t.id === a.therapistId);
        return (
          client?.childName.toLowerCase().includes(q) ||
          therapist?.name.toLowerCase().includes(q) ||
          a.date.includes(q)
        );
      })
      .slice(0, 3);

    const total =
      matchedClients.length +
      matchedTherapists.length +
      matchedServices.length +
      matchedAppointments.length;

    return {
      total,
      clients: matchedClients,
      therapists: matchedTherapists,
      services: matchedServices,
      appointments: matchedAppointments,
    };
  }, [searchQuery, clients, therapists, services, appointments]);

  if (!isAuthenticated) {
    return <ClinicSignInScreen currentUser={currentUser} onSignIn={login} />;
  }

  const renderSidebarNav = (isMobile = false) => (
    <div className="theme-sidebar flex h-full flex-col">
      <div
        className={cn(
          'flex h-15 items-center border-b border-white/15 px-4',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <Link
          to="/"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-md"
        >
          <BloomingMindMark className="h-8 w-8" inverted />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-[15px] font-bold tracking-tight text-white leading-tight whitespace-nowrap">
                Blooming Mind
              </div>
              <div className="text-[11px] text-white/80 truncate">
                Therapy & Wellness
              </div>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4 stroke-[2.5]" />
          </button>
        )}
      </div>

      <nav
        aria-label="Clinic navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-3.5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-[var(--theme-radius)] px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                  collapsed && !isMobile && 'justify-center px-0',
                  isActive
                    ? 'bg-white/20 text-white font-semibold'
                    : 'text-white/90 hover:bg-white/12 hover:text-white'
                )
              }
            >
              <Icon className="h-[18px] w-[18px] shrink-0 text-white" />
              {(!collapsed || isMobile) && (
                <span className="truncate">{item.label}</span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-white/15 p-3">
        {!collapsed || isMobile ? (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                Banani Branch
              </p>
              <p className="text-[11px] text-white/80 truncate">
                Dhaka · Sat–Thu
              </p>
            </div>
            {!isMobile && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
                className="rounded-md p-1.5 text-white/90 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="rounded-md p-2 text-white/90 hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-[var(--theme-bg)] text-[var(--theme-text)]">
      {/* Always-Dark Primary Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 transition-[width] duration-200 sticky top-0 h-screen',
          collapsed ? 'w-[70px]' : 'w-[250px]'
        )}
      >
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#132B47]/45"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] h-full shadow-2xl">
            {renderSidebarNav(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-14 lg:h-15 items-center justify-between gap-3 border-b border-[var(--theme-border)] bg-[var(--theme-surface)] px-3.5 sm:px-5 lg:px-6">
          {/* Zone 1: Mobile Menu Toggle + Active Route Name */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-[var(--theme-radius)] bg-[var(--theme-primary)] text-white hover:bg-[var(--theme-primary-dark)] cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-[var(--theme-text)] truncate">
              {pageTitle}
            </h1>
          </div>

          {/* Zone 2: Global Search */}
          <div className="relative hidden md:block w-full max-w-md">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--theme-primary)]"
            />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search children, guardians, therapists, services..."
              aria-label="Global search"
              className="h-9.5 w-full rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-tint)] pl-9 pr-9 text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)]/70 transition-colors focus:border-[var(--theme-primary)] focus:bg-[var(--theme-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear global search"
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded bg-[#DC2626] text-white hover:bg-[#B91C1C] cursor-pointer"
              >
                <X className="h-3 w-3 stroke-[2.5]" />
              </button>
            )}
            {searchOpen && searchQuery.trim() && searchResults && (
              <div className="absolute left-0 right-0 top-11 z-40 rounded-[var(--theme-card-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] p-2 shadow-lg">
                {searchResults.total === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-[var(--theme-text-muted)]">
                    No clinic records match &ldquo;{searchQuery}&rdquo;.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {searchResults.clients.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--theme-primary)]">
                          Children / Clients
                        </p>
                        {searchResults.clients.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onMouseDown={() => {
                              setSearchQuery('');
                              setSearchOpen(false);
                              navigate(`/clients/${c.id}`);
                            }}
                            className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-[var(--theme-tint)] cursor-pointer"
                          >
                            <span className="font-semibold text-[var(--theme-text)]">
                              {c.childName}
                            </span>
                            <span className="text-xs text-[var(--theme-text-muted)]">
                              {c.guardianName} · {c.code}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.therapists.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--theme-primary)]">
                          Therapists
                        </p>
                        {searchResults.therapists.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onMouseDown={() => {
                              setSearchQuery('');
                              setSearchOpen(false);
                              navigate(`/therapists/${t.id}`);
                            }}
                            className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-[var(--theme-tint)] cursor-pointer"
                          >
                            <span className="font-semibold text-[var(--theme-text)]">
                              {t.name}
                            </span>
                            <span className="text-xs text-[var(--theme-text-muted)]">
                              {t.specialization}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {searchResults.appointments.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--theme-primary)]">
                          Appointments
                        </p>
                        {searchResults.appointments.map((a) => {
                          const child = clients.find((c) => c.id === a.clientId);
                          return (
                            <button
                              key={a.id}
                              type="button"
                              onMouseDown={() => {
                                setSearchQuery('');
                                setSearchOpen(false);
                                navigate(`/appointments/${a.id}`);
                              }}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-[var(--theme-tint)] cursor-pointer"
                            >
                              <span className="font-semibold text-[var(--theme-text)]">
                                {child?.childName}
                              </span>
                              <span className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                                {formatShortDate(a.date)} · {formatTime12h(a.startTime)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {searchResults.services.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--theme-primary)]">
                          Services
                        </p>
                        {searchResults.services.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onMouseDown={() => {
                              setSearchQuery('');
                              setSearchOpen(false);
                              navigate(`/services/${s.id}`);
                            }}
                            className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-[var(--theme-tint)] cursor-pointer"
                          >
                            <span className="font-semibold text-[var(--theme-text)]">
                              {s.name}
                            </span>
                            <span className="text-xs text-[var(--theme-text-muted)] tabular-nums">
                              {s.durationMinutes} min
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Zone 3: Notifications + User Profile Dropdown (with Logout) */}
          <div className="flex items-center gap-2 shrink-0">
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-label={
                    unreadCount > 0
                      ? `Notifications (${unreadCount} unread)`
                      : 'Notifications'
                  }
                  className="relative flex h-9 w-9 items-center justify-center rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] text-[var(--theme-primary)] transition-colors hover:bg-[var(--theme-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary)]/40 cursor-pointer"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-semibold text-white ring-2 ring-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 sm:w-96">
                <div className="flex items-center justify-between border-b border-[var(--theme-border-soft)] px-4 py-3">
                  <span className="text-sm font-semibold text-[var(--theme-text)]">
                    Clinic Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-[var(--theme-primary)] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 divide-y divide-[var(--theme-border-soft)] overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => navigate(n.link || '/')}
                      className={cn(
                        'flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors hover:bg-[var(--theme-tint)] cursor-pointer',
                        !n.read && 'bg-[var(--theme-tint)]/70'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--theme-text)]">
                          {n.title}
                        </span>
                        <span className="text-[11px] text-[var(--theme-text-muted)] shrink-0">
                          {n.time}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--theme-text-muted)] leading-relaxed">
                        {n.description}
                      </p>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open profile menu"
                  className="flex items-center gap-2 rounded-[var(--theme-radius)] border border-[var(--theme-border)] bg-[var(--theme-surface)] py-1 pl-1.5 pr-2.5 text-left transition-colors hover:bg-[var(--theme-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-primary)]/40 cursor-pointer"
                >
                  <Avatar src={currentUser.avatar} name={currentUser.name} size="xs" />
                  <div className="hidden sm:block leading-tight">
                    <p className="text-xs font-semibold text-[var(--theme-text)] whitespace-nowrap">
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] text-[var(--theme-text-muted)] whitespace-nowrap">
                      {currentUser.title}
                    </p>
                  </div>
                  <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-[var(--theme-primary)]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <p className="text-sm font-bold text-[var(--theme-text)]">
                    {currentUser.name}
                  </p>
                  <p className="text-xs font-normal text-[var(--theme-text-muted)]">
                    {currentUser.branch}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate('/settings')}>
                  <Palette className="h-4 w-4 text-[var(--theme-primary)]" />
                  <span>Appearance & Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/schedule-settings')}>
                  <Settings className="h-4 w-4 text-[var(--theme-primary)]" />
                  <span>Schedule Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate('/therapists')}>
                  <Stethoscope className="h-4 w-4 text-[var(--theme-primary)]" />
                  <span>Therapist Rosters</span>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={resetDemoData}>
                  <RotateCcw className="h-4 w-4 text-[var(--theme-primary)]" />
                  <span>Reset Sample Data</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={logout}
                  className="bg-[#DC2626] text-white focus:bg-[#B91C1C] focus:text-white font-semibold"
                >
                  <LogOut className="h-4 w-4 text-white" />
                  <span>Log Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 px-3.5 py-4 sm:px-5 lg:px-7 lg:py-6 max-w-[1440px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Global Dialogs */}
      <BookingDialog />
      <AppointmentDetailDialog />

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 flex items-center justify-between gap-3 rounded-[var(--theme-radius)] border border-white/15 bg-[var(--theme-primary)] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
