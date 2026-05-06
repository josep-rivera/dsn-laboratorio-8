import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  requireMfa?: boolean;
}

export function ProtectedRoute({ children, requireMfa = true }: Props) {
  const { token, claims } = useAuth();

  if (!token) return <Navigate to="/login" replace />;
  if (requireMfa && !claims?.mfaVerified) return <Navigate to="/mfa/verify" replace />;

  return <>{children}</>;
}
