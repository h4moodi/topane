import { NavLink, Outlet } from 'react-router';

const TABS = [
  { to: '/', label: 'Home', end: true },
  { to: '/map', label: 'Map' },
  { to: '/bookings', label: 'Bookings' },
  { to: '/invites', label: 'Invites' },
  { to: '/account', label: 'Account' },
] as const;

/** Shared frame for every low-fidelity screen: a top bar and the five tab bar items. */
export function AppShell() {
  return (
    <div className="app">
      <header className="top">
        <h1>Topane</h1>
        <span className="note">Low-fidelity</span>
      </header>
      <Outlet />
      <nav className="tabs" aria-label="Main">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={'end' in t ? t.end : false}>
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
