import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function getDashboardRouteForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'provider') return '/provider';
  return '/customer';
}

export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
        <div className="w-64 space-y-3">
          <div className="h-3 bg-slate-200 rounded animate-pulse w-3/4 mx-auto" />
          <div className="h-3 bg-slate-200 rounded animate-pulse w-1/2 mx-auto" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardRouteForRole(user.role)} replace />;
  }

  return children;
}
