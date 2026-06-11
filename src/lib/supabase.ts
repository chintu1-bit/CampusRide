import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = (import.meta as any).env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || '';

// Detect if we should run in live production Supabase mode or Sandbox Sandbox mode
const isSandboxMode = !SUPABASE_URL || !SUPABASE_ANON_KEY || SUPABASE_URL.includes('your-') || SUPABASE_ANON_KEY.includes('your-');

// Define stable seed mock data for the application
const DEFAULT_RIDES = [
  {
    id: 'f93d3b71-122e-4b46-9721-a47734898101',
    passenger_id: 'passenger-mock-id',
    driver_id: null,
    pickup_location: 'Student Union building',
    destination: 'Engineering Research Lab',
    status: 'requested',
    rating: null,
    created_at: new Date(Date.now() - 5 * 60000).toISOString()
  },
  {
    id: 'f93d3b71-122e-4b46-9721-a47734898102',
    passenger_id: 'some-other-student',
    driver_id: null,
    pickup_location: 'University Library Center',
    destination: 'Graduate Dormitory Row',
    status: 'requested',
    rating: null,
    created_at: new Date(Date.now() - 12 * 60000).toISOString()
  }
];

// In-memory or local storage subscription registry for simulated real-time events
type PostgresChangesCallback = (payload: { eventType: string; new: any; old?: any }) => void;
const listeners = new Set<PostgresChangesCallback>();

// Cross-tab real-time sync using window storage events (when running in mockup mode)
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'campusr_rides_db' && event.newValue) {
      // Something changed from another tab! We can find what changed and trigger our channel updates
      try {
        const oldRides = JSON.parse(event.oldValue || '[]');
        const newRides = JSON.parse(event.newValue || '[]');
        
        // Find insert
        if (newRides.length > oldRides.length) {
          const inserted = newRides.filter((nr: any) => !oldRides.some((or: any) => or.id === nr.id));
          inserted.forEach((item: any) => {
            listeners.forEach(cb => cb({ eventType: 'INSERT', new: item }));
          });
        }
        // Find updates
        else {
          newRides.forEach((nr: any) => {
            const or = oldRides.find((o: any) => o.id === nr.id);
            if (or && JSON.stringify(or) !== JSON.stringify(nr)) {
              listeners.forEach(cb => cb({ eventType: 'UPDATE', new: nr, old: or }));
            }
          });
        }
      } catch (err) {
        console.error('Error parsing cross-tab storage sync', err);
      }
    }
  });
}

// Function to get active mock rides in local database
const getLocalRides = () => {
  if (typeof window === 'undefined') return DEFAULT_RIDES;
  const data = localStorage.getItem('campusr_rides_db');
  if (!data) {
    localStorage.setItem('campusr_rides_db', JSON.stringify(DEFAULT_RIDES));
    return DEFAULT_RIDES;
  }
  return JSON.parse(data);
};

const setLocalRides = (rides: any[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem('campusr_rides_db', JSON.stringify(rides));
};

// Create a mock user following the IIT Roorkee format by default!
const MOCK_USER = {
  id: 'passenger-mock-id', // Align with passenger ID so they can view their status initially
  email: 'chintu1@ch.iitr.ac.in',
  role: 'passenger',
  user_metadata: {
    full_name: 'Chintu Chaudhary'
  }
};

const getLocalUser = () => {
  if (typeof window === 'undefined') return MOCK_USER;
  const stored = localStorage.getItem('campusr_user');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return MOCK_USER;
    }
  }
  // Store default IIT Roorkee user initially
  localStorage.setItem('campusr_user', JSON.stringify(MOCK_USER));
  return MOCK_USER;
};

// Listeners for sandbox auth state changes
const authListeners = new Set<(event: string, session: any) => void>();

// Custom Sandbox client implementation of Supabase
const sandboxSupabaseClient: any = {
  isSandbox: true,
  auth: {
    onAuthStateChange: (callback: (event: string, session: any) => void) => {
      authListeners.add(callback);
      const activeUser = getLocalUser();
      const session = activeUser ? {
        user: activeUser,
        expires_at: 9999999999,
        access_token: 'sandbox-mock-access-token'
      } : null;
      
      // Delay slightly to feel authentic
      setTimeout(() => {
        callback(activeUser ? 'SIGNED_IN' : 'SIGNED_OUT', session);
      }, 50);

      return {
        data: {
          subscription: {
            unsubscribe: () => {
              authListeners.delete(callback);
            }
          }
        }
      };
    },
    getUser: async () => {
      return { data: { user: getLocalUser() }, error: null };
    },
    signInSandbox: (email: string, full_name: string, role: string = 'passenger', metadata: any = {}) => {
      const newUser = {
        id: 'user-' + Math.random().toString(36).substring(2, 9),
        email: email.trim().toLowerCase(),
        role: role,
        user_metadata: {
          full_name: full_name.trim(),
          role: role,
          ...metadata
        }
      };
      localStorage.setItem('campusr_user', JSON.stringify(newUser));
      const session = {
        user: newUser,
        expires_at: 9999999999,
        access_token: 'sandbox-mock-access-token'
      };
      authListeners.forEach(cb => cb('SIGNED_IN', session));
      return { data: { user: newUser }, error: null };
    },
    signOutSandbox: () => {
      localStorage.removeItem('campusr_user');
      authListeners.forEach(cb => cb('SIGNED_OUT', null));
      return { error: null };
    }
  },
  from: (table: string) => {
    if (table === 'rides') {
      return {
        select: (columns: string = '*') => {
          return {
            neq: (column: string, value: any) => {
              return {
                then: (onfulfilled: (value: any) => any) => {
                  const rides = getLocalRides();
                  const filtered = rides.filter((r: any) => r[column] !== value);
                  // Sort descending by created_at
                  filtered.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
                  return Promise.resolve(onfulfilled({ data: filtered, error: null }));
                }
              };
            }
          };
        },
        insert: (rows: any[]) => {
          return {
            then: (onfulfilled: (value: any) => any) => {
              const currentRides = getLocalRides();
              const newRows = rows.map(row => ({
                id: crypto.randomUUID ? crypto.randomUUID() : 'ride-' + Math.random().toString(36).substring(2, 9),
                status: 'requested',
                driver_id: null,
                rating: null,
                created_at: new Date().toISOString(),
                ...row
              }));

              const updated = [...newRows, ...currentRides];
              setLocalRides(updated);

              // Notify active listeners
              newRows.forEach(nr => {
                listeners.forEach(cb => cb({ eventType: 'INSERT', new: nr }));
              });

              return Promise.resolve(onfulfilled({ data: newRows, error: null }));
            }
          };
        },
        update: (values: any) => {
          return {
            eq: (col: string, val: any) => {
              return {
                then: (onfulfilled: (value: any) => any) => {
                  const currentRides = getLocalRides();
                  let updatedItem: any = null;
                  const updated = currentRides.map((r: any) => {
                    if (r[col] === val) {
                      updatedItem = { ...r, ...values };
                      return updatedItem;
                    }
                    return r;
                  });
                  if (updatedItem) {
                    setLocalRides(updated);
                    listeners.forEach(cb => cb({ eventType: 'UPDATE', new: updatedItem }));
                  }
                  return Promise.resolve(onfulfilled({ data: updatedItem ? [updatedItem] : [], error: null }));
                }
              };
            }
          };
        }
      };
    }
    return {
      select: () => ({ then: (cb: any) => cb({ data: [], error: null }) }),
      insert: () => ({ then: (cb: any) => cb({ data: [], error: null }) })
    };
  },
  channel: (channelName: string) => {
    return {
      on: (event: string, filter: any, callback: PostgresChangesCallback) => {
        listeners.add(callback);
        return {
          subscribe: () => {
            return {
              unsubscribe: () => {
                listeners.delete(callback);
              }
            };
          }
        };
      },
      subscribe: () => {
        return {
          unsubscribe: () => {
            // No-op
          }
        };
      }
    };
  },
  rpc: async (fnName: string, args: any) => {
    if (fnName === 'accept_ride') {
      const currentRides = getLocalRides();
      const rideIndex = currentRides.findIndex((r: any) => r.id === args.p_ride_id);
      
      if (rideIndex === -1) {
        return { error: { message: 'Ride not found.' } };
      }

      const ride = currentRides[rideIndex];
      if (ride.status !== 'requested' || ride.driver_id !== null) {
        return { error: { message: 'Ride already taken.' } };
      }

      const updatedRide = {
        ...ride,
        status: 'accepted',
        driver_id: args.p_driver_id,
        driver_name: args.p_driver_name || 'Alex Rivera',
        driver_vehicle_info: args.p_driver_vehicle_info || 'Blue Tesla Model 3',
        driver_upi_id: args.p_driver_upi_id || null,
        driver_qr_code: args.p_driver_qr_code || null,
        driver_phone: args.p_driver_phone || null,
        payment_status: 'pending'
      };

      currentRides[rideIndex] = updatedRide;
      setLocalRides(currentRides);

      // Notify updates
      listeners.forEach(cb => cb({ eventType: 'UPDATE', new: updatedRide }));

      return { data: null, error: null };
    }
    
    // Add additional procedures for full-lifecycle testing inside sandbox if useful
    if (fnName === 'update_ride_status') {
      const currentRides = getLocalRides();
      const rideIndex = currentRides.findIndex((r: any) => r.id === args.p_ride_id);
      if (rideIndex !== -1) {
        const updatedRide = { ...currentRides[rideIndex], status: args.p_status };
        currentRides[rideIndex] = updatedRide;
        setLocalRides(currentRides);
        listeners.forEach(cb => cb({ eventType: 'UPDATE', new: updatedRide }));
        return { data: null, error: null };
      }
    }

    return { error: { message: 'Procedure not implemented in sandbox.' } };
  }
};

export const supabase = isSandboxMode
  ? sandboxSupabaseClient
  : createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
