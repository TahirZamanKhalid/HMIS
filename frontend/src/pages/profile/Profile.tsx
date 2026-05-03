import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { User, Lock, Save } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useAuthStore } from '../../store/authStore';
import api from '../../lib/api';
import { formatRole } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user } = useAuth();
  const setUser = useAuthStore(s => s.setUser);
  const [activeTab, setActiveTab] = useState<'info' | 'password'>('info');

  const { register: regInfo, handleSubmit: handleInfo } = useForm({
    defaultValues: { firstName: user?.firstName, lastName: user?.lastName, phone: user?.phone || '' },
  });

  const { register: regPwd, handleSubmit: handlePwd, reset: resetPwd, watch } = useForm();

  const updateProfile = useMutation({
    mutationFn: (d: any) => api.patch('/auth/me', d),
    onSuccess: (res) => { setUser(res.data.data); toast.success('Profile updated'); },
    onError: () => toast.error('Update failed'),
  });

  const changePassword = useMutation({
    mutationFn: (d: any) => api.post('/auth/change-password', d),
    onSuccess: () => { toast.success('Password changed'); resetPwd(); },
    onError: (e: any) => toast.error(e?.response?.data?.message || 'Failed to change password'),
  });

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your account information</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
          <div className="h-16 w-16 rounded-full bg-primary-600 flex items-center justify-center text-white text-2xl font-bold">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{user?.firstName} {user?.lastName}</h2>
            <p className="text-sm text-gray-500">{formatRole(user?.role || '')}</p>
            <p className="text-sm text-gray-500">{user?.email}</p>
            {user?.employeeId && <p className="text-xs text-gray-400 font-mono mt-0.5">{user.employeeId}</p>}
          </div>
        </div>

        <div className="flex gap-4 mb-6 border-b border-gray-100">
          <button onClick={() => setActiveTab('info')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'info' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            <User className="inline h-4 w-4 mr-1.5" />Personal Info
          </button>
          <button onClick={() => setActiveTab('password')}
            className={`pb-3 text-sm font-medium border-b-2 transition-colors ${activeTab === 'password' ? 'border-primary-600 text-primary-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            <Lock className="inline h-4 w-4 mr-1.5" />Change Password
          </button>
        </div>

        {activeTab === 'info' && (
          <form onSubmit={handleInfo(d => updateProfile.mutate(d))} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input {...regInfo('firstName', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input {...regInfo('lastName', { required: true })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input {...regInfo('phone')} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input value={user?.email || ''} disabled className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-500" />
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={updateProfile.isPending}
                className="flex items-center gap-2 px-5 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
                <Save className="h-4 w-4" />
                {updateProfile.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}

        {activeTab === 'password' && (
          <form onSubmit={handlePwd(d => changePassword.mutate(d))} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Password *</label>
              <input type="password" {...regPwd('currentPassword', { required: true })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password *</label>
              <input type="password" {...regPwd('newPassword', { required: true, minLength: 8 })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password *</label>
              <input type="password" {...regPwd('confirmPassword', {
                required: true,
                validate: v => v === watch('newPassword') || 'Passwords do not match',
              })} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end pt-2">
              <button type="submit" disabled={changePassword.isPending}
                className="flex items-center gap-2 px-5 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
                <Lock className="h-4 w-4" />
                {changePassword.isPending ? 'Changing...' : 'Change Password'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
