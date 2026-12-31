'use client';

import { useAuth } from '@/context/AuthContext';
import LandingShowcase from '@/components/LandingShowcase';
import TerminalWorkspace from '@/components/TerminalWorkspace';
import { TradeForgeMark } from '@/components/TradeForgeLogo';

export default function HomePage() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-slate-400">
        <div className="flex h-11 w-11 animate-pulse items-center justify-center rounded-xl border border-[#5ef316]/35 bg-[#0e1012] p-1.5 shadow-[0_0_20px_rgba(94,243,22,0.18)]">
          <TradeForgeMark size={26} />
        </div>
        <p className="text-xs">Loading TradeForge workspace...</p>
      </div>
    );
  }

  return isAuthenticated ? <TerminalWorkspace /> : <LandingShowcase />;
}
