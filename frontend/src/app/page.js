'use client';

import { Activity } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import LandingShowcase from '@/components/LandingShowcase';
import TerminalWorkspace from '@/components/TerminalWorkspace';

export default function HomePage() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-400">
        <div className="flex h-10 w-10 animate-pulse items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
          <Activity className="h-5 w-5" />
        </div>
        <p className="text-xs">Loading TradeForge workspace...</p>
      </div>
    );
  }

  return isAuthenticated ? <TerminalWorkspace /> : <LandingShowcase />;
}
