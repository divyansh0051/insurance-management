import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Shield, 
  Users, 
  UserCheck, 
  FileText, 
  ClipboardList, 
  CreditCard, 
  Folder, 
  BarChart3, 
  LogOut, 
  Menu, 
  X,
  Bell
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/', icon: Shield, roles: ['ADMIN', 'AGENT', 'CUSTOMER'] },
    { name: 'Customers', path: '/customers', icon: Users, roles: ['ADMIN', 'AGENT'] },
    { name: 'Agents', path: '/agents', icon: UserCheck, roles: ['ADMIN'] },
    { name: 'Policies', path: '/policies', icon: FileText, roles: ['ADMIN', 'AGENT', 'CUSTOMER'] },
    { name: 'Claims', path: '/claims', icon: ClipboardList, roles: ['ADMIN', 'AGENT', 'CUSTOMER'] },
    { name: 'Payments', path: '/payments', icon: CreditCard, roles: ['ADMIN', 'AGENT', 'CUSTOMER'] },
    { name: 'Documents', path: '/documents', icon: Folder, roles: ['ADMIN', 'AGENT', 'CUSTOMER'] },
    { name: 'Reports', path: '/reports', icon: BarChart3, roles: ['ADMIN'] },
  ];

  const filteredNav = navItems.filter(item => !item.roles || (user && item.roles.includes(user.role)));

  const isActive = (path) => location.pathname === path;

  return (
    <>
      {/* Mobile top bar */}
      <div className="md:hidden bg-[#1d6ce5] text-white flex items-center justify-between px-4 py-3 sticky top-0 z-40 shadow">
        <div className="flex items-center space-x-2">
          <Shield className="h-7 w-7 text-white" />
          <span className="font-bold text-xl tracking-tight">Insurance</span>
        </div>
        <button 
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-1 rounded text-white hover:bg-blue-600 focus:outline-none"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Desktop & Mobile Drawer Sidebar */}
      <aside 
        className={`fixed md:static inset-y-0 left-0 z-50 w-64 bg-[#1d6ce5] text-white flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } shadow-xl md:shadow-none min-h-screen`}
      >
        <div>
          {/* Brand Header */}
          <div className="px-6 py-6 flex items-center space-x-3 border-b border-blue-500/30">
            <div className="bg-white/10 p-2 rounded-lg">
              <Shield className="h-7 w-7 text-white" />
            </div>
            <span className="font-bold text-2xl tracking-wide text-white">Insurance</span>
          </div>

          {/* Nav items */}
          <nav className="mt-4 px-3 space-y-1">
            {filteredNav.map((item) => {
              const active = isActive(item.path);
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-150 ${
                    active 
                      ? 'bg-white/20 text-white font-semibold shadow-sm' 
                      : 'text-blue-100 hover:bg-blue-600/80 hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User profile & Logout footer */}
        <div className="p-4 border-t border-blue-500/30 bg-blue-800/40">
          <div className="flex items-center justify-between mb-3 px-2">
            <div>
              <p className="text-sm font-bold text-white line-clamp-1">{user?.name || 'User'}</p>
              <p className="text-xs text-blue-200 capitalize font-medium">{user?.role?.toLowerCase() || 'account'}</p>
            </div>
            <div className="bg-blue-500/30 p-1.5 rounded-full text-blue-100">
              <Bell className="h-4 w-4" />
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 bg-red-500 hover:bg-red-600 text-white py-2 px-3 rounded-md text-xs font-semibold transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
