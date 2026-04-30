import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  BedDouble,
  DollarSign,
  FlaskConical,
  Pill,
  Shield,
  Clock,
  Activity,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import api from '../../lib/api';
import type { DashboardStats } from '../../types';
import { StatCard } from '../../components/ui/StatCard';
import { Card, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { formatCurrency, timeAgo } from '../../lib/utils';
import { PageLoader } from '../../components/ui/Spinner';

const PIE_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6'];

function useDashboardStats() {
  return useQuery<DashboardStats>({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get('/dashboard/stats').then((r) => r.data.data),
    refetchInterval: 60_000,
    placeholderData: {
      todayOPDPatients: 142,
      activeAdmissions: 87,
      todayRevenue: 4_850_000,
      pendingLabTests: 23,
      lowStockDrugs: 8,
      pendingClaims: 34,
      opdTrend: [
        { date: '24 Apr', count: 120 },
        { date: '25 Apr', count: 98 },
        { date: '26 Apr', count: 135 },
        { date: '27 Apr', count: 145 },
        { date: '28 Apr', count: 110 },
        { date: '29 Apr', count: 162 },
        { date: '30 Apr', count: 142 },
      ],
      revenueByDepartment: [
        { department: 'OPD', revenue: 1_200_000 },
        { department: 'IPD', revenue: 2_100_000 },
        { department: 'Pharmacy', revenue: 850_000 },
        { department: 'Laboratory', revenue: 450_000 },
        { department: 'Radiology', revenue: 250_000 },
      ],
      admissionTypes: [
        { type: 'Emergency', count: 24 },
        { type: 'Elective', count: 45 },
        { type: 'Maternity', count: 12 },
        { type: 'Transfer', count: 6 },
      ],
      bedOccupancy: [
        { ward: 'General', occupied: 28, total: 40 },
        { ward: 'ICU', occupied: 8, total: 10 },
        { ward: 'Maternity', occupied: 12, total: 20 },
        { ward: 'Pediatric', occupied: 15, total: 25 },
        { ward: 'Surgical', occupied: 18, total: 30 },
      ],
      recentActivities: [
        { id: '1', type: 'patient', description: 'New patient registered: John Doe (PT-2024-1234)', user: 'Receptionist A', timestamp: new Date(Date.now() - 300000).toISOString() },
        { id: '2', type: 'admission', description: 'Patient admitted to General Ward Bed 14', user: 'Dr. Smith', timestamp: new Date(Date.now() - 900000).toISOString() },
        { id: '3', type: 'lab', description: 'Lab results ready for PT-2024-1230', user: 'Lab Tech B', timestamp: new Date(Date.now() - 1800000).toISOString() },
        { id: '4', type: 'billing', description: 'Invoice INV-2024-0456 paid - TZS 150,000', user: 'Cashier C', timestamp: new Date(Date.now() - 3600000).toISOString() },
        { id: '5', type: 'pharmacy', description: 'Prescription dispensed for PT-2024-1228', user: 'Pharmacist D', timestamp: new Date(Date.now() - 5400000).toISOString() },
      ],
    },
  });
}

const activityIcons: Record<string, React.ReactNode> = {
  patient: <Users className="h-4 w-4 text-blue-500" />,
  admission: <BedDouble className="h-4 w-4 text-green-500" />,
  lab: <FlaskConical className="h-4 w-4 text-purple-500" />,
  billing: <DollarSign className="h-4 w-4 text-yellow-500" />,
  pharmacy: <Pill className="h-4 w-4 text-red-500" />,
};

export default function Dashboard() {
  const { data: stats, isLoading } = useDashboardStats();

  if (isLoading) return <PageLoader />;
  if (!stats) return null;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Real-time overview &mdash; {new Date().toLocaleDateString('en-TZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          label="Today's OPD Patients"
          value={stats.todayOPDPatients}
          icon={<Users className="h-6 w-6" />}
          change={8}
          changeLabel="vs yesterday"
          color="blue"
        />
        <StatCard
          label="Active Admissions"
          value={stats.activeAdmissions}
          icon={<BedDouble className="h-6 w-6" />}
          change={-3}
          changeLabel="vs yesterday"
          color="green"
        />
        <StatCard
          label="Today's Revenue"
          value={formatCurrency(stats.todayRevenue)}
          icon={<DollarSign className="h-6 w-6" />}
          change={12}
          changeLabel="vs yesterday"
          color="indigo"
        />
        <StatCard
          label="Pending Lab Tests"
          value={stats.pendingLabTests}
          icon={<FlaskConical className="h-6 w-6" />}
          change={-5}
          changeLabel="vs yesterday"
          color="purple"
        />
        <StatCard
          label="Low Stock Drugs"
          value={stats.lowStockDrugs}
          icon={<Pill className="h-6 w-6" />}
          color="red"
        />
        <StatCard
          label="Pending Insurance Claims"
          value={stats.pendingClaims}
          icon={<Shield className="h-6 w-6" />}
          change={2}
          changeLabel="vs last week"
          color="yellow"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* OPD Trend */}
        <Card>
          <CardHeader title="7-Day OPD Trend" subtitle="Daily outpatient visits" />
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={stats.opdTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="count"
                stroke="#3b82f6"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#3b82f6' }}
                name="Patients"
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Revenue by Department */}
        <Card>
          <CardHeader title="Revenue by Department" subtitle="Last 7 days" />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.revenueByDepartment} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="department" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="revenue" fill="#6366f1" radius={[4, 4, 0, 0]} name="Revenue" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Admission Types Pie */}
        <Card>
          <CardHeader title="Admission Types" subtitle="Current period breakdown" />
          <div className="flex items-center gap-6">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={stats.admissionTypes}
                  dataKey="count"
                  nameKey="type"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {stats.admissionTypes.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 shrink-0">
              {stats.admissionTypes.map((entry, i) => (
                <div key={entry.type} className="flex items-center gap-2 text-sm">
                  <span
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                  />
                  <span className="text-gray-600">{entry.type}</span>
                  <span className="font-semibold text-gray-900 ml-auto">{entry.count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Bed Occupancy */}
        <Card>
          <CardHeader title="Bed Occupancy by Ward" subtitle="Current occupancy" />
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stats.bedOccupancy} layout="vertical" barSize={16}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis type="category" dataKey="ward" tick={{ fontSize: 12 }} width={65} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied" fill="#ef4444" name="Occupied" radius={[0, 4, 4, 0]} />
              <Bar dataKey="total" fill="#e5e7eb" name="Total" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader title="Recent Activity" subtitle="Latest system events" />
        <div className="space-y-4">
          {stats.recentActivities.map((activity) => (
            <div key={activity.id} className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                {activityIcons[activity.type] || <Activity className="h-4 w-4 text-gray-400" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900">{activity.description}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {activity.user} &middot; {timeAgo(activity.timestamp)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
