import { RideProvider, useRides } from './context/RideContext';
import DriverDashboard from './components/DriverDashboard';
import PassengerView from './components/PassengerView';
import IITRoorkeeLoginGate from './components/IITRoorkeeLoginGate';
import RoleSelectionScreen from './components/RoleSelectionScreen';
import { supabase } from './lib/supabase';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Car, 
  Map, 
  User, 
  Sparkles, 
  Grid, 
  Info, 
  ChevronRight,
  ChevronDown,
  Database,
  ShieldCheck,
  Zap,
  Shuffle,
  LogOut
} from 'lucide-react';

function AppContent() {
  const [role, setRole] = useState<'passenger' | 'driver' | null>(null);
  const [chosenRolePreLogin, setChosenRolePreLogin] = useState<'passenger' | 'driver' | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const { isSandbox, user } = useRides();

  // Reset role state when user logs out/in or synchronize metadata role
  React.useEffect(() => {
    if (user) {
      const userRole = user.user_metadata?.role as 'passenger' | 'driver';
      if (userRole) {
        setRole(userRole);
      }
    } else {
      setRole(null);
      setChosenRolePreLogin(null);
      setShowProfileMenu(false);
    }
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col justify-between selection:bg-blue-500/30 selection:text-blue-200 relative overflow-hidden">
      
      {/* Decorative Background Blobs */}
      <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-100px] right-[-100px] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>

      {/* 1. Sandbox mode informational top ribbon */}
      {isSandbox && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-indigo-950/60 backdrop-blur-md text-indigo-200 text-xs px-4 py-2.5 flex items-center justify-between shadow-xs border-b border-white/5 font-medium tracking-wide relative z-50"
        >
          <div className="flex items-center gap-2 mx-auto sm:mx-0">
            <Zap className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span className="font-semibold text-white">Local Sandbox Active:</span>
            <span className="opacity-80">Running in localized real-time storage mode. Populate environment secrets to link actual Supabase servers.</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold bg-white/5 text-slate-300 px-2 py-0.5 rounded-md font-mono border border-white/10">
            OFFLINE READY
          </span>
        </motion.div>
      )}

      {/* 2. Brand Navbar */}
      <nav className="bg-white/5 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center gap-3">
          
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-500 flex items-center justify-center text-white font-black shadow-lg shadow-blue-500/20">
              <Car className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tighter text-white">
                CAMPUS<span className="text-blue-400">RIDE</span>
              </h1>
              <span className="text-[9px] text-slate-400 font-mono tracking-widest uppercase font-bold leading-none block">
                University Transit Shared Shuttle
              </span>
            </div>
          </div>

          {/* Profile Dropdown Widget (Only visible when verified) */}
          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2.5 bg-white/5 hover:bg-white/10 border border-white/10 p-1.5 pr-3.5 rounded-full transition-all outline-none cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-blue-600 border border-white/10 flex items-center justify-center text-white font-black text-xs select-none">
                  {(user?.user_metadata?.full_name || 'IITR Resident').charAt(0).toUpperCase()}
                </div>
                <div className="text-left shrink-0">
                  <p className="text-xs font-bold text-white leading-tight">
                    {(user?.user_metadata?.full_name || 'IITR Resident').split(' ')[0]}
                  </p>
                  {role ? (
                    <span className="text-[9px] font-bold text-slate-400 capitalize bg-white/5 px-1.5 py-0.5 rounded leading-none block mt-0.5 font-mono">
                      {role === 'driver' ? '🛵 Driver' : '👥 Passenger'}
                    </span>
                  ) : (
                    <span className="text-[9px] font-bold text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded leading-none block mt-0.5 font-mono">
                      Guest
                    </span>
                  )}
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`} />
              </button>

              {showProfileMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowProfileMenu(false)}></div>
                  <div className="absolute right-0 mt-2.5 w-56 bg-slate-900 border border-white/10 rounded-2xl p-3 shadow-2xl z-50 space-y-2">
                    <div className="px-3 py-2 border-b border-white/5">
                      <p className="text-sm font-bold text-white truncate">{user?.user_metadata?.full_name || 'IITR Resident'}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate mt-0.5">{user?.email}</p>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        setShowProfileMenu(false);
                        if (isSandbox) {
                          supabase.auth.signOutSandbox();
                        } else {
                          await supabase.auth.signOut();
                        }
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs font-bold text-red-400 hover:text-white hover:bg-red-500/10 transition-all cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* 3. Main Dashboard Display Canvas */}
      <main className="py-8 flex-1 max-w-6xl mx-auto w-full px-4 relative z-10">
        <AnimatePresence mode="wait">
          {!user ? (
            chosenRolePreLogin === null ? (
              <RoleSelectionScreen 
                onSelectRole={(chosen) => setChosenRolePreLogin(chosen)} 
              />
            ) : (
              <IITRoorkeeLoginGate 
                isSandbox={isSandbox} 
                chosenRole={chosenRolePreLogin}
                onBackToRoleSelection={() => setChosenRolePreLogin(null)}
              />
            )
          ) : (
            <motion.div
              key={role || 'dashboard'}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {role === 'driver' ? <DriverDashboard /> : <PassengerView />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* 4. Brand Footer with instructions on how to test live synchronization */}
      <footer className="bg-white/5 backdrop-blur-md border-t border-white/10 py-6 mt-12 relative z-10">
        <div className="max-w-4xl mx-auto px-6 space-y-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl mt-0.5 shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div className="space-y-1 text-center sm:text-left">
              <h4 className="font-bold text-white text-sm">Testing Live synchronization in Sandbox Mode:</h4>
              <p className="text-[12px] text-slate-400 leading-relaxed max-w-3xl">
                Choose <span className="font-mono bg-white/10 text-blue-300 px-1 py-0.5 rounded text-[11px]">Passenger Mode</span>, choose your locations, and select <strong>"Request Ride"</strong>. 
                Then, logout from the passenger profile, select <span className="font-mono bg-white/10 text-emerald-300 px-1 py-0.5 rounded text-[11px]">Driver Mode</span> on the selection screen, log in, toggle online status, and accept the fare request.
                Watch the dual interfaces receive real-time, instantaneous status updates completely with zero lag! You can duplicate this tab to run passenger and driver screens side-by-side.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-2 text-[11px] text-slate-500">
            <p>© 2026 CampusRide Inc. Made for Google AI Studio.</p>
            <div className="flex items-center gap-4 py-1">
              <span className="flex items-center gap-1.5 text-slate-450 font-medium">
                <Database className="w-3.5 h-3.5" /> Supabase Client Layer V2
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5 text-slate-450 font-medium">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Secure Transit Verification
              </span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}

export default function App() {
  return (
    <RideProvider>
      <AppContent />
    </RideProvider>
  );
}
