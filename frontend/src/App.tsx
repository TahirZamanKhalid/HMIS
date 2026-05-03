import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { PageLoader } from './components/ui/Spinner';

// Lazy-loaded pages
const Login = lazy(() => import('./pages/auth/Login'));
const Dashboard = lazy(() => import('./pages/dashboard/Dashboard'));
const PatientsList = lazy(() => import('./pages/patients/PatientsList'));
const PatientRegistration = lazy(() => import('./pages/patients/PatientRegistration'));
const PatientProfile = lazy(() => import('./pages/patients/PatientProfile'));
const OPDDashboard = lazy(() => import('./pages/opd/OPDDashboard'));
const AppointmentForm = lazy(() => import('./pages/opd/AppointmentForm'));
const OPDQueue = lazy(() => import('./pages/opd/OPDQueue'));
const ConsultationForm = lazy(() => import('./pages/opd/ConsultationForm'));
const IPDDashboard = lazy(() => import('./pages/ipd/IPDDashboard'));
const AdmissionForm = lazy(() => import('./pages/ipd/AdmissionForm'));
const BedManagement = lazy(() => import('./pages/ipd/BedManagement'));
const AdmissionDetail = lazy(() => import('./pages/ipd/AdmissionDetail'));
const PharmacyDashboard = lazy(() => import('./pages/pharmacy/PharmacyDashboard'));
const DrugCatalog = lazy(() => import('./pages/pharmacy/DrugCatalog'));
const DrugInventory = lazy(() => import('./pages/pharmacy/DrugInventory'));
const Dispensing = lazy(() => import('./pages/pharmacy/Dispensing'));
const LaboratoryDashboard = lazy(() => import('./pages/laboratory/LaboratoryDashboard'));
const LabOrders = lazy(() => import('./pages/laboratory/LabOrders'));
const LabResults = lazy(() => import('./pages/laboratory/LabResults'));
const BillingDashboard = lazy(() => import('./pages/billing/BillingDashboard'));
const InvoiceList = lazy(() => import('./pages/billing/InvoiceList'));
const InvoiceForm = lazy(() => import('./pages/billing/InvoiceForm'));
const PaymentForm = lazy(() => import('./pages/billing/PaymentForm'));
const InsuranceDashboard = lazy(() => import('./pages/insurance/InsuranceDashboard'));
const SchemesList = lazy(() => import('./pages/insurance/SchemesList'));
const ClaimsList = lazy(() => import('./pages/insurance/ClaimsList'));
const ReportsDashboard = lazy(() => import('./pages/reports/ReportsDashboard'));
const OPDReport = lazy(() => import('./pages/reports/OPDReport'));
const IPDReport = lazy(() => import('./pages/reports/IPDReport'));
const FinancialReport = lazy(() => import('./pages/reports/FinancialReport'));
const MorbidityReport = lazy(() => import('./pages/reports/MorbidityReport'));
const UserManagement = lazy(() => import('./pages/admin/UserManagement'));
const FacilityManagement = lazy(() => import('./pages/admin/FacilityManagement'));
const SystemSettings = lazy(() => import('./pages/admin/SystemSettings'));
const Profile = lazy(() => import('./pages/profile/Profile'));
const LabTestCatalog = lazy(() => import('./pages/laboratory/LabTestCatalog'));
const InvoiceDetail = lazy(() => import('./pages/billing/InvoiceDetail'));
const InventoryReport = lazy(() => import('./pages/reports/InventoryReport'));

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-gray-50">
          <PageLoader />
        </div>
      }
    >
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />

          {/* Patients */}
          <Route path="patients" element={<PatientsList />} />
          <Route path="patients/register" element={<PatientRegistration />} />
          <Route path="patients/:id" element={<PatientProfile />} />

          {/* OPD */}
          <Route path="opd" element={<OPDDashboard />} />
          <Route path="opd/queue" element={<OPDQueue />} />
          <Route path="opd/appointment/new" element={<AppointmentForm />} />
          <Route path="opd/appointment/:id/edit" element={<AppointmentForm />} />
          <Route path="opd/consultation/new" element={<ConsultationForm />} />
          <Route path="opd/consultation/:id" element={<ConsultationForm />} />

          {/* IPD */}
          <Route path="ipd" element={<IPDDashboard />} />
          <Route path="ipd/beds" element={<BedManagement />} />
          <Route path="ipd/admission/new" element={<AdmissionForm />} />
          <Route path="ipd/admission/:id" element={<AdmissionDetail />} />
          <Route path="ipd/admission/:id/edit" element={<AdmissionForm />} />

          {/* Pharmacy */}
          <Route path="pharmacy" element={<PharmacyDashboard />} />
          <Route path="pharmacy/catalog" element={<DrugCatalog />} />
          <Route path="pharmacy/inventory" element={<DrugInventory />} />
          <Route path="pharmacy/dispensing" element={<Dispensing />} />

          {/* Laboratory */}
          <Route path="laboratory" element={<LaboratoryDashboard />} />
          <Route path="laboratory/catalog" element={<LabTestCatalog />} />
          <Route path="laboratory/orders" element={<LabOrders />} />
          <Route path="laboratory/results/:id" element={<LabResults />} />

          {/* Billing */}
          <Route path="billing" element={<BillingDashboard />} />
          <Route path="billing/invoices" element={<InvoiceList />} />
          <Route path="billing/invoices/new" element={<InvoiceForm />} />
          <Route path="billing/invoices/:id" element={<InvoiceDetail />} />
          <Route path="billing/invoices/:id/payment" element={<PaymentForm />} />

          {/* Insurance */}
          <Route path="insurance" element={<InsuranceDashboard />} />
          <Route path="insurance/schemes" element={<SchemesList />} />
          <Route path="insurance/claims" element={<ClaimsList />} />

          {/* Reports */}
          <Route path="reports" element={<ReportsDashboard />} />
          <Route path="reports/opd" element={<OPDReport />} />
          <Route path="reports/ipd" element={<IPDReport />} />
          <Route path="reports/financial" element={<FinancialReport />} />
          <Route path="reports/morbidity" element={<MorbidityReport />} />
          <Route path="reports/inventory" element={<InventoryReport />} />

          {/* Profile */}
          <Route path="profile" element={<Profile />} />

          {/* Admin */}
          <Route path="admin/users" element={<UserManagement />} />
          <Route path="admin/facilities" element={<FacilityManagement />} />
          <Route path="admin/settings" element={<SystemSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
