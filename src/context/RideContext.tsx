import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Ride } from '../types';

interface RideContextType {
  activeRides: Ride[];
  user: any;
  isSandbox: boolean;
}

const RideContext = createContext<RideContextType | undefined>(undefined);

export function RideProvider({ children }: { children: React.ReactNode }) {
  const [activeRides, setActiveRides] = useState<Ride[]>([]);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Auth Listener
    const { data: authListener } = supabase.auth.onAuthStateChange((event: string, session: any) => {
      setUser(session?.user ?? null);
    });
    
    // Real-Time Synchronization Logic
    const fetchRides = async () => {
      const { data } = await supabase.from('rides').select('*').neq('status', 'completed');
      if (data) {
        setActiveRides(data as Ride[]);
      }
    };
    fetchRides();

    const channel = supabase.channel('ride-updates')
      .on('postgres_changes', { event: '*', table: 'rides' }, (payload: any) => {
        if (payload.eventType === 'INSERT') {
          setActiveRides(prev => {
            // Avoid duplicates
            if (prev.some(r => r.id === payload.new.id)) return prev;
            return [payload.new as Ride, ...prev];
          });
        }
        if (payload.eventType === 'UPDATE') {
          setActiveRides(prev => 
            prev
              .map(r => r.id === payload.new.id ? (payload.new as Ride) : r)
              .filter(r => r.status !== 'completed' && r.status !== 'cancelled')
          );
        }
      }).subscribe();

    return () => { 
      channel.unsubscribe(); 
      if (authListener && authListener.subscription) {
        authListener.subscription.unsubscribe(); 
      }
    };
  }, []);

  const isSandbox = !!(supabase as any).isSandbox;

  return (
    <RideContext.Provider value={{ activeRides, user, isSandbox }}>
      {children}
    </RideContext.Provider>
  );
}

export const useRides = () => {
  const context = useContext(RideContext);
  if (context === undefined) {
    throw new Error('useRides must be used within a RideProvider');
  }
  return context;
};
