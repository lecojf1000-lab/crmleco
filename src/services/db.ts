/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  Truck,
  TruckEvent,
  Employee,
  EmployeeEvent,
  CalendarEvent,
  Lead,
  Customer,
  TruckId
} from '../types';

// Helper to convert Firebase data or generate IDs
const createId = () => Math.random().toString(36).substring(2, 15);

// Coleções
const TRUCKS_COLL = 'trucks';
const TRUCK_EVENTS_COLL = 'truck_events';
const EMPLOYEES_COLL = 'employees';
const EMPLOYEE_EVENTS_COLL = 'employee_events';
const CALENDAR_COLL = 'calendar';
const LEADS_COLL = 'leads';
const CUSTOMERS_COLL = 'customers';

// Seed Initial Data
export async function seedInitialDataIfEmpty() {
  return;
}

async function oldSeed() {
  try {
    // 1. Guarantee both trucks exist
    const defaultTrucks: Truck[] = [
      {
        id: 'sprinter',
        name: 'Mercedes Sprinter',
        plate: 'LCO-4160',
        model: 'Mercedes Sprinter',
        imageUrl: 'https://i.postimg.cc/XYzVpWM7/Captura-de-tela-2026-06-18-193704.png'
      },
      {
        id: 'iveco',
        name: 'Iveco',
        plate: 'LCO-3514',
        model: 'Iveco',
        imageUrl: 'https://i.postimg.cc/tJM6BfZ5/Captura-de-tela-2026-06-18-193643.png'
      }
    ];

    for (const t of defaultTrucks) {
      const docRef = doc(db, TRUCKS_COLL, t.id);
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        console.log(`Seeding missing truck: ${t.name}`);
        await setDoc(docRef, t);
      }
    }

    const trucksSnap = await getDocs(collection(db, TRUCKS_COLL));
    // Check if the rest of the data needs seeding by checking calendar collection
    const calendarSnap = await getDocs(collection(db, CALENDAR_COLL));
    if (!calendarSnap.empty) {
      console.log('Database already has calendar events. Skipping detailed seed.');
      return;
    }

    console.log('Seeding initial data...');

    // 2. Seed Employees
    const defaultEmployees: Employee[] = [
      {
        id: 'emp_carlos',
        name: 'Carlos Souza',
        phone: '(11) 98111-2222',
        role: 'Motorista Sprinter',
        observations: 'Excelente motorista, cuidadoso com a carga.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'emp_ana',
        name: 'Ana Silva',
        phone: '(11) 98222-3333',
        role: 'Motorista Iveco',
        observations: 'Muito pontual e organizada com notas fiscais.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'emp_marcos',
        name: 'Marcos Lima',
        phone: '(11) 98333-4444',
        role: 'Ajudante Geral',
        observations: 'Ágil no carregamento e descarregamento.',
        createdAt: new Date().toISOString()
      }
    ];

    for (const emp of defaultEmployees) {
      await setDoc(doc(db, EMPLOYEES_COLL, emp.id), emp);
    }

    // 3. Seed Truck Events (Expenses)
    const today = new Date();
    const formatDate = (daysAgo: number) => {
      const d = new Date();
      d.setDate(today.getDate() - daysAgo);
      return d.toISOString().split('T')[0];
    };

    const defaultTruckEvents: TruckEvent[] = [
      {
        id: 'evt_t1',
        truckId: 'sprinter',
        type: 'Manutenção',
        title: 'Revisão dos 50k km',
        description: 'Troca de pastilhas de freio e filtros de ar',
        value: 1200,
        date: formatDate(10),
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_t2',
        truckId: 'sprinter',
        type: 'Combustível',
        title: 'Abastecimento Diesel S10',
        description: 'Posto Graal - Rod. Bandeirantes',
        value: 450,
        date: formatDate(3),
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_t3',
        truckId: 'iveco',
        type: 'Pneu',
        title: 'Troca de 2 Pneus Dianteiros',
        description: 'Pneus Pirelli Chrono 2',
        value: 1800,
        date: formatDate(15),
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_t4',
        truckId: 'iveco',
        type: 'Combustível',
        title: 'Abastecimento Diesel S10',
        description: 'Posto Petrobras',
        value: 520,
        date: formatDate(1),
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_t5',
        truckId: 'sprinter',
        type: 'Lavagem',
        title: 'Ducha e Higienização interna',
        description: 'Lava rápido Bandeira',
        value: 120,
        date: formatDate(5),
        createdAt: new Date().toISOString()
      }
    ];

    for (const evt of defaultTruckEvents) {
      await setDoc(doc(db, TRUCK_EVENTS_COLL, evt.id), evt);
    }

    // 4. Seed Employee Events (Salaries/Payments)
    const defaultEmployeeEvents: EmployeeEvent[] = [
      {
        id: 'evt_e1',
        employeeId: 'emp_carlos',
        description: 'Diária de viagem - Rota RJ x SP',
        value: 350,
        date: formatDate(4),
        period: '05/07 a 06/07',
        observations: 'Viagem tranquila sem intercorrências.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_e2',
        employeeId: 'emp_ana',
        description: 'Diária de viagem - Rota Curitiba x SP',
        value: 400,
        date: formatDate(8),
        period: '01/07 a 02/07',
        observations: 'Frete concluído com antecedência.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_e3',
        employeeId: 'emp_marcos',
        description: 'Pagamento semanal ajudante',
        value: 600,
        date: formatDate(2),
        period: '01/07 a 05/07',
        observations: 'Semanal padrão acordado.',
        createdAt: new Date().toISOString()
      }
    ];

    for (const evt of defaultEmployeeEvents) {
      await setDoc(doc(db, EMPLOYEE_EVENTS_COLL, evt.id), evt);
    }

    // 5. Seed Leads (Trello Kanban Card structure)
    const defaultLeads: Lead[] = [
      {
        id: 'lead_1',
        name: 'Roberto Santos',
        phone: '(11) 98765-4321',
        city: 'São Paulo',
        leadSource: 'WhatsApp',
        priority: 'Alta',
        temperature: '🔥 Quente',
        origin: 'Pinheiros, São Paulo - SP',
        destination: 'Ipanema, Rio de Janeiro - RJ',
        desiredDate: formatDate(-5),
        desiredTime: '08:00',
        transportItems: 'Sofá de 3 lugares, 2 camas e cerca de 15 caixas',
        itemsQuantity: 'Aproximadamente 20 itens',
        needsHelper: 'Sim',
        estimatedValue: 3500,
        status: 'Novo Lead',
        observations: 'Cliente quer levar sofá de 3 lugares, 2 camas e cerca de 15 caixas. Precisa de ajudante.',
        history: [{ date: formatDate(2), text: 'Lead cadastrado via formulário web.' }],
        createdAt: new Date().toISOString()
      },
      {
        id: 'lead_2',
        name: 'Construções Silva',
        phone: '(11) 91234-5678',
        city: 'Campinas',
        leadSource: 'Instagram',
        priority: 'Média',
        temperature: '🌤 Morno',
        origin: 'Moema, São Paulo - SP',
        destination: 'Campinas - SP',
        desiredDate: formatDate(-2),
        desiredTime: '10:00',
        transportItems: '50 sacos de gesso e ferramentas',
        itemsQuantity: '55 itens',
        needsHelper: 'Não',
        estimatedValue: 1200,
        status: 'Negociação',
        negotiationReason: 'Solicitou desconto',
        observations: 'Entrega de 50 sacos de gesso e ferramentas. Cliente solicitou Iveco pela capacidade de peso.',
        history: [
          { date: formatDate(4), text: 'Lead criado.' },
          { date: formatDate(3), text: 'Primeiro contato realizado. Cliente solicitou orçamento para o dia 12/07.' }
        ],
        createdAt: new Date().toISOString()
      },
      {
        id: 'lead_3',
        name: 'Clara Melo',
        phone: '(11) 97777-8888',
        city: 'Santo André',
        leadSource: 'Indicação',
        priority: 'Baixa',
        temperature: '❄ Frio',
        origin: 'Santo André - SP',
        destination: 'São Bernardo do Campo - SP',
        desiredDate: formatDate(-1),
        desiredTime: '13:00',
        transportItems: 'Móveis leves residenciais',
        itemsQuantity: '10 itens',
        needsHelper: 'Não',
        estimatedValue: 800,
        status: 'Orçamento Enviado',
        quoteSentDate: formatDate(5), // 5 days ago -> Will trigger visual warning (>3 days stale)
        observations: 'Apenas móveis leves. Mercedes Sprinter atende perfeitamente.',
        history: [
          { date: formatDate(3), text: 'Contato inicial.' },
          { date: formatDate(2), text: 'Orçamento de R$ 800,00 enviado por WhatsApp.' }
        ],
        createdAt: new Date().toISOString()
      },
      {
        id: 'lead_4',
        name: 'Supermercados Pão de Ouro',
        phone: '(11) 99999-0000',
        city: 'Guarulhos',
        leadSource: 'Site',
        priority: 'Urgente',
        temperature: '🔥 Quente',
        origin: 'CD Guarulhos - SP',
        destination: 'Loja Jardins, São Paulo - SP',
        desiredDate: formatDate(-3),
        desiredTime: '06:00',
        transportItems: 'Pallets de bebidas e engradados',
        itemsQuantity: '12 pallets',
        needsHelper: 'Não',
        estimatedValue: 1500,
        status: 'Qualificação',
        observations: 'Transporte de pallets de bebidas. Necessita motorista experiente para doca.',
        history: [
          { date: formatDate(5), text: 'Lead gerado por indicação.' },
          { date: formatDate(4), text: 'Enviado proposta de frete avulso por R$ 1.500,00.' }
        ],
        createdAt: new Date().toISOString()
      }
    ];

    for (const l of defaultLeads) {
      await setDoc(doc(db, LEADS_COLL, l.id), l);
    }

    // 6. Seed Calendar Events (Freights in different status)
    const defaultCalendarEvents: CalendarEvent[] = [
      {
        id: 'evt_c1',
        clientName: 'Fernando Henrique',
        clientPhone: '(11) 96543-2109',
        origin: 'Osasco - SP',
        destination: 'Sorocaba - SP',
        date: formatDate(-1), // Tomorrow
        time: '08:00',
        value: 1400,
        observations: 'Transporte de eletrodomésticos novos. Carga frágil.',
        employeeId: 'emp_carlos',
        truckId: 'sprinter',
        status: 'Agendado',
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_c2',
        clientName: 'Alimentos Sul S/A',
        clientPhone: '(51) 95555-4444',
        origin: 'Barueri - SP',
        destination: 'Souto Maior, São Paulo - SP',
        date: formatDate(0), // Today
        time: '14:30',
        value: 950,
        observations: 'Transporte de caixas de alimentos secos. Doca livre para descarga.',
        employeeId: 'emp_ana',
        truckId: 'iveco',
        status: 'Em andamento',
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_c3',
        clientName: 'Gisele Bündchen Store',
        clientPhone: '(11) 91111-2222',
        origin: 'Bom Retiro, São Paulo - SP',
        destination: 'Shopping Morumbi, São Paulo - SP',
        date: formatDate(2), // 2 days ago
        time: '09:00',
        value: 1100,
        observations: 'Araras de roupas e cabides para inauguração de loja.',
        employeeId: 'emp_carlos',
        truckId: 'sprinter',
        status: 'Concluído',
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_c4',
        clientName: 'Distribuidora Fenix',
        clientPhone: '(11) 93333-7777',
        origin: 'Guarulhos - SP',
        destination: 'Atibaia - SP',
        date: formatDate(7), // 7 days ago
        time: '10:00',
        value: 1900,
        observations: 'Pallets de embalagens plásticas.',
        employeeId: 'emp_ana',
        truckId: 'iveco',
        status: 'Concluído',
        createdAt: new Date().toISOString()
      },
      {
        id: 'evt_c5',
        clientName: 'Juliana Paes Mudanças',
        clientPhone: '(21) 98888-9999',
        origin: 'Niterói - RJ',
        destination: 'Ubatuba - SP',
        date: formatDate(12), // 12 days ago
        time: '06:00',
        value: 4800,
        observations: 'Mudança residencial completa. Ajudantes locais contratados.',
        employeeId: 'emp_carlos',
        truckId: 'sprinter',
        status: 'Concluído',
        createdAt: new Date().toISOString()
      }
    ];

    for (const e of defaultCalendarEvents) {
      await setDoc(doc(db, CALENDAR_COLL, e.id), e);
    }

    // 7. Seed Customers (Those with completed freights)
    const defaultCustomers: Customer[] = [
      {
        id: 'cust_gisele',
        name: 'Gisele Bündchen Store',
        phone: '(11) 91111-2222',
        totalRevenue: 1100,
        freightCount: 1,
        lastFreightDate: formatDate(2),
        history: [
          {
            date: formatDate(2),
            type: 'Frete Concluído',
            value: 1100,
            description: 'Transporte de araras de roupas de Bom Retiro para Shopping Morumbi.'
          }
        ],
        createdAt: new Date().toISOString()
      },
      {
        id: 'cust_fenix',
        name: 'Distribuidora Fenix',
        phone: '(11) 93333-7777',
        totalRevenue: 1900,
        freightCount: 1,
        lastFreightDate: formatDate(7),
        history: [
          {
            date: formatDate(7),
            type: 'Frete Concluído',
            value: 1900,
            description: 'Transporte de pallets de embalagens plásticas de Guarulhos para Atibaia.'
          }
        ],
        createdAt: new Date().toISOString()
      },
      {
        id: 'cust_juliana',
        name: 'Juliana Paes Mudanças',
        phone: '(21) 98888-9999',
        totalRevenue: 4800,
        freightCount: 1,
        lastFreightDate: formatDate(12),
        history: [
          {
            date: formatDate(12),
            type: 'Frete Concluído',
            value: 4800,
            description: 'Mudança residencial completa de Niterói para Ubatuba.'
          }
        ],
        createdAt: new Date().toISOString()
      }
    ];

    for (const cust of defaultCustomers) {
      await setDoc(doc(db, CUSTOMERS_COLL, cust.id), cust);
    }

    console.log('Seeding complete!');
  } catch (err) {
    console.error('Error seeding data:', err);
  }
}

// ------------------- TRUCKS & TRUCK EVENTS -------------------
export async function getTrucks(): Promise<Truck[]> {
  const snap = await getDocs(collection(db, TRUCKS_COLL));
  return snap.docs.map((d) => d.data() as Truck);
}

export async function addTruck(truck: Omit<Truck, 'id'>): Promise<Truck> {
  const id = 'truck_' + createId();
  const newTruck: Truck = {
    ...truck,
    id
  };
  await setDoc(doc(db, TRUCKS_COLL, id), newTruck);
  return newTruck;
}

export async function deleteTruck(id: string): Promise<void> {
  await deleteDoc(doc(db, TRUCKS_COLL, id));
}

export async function getTruckEvents(truckId?: TruckId): Promise<TruckEvent[]> {
  const collRef = collection(db, TRUCK_EVENTS_COLL);
  const snap = await getDocs(collRef);
  let events = snap.docs.map((d) => d.data() as TruckEvent);
  if (truckId) {
    events = events.filter((e) => e.truckId === truckId);
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}

export async function addTruckEvent(event: Omit<TruckEvent, 'id' | 'createdAt'>): Promise<TruckEvent> {
  const id = 'evt_' + createId();
  const newEvent: TruckEvent = {
    ...event,
    id,
    createdAt: new Date().toISOString()
  };
  await setDoc(doc(db, TRUCK_EVENTS_COLL, id), newEvent);
  return newEvent;
}

export async function deleteTruckEvent(id: string): Promise<void> {
  await deleteDoc(doc(db, TRUCK_EVENTS_COLL, id));
}

// ------------------- EMPLOYEES & EMPLOYEE EVENTS -------------------
export async function getEmployees(): Promise<Employee[]> {
  const snap = await getDocs(collection(db, EMPLOYEES_COLL));
  return snap.docs.map((d) => d.data() as Employee);
}

export async function addEmployee(employee: Omit<Employee, 'id' | 'createdAt'>): Promise<Employee> {
  const id = 'emp_' + createId();
  const newEmployee: Employee = {
    ...employee,
    id,
    createdAt: new Date().toISOString()
  };
  await setDoc(doc(db, EMPLOYEES_COLL, id), newEmployee);
  return newEmployee;
}

export async function getEmployeeEvents(employeeId?: string): Promise<EmployeeEvent[]> {
  const snap = await getDocs(collection(db, EMPLOYEE_EVENTS_COLL));
  let events = snap.docs.map((d) => d.data() as EmployeeEvent);
  if (employeeId) {
    events = events.filter((e) => e.employeeId === employeeId);
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}

export async function addEmployeeEvent(event: Omit<EmployeeEvent, 'id' | 'createdAt'>): Promise<EmployeeEvent> {
  const id = 'evt_e_' + createId();
  const newEvent: EmployeeEvent = {
    ...event,
    id,
    createdAt: new Date().toISOString()
  };
  await setDoc(doc(db, EMPLOYEE_EVENTS_COLL, id), newEvent);
  return newEvent;
}

export async function deleteEmployeeEvent(id: string): Promise<void> {
  await deleteDoc(doc(db, EMPLOYEE_EVENTS_COLL, id));
}

// ------------------- LEADS -------------------
export async function getLeads(): Promise<Lead[]> {
  const snap = await getDocs(collection(db, LEADS_COLL));
  return snap.docs.map((d) => d.data() as Lead);
}

export async function addLead(lead: Omit<Lead, 'id' | 'createdAt' | 'history'>): Promise<Lead> {
  const id = 'lead_' + createId();
  const newLead: Lead = {
    ...lead,
    id,
    history: [{ date: new Date().toISOString().split('T')[0], text: 'Lead cadastrado.' }],
    createdAt: new Date().toISOString()
  };
  await setDoc(doc(db, LEADS_COLL, id), newLead);
  return newLead;
}

export async function updateLead(id: string, updates: Partial<Lead>): Promise<void> {
  await updateDoc(doc(db, LEADS_COLL, id), updates);
}

export async function deleteLead(id: string): Promise<void> {
  await deleteDoc(doc(db, LEADS_COLL, id));
}

// ------------------- CUSTOMERS -------------------
export async function getCustomers(): Promise<Customer[]> {
  const snap = await getDocs(collection(db, CUSTOMERS_COLL));
  return snap.docs.map((d) => d.data() as Customer);
}

export async function upsertCustomerFromFreight(clientName: string, clientPhone: string, date: string, value: number, desc: string): Promise<void> {
  // Let's find customer by name/phone or generate a consistent ID
  const custId = 'cust_' + clientPhone.replace(/\D/g, '') || 'cust_' + createId();
  const docRef = doc(db, CUSTOMERS_COLL, custId);
  const docSnap = await getDoc(docRef);

  const historyItem = {
    date,
    type: 'Frete Concluído',
    value,
    description: desc
  };

  if (docSnap.exists()) {
    const data = docSnap.data() as Customer;
    // Check if we already registered this specific event to prevent duplication
    const eventAlreadyAdded = data.history?.some((h) => h.date === date && h.value === value && h.description === desc);
    if (!eventAlreadyAdded) {
      await updateDoc(docRef, {
        totalRevenue: data.totalRevenue + value,
        freightCount: data.freightCount + 1,
        lastFreightDate: date,
        history: [historyItem, ...(data.history || [])]
      });
    }
  } else {
    const newCustomer: Customer = {
      id: custId,
      name: clientName,
      phone: clientPhone,
      totalRevenue: value,
      freightCount: 1,
      lastFreightDate: date,
      history: [historyItem],
      createdAt: new Date().toISOString()
    };
    await setDoc(docRef, newCustomer);
  }
}

// ------------------- CALENDAR / FREIGHT EVENTS -------------------
export async function getCalendarEvents(): Promise<CalendarEvent[]> {
  const snap = await getDocs(collection(db, CALENDAR_COLL));
  return snap.docs.map((d) => d.data() as CalendarEvent);
}

export async function addCalendarEvent(event: Omit<CalendarEvent, 'id' | 'createdAt'>): Promise<CalendarEvent> {
  const id = 'evt_c_' + createId();
  const newEvent: CalendarEvent = {
    ...event,
    id,
    createdAt: new Date().toISOString()
  };
  await setDoc(doc(db, CALENDAR_COLL, id), newEvent);

  // If this came from a lead, keep their status in sync
  if (event.leadId) {
    let leadStatus: 'Novo Lead' | 'Qualificação' | 'Orçamento Enviado' | 'Negociação' | 'Frete Confirmado' | 'Em Execução' | 'Concluído' | 'Perdido' = 'Frete Confirmado';
    if (event.status === 'Concluído') {
      leadStatus = 'Concluído';
      await upsertCustomerFromFreight(
        event.clientName,
        event.clientPhone,
        event.date,
        event.value,
        `Frete de ${event.origin} para ${event.destination}`
      );
    } else if (event.status === 'Em andamento') {
      leadStatus = 'Em Execução';
    } else if (event.status === 'Cancelado') {
      leadStatus = 'Perdido';
    }

    const leadHistoryItem = {
      date: new Date().toISOString().split('T')[0],
      text: `Frete agendado na Agenda do CRM. Status: "${event.status}".`
    };

    const leadSnap = await getDoc(doc(db, LEADS_COLL, event.leadId));
    const currentLeadData = leadSnap.exists() ? leadSnap.data() as Lead : null;
    const history = currentLeadData ? [leadHistoryItem, ...(currentLeadData.history || [])] : [leadHistoryItem];

    await updateLead(event.leadId, {
      status: leadStatus,
      origin: event.origin,
      destination: event.destination,
      estimatedValue: event.value,
      history,
      updatedAt: new Date().toISOString()
    });
  }

  return newEvent;
}

export async function removeFreightFromCustomer(clientPhone: string, date: string, value: number, desc: string): Promise<void> {
  const custId = 'cust_' + clientPhone.replace(/\D/g, '');
  const docRef = doc(db, CUSTOMERS_COLL, custId);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const data = docSnap.data() as Customer;
    const history = data.history || [];
    const index = history.findIndex((h) => h.date === date && h.value === value && h.description === desc);
    if (index !== -1) {
      const updatedHistory = [...history];
      updatedHistory.splice(index, 1);
      const newRevenue = Math.max(0, data.totalRevenue - value);
      const newCount = Math.max(0, data.freightCount - 1);
      await updateDoc(docRef, {
        totalRevenue: newRevenue,
        freightCount: newCount,
        history: updatedHistory
      });
    }
  }
}

export async function updateCalendarEvent(id: string, updates: Partial<CalendarEvent>): Promise<void> {
  const docRef = doc(db, CALENDAR_COLL, id);
  const docSnap = await getDoc(docRef);
  if (!docSnap.exists()) return;

  const oldEvent = docSnap.data() as CalendarEvent;
  await updateDoc(docRef, updates);

  const finalEvent = { ...oldEvent, ...updates };

  // If status changed and there's a leadId, keep lead in sync
  if (finalEvent.leadId && updates.status && updates.status !== oldEvent.status) {
    let leadStatus: 'Novo Lead' | 'Qualificação' | 'Orçamento Enviado' | 'Negociação' | 'Frete Confirmado' | 'Em Execução' | 'Concluído' | 'Perdido' = 'Frete Confirmado';
    if (updates.status === 'Concluído') {
      leadStatus = 'Concluído';
    } else if (updates.status === 'Em andamento') {
      leadStatus = 'Em Execução';
    } else if (updates.status === 'Cancelado') {
      leadStatus = 'Perdido';
    }

    const leadHistoryItem = {
      date: new Date().toISOString().split('T')[0],
      text: `Status do frete na Agenda alterado de "${oldEvent.status}" para "${updates.status}". Lead movido para "${leadStatus}".`
    };

    const leadSnap = await getDoc(doc(db, LEADS_COLL, finalEvent.leadId));
    const currentLeadData = leadSnap.exists() ? leadSnap.data() as Lead : null;
    const history = currentLeadData ? [leadHistoryItem, ...(currentLeadData.history || [])] : [leadHistoryItem];

    await updateLead(finalEvent.leadId, {
      status: leadStatus,
      history,
      updatedAt: new Date().toISOString()
    });
  }

  // Handle customer history logic on status or value change
  const oldWasConcluido = oldEvent.status === 'Concluído';
  const newIsConcluido = finalEvent.status === 'Concluído';

  if (oldWasConcluido && !newIsConcluido) {
    // Transitioned away from Concluído: remove from customer
    await removeFreightFromCustomer(
      oldEvent.clientPhone,
      oldEvent.date,
      oldEvent.value,
      `Frete de ${oldEvent.origin} para ${oldEvent.destination}`
    );
  } else if (!oldWasConcluido && newIsConcluido) {
    // Transitioned to Concluído: add to customer
    await upsertCustomerFromFreight(
      finalEvent.clientName,
      finalEvent.clientPhone,
      finalEvent.date,
      finalEvent.value,
      `Frete de ${finalEvent.origin} para ${finalEvent.destination}`
    );
  } else if (oldWasConcluido && newIsConcluido) {
    // Both concluded, check if critical values changed
    const valueChanged = oldEvent.value !== finalEvent.value;
    const pathChanged = oldEvent.origin !== finalEvent.origin || oldEvent.destination !== finalEvent.destination;
    const dateChanged = oldEvent.date !== finalEvent.date;

    if (valueChanged || pathChanged || dateChanged) {
      // Remove old, add new
      await removeFreightFromCustomer(
        oldEvent.clientPhone,
        oldEvent.date,
        oldEvent.value,
        `Frete de ${oldEvent.origin} para ${oldEvent.destination}`
      );
      await upsertCustomerFromFreight(
        finalEvent.clientName,
        finalEvent.clientPhone,
        finalEvent.date,
        finalEvent.value,
        `Frete de ${finalEvent.origin} para ${finalEvent.destination}`
      );
    }
  }
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  const docRef = doc(db, CALENDAR_COLL, id);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    const event = docSnap.data() as CalendarEvent;
    if (event.status === 'Concluído') {
      await removeFreightFromCustomer(
        event.clientPhone,
        event.date,
        event.value,
        `Frete de ${event.origin} para ${event.destination}`
      );
    }
  }
  await deleteDoc(docRef);
}

// ------------------- NEW CRM CRUD ACTIONS -------------------

export async function updateTruck(id: string, updates: Partial<Truck>): Promise<void> {
  await updateDoc(doc(db, TRUCKS_COLL, id), updates);
}

export async function updateTruckEvent(id: string, updates: Partial<TruckEvent>): Promise<void> {
  await updateDoc(doc(db, TRUCK_EVENTS_COLL, id), updates);
}

export async function updateEmployee(id: string, updates: Partial<Employee>): Promise<void> {
  await updateDoc(doc(db, EMPLOYEES_COLL, id), updates);
}

export async function deleteEmployee(id: string): Promise<void> {
  await deleteDoc(doc(db, EMPLOYEES_COLL, id));
  const snap = await getDocs(query(collection(db, EMPLOYEE_EVENTS_COLL), where('employeeId', '==', id)));
  if (!snap.empty) {
    const batch = writeBatch(db);
    snap.docs.forEach((d) => {
      batch.delete(doc(db, EMPLOYEE_EVENTS_COLL, d.id));
    });
    await batch.commit();
  }
}

export async function updateEmployeeEvent(id: string, updates: Partial<EmployeeEvent>): Promise<void> {
  await updateDoc(doc(db, EMPLOYEE_EVENTS_COLL, id), updates);
}

export async function updateCustomer(id: string, updates: Partial<Customer>): Promise<void> {
  await updateDoc(doc(db, CUSTOMERS_COLL, id), updates);
}

export async function deleteCustomer(id: string): Promise<void> {
  await deleteDoc(doc(db, CUSTOMERS_COLL, id));
}
