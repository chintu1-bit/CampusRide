import React from 'react';
import { motion } from 'motion/react';
import { 
  User, 
  Car, 
  ArrowRight, 
  Sparkles, 
  MapPin, 
  Clock, 
  TrendingUp, 
  Zap, 
  UserCheck 
} from 'lucide-react';

interface RoleSelectionScreenProps {
  onSelectRole: (role: 'passenger' | 'driver') => void;
  userName?: string;
}

export default function RoleSelectionScreen({ onSelectRole, userName }: RoleSelectionScreenProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 md:py-20">
      
      {/* Intro Header */}
      <div className="text-center space-y-3 max-w-lg mx-auto mb-12">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, type: 'spring' }}
          className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[10px] uppercase font-mono tracking-widest text-blue-400 font-bold select-none"
        >
          <Sparkles className="w-3.5 h-3.5 animate-pulse" />
          Welcome to CampusRide
        </motion.div>
        
        <motion.h1
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="text-3xl md:text-4xl font-black text-white tracking-tight leading-tight"
        >
          {userName ? (
            <>Hello, <span className="text-blue-400 capitalize">{userName.split(' ')[0]}</span>!</>
          ) : (
            <>Choose Your <span className="text-blue-400">Commute Role</span></>
          )}
        </motion.h1>
        
        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="text-sm text-slate-400 leading-relaxed"
        >
          {userName ? (
            "Select your access mode to enter the IIT Roorkee peer-to-peer transit network."
          ) : (
            "Select your role to start booking rides or pick up passengers on the IIT Roorkee peer-to-peer transit network."
          )}
        </motion.p>
      </div>

      {/* Symmetrical Choice Bento Box Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-3xl">
        
        {/* Passenger Card Choice */}
        <motion.div
          initial={{ opacity: 0, x: -30, y: 10 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ delay: 0.25, duration: 0.45 }}
          whileHover={{ y: -6, scale: 1.015 }}
          onClick={() => onSelectRole('passenger')}
          id="choice-passenger-card"
          className="group relative bg-slate-900 hover:bg-slate-900/90 border border-white/10 hover:border-blue-500/40 rounded-3xl p-8 cursor-pointer shadow-xl transition-all overflow-hidden flex flex-col justify-between"
        >
          {/* Subtle Backglow Area */}
          <div className="absolute top-0 right-0 w-36 h-36 bg-blue-600/5 rounded-full blur-3xl group-hover:bg-blue-600/10 transition-all pointer-events-none"></div>
          
          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner select-none">
                <User className="w-7 h-7" />
              </div>
              <span className="text-[10px] font-mono font-bold uppercase py-1 px-2.5 bg-blue-500/10 border border-blue-500/20 rounded-md text-blue-300">
                Residency
              </span>
            </div>
            
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">
                Passenger Mode
              </h3>
              <p className="text-xs text-slate-450 leading-relaxed">
                Need a quick lift across campus? Request direct pickups, coordinates, and view live drivers currently operating active routes.
              </p>
            </div>

            {/* List features briefly */}
            <ul className="space-y-2.5 pt-2 border-t border-white/5">
              <li className="flex items-center gap-2.5 text-[11px] text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-blue-400" />
                <span>Quick Location Bookings (LHC, MGL, SAC)</span>
              </li>
              <li className="flex items-center gap-2.5 text-[11px] text-slate-300">
                <Zap className="w-3.5 h-3.5 text-blue-400" />
                <span>Specify exact rider seat counts</span>
              </li>
              <li className="flex items-center gap-2.5 text-[11px] text-slate-300">
                <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                <span>Call driver directly upon assignment</span>
              </li>
            </ul>
          </div>

          <div className="flex items-center justify-between mt-8 pt-4 border-t border-white/5">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Proceed to Passenger portal
            </span>
            <div className="w-8 h-8 rounded-full bg-slate-950 border border-white/10 group-hover:bg-blue-600 group-hover:border-blue-505 text-slate-400 group-hover:text-white flex items-center justify-center transition-all">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </motion.div>

        {/* Driver Card Choice */}
        <motion.div
          initial={{ opacity: 0, x: 30, y: 10 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ delay: 0.3, duration: 0.45 }}
          whileHover={{ y: -6, scale: 1.015 }}
          onClick={() => onSelectRole('driver')}
          id="choice-driver-card"
          className="group relative bg-slate-900 hover:bg-slate-900/90 border border-white/10 hover:border-emerald-500/40 rounded-3xl p-8 cursor-pointer shadow-xl transition-all overflow-hidden flex flex-col justify-between"
        >
          {/* Subtle Backglow Area */}
          <div className="absolute top-0 right-0 w-36 h-36 bg-emerald-600/5 rounded-full blur-3xl group-hover:bg-emerald-600/10 transition-all pointer-events-none"></div>
          
          <div className="space-y-6">
            <div className="flex justify-between items-start">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-inner select-none">
                <Car className="w-7 h-7" />
              </div>
              <span className="text-[10px] font-mono font-bold uppercase py-1 px-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-md text-emerald-300">
                Operations
              </span>
            </div>
            
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors">
                Driver Portal
              </h3>
              <p className="text-xs text-slate-450 leading-relaxed">
                Offer rides utilizing your electric cycle, scooter, or vehicle. Enable your active status to receive real-time peer-to-peer trip requests.
              </p>
            </div>

            {/* List features briefly */}
            <ul className="space-y-2.5 pt-2 border-t border-white/5">
              <li className="flex items-center gap-2.5 text-[11px] text-slate-300">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Toggle internet-online status instantly</span>
              </li>
              <li className="flex items-center gap-2.5 text-[11px] text-slate-300">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                <span>Track completed trips & total peer earnings</span>
              </li>
              <li className="flex items-center gap-2.5 text-[11px] text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Upload static QR codes for seat payments</span>
              </li>
            </ul>
          </div>

          <div className="flex items-center justify-between mt-8 pt-4 border-t border-white/5">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">
              Proceed to Driver console
            </span>
            <div className="w-8 h-8 rounded-full bg-slate-950 border border-white/10 group-hover:bg-emerald-600 group-hover:border-emerald-505 text-slate-400 group-hover:text-white flex items-center justify-center transition-all">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
