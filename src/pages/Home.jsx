import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';

export default function Home() {
  const { user, isLoadingAuth } = useAuth();
  const { search, hash } = useLocation();

  if (!isLoadingAuth) {
    return <Navigate replace to={{ pathname: user ? '/CommandDeck' : '/Join', search, hash }} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900">
      <div className="text-center">
        <div className="w-8 h-8 border-4 border-violet-200 border-t-violet-600 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white">Redirecting...</p>
      </div>
    </div>
  );
}