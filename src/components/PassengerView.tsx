import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useRides } from '../context/RideContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Navigation, 
  MapPin, 
  Search, 
  Sparkles, 
  Heart, 
  Star, 
  CheckCircle, 
  Clock, 
  Car,
  MapPinOff,
  UserCheck,
  Clipboard,
  Check,
  ExternalLink,
  QrCode,
  AlertCircle,
  Phone
} from 'lucide-react';
import { Ride } from '../types';

const CAMPUS_LOCATIONS = [
  { name: 'MGL (Library)', icon: '📚' },
  { name: 'LHC', icon: '🏫' },
  { name: 'Gargi Block', icon: '🏢' },
  { name: 'Thomsan Building', icon: '🏛️' },
  { name: 'Main Gate', icon: '⛩️' },
  { name: 'Century Gate', icon: '🚪' },
  { name: 'SAC', icon: '🏟️' },
  { name: 'MNC Building', icon: '🏬' }
];

export default function PassengerView() {
  const { activeRides, user } = useRides();
  const [pickup, setPickup] = useState('');
  const [dest, setDest] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState<number | null>(null);
  const [lastFinishedRide, setLastFinishedRide] = useState<Ride | null>(null);
  
  // Passenger count and copy feedback states
  const [passengerCount, setPassengerCount] = useState(1);
  const [copied, setCopied] = useState(false);
  
  // Reporting states
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Driver accepted but did not come to pick up');
  const [reportComment, setReportComment] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  
  // Find my active ride (matching this passenger's ID)
  const myRide = activeRides.find(r => r.passenger_id === user?.id);

  const handleReportDriver = async () => {
    if (!myRide) return;
    setIsReporting(true);
    
    const finalReason = `${reportReason}${reportComment.trim() ? ` - Details: ${reportComment.trim()}` : ''}`;
    
    const { error } = await supabase.from('rides')
      .update({
        status: 'cancelled',
        report_reason: finalReason,
        reported_by_passenger: true
      })
      .eq('id', myRide.id);

    if (error) {
      alert(error.message);
    } else {
      setReportSuccess(true);
      setShowReportModal(false);
      setReportComment('');
      // Reset reason to default
      setReportReason('Driver accepted but did not come to pick up');
      
      // Auto dismiss success screen after 4.5 seconds to return to the booking view cleanly
      setTimeout(() => {
        setReportSuccess(false);
      }, 4500);
    }
    setIsReporting(false);
  };

  // Keep track ofcompleted / finished rides in local state to prompt a rating screen
  // instead of abruptly snapping back to the booking screen.
  useEffect(() => {
    if (myRide) {
      // While there is an active ride, store it as reference
      setLastFinishedRide(null); 
    }
  }, [myRide]);

  // Handle intercept when database activeRides changes and we had a ride that is now gone (completed)
  const [prevRideId, setPrevRideId] = useState<string | null>(null);
  useEffect(() => {
    if (myRide) {
      setPrevRideId(myRide.id);
    } else if (prevRideId) {
      // The ride was active but is now gone from active list. It was probably completed/cancelled!
      const fetchLastRide = async () => {
        const { data } = await supabase.from('rides').select('*').eq('id', prevRideId);
        if (data && data.length > 0) {
          const finished: Ride = data[0];
          if (finished.status === 'completed') {
            setLastFinishedRide(finished);
          }
        }
        setPrevRideId(null);
      };
      fetchLastRide();
    }
  }, [myRide, prevRideId]);

  const requestRide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickup.trim() || !dest.trim() || !user?.id) return;
    
    setSubmitting(true);
    const { error } = await supabase.from('rides').insert([
      { 
        passenger_id: user.id, 
        pickup_location: pickup.trim(), 
        destination: dest.trim(),
        passenger_count: passengerCount,
        payment_status: 'pending'
      }
    ]);
    
    if (error) {
      alert(error.message);
    } else {
      setPickup(''); 
      setDest('');
    }
    setSubmitting(false);
  };

  const handleRateRide = async (stars: number) => {
    setRating(stars);
    if (lastFinishedRide) {
      await supabase.from('rides').update({ rating: stars }).eq('id', lastFinishedRide.id);
      
      // Delay slightly and clear finished ride to return to book screen
      setTimeout(() => {
        setLastFinishedRide(null);
        setRating(null);
      }, 1200);
    }
  };

  const setShortcut = (locationName: string) => {
    if (!pickup) {
      setPickup(locationName);
    } else if (!dest && pickup !== locationName) {
      setDest(locationName);
    } else {
      // Reset and set to pickup
      setPickup(locationName);
      setDest('');
    }
  };

  return (
    <div id="passenger-view" className="p-4 md:p-6 max-w-lg mx-auto">
      <AnimatePresence mode="wait">
        
        {/* CASE 1: REPORT SUCCESS SCREEN */}
        {reportSuccess ? (
          <motion.div 
            key="report-success"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-slate-900 border border-red-500/30 p-8 rounded-3xl shadow-2xl text-center space-y-6"
          >
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto border border-red-500/20">
              <AlertCircle className="w-8 h-8 text-red-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Issue Filed Successfully</h2>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Your campus commute request has been cancelled. We've compiled your report for safety review. You may request a new commuted ride now.
              </p>
            </div>
            
            <button
              onClick={() => setReportSuccess(false)}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3.5 px-4 rounded-xl text-xs transition-all cursor-pointer shadow-lg shadow-blue-500/15"
            >
              Order New Campus Ride
            </button>
          </motion.div>
        )

        /* CASE 2: RATING SCREEN */
        : lastFinishedRide ? (
          <motion.div 
            key="rating-screen"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl shadow-2xl text-center space-y-6"
          >
            <div className="w-16 h-16 bg-emerald-500/15 text-emerald-450 rounded-full flex items-center justify-center mx-auto border border-emerald-500/30">
              <CheckCircle className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-white">You've Arrived!</h2>
              <p className="text-sm text-slate-400 mt-2">
                How was your ride from <span className="font-semibold text-white">{lastFinishedRide.pickup_location}</span>?
              </p>
            </div>

            <div className="flex justify-center gap-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => handleRateRide(star)}
                  className="p-1 hover:scale-125 transition-transform cursor-pointer"
                >
                  <Star 
                    className={`w-10 h-10 transition-colors ${
                      rating && rating >= star 
                        ? 'fill-amber-400 text-amber-400' 
                        : 'text-white/20 hover:text-amber-300'
                    }`} 
                  />
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-400 font-medium">
              {rating ? 'Thank you for rating!' : 'Tell us about your campus driver.'}
            </p>

            <button
              onClick={() => setLastFinishedRide(null)}
              className="w-full bg-white/10 hover:bg-white/20 text-white border border-white/10 font-bold py-3 px-4 rounded-xl text-sm transition-all cursor-pointer"
            >
              Skip & Request New Ride
            </button>
          </motion.div>
        )

        /* CASE 2: ACTIVE RIDE IN PROGRESS/REQUESTED/ACCEPTED */
        : myRide ? (
          <motion.div 
            key="ride-active"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-4"
          >
            {/* Status Card */}
            <div className={`p-8 rounded-3xl shadow-xl transition-all duration-300 backdrop-blur-xl border ${
              myRide.status === 'requested' 
                ? 'bg-blue-600/15 border-blue-500/30 text-white' 
                : myRide.status === 'accepted' 
                ? 'bg-slate-900/40 border-white/15 text-white' 
                : 'bg-emerald-600/15 border-emerald-500/30 text-white'
            }`}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black font-mono">
                    Ride Synchronization
                  </p>
                  <h2 className="text-3xl font-black mt-2 capitalize flex items-center gap-2">
                    {myRide.status.replace('_', ' ')}
                  </h2>
                </div>
                
                {/* Active Icon based on state */}
                <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10">
                  {myRide.status === 'requested' && <Clock className="w-6 h-6 text-blue-400 animate-pulse" />}
                  {myRide.status === 'accepted' && <Car className="w-6 h-6 text-emerald-400 animate-bounce" />}
                  {myRide.status === 'in_progress' && <Navigation className="w-6 h-6 text-blue-300 animate-pulse" />}
                </div>
              </div>

              {/* Status Specific Description */}
              <p className="text-sm text-slate-300 mt-4 leading-relaxed">
                {myRide.status === 'requested' && "Broadcasting coordinates to active student-drivers located near you..."}
                {myRide.status === 'accepted' && `Driver ${myRide.driver_name || 'Alex Rivera'} has accepted your request in their ${myRide.driver_vehicle_info || 'Aventon E-Bike'} and is driving your way!`}
                {myRide.status === 'in_progress' && "You are en route! Share ride details or safety updates if required."}
              </p>

              <div className="mt-6 pt-5 border-t border-white/10 space-y-4">
                <div className="flex justify-between items-center bg-white/5 p-3 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-300">Seat Count:</span>
                    <span className="text-xs bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded border border-blue-500/20 font-bold">
                      👥 {myRide.passenger_count || 1} {Number(myRide.passenger_count || 1) === 1 ? 'Person' : 'People'}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest font-mono">Total Fare</p>
                    <p className="text-sm font-black text-emerald-400 font-mono">₹{(myRide.passenger_count || 1) * 10}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-emerald-400 select-none">●</span>
                  <p className="text-xs font-semibold text-white">
                    Pickup: {myRide.pickup_location}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-blue-400 select-none">■</span>
                  <p className="text-xs font-semibold text-white">
                    Drop-off: {myRide.destination}
                  </p>
                </div>
              </div>

              {/* Interactive Call Driver details if driver has contact number */}
              {myRide.driver_phone && (myRide.status === 'accepted' || myRide.status === 'in_progress') && (
                <div className="mt-5 p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-3">
                  <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/25 text-blue-305 flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5 text-blue-400" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider">Contact Driver</h4>
                      <p className="text-xs font-bold text-blue-300 font-mono mt-0.5">{myRide.driver_phone}</p>
                    </div>
                  </div>
                  <a
                    href={`tel:${myRide.driver_phone}`}
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-bold text-xs uppercase tracking-widest px-5 py-3 rounded-xl shadow-lg shadow-blue-650/20 text-center flex items-center justify-center gap-2 transition-all cursor-pointer"
                    title={`Call driver at ${myRide.driver_phone}`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Call Driver</span>
                  </a>
                </div>
              )}

              {/* Optional Report Button if driver has accepted the ride */}
              {myRide.status === 'accepted' && (
                <div className="mt-5 pt-4 border-t border-white/10 flex justify-between items-center bg-red-950/15 px-4 py-3.5 rounded-2xl border border-red-500/15">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <div className="text-left">
                      <p className="text-[10px] text-red-300 font-black uppercase tracking-wide leading-none">Driver No Show?</p>
                      <p className="text-[9px] text-slate-400 mt-1 leading-none">Report driver if they haven't arrived</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReportReason('Driver accepted but did not come to pick up');
                      setShowReportModal(true);
                    }}
                    className="text-[10px] bg-red-500/15 hover:bg-red-500/25 text-red-300 hover:text-white border border-red-500/30 px-3 py-1.5 rounded-xl uppercase tracking-wider font-extrabold transition-all cursor-pointer whitespace-nowrap"
                  >
                    Report No-Show
                  </button>
                </div>
              )}
            </div>

            {/* Integrated Payment Gateways & QR code block */}
            {(myRide.status === 'accepted' || myRide.status === 'in_progress') && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white/10 border border-white/15 rounded-3xl p-6 shadow-2xl backdrop-blur-xl space-y-5"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
                      <span className="font-bold text-sm font-mono leading-none">₹</span>
                    </span>
                    <div>
                      <h4 className="font-bold text-white text-sm">Secure Ride Fare Payment</h4>
                      <p className="text-[10px] text-slate-400">Total Due: ₹{(myRide.passenger_count || 1) * 10}</p>
                    </div>
                  </div>
                  {myRide.payment_status === 'paid' ? (
                    <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
                      ● PAID (Trip Confirmed)
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full animate-pulse flex items-center gap-1.5 shadow-sm">
                      ⏳ Pending Verification
                    </span>
                  )}
                </div>

                {myRide.payment_status !== 'paid' && (
                  <div className="space-y-4">
                    {/* QR Code and Scanner Display */}
                    {myRide.driver_qr_code ? (
                      <div className="flex flex-col items-center justify-center bg-slate-950/40 p-4 rounded-2xl border border-white/5 space-y-2">
                        <p className="text-[10px] uppercase font-bold text-slate-400 font-mono flex items-center gap-1.5">
                          <QrCode className="w-3.5 h-3.5 text-blue-400" /> Driver's QR Scanner uploaded
                        </p>
                        <img 
                          src={myRide.driver_qr_code} 
                          alt="Driver UPI QR scanner" 
                          className="w-36 h-36 rounded-xl border border-white/10 shadow-lg object-contain backdrop-blur-xs"
                          referrerPolicy="no-referrer"
                        />
                        <p className="text-[10px] text-slate-500">Scan QR image directly on desktop/mobile to proceed with payment</p>
                      </div>
                    ) : (
                      <div className="bg-white/5 rounded-2xl p-4 text-center border border-white/5 flex flex-col items-center justify-center py-5">
                        <AlertCircle className="w-5 h-5 text-slate-500 mb-1" />
                        <p className="text-xs text-slate-400">No custom QR scanner uploaded by driver.</p>
                      </div>
                    )}

                    {/* Driver UPI address & manual clipboard copy */}
                    <div className="bg-slate-950/30 p-3 rounded-xl border border-white/5 flex justify-between items-center">
                      <div className="truncate flex-1 mr-2">
                        <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black leading-none pl-1">Driver UPI ID</p>
                        <p className="text-xs font-mono font-bold text-slate-200 mt-1 pl-1 truncate">
                          {myRide.driver_upi_id || 'alexrivera@paytm'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const upi = myRide.driver_upi_id || 'alexrivera@paytm';
                          navigator.clipboard.writeText(upi);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all cursor-pointer border border-white/5 shrink-0 flex items-center justify-center"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clipboard className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {/* App Links and launcher options */}
                    <div className="space-y-2">
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider font-extrabold pl-1">Pay with Mobile Apps:</p>
                      
                      <div className="grid grid-cols-2 gap-2">
                        {/* PhonePe launcher button */}
                        <a
                          href={`phonepe://pay?pa=${myRide.driver_upi_id || 'alexrivera@paytm'}&pn=${encodeURIComponent(myRide.driver_name || 'Alex')}&am=${(myRide.passenger_count || 1) * 10}&cu=INR&tn=CampusRide`}
                          className="flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl text-xs font-black bg-purple-900 border border-purple-800 text-purple-100 uppercase tracking-wider hover:bg-purple-800 hover:scale-[1.02] active:scale-95 transition-all text-center shadow-lg shadow-purple-950/30 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          PhonePe
                        </a>

                        {/* Paytm launcher button */}
                        <a
                          href={`paytmmp://pay?pa=${myRide.driver_upi_id || 'alexrivera@paytm'}&pn=${encodeURIComponent(myRide.driver_name || 'Alex')}&am=${(myRide.passenger_count || 1) * 10}&cu=INR&tn=CampusRide`}
                          className="flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl text-xs font-black bg-cyan-700 border border-cyan-600 text-cyan-100 uppercase tracking-wider hover:bg-cyan-650 hover:scale-[1.02] active:scale-95 transition-all text-center shadow-lg shadow-cyan-950/30 cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3 shrink-0" />
                          Paytm
                        </a>
                      </div>

                      {/* Generic UPI app triggers */}
                      <a
                        href={`upi://pay?pa=${myRide.driver_upi_id || 'alexrivera@paytm'}&pn=${encodeURIComponent(myRide.driver_name || 'Alex')}&am=${(myRide.passenger_count || 1) * 10}&cu=INR&tn=CampusRide`}
                        className="w-full justify-center flex items-center gap-2 py-3 px-4 rounded-xl text-xs font-black bg-slate-850 hover:bg-slate-800 text-slate-200 border border-white/10 uppercase tracking-wider transition-all cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        Pay with any other UPI App (GPay, BHIM)
                      </a>

                      <p className="text-[10px] text-slate-500 leading-relaxed text-center px-1 pt-1 font-medium">
                        On mobile devices, tapping these buttons launches your payment app with ₹{(myRide.passenger_count || 1) * 10} pre-filled. You can also pay in cash.
                      </p>
                    </div>
                  </div>
                )}

                {myRide.payment_status === 'paid' && (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-4 text-center space-y-1">
                    <p className="text-xs font-extrabold text-emerald-400">Payment Verified as Paid! 🎉</p>
                    <p className="text-[10px] text-slate-400">Your campus transit is ready, sit back and enjoy. You can rate the driver once completed.</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* Waiting/Interactive Sandbox Hint */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center backdrop-blur-xs">
              <span className="inline-flex h-2 w-2 rounded-full bg-blue-500 animate-ping mr-2"></span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                {myRide.status === 'requested' ? 'SATELLITE POSITION ESTABLISHED' : 'EN-ROUTE COORDINATES SYNCED'}
              </span>
              <p className="text-[11px] text-slate-450 mt-1">
                {myRide.status === 'requested' 
                  ? 'Switch to Driver Mode above to Accept this specific ride and test the flow.' 
                  : 'Update ride progress or complete inside the Driver Mode tab.'}
              </p>
            </div>

            {/* Report Dispute Modal Card */}
            <AnimatePresence>
              {showReportModal && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-slate-950/75 border border-red-500/30 p-6 rounded-3xl shadow-2xl space-y-4 text-left overflow-hidden"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-red-500/10 rounded-xl border border-red-500/25">
                        <AlertCircle className="w-4 h-4 text-red-500" />
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-sm">Dispute / Report Driver</h4>
                        <p className="text-[10px] text-slate-400">Cancel the ride and report a no-show dispute</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowReportModal(false)}
                      className="text-[10px] text-slate-400 hover:text-slate-200 font-bold uppercase transition-all px-2.5 py-1 rounded bg-white/5 cursor-pointer border border-white/5"
                    >
                      Dismiss
                    </button>
                  </div>

                  <div className="space-y-3 pt-2">
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest pl-1">Select Dispute Reason:</label>
                    <div className="space-y-2">
                      {[
                        'Driver accepted but did not come to pick up',
                        'Driver demands higher fare / refuses standard price',
                        'Driver is unresponsive / phone switched off',
                        'Other safety / behavior complaint'
                      ].map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => setReportReason(reason)}
                          className={`w-full py-2.5 px-3.5 text-xs text-left rounded-xl border transition-all font-semibold flex items-center justify-between cursor-pointer outline-none ${
                            reportReason === reason
                              ? 'bg-red-500/10 border-red-500/40 text-red-100 shadow-md shadow-red-950/20'
                              : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300 hover:text-white'
                          }`}
                        >
                          <span className="truncate pr-2">{reason}</span>
                          {reportReason === reason && <span className="text-red-400 font-black text-xs shrink-0">●</span>}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest pl-1">Additional Details (Optional)</label>
                    <textarea
                      value={reportComment}
                      onChange={(e) => setReportComment(e.target.value)}
                      className="w-full h-20 px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 text-xs focus:outline-none focus:ring-1 focus:ring-red-500 focus:bg-white/10 transition-all resize-none font-semibold shadow-inner"
                      placeholder="e.g., driver accepted 10 minutes ago but isn't moving..."
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleReportDriver}
                    disabled={isReporting}
                    className="w-full bg-red-600 hover:bg-red-500 active:scale-95 disabled:opacity-50 text-white font-extrabold text-xs py-3.5 rounded-2xl transition-all shadow-lg shadow-red-950/40 flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
                  >
                    <span>{isReporting ? 'Submitting Report...' : 'Cancel Ride & Submit Report'}</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ) 

        /* CASE 3: NO ACTIVE RIDE - REQUEST FORM */
        : (
          <motion.div 
            key="booking-form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <form onSubmit={requestRide} className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl shadow-2xl space-y-6">
              <div className="text-center space-y-1.5">
                <h2 className="text-2xl font-bold text-white">Where are we going?</h2>
                <p className="text-slate-400 text-xs">Average wait time: 4 mins &bull; Campus Zone A</p>
              </div>

              {/* Inputs Wrapper */}
              <div className="space-y-4 relative">
                {/* Visual Line inside form inputs */}
                <div className="absolute top-10 left-5 bottom-14 w-0.5 bg-white/5 pointer-events-none"></div>

                {/* Pickup point */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <MapPin className="h-5 w-5 text-blue-400" />
                  </div>
                  <input 
                    id="pickup-input"
                    className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-slate-500 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white/10 transition-all" 
                    placeholder="Pickup: MGL (Library)" 
                    value={pickup} 
                    onChange={e => setPickup(e.target.value)} 
                    required 
                  />
                </div>

                {/* Destination */}
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Navigation className="h-4 w-4 text-indigo-400" />
                  </div>
                  <input 
                    id="destination-input"
                    className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder-slate-500 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:bg-white/10 transition-all" 
                    placeholder="Destination: LHC" 
                    value={dest} 
                    onChange={e => setDest(e.target.value)} 
                    required 
                  />
                </div>

                {/* Number of passengers selector */}
                <div className="space-y-2 pt-2">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">Number of Passengers</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPassengerCount(num)}
                        className={`py-3.5 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer outline-none ${
                          passengerCount === num 
                            ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/25 scale-[1.02]' 
                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        👥 {num} {num === 1 ? 'Seat' : 'Seats'}
                      </button>
                    ))}
                  </div>
                  
                  {/* Total dynamic price calculations */}
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-2xl flex justify-between items-center text-xs font-bold mt-2.5">
                    <span className="flex items-center gap-1">Campus Commute Rate (₹10 / person)</span>
                    <span className="font-mono text-base font-black">Total: ₹{passengerCount * 10}</span>
                  </div>
                </div>

                <button 
                  id="request-ride-btn"
                  type="submit"
                  disabled={submitting || !pickup.trim() || !dest.trim()}
                  className="w-full bg-blue-600 hover:bg-blue-500 active:scale-95 disabled:opacity-50 text-white py-4 rounded-2xl font-bold text-sm tracking-wide transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer mt-4"
                >
                  <Search className="w-4 h-4" />
                  <span>{submitting ? 'Broadcasting Proposal...' : `Request Instant Ride • ₹${passengerCount * 10}`}</span>
                </button>
              </div>
            </form>

            {/* Quick Location Shortcuts */}
            <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-3xl p-6 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                Quick Campus Locations
              </h3>

              <div className="flex flex-wrap gap-2">
                {CAMPUS_LOCATIONS.map((loc) => {
                  const isSelected = pickup === loc.name || dest === loc.name;
                  return (
                    <button
                      key={loc.name}
                      onClick={() => setShortcut(loc.name)}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer outline-none border ${
                        isSelected 
                          ? 'bg-blue-600 border-blue-500 text-white scale-95 shadow-lg shadow-blue-500/20' 
                          : 'bg-white/5 text-slate-300 hover:bg-white/10 border-white/10 hover:text-white'
                      }`}
                    >
                      <span className="text-sm">{loc.icon}</span>
                      <span>{loc.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
