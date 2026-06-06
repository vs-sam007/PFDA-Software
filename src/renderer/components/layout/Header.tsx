import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Sun, Moon, X, User, GraduationCap, MessageSquare, LogOut } from 'lucide-react';
import { useThemeStore } from '../../stores/useThemeStore';
import { useNotificationStore } from '../../stores/useNotificationStore';
import { useAuthStore } from '../../stores/useAuthStore';
import type { SearchResult } from '../../types';

const Header: React.FC = () => {
  const { isDark, toggle } = useThemeStore();
  const { unreadCount, notifications, isOpen, setOpen, fetchNotifications, fetchUnreadCount, markAsRead, markAllAsRead } = useNotificationStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowSearch(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.trim().length < 2) {
      setSearchResults([]);
      setShowSearch(false);
      return;
    }
    try {
      const results = await window.api.search.global(query);
      setSearchResults(results);
      setShowSearch(true);
    } catch (err) {
      console.error('Search error:', err);
    }
  };

  const handleSearchSelect = (result: SearchResult) => {
    setShowSearch(false);
    setSearchQuery('');
    if (result.type === 'student') navigate(`/students/${result.id}`);
    else if (result.type === 'teacher') navigate(`/teachers/${result.id}`);
    else if (result.type === 'enquiry') navigate(`/enquiries/${result.id}`);
  };

  const handleNotificationClick = () => {
    if (!isOpen) fetchNotifications();
    setOpen(!isOpen);
  };

  const getResultIcon = (type: string) => {
    switch (type) {
      case 'student': return <User size={16} className="text-primary" />;
      case 'teacher': return <GraduationCap size={16} className="text-success" />;
      case 'enquiry': return <MessageSquare size={16} className="text-warning" />;
      default: return <User size={16} />;
    }
  };

  return (
    <header 
      className="h-16 flex items-center justify-between px-6 border-b"
      style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
    >
      {/* Global Search */}
      <div className="relative flex-1 max-w-xl" ref={searchRef}>
        <div className="relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-text-secondary)' }} />
          <input
            type="text"
            placeholder="Search students, teachers, enquiries..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="input-field pl-10 pr-4"
            id="global-search"
          />
          {searchQuery && (
            <button
              onClick={() => { setSearchQuery(''); setShowSearch(false); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-70"
              style={{ color: 'var(--color-text-secondary)' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Search Results Dropdown */}
        {showSearch && searchResults.length > 0 && (
          <div
            className="absolute top-full mt-2 w-full rounded-xl shadow-xl border z-50 overflow-hidden animate-scale-in"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            {searchResults.map((result, idx) => (
              <button
                key={`${result.type}-${result.id}`}
                onClick={() => handleSearchSelect(result)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                style={idx < searchResults.length - 1 ? { borderBottom: '1px solid var(--color-border)' } : {}}
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--color-surface-elevated)' }}>
                  {getResultIcon(result.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{result.title}</p>
                  <p className="text-xs truncate" style={{ color: 'var(--color-text-secondary)' }}>{result.subtitle}</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>
                  {result.code}
                </span>
              </button>
            ))}
          </div>
        )}

        {showSearch && searchResults.length === 0 && searchQuery.length >= 2 && (
          <div
            className="absolute top-full mt-2 w-full rounded-xl shadow-xl border z-50 p-6 text-center animate-scale-in"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No results found for "{searchQuery}"</p>
          </div>
        )}
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 ml-4">
        {/* Theme Toggle */}
        <button
          onClick={toggle}
          className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:bg-surface-hover"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          id="theme-toggle"
        >
          {isDark ? <Sun size={18} style={{ color: 'var(--color-text-secondary)' }} /> : <Moon size={18} style={{ color: 'var(--color-text-secondary)' }} />}
        </button>

        {/* Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={handleNotificationClick}
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:bg-surface-hover relative"
            id="notification-bell"
          >
            <Bell size={18} style={{ color: 'var(--color-text-secondary)' }} />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center animate-pulse-soft">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {isOpen && (
            <div
              className="absolute right-0 top-full mt-2 w-96 max-h-[480px] rounded-xl shadow-xl border z-50 overflow-hidden animate-scale-in"
              style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
            >
              <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Notifications</h3>
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} className="text-xs font-medium" style={{ color: 'var(--color-primary)' }}>
                    Mark all as read
                  </button>
                )}
              </div>
              <div className="overflow-y-auto max-h-[400px]">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell size={32} className="mx-auto mb-2 opacity-30" style={{ color: 'var(--color-text-secondary)' }} />
                    <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>No notifications yet</p>
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      onClick={() => markAsRead(notif.id)}
                      className={`px-4 py-3 cursor-pointer transition-colors border-b hover:bg-surface-hover ${
                        !notif.is_read ? 'bg-primary-light' : ''
                      }`}
                      style={{ borderColor: 'var(--color-border)' }}
                    >
                      <p className="text-sm font-medium mb-0.5" style={{ color: 'var(--color-text-primary)' }}>{notif.title}</p>
                      <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>{notif.message}</p>
                      <p className="text-[10px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                        {new Date(notif.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Info & Logout */}
        {user && (
          <div className="flex items-center gap-3 ml-2 pl-3" style={{ borderLeft: '1px solid var(--color-border)' }}>
            <div className="text-right">
              <p className="text-xs font-semibold" style={{ color: 'var(--color-text-primary)' }}>{user.name}</p>
              <p className="text-[10px] font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                {user.role === 'owner' ? 'Owner' : user.role === 'branch_admin' ? `Branch ${user.branch_id}` : user.role}
              </p>
            </div>
            <button
              onClick={logout}
              className="w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200 hover:bg-surface-hover"
              title="Sign out"
              id="logout-button"
            >
              <LogOut size={18} style={{ color: 'var(--color-text-secondary)' }} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
