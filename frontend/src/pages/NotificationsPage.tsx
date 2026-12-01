import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SectionHeader } from '../components/common/SectionHeader';
import { Card } from '../components/common/Card';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Bell, CheckCheck, Trash2, RefreshCw, ExternalLink, Check } from 'lucide-react';
import { NotificationItem } from '../types';

export const NotificationsPage: React.FC = () => {
  const {
    notifications,
    unreadCount,
    isLoading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    clearHistory,
  } = useNotifications();
  const { role } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [unreadOnly, setUnreadOnly] = useState<boolean>(false);
  const [isClearOpen, setIsClearOpen] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);

  const canClear = role === 'admin' || role === 'officer';
  const filtered = notifications.filter((n) => (unreadOnly ? !n.is_read : true));

  const handleOpen = async (n: NotificationItem) => {
    if (!n.is_read) await markAsRead(n.id);
    if (n.link_url) navigate(n.link_url);
  };

  const handleClear = async () => {
    setIsClearing(true);
    try {
      await clearHistory(true);
      showToast('Read notifications cleared.', 'success');
      setIsClearOpen(false);
    } catch {
      showToast('Only Admin or Officer roles can clear notifications.', 'error');
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Notifications"
        subtitle="Alerts and status updates from your GOVNEXA workspace"
        icon={Bell}
        badgeText={`${unreadCount} Unread`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={refreshNotifications}
              className="px-3 py-2 rounded-lg border-2 border-[#222222] bg-[#FFFCF3] hover:bg-[#FFF3D6] text-xs font-bold text-[#171717] flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="px-3 py-2 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] text-[#171717] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all as read
              </button>
            )}
            {canClear && (
              <button
                type="button"
                onClick={() => setIsClearOpen(true)}
                className="px-3 py-2 rounded-lg bg-[#E9542F] hover:bg-[#D44420] border-2 border-[#222222] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear Read
              </button>
            )}
          </div>
        }
      />

      <Card className="p-3!">
        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#171717] cursor-pointer">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
          />
          Show unread only ({unreadCount})
        </label>
      </Card>

      <Card className="p-0! overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#525252]">No notifications found.</div>
        ) : (
          <div className="divide-y divide-[#222222]/20">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  !n.is_read ? 'bg-[#E9542F]/12' : 'bg-[#FFFCF3]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.is_read && (
                      <span className="w-2.5 h-2.5 rounded-full bg-[#E9542F] border border-[#222222]" />
                    )}
                    <h3 className="text-xs font-bold text-[#171717]">{n.title}</h3>
                  </div>
                  <p className="text-xs text-[#525252]">{n.message}</p>
                  <div className="text-[11px] text-[#525252]">
                    {new Date(n.created_at).toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markAsRead(n.id)}
                      className="px-2.5 py-1.5 rounded-lg border-2 border-[#222222] bg-[#FFFCF3] hover:bg-[#FFF3D6] text-xs font-bold text-[#171717] flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Mark as read
                    </button>
                  )}
                  {n.link_url && (
                    <button
                      type="button"
                      onClick={() => handleOpen(n)}
                      className="px-3 py-1.5 rounded-lg bg-[#FFD92F] hover:bg-[#F5CC18] border-2 border-[#222222] text-[#171717] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={isClearOpen}
        title="Clear Read Notifications?"
        message="Remove already-read notifications from your history?"
        confirmLabel="Clear"
        variant="danger"
        isLoading={isClearing}
        onConfirm={handleClear}
        onCancel={() => setIsClearOpen(false)}
      />
    </div>
  );
};
