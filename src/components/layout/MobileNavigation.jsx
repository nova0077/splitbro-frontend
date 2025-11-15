import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
const MobileNavigation = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const handleLogout = async () => {
    await logout();
    navigate('/login');
    onClose();
  };
  const isActive = (path) => {
    return location.pathname === path;
  };
  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/groups', label: 'Groups', icon: '👥' },
    { path: '/expenses', label: 'Expenses', icon: '💰' },
    { path: '/balances', label: 'Balances', icon: '⚖️' },
  ];
  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="mobile-menu-overlay animate-fade-in"
          onClick={onClose}
        />
      )}
      {/* Mobile Menu Drawer */}
      <div className={`mobile-menu-drawer ${isOpen ? '' : 'closed'}`}>
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Splitbro</h2>
                <p className="text-sm text-gray-500 truncate">
                  {user?.name || user?.email || 'User'}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors mobile-button"
              aria-label="Close menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {/* Navigation Menu */}
          <nav className="flex-1 overflow-y-auto py-4">
            <div className="px-2 space-y-1">
              {menuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={`
                    flex items-center space-x-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors mobile-touch-target
                    ${isActive(item.path)
                      ? 'bg-green-50 text-green-700 border-l-4 border-green-600'
                      : 'text-gray-700 hover:bg-gray-50'
                    }
                  `}
                >
                  <span className="text-xl">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
            {/* User Section */}
            <div className="mt-6 px-2">
              <div className="border-t border-gray-200 pt-4">
                <div className="px-3 py-2">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                    Account
                  </p>
                  <div className="space-y-1">
                    <div className="px-3 py-2">
                      <p className="text-sm text-gray-900 font-medium">
                        {user?.name || 'User'}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {user?.email || 'No email'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </nav>
          {/* Footer with Logout */}
          <div className="border-t border-gray-200 p-4">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors mobile-button"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
export default MobileNavigation;
