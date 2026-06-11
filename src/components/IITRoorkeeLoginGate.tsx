import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';
import { 
  ShieldAlert, 
  Mail, 
  UserCheck, 
  Lock, 
  CheckCircle2, 
  ChevronRight, 
  Car, 
  User, 
  Phone, 
  Compass, 
  Info,
  Sliders,
  Check,
  ChevronLeft,
  ArrowRight,
  Sparkles
} from 'lucide-react';

interface IITRoorkeeLoginGateProps {
  isSandbox: boolean;
  chosenRole: 'passenger' | 'driver';
  onBackToRoleSelection: () => void;
}

export default function IITRoorkeeLoginGate({ isSandbox, chosenRole, onBackToRoleSelection }: IITRoorkeeLoginGateProps) {
  
  // Passenger states
  const [passengerName, setPassengerName] = useState('');
  const [passengerEmailInput, setPassengerEmailInput] = useState('');
  const [useManualPassengerEmail, setUseManualPassengerEmail] = useState(false);
  const [passengerUsername, setPassengerUsername] = useState('');
  const [passengerDomainSuffix, setPassengerDomainSuffix] = useState('@ch.iitr.ac.in');
  
  // Driver states
  const [driverName, setDriverName] = useState('');
  const [driverEmail, setDriverEmail] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [driverVehicle, setDriverVehicle] = useState('E-Bike (Carbon Black)');
  const [driverUpi, setDriverUpi] = useState('driver@upi');
  
  const [errorText, setErrorText] = useState('');
  const [successText, setSuccessText] = useState('');
  const [loading, setLoading] = useState(false);

  // Suggested department suffixes for IIT Roorkee students
  const DEPARTMENTS = [
    { label: 'Chemical', domain: '@ch.iitr.ac.in' },
    { label: 'Computer Sci', domain: '@cs.iitr.ac.in' },
    { label: 'Electrical', domain: '@ee.iitr.ac.in' },
    { label: 'Civil', domain: '@ce.iitr.ac.in' },
    { label: 'General / Fac', domain: '@iitr.ac.in' },
  ];

  const validateIITRoorkeeEmail = (targetEmail: string): boolean => {
    const regex = /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9.-]+\.)?iitr\.ac\.in$/i;
    return regex.test(targetEmail.trim());
  };

  const handlePassengerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText('');
    setSuccessText('');
    
    // Construct final email based on shortcut vs manual text entry
    const finalEmail = useManualPassengerEmail 
      ? passengerEmailInput.trim() 
      : `${passengerUsername.trim().toLowerCase()}${passengerDomainSuffix}`;
      
    const finalName = passengerName.trim() || 'Passenger Resident';

    if (!useManualPassengerEmail && !passengerUsername.trim()) {
      setErrorText('Please enter your IIT Roorkee username.');
      return;
    }

    if (useManualPassengerEmail && !passengerEmailInput.trim()) {
      setErrorText('Please enter your email ID.');
      return;
    }

    // Verify IIT email ONLY IF using the IITR format toggle
    if (!useManualPassengerEmail && !validateIITRoorkeeEmail(finalEmail)) {
      setErrorText('Access Denied. Only IIT Roorkee domain emails are authorized when using suffix shortcuts.');
      return;
    }

    setLoading(true);

    try {
      if (isSandbox) {
        if (supabase.auth.signInSandbox) {
          supabase.auth.signInSandbox(finalEmail, finalName, 'passenger', {
            is_iitr_student: !useManualPassengerEmail
          });
          setSuccessText(`Logged in as passenger: ${finalName}`);
        } else {
          setErrorText('Sandbox authenticator not loaded.');
        }
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email: finalEmail,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: finalName,
              role: 'passenger',
              role_type: 'passenger'
            }
          }
        });
        if (error) {
          setErrorText(error.message);
        } else {
          setSuccessText(`OTP sent to ${finalEmail}! Check email code.`);
        }
      }
    } catch (err: any) {
      setErrorText(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDriverLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText('');
    setSuccessText('');

    const finalEmail = driverEmail.trim();
    const finalName = driverName.trim();
    const finalPhone = driverPhone.trim();
    const finalVehicle = driverVehicle.trim();
    const finalUpi = driverUpi.trim() || `${finalName.toLowerCase().replace(/\s+/g, '')}@okaxis`;

    if (!finalName) {
      setErrorText('Please enter your display name.');
      return;
    }
    if (!finalEmail) {
      setErrorText('Please enter your driver email.');
      return;
    }
    if (!finalPhone) {
      setErrorText('Please enter your active mobile contact number.');
      return;
    }

    setLoading(true);

    try {
      // Save details locally so driver profile loads up seamlessly in DriverDashboard
      localStorage.setItem('campusr_driver_name', finalName);
      localStorage.setItem('campusr_driver_phone', finalPhone);
      localStorage.setItem('campusr_driver_vehicle', finalVehicle);
      localStorage.setItem('campusr_driver_upi', finalUpi);

      if (isSandbox) {
        if (supabase.auth.signInSandbox) {
          supabase.auth.signInSandbox(finalEmail, finalName, 'driver', {
            phone: finalPhone,
            vehicle_info: finalVehicle,
            upi_id: finalUpi
          });
          setSuccessText(`Driver profile initialized successfully: ${finalName}`);
        } else {
          setErrorText('Sandbox authenticator not loaded.');
        }
      } else {
        // Production OTP login with metadata stored
        const { error } = await supabase.auth.signInWithOtp({
          email: finalEmail,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: finalName,
              role: 'driver',
              role_type: 'driver',
              phone: finalPhone,
              vehicle_info: finalVehicle,
              upi_id: finalUpi
            }
          }
        });
        if (error) {
          setErrorText(error.message);
        } else {
          setSuccessText(`OTP verification sent to ${finalEmail}! Check your inbox.`);
        }
      }
    } catch (err: any) {
      setErrorText(err.message || 'Authorization failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleBackToRoleSelection = () => {
    setErrorText('');
    setSuccessText('');
    onBackToRoleSelection();
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-10 px-4">
      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
        className="w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl relative"
      >
        {/* Upper Accent Color Strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500"></div>

        <div className="p-7 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto shadow-inner select-none">
              <Compass className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-white tracking-tight">IIT Roorkee Transit Portal</h1>
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest mt-1">Campus Commute Verification Gate</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {chosenRole === 'passenger' ? (
              /* PANEL B: PASSENGER LOGIN PAGE */
              <motion.div
                key="passenger-login-panel"
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 15 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 text-left"
              >
                {/* Back to selection header */}
                <div className="flex justify-between items-center pb-1">
                  <button
                    type="button"
                    onClick={handleBackToRoleSelection}
                    className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/5 cursor-pointer select-none transition-all"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    <span>Change Mode</span>
                  </button>
                  <span className="text-[10px] font-mono font-bold bg-blue-500/15 text-blue-300 border border-blue-500/20 px-2.5 py-1 rounded-full uppercase tracking-wider select-none">
                    Passenger Mode
                  </span>
                </div>

                <form onSubmit={handlePassengerLogin} className="space-y-4">
                  <div className="p-3.5 bg-blue-500/5 rounded-2xl border border-blue-500/10 text-[11px] text-slate-350 leading-relaxed">
                    <span className="font-bold text-blue-300 block mb-0.5">👥 Student & Resident Entrance</span>
                    Enter your campus name and email config. Use quick shortcuts formatted with department domains, or choose manual configuration for custom emails.
                  </div>

                  {/* Name Input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1 block">Your Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={passengerName}
                        onChange={(e) => setPassengerName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                        placeholder="e.g. Chintu Chaudhary"
                      />
                      <UserCheck className="w-4 h-4 text-slate-550 absolute left-3.5 top-3.5" />
                    </div>
                  </div>

                  {/* Credentials - Toggle manual vs shortcut domain formatting */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center px-1">
                      <label className="text-[10px] font-bold text-slate-405 uppercase tracking-widest">Passenger Email ID</label>
                      <button
                        type="button"
                        onClick={() => {
                          setUseManualPassengerEmail(!useManualPassengerEmail);
                          setErrorText('');
                        }}
                        className="text-[10px] text-blue-400 hover:underline font-bold focus:outline-none cursor-pointer"
                      >
                        {useManualPassengerEmail ? 'Use IITR shortcuts' : 'Use other email (Gmail/Simple)'}
                      </button>
                    </div>

                    {useManualPassengerEmail ? (
                      // Passenger simple email text entry
                      <div className="relative">
                        <input
                          type="email"
                          required
                          value={passengerEmailInput}
                          onChange={(e) => setPassengerEmailInput(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/50"
                          placeholder="e.g. any_email@gmail.com"
                        />
                        <Mail className="w-3.5 h-3.5 text-slate-550 absolute left-3.5 top-3.5" />
                      </div>
                    ) : (
                      // Passenger IITR Suffix Symmetrical builder
                      <div className="space-y-3">
                        <div className="flex rounded-xl overflow-hidden border border-white/10 bg-white/5 focus-within:ring-2 focus-within:ring-blue-500/50">
                          <span className="bg-slate-950/40 text-slate-500 flex items-center pl-3.5 pr-1.5 py-3 text-xs shrink-0 select-none">
                            <Mail className="w-3.5 h-3.5 text-slate-500" />
                          </span>
                          <input
                            type="text"
                            required
                            value={passengerUsername}
                            onChange={(e) => setPassengerUsername(e.target.value.replace(/\s+/g, ''))}
                            className="flex-1 bg-transparent border-0 px-2 text-white placeholder-slate-500 font-mono font-bold text-xs focus:outline-none"
                            placeholder="e.g. chintu1"
                          />
                          <span className="bg-white/5 text-blue-300 flex items-center px-3.5 py-3 rounded-r-xl border-l border-white/5 font-mono text-xs font-bold leading-none select-none">
                            {passengerDomainSuffix}
                          </span>
                        </div>

                        {/* Domain Shortcut selection */}
                        <div className="space-y-1.5">
                          <span className="text-[9px] text-slate-400 pl-0.5 font-bold uppercase tracking-wider block">Institute Departments:</span>
                          <div className="flex flex-wrap gap-1 md:gap-1.5">
                            {DEPARTMENTS.map((dept) => (
                              <button
                                key={dept.domain}
                                type="button"
                                onClick={() => {
                                  setPassengerDomainSuffix(dept.domain);
                                  setErrorText('');
                                }}
                                className={`px-2 py-1.5 rounded-lg text-[9px] font-bold border transition-all cursor-pointer whitespace-nowrap ${
                                  passengerDomainSuffix === dept.domain
                                    ? 'bg-blue-500/10 border-blue-500/40 text-blue-300'
                                    : 'bg-white/5 border-white/5 text-slate-400 hover:text-white'
                                }`}
                              >
                                {dept.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Submit Trigger - Passenger */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-500 active:scale-95 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer mt-4"
                  >
                    <span>{loading ? 'Authorizing Passenger...' : 'Enter Passenger Commute Portal'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              </motion.div>
            ) : (
              /* PANEL C: DRIVER LOGIN PAGE */
              <motion.div
                key="driver-login-panel"
                initial={{ opacity: 0, x: 15 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -15 }}
                transition={{ duration: 0.2 }}
                className="space-y-4 text-left"
              >
                {/* Back to selection header */}
                <div className="flex justify-between items-center pb-1">
                  <button
                    type="button"
                    onClick={handleBackToRoleSelection}
                    className="flex items-center gap-1 text-[10px] font-black uppercase text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/5 cursor-pointer select-none transition-all"
                  >
                    <ChevronLeft className="w-3 h-3" />
                    <span>Change Mode</span>
                  </button>
                  <span className="text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 px-2.5 py-1 rounded-full uppercase tracking-wider select-none">
                    Driver Portal
                  </span>
                </div>

                <form onSubmit={handleDriverLogin} className="space-y-4 text-left">
                  <div className="p-3.5 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 text-[11px] text-slate-350 leading-relaxed">
                    <span className="font-bold text-emerald-300 block mb-0.5">🛵 Driver Portal Access</span>
                    Register or look up credentials with standard email addresses. Active mobile communication numbers will be displayed directly to active commuters for coordinating pickup hubs.
                  </div>

                  {/* Driver Name Input */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1 block">Full Name</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={driverName}
                        onChange={(e) => setDriverName(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                        placeholder="e.g. Karan Singh"
                      />
                      <UserCheck className="w-4 h-4 text-slate-550 absolute left-3.5 top-3.5" />
                    </div>
                  </div>

                  {/* Driver Email Input (Independent Simple email list) */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1 block">Email Address (Simple)</label>
                    <div className="relative">
                      <input
                        type="email"
                        required
                        value={driverEmail}
                        onChange={(e) => setDriverEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 font-semibold text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                        placeholder="e.g. karan.singh@gmail.com"
                      />
                      <Mail className="w-3.5 h-3.5 text-slate-550 absolute left-3.5 top-3.5" />
                    </div>
                  </div>

                  {/* Driver phone number/contact details */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1 block">Contact / Mobile Number</label>
                    <div className="relative">
                      <input
                        type="tel"
                        required
                        value={driverPhone}
                        onChange={(e) => setDriverPhone(e.target.value.replace(/[^\d+-\s]/g, ''))}
                        className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-slate-500 font-mono font-bold text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                        placeholder="e.g. +91 91234 56789"
                      />
                      <Phone className="w-3.5 h-3.5 text-slate-550 absolute left-3.5 top-3.5" />
                    </div>
                    <span className="text-[9px] text-slate-500 pl-0.5 leading-none block">Required so passengers can easily phone call you.</span>
                  </div>

                  {/* Additional Driver parameters */}
                  <div className="grid grid-cols-2 gap-3.5 pt-1">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wide block">Vehicle Info</label>
                      <input
                        type="text"
                        required
                        value={driverVehicle}
                        onChange={(e) => setDriverVehicle(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/5 rounded-lg text-slate-300 font-semibold text-[10px] focus:outline-none focus:border-emerald-555"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wide block">UPI ID for Fare Transfer</label>
                      <input
                        type="text"
                        required
                        value={driverUpi}
                        onChange={(e) => setDriverUpi(e.target.value)}
                        className="w-full px-3 py-2 bg-white/5 border border-white/5 rounded-lg text-slate-300 font-semibold text-[10px] focus:outline-none focus:border-emerald-555 font-mono"
                      />
                    </div>
                  </div>

                  {/* Submit Trigger - Driver */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white py-3.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer mt-4"
                  >
                    <span>{loading ? 'Initializing Profile...' : 'Complete Registration & Open Console'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Success messages */}
          {successText && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 p-3.5 rounded-xl flex items-center gap-2 text-xs font-semibold"
            >
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successText}</span>
            </motion.div>
          )}

          {/* Error messages */}
          {errorText && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-red-500/10 border border-red-500/20 text-red-300 p-3.5 rounded-xl flex items-start gap-2 text-xs"
            >
              <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span className="font-semibold leading-relaxed">{errorText}</span>
            </motion.div>
          )}

          {/* Sandbox banner inside login gates */}
          {isSandbox && !errorText && !successText && (
            <div className="bg-slate-950/60 border border-white/5 text-slate-400 text-[11px] p-3.5 rounded-2xl space-y-1 leading-relaxed">
              <span className="font-bold text-white flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" /> Instant Sandbox Authorization
              </span>
              <p className="text-[10px]">
                Testing in local sandbox mode allows you to sign-in instantly. Passengers can register with any custom configuration. Drivers can register with full details immediately.
              </p>
            </div>
          )}

          {/* Symmetrical footer label */}
          <div className="text-center pt-2">
            <span className="inline-flex items-center gap-1.5 text-[9px] font-bold text-slate-500 uppercase tracking-widest bg-slate-950/40 px-3 py-1.5 rounded-full border border-white/5">
              🎓 Indian Institute of Technology Roorkee
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
