/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged, User, signInAnonymously, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { collection, onSnapshot, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import {
  Truck,
  TruckEvent,
  Employee,
  EmployeeEvent,
  CalendarEvent,
  Lead,
  Customer,
  DashboardPeriod,
  DateRange,
  TruckId
} from '../types';
import { seedInitialDataIfEmpty, addTruck, deleteTruck } from '../services/db';

interface CRMContextType {
  user: User | null;
  loadingAuth: boolean;
  loadingData: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  
  // Data State
  trucks: Truck[];
  truckEvents: TruckEvent[];
  employees: Employee[];
  employeeEvents: EmployeeEvent[];
  leads: Lead[];
  customers: Customer[];
  calendarEvents: CalendarEvent[];
  
  // Custom truck actions
  addTruck: (truck: Omit<Truck, 'id'>) => Promise<Truck>;
  deleteTruck: (id: string) => Promise<void>;
  
  // Filters
  dashboardPeriod: DashboardPeriod;
  setDashboardPeriod: (period: DashboardPeriod) => void;
  customDateRange: DateRange;
  setCustomDateRange: (range: DateRange) => void;
  dashboardTruckFilter: string;
  setDashboardTruckFilter: (truckId: string) => void;
  dashboardEmployeeFilter: string[];
  setDashboardEmployeeFilter: (employeeIds: string[]) => void;
  
  // Auth actions
  loginGuest: () => Promise<void>;
  logout: () => Promise<void>;
  loginEmail: (email: string, pass: string) => Promise<void>;
  registerEmail: (name: string, email: string, pass: string) => Promise<void>;
  
  // Direct trigger to force refresh/seed
  triggerSeed: () => Promise<void>;

  // Booking lead transition
  bookingLead: Lead | null;
  setBookingLead: (lead: Lead | null) => void;

  // Toast & Confirm Modal Context
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  confirmDialog: { message: string; onConfirm: () => void | Promise<void>; title?: string } | null;
  showConfirm: (message: string, onConfirm: () => void | Promise<void>, title?: string) => void;
  setConfirmDialog: (dialog: { message: string; onConfirm: () => void | Promise<void>; title?: string } | null) => void;
}

const CRMContext = createContext<CRMContextType | undefined>(undefined);

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(true);
  const [activeTab, setActiveTab] = useState('Dashboard');
  
  // Collections state
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [truckEvents, setTruckEvents] = useState<TruckEvent[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeEvents, setEmployeeEvents] = useState<EmployeeEvent[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  
  // Filter settings
  const [dashboardPeriod, setDashboardPeriod] = useState<DashboardPeriod>('Este mês');
  const [bookingLead, setBookingLead] = useState<Lead | null>(null);
  const [customDateRange, setCustomDateRange] = useState<DateRange>({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [dashboardTruckFilter, setDashboardTruckFilter] = useState<string>('all');
  const [dashboardEmployeeFilter, setDashboardEmployeeFilter] = useState<string[]>([]);

  // Toast & Confirm state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ message: string; onConfirm: () => void | Promise<void>; title?: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => {
        if (prev && prev.message === message) return null;
        return prev;
      });
    }, 4000);
  };

  const showConfirm = (message: string, onConfirm: () => void | Promise<void>, title?: string) => {
    setConfirmDialog({ message, onConfirm, title });
  };

  // Handle Authentication Change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDocSnap = await getDoc(userDocRef);
          
          if (!userDocSnap.exists()) {
            const newUserDoc = {
              uid: currentUser.uid,
              name: currentUser.displayName || 'Usuário Leco Fretes',
              email: currentUser.email || '',
              photoURL: currentUser.photoURL || '',
              role: 'Admin',
              createdAt: new Date().toISOString(),
              lastLogin: new Date().toISOString(),
              active: true
            };
            await setDoc(userDocRef, newUserDoc);
          } else {
            await updateDoc(userDocRef, {
              lastLogin: new Date().toISOString()
            });
          }
        } catch (err) {
          console.error('Erro ao sincronizar dados do usuário no Firestore:', err);
        }

        setUser(currentUser);
        setLoadingAuth(false);
        
        // Sempre executa a semeadura de dados se o banco estiver vazio
        try {
          await seedInitialDataIfEmpty();
        } catch (err) {
          console.error('Falha ao semear dados iniciais:', err);
        }
      } else {
        setUser(null);
        setLoadingAuth(false);
        setLoadingData(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Listen to Firestore Realtime Data when user is logged in
  useEffect(() => {
    if (!user) {
      setTrucks([]);
      setTruckEvents([]);
      setEmployees([]);
      setEmployeeEvents([]);
      setLeads([]);
      setCustomers([]);
      setCalendarEvents([]);
      return;
    }

    setLoadingData(true);

    // Create subscriptions
    const unsubTrucks = onSnapshot(collection(db, 'trucks'), (snap) => {
      const list = snap.docs.map(doc => doc.data() as Truck);
      setTrucks(list);
    });

    const unsubTruckEvents = onSnapshot(collection(db, 'truck_events'), (snap) => {
      const list = snap.docs.map(doc => doc.data() as TruckEvent);
      setTruckEvents(list);
    });

    const unsubEmployees = onSnapshot(collection(db, 'employees'), (snap) => {
      const list = snap.docs.map(doc => doc.data() as Employee);
      setEmployees(list);
    });

    const unsubEmployeeEvents = onSnapshot(collection(db, 'employee_events'), (snap) => {
      const list = snap.docs.map(doc => doc.data() as EmployeeEvent);
      setEmployeeEvents(list);
    });

    const unsubLeads = onSnapshot(collection(db, 'leads'), (snap) => {
      const list = snap.docs.map(doc => doc.data() as Lead);
      setLeads(list);
    });

    const unsubCustomers = onSnapshot(collection(db, 'customers'), (snap) => {
      const list = snap.docs.map(doc => doc.data() as Customer);
      setCustomers(list);
    });

    const unsubCalendar = onSnapshot(collection(db, 'calendar'), (snap) => {
      const list = snap.docs.map(doc => doc.data() as CalendarEvent);
      setCalendarEvents(list);
      setLoadingData(false);
    });

    return () => {
      unsubTrucks();
      unsubTruckEvents();
      unsubEmployees();
      unsubEmployeeEvents();
      unsubLeads();
      unsubCustomers();
      unsubCalendar();
    };
  }, [user]);

  // Auth Functions
  const loginGuest = async () => {
    setLoadingAuth(true);
    try {
      await signInAnonymously(auth);
    } catch (err) {
      console.error('Error signing in anonymously:', err);
      throw err;
    } finally {
      setLoadingAuth(false);
    }
  };

  const loginEmail = async (email: string, pass: string) => {
    setLoadingAuth(true);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err) {
      console.warn('Error in email login:', err);
      throw err;
    } finally {
      setLoadingAuth(false);
    }
  };

  const registerEmail = async (name: string, email: string, pass: string) => {
    setLoadingAuth(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(cred.user, { displayName: name });
      
      const userDocRef = doc(db, 'users', cred.user.uid);
      await setDoc(userDocRef, {
        uid: cred.user.uid,
        name: name,
        email: email,
        photoURL: '',
        role: 'Admin',
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        active: true
      });
    } catch (err) {
      console.warn('Erro no registro de usuário:', err);
      throw err;
    } finally {
      setLoadingAuth(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setActiveTab('Dashboard');
  };

  const triggerSeed = async () => {
    await seedInitialDataIfEmpty();
  };

  return (
    <CRMContext.Provider
      value={{
        user,
        loadingAuth,
        loadingData,
        activeTab,
        setActiveTab,
        trucks,
        truckEvents,
        employees,
        employeeEvents,
        leads,
        customers,
        calendarEvents,
        dashboardPeriod,
        setDashboardPeriod,
        customDateRange,
        setCustomDateRange,
        dashboardTruckFilter,
        setDashboardTruckFilter,
        dashboardEmployeeFilter,
        setDashboardEmployeeFilter,
        loginGuest,
        logout,
        loginEmail,
        registerEmail,
        triggerSeed,
        bookingLead,
        setBookingLead,
        addTruck,
        deleteTruck,
        toast,
        showToast,
        confirmDialog,
        showConfirm,
        setConfirmDialog
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};

export const useCRM = () => {
  const context = useContext(CRMContext);
  if (!context) {
    throw new Error('useCRM must be used within a CRMProvider');
  }
  return context;
};
