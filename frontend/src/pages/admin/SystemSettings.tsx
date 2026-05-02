import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Settings, Shield, Database, Bell, Globe } from 'lucide-react';

export default function SystemSettings() {
  const { user } = useAuth();

  const sections = [
    {
      icon: Shield,
      title: 'Security',
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      items: [
        { label: 'Session Timeout', value: '30 minutes' },
        { label: 'Password Policy', value: 'Min 8 characters, mixed case' },
        { label: 'JWT Expiry', value: '24 hours' },
      ],
    },
    {
      icon: Database,
      title: 'Database',
      color: 'text-green-600',
      bg: 'bg-green-50',
      items: [
        { label: 'Database', value: 'PostgreSQL' },
        { label: 'ORM', value: 'Prisma' },
        { label: 'Cache', value: 'Redis' },
      ],
    },
    {
      icon: Globe,
      title: 'FHIR Integration',
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      items: [
        { label: 'Standard', value: 'HL7 FHIR R4' },
        { label: 'Endpoint', value: '/api/fhir' },
        { label: 'Status', value: 'Active' },
      ],
    },
    {
      icon: Bell,
      title: 'Notifications',
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      items: [
        { label: 'Low Stock Alerts', value: 'Enabled' },
        { label: 'Expiry Alerts', value: '90 days before' },
        { label: 'Overdue Invoices', value: 'Enabled' },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Configuration overview</p>
      </div>

      <div className="bg-primary-50 border border-primary-200 rounded-xl p-4 text-sm text-primary-700">
        Logged in as <strong>{user?.firstName} {user?.lastName}</strong> ({user?.role}) · Facility: {user?.facilityName || 'All Facilities'}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map(section => (
          <div key={section.title} className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2.5 rounded-lg ${section.bg}`}>
                <section.icon className={`h-5 w-5 ${section.color}`} />
              </div>
              <h3 className="font-semibold text-gray-900">{section.title}</h3>
            </div>
            <div className="space-y-2">
              {section.items.map(item => (
                <div key={item.label} className="flex justify-between text-sm">
                  <span className="text-gray-500">{item.label}</span>
                  <span className="font-medium text-gray-900">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2.5 rounded-lg bg-gray-50">
            <Settings className="h-5 w-5 text-gray-600" />
          </div>
          <h3 className="font-semibold text-gray-900">System Info</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          {[
            { label: 'System', value: 'HMIS v1.0' },
            { label: 'Backend', value: 'Node.js + Express' },
            { label: 'Frontend', value: 'React 18 + Vite' },
            { label: 'API Version', value: 'v1' },
          ].map(item => (
            <div key={item.label}>
              <p className="text-gray-500">{item.label}</p>
              <p className="font-medium text-gray-900 mt-0.5">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
