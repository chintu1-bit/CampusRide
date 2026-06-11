import React, { useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { useRides } from '../context/RideContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Car, 
  MapPin, 
  Navigation, 
  CheckCircle2, 
  AlertCircle,
  Clock, 
  User, 
  ShieldAlert, 
  Sparkles,
  ToggleLeft,
  ToggleRight,
  TrendingUp,
  Award,
  Upload,
  Settings,
  QrCode,
  FileImage,
  Clipboard
} from 'lucide-react';

export default function DriverDashboard() {
  const { activeRides, user } = useRides();
  const [online, setOnline] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Driver profile state with persistence in localStorage
  const [driverName, setDriverName] = useState(() => localStorage.getItem('campusr_driver_name') || 'Alex Rivera');
  const [vehicleInfo, setVehicleInfo] = useState(() => localStorage.getItem('campusr_driver_vehicle') || 'Aventon E-Bike (Black)');
  const [upiId, setUpiId] = useState(() => localStorage.getItem('campusr_driver_upi') || 'alexrivera@paytm');
  const [driverPhone, setDriverPhone] = useState(() => localStorage.getItem('campusr_driver_phone') || '+91 9876543210');
  const [qrCode, setQrCode] = useState(() => localStorage.getItem('campusr_driver_qr') || '');
  const [showSettings, setShowSettings] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Get requested rides
  const availableRequests = activeRides.filter(r => r.status === 'requested');
  
  // Get rides assigned to this driver
  const myActiveRide = activeRides.find(
    r => r.driver_id === user?.id && (r.status === 'accepted' || r.status === 'in_progress')
  );

  // Compute completed rides & metrics dynamically from local storage for accurate sandbox telemetry
  const completedRidesCount = useMemo(() => {
    try {
      const allRides = JSON.parse(localStorage.getItem('campusr_rides_db') || '[]');
      return allRides.filter((r: any) => r.driver_id === user?.id && r.status === 'completed');
    } catch {
      return [];
    }
  }, [activeRides, user?.id]);

  const totalEarnings = useMemo(() => {
    return completedRidesCount.reduce((acc: number, r: any) => acc + (Number(r.passenger_count || 1) * 10), 0);
  }, [completedRidesCount]);

  const updateDriverName = (val: string) => {
    setDriverName(val);
    localStorage.setItem('campusr_driver_name', val);
  };

  const updateVehicleInfo = (val: string) => {
    setVehicleInfo(val);
    localStorage.setItem('campusr_driver_vehicle', val);
  };

  const updateUpiId = (val: string) => {
    setUpiId(val);
    localStorage.setItem('campusr_driver_upi', val);
  };

  const updateDriverPhone = (val: string) => {
    setDriverPhone(val);
    localStorage.setItem('campusr_driver_phone', val);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert("Image is too large. Please select an image under 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setQrCode(base64);
        localStorage.setItem('campusr_driver_qr', base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        if (file.size > 2 * 1024 * 1024) {
          alert("Image is too large. Please select an image under 2MB.");
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          setQrCode(base64);
          localStorage.setItem('campusr_driver_qr', base64);
        };
        reader.readAsDataURL(file);
      } else {
        alert("Please drop an image file.");
      }
    }
  };

  const handleAccept = async (id: string) => {
    if (!online) return;
    setUpdatingId(id);
    const { error } = await supabase.rpc('accept_ride', { 
      p_ride_id: id, 
      p_driver_id: user.id,
      p_driver_name: driverName,
      p_driver_vehicle_info: vehicleInfo,
      p_driver_upi_id: upiId,
      p_driver_qr_code: qrCode,
      p_driver_phone: driverPhone
    });
    if (error) {
      alert(error.message);
    }
    setUpdatingId(null);
  };

  const handleUpdateStatus = async (rideId: string, nextStatus: string) => {
    setUpdatingId(rideId);
    const { error } = await supabase.from('rides')
      .update({ status: nextStatus })
      .eq('id', rideId);
    
    if (error) {
      alert(error.message);
    }
    setUpdatingId(null);
  };

  const handleMarkAsPaid = async (rideId: string) => {
    setUpdatingId(rideId);
    const { error } = await supabase.from('rides')
      .update({ payment_status: 'paid' })
      .eq('id', rideId);
    if (error) {
       alert(error.message);
    }
    setUpdatingId(null);
  };

  const handleCancelRide = async (rideId: string) => {
    setUpdatingId(rideId);
    const { error } = await supabase.from('rides')
      .update({ status: 'cancelled', driver_id: null })
      .eq('id', rideId);
    if (error) {
       alert(error.message);
    }
    setUpdatingId(null);
  };

  return (
    <div id="driver-dashboard" className="p-4 md:p-6 max-w-4xl mx-auto space-y-6 relative z-10">
      {/* Driver Console Header Card */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-xl rounded-3xl p-6 shadow-2xl border border-white/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-2xl border border-blue-500/20">
            <Car className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white">{driverName} Console</h2>
              <span className="flex h-2 w-2 relative">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${online ? 'bg-emerald-400' : 'bg-slate-300/30'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${online ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-0.5">
              ID: {user?.id?.substring(0, 8) || 'D-Sandbox'} &bull; Vehicle: {vehicleInfo}
            </p>
          </div>
        </div>

        {/* Toggle Online Button */}
        <button 
          id="toggle-online-btn"
          onClick={() => setOnline(!online)} 
          className={`flex items-center gap-3 px-6 py-3 rounded-full font-bold text-sm tracking-wide transition-all cursor-pointer ${
            online 
              ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 shadow-lg shadow-emerald-600/10' 
              : 'bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10'
          }`}
        >
          <span>{online ? 'ONLINE & ACTIVE' : 'OFFLINE'}</span>
          {online ? (
            <ToggleRight className="w-6 h-6 text-emerald-400" />
          ) : (
            <ToggleLeft className="w-6 h-6 text-slate-400" />
          )}
        </button>
      </motion.div>

      {/* ⚙️ Collapsible Driver Profile and Scanner configuration */}
      <div className="bg-white/5 backdrop-blur-md rounded-3xl border border-white/10 overflow-hidden">
        <button
          onClick={() => setShowSettings(!showSettings)}
          className="w-full flex justify-between items-center px-6 py-4 font-bold text-sm text-slate-300 hover:text-white hover:bg-white/5 transition-all text-left cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <Settings className="w-4 h-4 text-slate-400" />
            <span>Driver Profile, Vehicle & UPI Scanner Settings</span>
          </div>
          <span className="text-[11px] text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-md border border-blue-500/20 select-none">
            {showSettings ? 'Hide Settings ▲' : 'Configure Profile Settings ▼'}
          </span>
        </button>

        <AnimatePresence>
          {showSettings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border-t border-white/5 p-6 space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Driver Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Driver Name / Display Name</label>
                  <input
                    type="text"
                    value={driverName}
                    onChange={(e) => updateDriverName(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    placeholder="e.g. Alex Rivera"
                  />
                </div>

                {/* Vehicle details */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Vehicle Description</label>
                  <input
                    type="text"
                    value={vehicleInfo}
                    onChange={(e) => updateVehicleInfo(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    placeholder="e.g. Aventon E-Bike (Black) / Honda Activa 6G"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* UPI Address Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">UPI ID for Paytm / PhonePe Payments</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => updateUpiId(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    placeholder="e.g. alex@paytm or 9876543210@ybl"
                  />
                  <p className="text-[10px] text-slate-500">Students will scan your QR scanner and tap Paytm/PhonePe to pay ₹10/person to this address.</p>
                </div>

                {/* Contact Phone details */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Contact Phone Number</label>
                  <input
                    type="tel"
                    value={driverPhone}
                    onChange={(e) => updateDriverPhone(e.target.value.replace(/[^\d+-\s]/g, ''))}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white font-mono font-bold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                    placeholder="e.g. +91 9876543210"
                  />
                  <p className="text-[10px] text-slate-550">Allows active commuters to initiate direct audio phone calls for coordination.</p>
                </div>
              </div>

                {/* UPI QR Code Scanner Upload Area */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Upload UPI QR Scanner Card</label>
                  
                  <div
                    onDragEnter={handleDrag}
                    onDragOver={handleDrag}
                    onDragLeave={handleDrag}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-4 text-center transition-all relative flex flex-col items-center justify-center min-h-[110px] ${
                      dragActive ? 'border-blue-500 bg-blue-500/5' : 'border-white/10 hover:border-white/20 bg-white/5'
                    }`}
                  >
                    {qrCode ? (
                      <div className="flex items-center gap-3 w-full justify-between">
                        <div className="flex items-center gap-2">
                          <img
                            src={qrCode}
                            alt="Uploaded QR Scanner"
                            className="w-12 h-12 rounded-lg object-cover border border-white/20"
                            referrerPolicy="no-referrer"
                          />
                          <div className="text-left">
                            <p className="text-xs font-semibold text-white">QR Code Loaded ✅</p>
                            <p className="text-[9px] text-slate-450">Saved in sandbox storage</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setQrCode('');
                            localStorage.setItem('campusr_driver_qr', '');
                          }}
                          className="text-[10px] uppercase font-bold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 px-2.5 py-1.5 rounded-lg cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 text-slate-450 animate-pulse mb-1" />
                        <p className="text-xs font-semibold text-slate-300">Drag & Drop QR Image here or</p>
                        <button
                          type="button"
                          onClick={() => document.getElementById('qr-upload-input')?.click()}
                          className="text-xs text-blue-400 hover:underline font-bold mt-0.5 cursor-pointer"
                        >
                          browse files
                        </button>
                      </>
                    )}
                    <input
                      id="qr-upload-input"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>
                </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Driver Analytics Stats Panel */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xs flex items-center gap-3">
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Avg Rating</p>
            <p className="text-base font-bold text-white">4.92 &bull; ★</p>
          </div>
        </div>
        <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xs flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest font-mono">Completed Trips</p>
            <p className="text-base font-bold text-white">{completedRidesCount.length} Trips</p>
          </div>
        </div>
        <div className="bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10 shadow-xs col-span-2 md:col-span-1 flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
            <span className="text-emerald-400 font-bold font-mono text-sm px-1">₹</span>
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Est. Earnings</p>
            <p className="text-base font-bold text-white">₹{totalEarnings}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-4">
        {/* Main Console Queue */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center px-1">
            <h3 className="font-bold text-slate-400 text-xs tracking-widest uppercase flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-500" />
              Available Ride Requests ({availableRequests.length})
            </h3>
            {online && <span className="text-[11px] text-emerald-400 font-bold bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20 animate-pulse">Auto-updating...</span>}
          </div>

          <AnimatePresence mode="popLayout">
            {!online ? (
              <motion.div 
                key="offline-state"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white/5 border border-dashed border-white/10 rounded-3xl p-10 text-center flex flex-col items-center justify-center space-y-4 backdrop-blur-xs"
              >
                <div className="w-12 h-12 bg-white/5 text-slate-400 rounded-full flex items-center justify-center border border-white/10">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-base">You are offline</h4>
                  <p className="text-sm text-slate-450 max-w-sm mx-auto mt-1">
                    Flip the status switch on top to online mode to subscribe to active campus client coordinate streams.
                  </p>
                </div>
              </motion.div>
            ) : availableRequests.length === 0 ? (
              <motion.div 
                key="empty-state"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-emerald-500/5 border border-dashed border-emerald-500/20 rounded-3xl p-10 text-center flex flex-col items-center justify-center space-y-4 backdrop-blur-xs"
              >
                <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center border border-emerald-500/20">
                  <Sparkles className="w-6 h-6 text-emerald-300" />
                </div>
                <div>
                  <h4 className="font-bold text-emerald-300 text-base">Clear campus skies!</h4>
                  <p className="text-sm text-emerald-400/80 max-w-xs mx-auto mt-1 leading-relaxed">
                    Waiting for requests. Active passengers will see you listed as an online campus driver in real-time.
                  </p>
                </div>
              </motion.div>
            ) : (
              <div id="requests-list" className="space-y-3">
                {availableRequests.map((ride, idx) => {
                  const passCount = ride.passenger_count || 1;
                  const totalTripFare = passCount * 10;
                  return (
                    <motion.div 
                      key={ride.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                      transition={{ duration: 0.3, delay: idx * 0.05 }}
                      className="bg-white/5 p-5 rounded-2xl border border-white/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-blue-500/40 transition-all hover:bg-white/8 group"
                    >
                      <div className="space-y-3 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase bg-blue-500/10 text-blue-300 font-bold border border-blue-500/20 px-2.5 py-0.5 rounded-full tracking-wider font-mono">
                            Ride Request
                          </span>
                          <span className="text-xs text-slate-500 font-mono">
                            {new Date(ride.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        
                        <div className="space-y-2 relative pl-4 border-l border-white/10">
                          {/* Dot connectors */}
                          <div className="absolute top-1.5 left-[-4px] w-2 h-2 rounded-full bg-emerald-400"></div>
                          <div className="absolute bottom-1.5 left-[-4px] w-2 h-2 rounded-full bg-blue-400"></div>
                          
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">Pickup</p>
                            <p className="text-sm font-semibold text-white">{ride.pickup_location}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">Destination</p>
                            <p className="text-sm font-semibold text-white">{ride.destination}</p>
                          </div>
                        </div>

                        {/* Passenger Count & Fare Badge */}
                        <div className="flex items-center gap-3 pt-1">
                          <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-lg font-bold flex items-center gap-1.5">
                            👥 {passCount} {passCount === 1 ? 'Person' : 'People'}
                          </span>
                          <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-3 py-1 rounded-lg font-bold font-mono">
                            ₹{totalTripFare} Fare
                          </span>
                        </div>
                      </div>

                      <button 
                        onClick={() => handleAccept(ride.id)} 
                        disabled={updatingId === ride.id}
                        className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 active:scale-95 disabled:opacity-50 text-white font-bold text-sm px-6 py-3 rounded-xl shadow-lg shadow-blue-600/20 transition-all cursor-pointer"
                      >
                        {updatingId === ride.id ? 'Accepting...' : 'Accept Fare'}
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Active Trip panel */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="font-bold text-slate-400 text-xs tracking-widest uppercase flex items-center gap-2 px-1">
            <Navigation className="w-4 h-4 text-slate-500" />
            Current Active Trip Status
          </h3>

          <AnimatePresence mode="popLayout">
            {myActiveRide ? (
              <motion.div 
                key="active-trip"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white/10 text-white rounded-3xl p-6 shadow-2xl border border-white/20 backdrop-blur-xl space-y-6 relative overflow-hidden"
              >
                {/* Background glow decorator */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl"></div>

                <div className="flex justify-between items-start relative z-10">
                  <div>
                    <span className="text-[10px] uppercase bg-blue-500/15 text-blue-300 font-extrabold px-3 py-1 border border-blue-500/25 rounded-full tracking-widest font-mono">
                      Ride Assigned
                    </span>
                    <h4 className="text-2xl font-black mt-3 flex items-center gap-2 capitalize">
                      {myActiveRide.status.replace('_', ' ')}
                    </h4>
                  </div>
                  <div className="p-2.5 bg-white/5 border border-white/10 rounded-2xl text-slate-400">
                    <Navigation className="w-5 h-5 animate-pulse text-blue-400" />
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-slate-800 rounded-full border border-white/10 flex items-center justify-center text-xs text-slate-300 font-bold font-mono">
                        P
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Passenger</p>
                        <p className="text-sm font-semibold text-slate-200">Alex Rivera (ID Mock)</p>
                      </div>
                    </div>
                    {/* Passenger Count */}
                    <span className="text-xs bg-slate-800 border border-white/10 text-slate-300 px-2.5 py-1 rounded-md font-bold">
                      👥 {myActiveRide.passenger_count || 1} {Number(myActiveRide.passenger_count || 1) === 1 ? 'Person' : 'People'}
                    </span>
                  </div>

                  <div className="space-y-3 relative pl-4 border-l border-white/10 ml-4">
                    <div className="absolute top-1 left-[-4px] w-2 h-2 rounded-full bg-emerald-400"></div>
                    <div className="absolute bottom-1 left-[-4px] w-2 h-2 rounded-full bg-blue-400"></div>

                    <div>
                      <p className="text-[10px] text-slate-450 uppercase tracking-widest leading-none">Pickup From</p>
                      <p className="text-sm font-medium text-slate-150 mt-0.5">{myActiveRide.pickup_location}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-455 uppercase tracking-widest font-bold leading-none">Dropping Off At</p>
                      <p className="text-sm font-medium text-slate-150 mt-0.5">{myActiveRide.destination}</p>
                    </div>
                  </div>
                </div>

                {/* Live Payment Monitor inside Active Ride Pane */}
                <div className="p-4 rounded-2xl border bg-white/5 border-white/15 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Fare Summary</span>
                    <span className="text-sm font-black text-emerald-400 font-mono">₹{(myActiveRide.passenger_count || 1) * 10}</span>
                  </div>

                  <div className="flex justify-between items-center pt-2 border-t border-white/5">
                    <span className="text-[10px] text-slate-500 font-bold uppercase">Payment Status</span>
                    {myActiveRide.payment_status === 'paid' ? (
                      <span className="text-xs text-emerald-400 font-extrabold bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        ● Received / Paid
                      </span>
                    ) : (
                      <span className="text-xs text-amber-400 font-extrabold bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded-full animate-pulse flex items-center gap-1">
                        ⏳ Pending ₹{(myActiveRide.passenger_count || 1) * 10}
                      </span>
                    )}
                  </div>

                  {myActiveRide.payment_status !== 'paid' && (
                    <button
                      onClick={() => handleMarkAsPaid(myActiveRide.id)}
                      disabled={updatingId === myActiveRide.id}
                      className="w-full mt-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 disabled:opacity-50 text-white font-bold py-2 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-950/20"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Passenger Paid Cash / Marked as Paid</span>
                    </button>
                  )}
                </div>

                {/* Progress actions and Cancel controls */}
                <div className="space-y-2 pt-2 relative z-10">
                  {myActiveRide.status === 'accepted' && (
                    <button 
                      onClick={() => handleUpdateStatus(myActiveRide.id, 'in_progress')}
                      disabled={updatingId === myActiveRide.id}
                      className="w-full bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-900/30 cursor-pointer"
                    >
                      <span>Passenger Picked Up &rarr; Start Campus Ride</span>
                    </button>
                  )}

                  {myActiveRide.status === 'in_progress' && (
                    <button 
                      onClick={() => handleUpdateStatus(myActiveRide.id, 'completed')}
                      disabled={updatingId === myActiveRide.id}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/30 cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Complete Journey</span>
                    </button>
                  )}

                  <button 
                    onClick={() => handleCancelRide(myActiveRide.id)}
                    disabled={updatingId === myActiveRide.id}
                    className="w-full bg-white/5 hover:bg-red-950/40 hover:text-red-400 border border-white/10 text-slate-400 font-semibold py-2.5 rounded-xl text-xs transition-all mt-1 cursor-pointer"
                  >
                    Cancel Ride
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="no-active-trip"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white/5 border border-white/10 rounded-3xl p-8 text-center flex flex-col items-center justify-center space-y-4 backdrop-blur-xs"
              >
                <div className="w-12 h-12 bg-white/5 text-slate-400 rounded-full flex items-center justify-center border border-white/10">
                  <Navigation className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-base">No active assignment</h4>
                  <p className="text-xs text-slate-450 max-w-xs mx-auto mt-1 leading-relaxed">
                    Accept a ride proposal from the available queue to stream coordinates and navigation updates in real-time.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
