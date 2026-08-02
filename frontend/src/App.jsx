import React from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

// Page Imports
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import Policies from './pages/Policies';
import Claims from './pages/Claims';
import Agents from './pages/Agents';
import Payments from './pages/Payments';
import Documents from './pages/Documents';
import Reports from './pages/Reports';

import Sidebar from './components/Sidebar';
import { useAuth } from './context/AuthContext';

// Layout component attaching Sidebar and Top header
const AppLayout = () => {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Top Header Bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-xs">
          <div>
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">Insurance Dashboard</h1>
          </div>
          <div className="flex items-center space-x-3 bg-blue-50 px-4 py-1.5 rounded-full border border-blue-100">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600 animate-pulse"></span>
            <span className="text-sm font-semibold text-blue-900">{user?.name || 'Logged User'}</span>
          </div>
        </header>

        {/* Main Content Pane */}
        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Authentication Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Main Resource Routes */}
          <Route 
            element={
              <ProtectedRoute allowedRoles={['ADMIN', 'AGENT', 'CUSTOMER']}>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            
            {/* Action items scoped to Roles */}
            <Route 
              path="/customers" 
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'AGENT']}>
                  <Customers />
                </ProtectedRoute>
              } 
            />
            
            <Route 
              path="/agents" 
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Agents />
                </ProtectedRoute>
              } 
            />
            
            <Route path="/policies" element={<Policies />} />
            <Route path="/claims" element={<Claims />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/documents" element={<Documents />} />
            
            <Route 
              path="/reports" 
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <Reports />
                </ProtectedRoute>
              } 
            />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
