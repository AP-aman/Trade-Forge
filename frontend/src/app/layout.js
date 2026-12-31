import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import FeedbackWidget from '@/components/FeedbackWidget';

export const metadata = {
  title: 'TradeForge — Algorithmic Paper Trading & Backtesting Terminal',
  description:
    'Real-time algorithmic paper trading, market analytics, quantitative backtesting, and portfolio terminal.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#08090a] text-slate-100 antialiased">
        <AuthProvider>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6">
              {children}
            </main>
            <Footer />
            <FeedbackWidget />
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}
