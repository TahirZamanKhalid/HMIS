import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  BedDouble,
  Pill,
  FlaskConical,
  CreditCard,
  Shield,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronRight,
  Building2,
  UserCog,
  X,
  Activity,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { usePermissions } from '../hooks/usePermissions';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  permission: string;
  children?: { label: string; path: string }[];
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
    permission: 'dashboard',
  },
  {
    label: 'Patients',
    path: '/patients',
    icon: <Users className="h-5 w-5" />,
    permission: 'patients',
    children: [
      { label: 'Patient List', path: '/patients' },
      { label: 'Register Patient', path: '/patients/register' },
    ],
  },
  {
    label: 'OPD',
    path: '/opd',
    icon: <Stethoscope className="h-5 w-5" />,
    permission: 'opd',
    children: [
      { label: 'Dashboard', path: '/opd' },
      { label: 'OPD Queue', path: '/opd/queue' },
      { label: 'New Appointment', path: '/opd/appointment/new' },
    ],
  },
  {
    label: 'IPD',
    path: '/ipd',
    icon: <BedDouble className="h-5 w-5" />,
    permission: 'ipd',
    children: [
      { label: 'Dashboard', path: '/ipd' },
      { label: 'Bed Management', path: '/ipd/beds' },
      { label: 'New Admission', path: '/ipd/admission/new' },
    ],
  },
  {
    label: 'Pharmacy',
    path: '/pharmacy',
    icon: <Pill className="h-5 w-5" />,
    permission: 'pharmacy',
    children: [
      { label: 'Dashboard', path: '/pharmacy' },
      { label: 'Drug Catalog', path: '/pharmacy/catalog' },
      { label: 'Inventory', path: '/pharmacy/inventory' },
      { label: 'Dispensing', path: '/pharmacy/dispensing' },
    ],
  },
  {
    label: 'Laboratory',
    path: '/laboratory',
    icon: <FlaskConical className="h-5 w-5" />,
    permission: 'laboratory',
    children: [
      { label: 'Dashboard', path: '/laboratory' },
      { label: 'Test Catalog', path: '/laboratory/catalog' },
      { label: 'Lab Orders', path: '/laboratory/orders' },
    ],
  },
  {
    label: 'Billing',
    path: '/billing',
    icon: <CreditCard className="h-5 w-5" />,
    permission: 'billing',
    children: [
      { label: 'Dashboard', path: '/billing' },
      { label: 'Invoices', path: '/billing/invoices' },
      { label: 'New Invoice', path: '/billing/invoices/new' },
    ],
  },
  {
    label: 'Insurance',
    path: '/insurance',
    icon: <Shield className="h-5 w-5" />,
    permission: 'insurance',
    children: [
      { label: 'Dashboard', path: '/insurance' },
      { label: 'Schemes', path: '/insurance/schemes' },
      { label: 'Claims', path: '/insurance/claims' },
    ],
  },
  {
    label: 'Reports',
    path: '/reports',
    icon: <BarChart3 className="h-5 w-5" />,
    permission: 'reports',
    children: [
      { label: 'Overview', path: '/reports' },
      { label: 'OPD Report', path: '/reports/opd' },
      { label: 'IPD Report', path: '/reports/ipd' },
      { label: 'Financial', path: '/reports/financial' },
      { label: 'Morbidity', path: '/reports/morbidity' },
      { label: 'Inventory', path: '/reports/inventory' },
    ],
  },
];

const adminItems: NavItem[] = [
  {
    label: 'User Management',
    path: '/admin/users',
    icon: <UserCog className="h-5 w-5" />,
    permission: 'admin.users',
  },
  {
    label: 'Facilities',
    path: '/admin/facilities',
    icon: <Building2 className="h-5 w-5" />,
    permission: 'admin.facility',
  },
  {
    label: 'System Settings',
    path: '/admin/settings',
    icon: <Settings className="h-5 w-5" />,
    permission: 'admin.users',
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

function NavGroup({ item }: { item: NavItem }) {
  const location = useLocation();
  const isActive =
    location.pathname === item.path ||
    location.pathname.startsWith(item.path + '/') ||
    (item.children?.some((c) => location.pathname.startsWith(c.path)));
  const [expanded, setExpanded] = useState(isActive);

  if (!item.children) {
    return (
      <NavLink
        to={item.path}
        className={({ isActive }) =>
          cn('sidebar-link', isActive ? 'sidebar-link-active' : 'sidebar-link-inactive')
        }
      >
        {item.icon}
        <span>{item.label}</span>
      </NavLink>
    );
  }

  return (
    <div>
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          'sidebar-link w-full',
          isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'
        )}
      >
        {item.icon}
        <span className="flex-1 text-left">{item.label}</span>
        {expanded ? (
          <ChevronDown className="h-4 w-4" />
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
      </button>
      {expanded && (
        <div className="ml-8 mt-1 space-y-0.5">
          {item.children.map((child) => (
            <NavLink
              key={child.path}
              to={child.path}
              end={child.path === item.path}
              className={({ isActive }) =>
                cn(
                  'block px-3 py-2 rounded-lg text-sm transition-all duration-150',
                  isActive
                    ? 'bg-white/20 text-white font-medium'
                    : 'text-blue-200 hover:bg-white/10 hover:text-white'
                )
              }
            >
              {child.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { hasPermission } = usePermissions();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 w-64 bg-gradient-to-b from-primary-800 to-primary-900 transform transition-transform duration-300 ease-in-out flex flex-col',
          'lg:relative lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-primary-700 shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 bg-white rounded-lg flex items-center justify-center">
              <Activity className="h-5 w-5 text-primary-700" />
            </div>
            <div>
              <span className="text-white font-bold text-lg leading-none block">HMIS</span>
              <span className="text-primary-300 text-xs">Health Management</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-primary-300 hover:text-white p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) =>
            hasPermission(item.permission) ? (
              <NavGroup key={item.path} item={item} />
            ) : null
          )}

          {/* Admin section */}
          {adminItems.some((a) => hasPermission(a.permission)) && (
            <>
              <div className="pt-4 pb-2">
                <p className="px-3 text-xs font-semibold text-primary-400 uppercase tracking-wider">
                  Administration
                </p>
              </div>
              {adminItems.map((item) =>
                hasPermission(item.permission) ? (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      cn('sidebar-link', isActive ? 'sidebar-link-active' : 'sidebar-link-inactive')
                    }
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </NavLink>
                ) : null
              )}
            </>
          )}
        </nav>
      </aside>
    </>
  );
};
