import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiClient } from '../api/client';
import { SectionHeader } from '../components/common/SectionHeader';
import { Card } from '../components/common/Card';
import { Settings, Save, Lock } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { user, role, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setIsSavingProfile(true);
    try {
      await apiClient.patch('/auth/me', {
        full_name: fullName.trim(),
        department: department.trim(),
      });
      await refreshUser();
      showToast('Profile updated.', 'success');
    } catch {
      showToast('Could not update profile.', 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters.', 'warning');
      return;
    }
    setIsChangingPassword(true);
    try {
      await apiClient.post('/auth/change-password', {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated.', 'success');
    } catch (err: any) {
      showToast(err?.response?.data?.detail || 'Password update failed.', 'error');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Settings"
        subtitle="Manage your profile and password"
        icon={Settings}
        badgeText={role ? `Role: ${role}` : undefined}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Profile Details">
          <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-[#171717] mb-1">Email</label>
              <input
                type="text"
                disabled
                value={user?.email || ''}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFF3D6] text-[#525252]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#171717] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#171717] mb-1">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
              />
            </div>
            <button
              type="submit"
              disabled={isSavingProfile}
              className="px-4 py-2 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> {isSavingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </Card>

        <Card title="Change Password">
          <form onSubmit={handleChangePassword} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-[#171717] mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
              />
            </div>
            <div>
              <label className="block font-bold text-[#171717] mb-1">New Password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full p-2 border-2 border-[#222222] rounded-lg bg-[#FFFCF3] text-[#171717]"
              />
            </div>
            <button
              type="submit"
              disabled={isChangingPassword}
              className="px-4 py-2 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] shadow-[2px_2px_0px_#222222] text-[#171717] font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" /> {isChangingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
};
