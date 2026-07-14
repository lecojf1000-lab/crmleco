/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../contexts/CRMContext';
import {
  Users,
  Award,
  DollarSign,
  TrendingUp,
  Activity,
  Plus,
  Phone,
  Calendar,
  X,
  Sparkles,
  FileText,
  Clock,
  UserPlus,
  ArrowUpRight,
  Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { addEmployee, addEmployeeEvent, deleteEmployeeEvent, updateEmployee, deleteEmployee, updateEmployeeEvent } from '../services/db';
import { Employee, EmployeeEvent, CalendarEvent } from '../types';
import { formatBRL, getTodayDateString, isDateInPeriod } from '../utils/date';
import { PeriodFilter } from './PremiumFilters';

export default function FuncionariosView() {
  const {
    employees,
    employeeEvents,
    calendarEvents,
    dashboardPeriod,
    setDashboardPeriod,
    customDateRange,
    setCustomDateRange,
    showToast,
    showConfirm
  } = useCRM();

  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [isNewDialogOpen, setIsNewDialogOpen] = useState(false);
  const [isPayDialogOpen, setIsPayDialogOpen] = useState(false);
  const [isEditingEmployee, setIsEditingEmployee] = useState(false);
  const [editingEmployeeEventId, setEditingEmployeeEventId] = useState<string | null>(null);

  // Chart Metric toggle filter
  const [metricFilter, setMetricFilter] = useState<'freights' | 'revenue' | 'received'>('freights');

  // New Employee Form States
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [empObservations, setEmpObservations] = useState('');

  // Payment Form States
  const [payDescription, setPayDescription] = useState('');
  const [payValue, setPayValue] = useState(0);
  const [payDate, setPayDate] = useState(getTodayDateString());
  const [payPeriod, setPayPeriod] = useState('');
  const [payObservations, setPayObservations] = useState('');

  // NEW Integration States
  const [payType, setPayType] = useState<'payment' | 'freight'>('payment');
  const [selectedFreightIds, setSelectedFreightIds] = useState<string[]>([]);
  const [relatedFreightIds, setRelatedFreightIds] = useState<string[]>([]);
  const [freightSearch, setFreightSearch] = useState('');
  const [viewingFreightDetails, setViewingFreightDetails] = useState<CalendarEvent | null>(null);

  const freightsForSelectedDate = useMemo(() => {
    if (!payDate) return [];
    return calendarEvents.filter((f) => f.date === payDate);
  }, [calendarEvents, payDate]);

  // Filter collections based on period
  const filteredCalendarEvents = useMemo(() => {
    return calendarEvents.filter((e) => isDateInPeriod(e.date, dashboardPeriod, customDateRange));
  }, [calendarEvents, dashboardPeriod, customDateRange]);

  const filteredEmployeeEvents = useMemo(() => {
    return employeeEvents.filter((e) => isDateInPeriod(e.date, dashboardPeriod, customDateRange));
  }, [employeeEvents, dashboardPeriod, customDateRange]);

  // Calculations for Employees Dashboard (Stats)
  const employeeStats = useMemo(() => {
    const statsMap: {
      [id: string]: {
        name: string;
        role: string;
        phone: string;
        freightCount: number;
        revenueGenerated: number;
        paymentsReceived: number;
        paymentsCount: number;
        freightReceived: number;
        lastFreightDate: string;
        daysWorked: number;
        uniqueFreightDates: Set<string>;
      };
    } = {};

    // Initialize map with all active employees
    employees.forEach((emp) => {
      statsMap[emp.id] = {
        name: emp.name,
        role: emp.role,
        phone: emp.phone,
        freightCount: 0,
        revenueGenerated: 0,
        paymentsReceived: 0,
        paymentsCount: 0,
        freightReceived: 0,
        lastFreightDate: '',
        daysWorked: 0,
        uniqueFreightDates: new Set<string>()
      };
    });

    // Completed freights in the selected period
    const completedFreights = filteredCalendarEvents.filter((e) => e.status === 'Concluído');

    completedFreights.forEach((evt) => {
      // Find all employees associated with this completed freight
      // 1. The primary driver
      const primaryEmpId = evt.employeeId;
      
      // 2. Any employee linked through an employeeEvent
      const linkedEmpIds = filteredEmployeeEvents
        .filter((ee) => ee.isFreight && ee.freightIds?.includes(evt.id))
        .map((ee) => ee.employeeId);

      // Unique set of employees for this freight
      const associatedEmpIds = Array.from(new Set([
        ...(primaryEmpId ? [primaryEmpId] : []),
        ...linkedEmpIds
      ]));

      associatedEmpIds.forEach((empId) => {
        if (statsMap[empId]) {
          statsMap[empId].freightCount += 1;
          statsMap[empId].revenueGenerated += evt.value || 0;
          statsMap[empId].uniqueFreightDates.add(evt.date);
          if (!statsMap[empId].lastFreightDate || evt.date > statsMap[empId].lastFreightDate) {
            statsMap[empId].lastFreightDate = evt.date;
          }
        }
      });
    });

    // Sum all payments/salary events and freight payments
    filteredEmployeeEvents.forEach((evt) => {
      const empId = evt.employeeId;
      if (empId && statsMap[empId]) {
        statsMap[empId].paymentsReceived += evt.value || 0;
        statsMap[empId].paymentsCount += 1;
        if (evt.isFreight) {
          statsMap[empId].freightReceived += evt.value || 0;
        }
      }
    });

    const statsList = Object.keys(statsMap).map((id) => {
      const empStats = statsMap[id];
      empStats.daysWorked = empStats.uniqueFreightDates.size;
      return {
        id,
        ...empStats
      };
    });

    // Find top driver by freight count (Campeão de Entregas)
    const topByWork = [...statsList].sort((a, b) => b.freightCount - a.freightCount)[0] || null;
    
    // Find top driver by revenue generated (Destaque Financeiro)
    const topByRevenue = [...statsList].sort((a, b) => b.revenueGenerated - a.revenueGenerated)[0] || null;
    
    // Find top driver by received payments
    const topByReceived = [...statsList].sort((a, b) => b.paymentsReceived - a.paymentsReceived)[0] || null;

    return {
      statsList,
      topByWork,
      topByRevenue,
      topByReceived,
      totalPayments: filteredEmployeeEvents.reduce((sum, e) => sum + (e.value || 0), 0),
      totalFreightsCount: completedFreights.length
    };
  }, [employees, filteredEmployeeEvents, filteredCalendarEvents]);

  // Selected Employee Details Calculations
  const selectedEmployeeEvents = useMemo(() => {
    if (!selectedEmployee) return [];
    return filteredEmployeeEvents
      .filter((e) => e.employeeId === selectedEmployee.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredEmployeeEvents, selectedEmployee]);

  const selectedEmployeeFreightsHistory = useMemo(() => {
    if (!selectedEmployee) return [];
    
    // Find all employeeEvents of this employee that are freights
    const empFreightEvents = employeeEvents.filter(
      (ee) => ee.employeeId === selectedEmployee.id && ee.isFreight
    );

    return calendarEvents
      .filter((evt) => {
        const isPrimary = evt.employeeId === selectedEmployee.id;
        const isLinked = empFreightEvents.some((ee) => ee.freightIds?.includes(evt.id));
        return isPrimary || isLinked;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [calendarEvents, employeeEvents, selectedEmployee]);

  const selectedEmployeeFreights = useMemo(() => {
    if (!selectedEmployee) return [];
    return filteredCalendarEvents
      .filter((e) => e.employeeId === selectedEmployee.id && e.status === 'Concluído')
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredCalendarEvents, selectedEmployee]);

  // Helper to compute value received for a specific freight
  const getFreightValueReceived = (freightId: string) => {
    if (!selectedEmployee) return 0;
    const ee = employeeEvents.find(
      (e) => e.employeeId === selectedEmployee.id && e.isFreight && e.freightIds?.includes(freightId)
    );
    if (!ee) return 0;
    const divisor = ee.freightIds?.length || 1;
    return ee.value / divisor;
  };

  // Filterable freights from the Agenda for the form select
  const selectableFreights = useMemo(() => {
    return calendarEvents
      .filter((evt) => {
        if (freightSearch) {
          const s = freightSearch.toLowerCase();
          return (
            evt.clientName.toLowerCase().includes(s) ||
            evt.origin.toLowerCase().includes(s) ||
            evt.destination.toLowerCase().includes(s)
          );
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [calendarEvents, freightSearch]);

  // Chart comparative data formatting
  const chartData = useMemo(() => {
    return employeeStats.statsList.map((emp) => ({
      name: emp.name,
      freights: emp.freightCount,
      revenue: emp.revenueGenerated,
      received: emp.paymentsReceived
    }));
  }, [employeeStats.statsList]);

  // Custom tooltips for Recharts
  const renderTooltipContent = (props: any) => {
    const { active, payload } = props;
    if (active && payload && payload.length) {
      const data = payload[0];
      const value = data.value;
      const label = data.payload.name;
      
      let formattedValue = '';
      if (metricFilter === 'freights') {
        formattedValue = `${value} fretes`;
      } else {
        formattedValue = formatBRL(value);
      }

      return (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3 shadow-2xl">
          <p className="text-xs font-black text-white">{label}</p>
          <p className="text-xs text-yellow-400 font-bold mt-1">
            {metricFilter === 'freights' ? 'Fretes Realizados: ' : metricFilter === 'revenue' ? 'Valor Faturado: ' : 'Total Recebido: '} 
            {formattedValue}
          </p>
        </div>
      );
    }
    return null;
  };

  // Handle Employee Creation / Editing
  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !role || !phone) {
      alert('Preencha os campos obrigatórios (Nome, Cargo e Telefone)');
      return;
    }

    try {
      if (isEditingEmployee && selectedEmployee) {
        await updateEmployee(selectedEmployee.id, {
          name,
          phone,
          role,
          photoUrl: photoUrl || undefined,
          observations: empObservations || undefined
        });
        setSelectedEmployee(prev => prev ? {
          ...prev,
          name,
          phone,
          role,
          photoUrl: photoUrl || undefined,
          observations: empObservations || undefined
        } : null);
      } else {
        await addEmployee({
          name,
          phone,
          role,
          photoUrl: photoUrl || undefined,
          observations: empObservations || undefined
        });
      }
      setIsNewDialogOpen(false);
      setIsEditingEmployee(false);
      setName('');
      setPhone('');
      setRole('');
      setPhotoUrl('');
      setEmpObservations('');
    } catch (err) {
      console.error('Error saving employee:', err);
    }
  };

  const handleStartEditEmployee = (emp: Employee) => {
    setName(emp.name);
    setPhone(emp.phone);
    setRole(emp.role);
    setPhotoUrl(emp.photoUrl || '');
    setEmpObservations(emp.observations || '');
    setIsEditingEmployee(true);
    setIsNewDialogOpen(true);
  };

  const handleDeleteEmployeeClick = (id: string, empName: string) => {
    showConfirm(
      `Tem certeza de que deseja excluir ${empName}? Esta ação é irreversível e também apagará todas as diárias, eventos e históricos de pagamentos deste colaborador.`,
      async () => {
        try {
          await deleteEmployee(id);
          setSelectedEmployee(null);
          showToast(`Funcionário ${empName} excluído com sucesso!`, 'success');
        } catch (err) {
          console.error(err);
          showToast(`Erro ao excluir o funcionário ${empName}.`, 'error');
        }
      },
      'Excluir Funcionário'
    );
  };

  // Handle Salary/Payment Event Creation
  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployee) return;

    if (payType === 'payment') {
      if (!payDescription || !payValue) {
        alert('Por favor, preencha a Descrição e o Valor Pago');
        return;
      }

      try {
        if (editingEmployeeEventId) {
          await updateEmployeeEvent(editingEmployeeEventId, {
            description: payDescription,
            value: payValue,
            date: payDate,
            period: payPeriod,
            observations: payObservations || undefined,
            isFreight: false,
            freightIds: []
          });
        } else {
          await addEmployeeEvent({
            employeeId: selectedEmployee.id,
            description: payDescription,
            value: payValue,
            date: payDate,
            period: payPeriod,
            observations: payObservations || undefined
          });
        }
        setIsPayDialogOpen(false);
        setPayDescription('');
        setPayValue(0);
        setPayDate(getTodayDateString());
        setPayPeriod('');
        setPayObservations('');
        setEditingEmployeeEventId(null);
      } catch (err) {
        console.error('Error registering payment event:', err);
      }
    } else {
      // Freight mode!
      if (!payValue) {
        alert('Por favor, preencha o Valor recebido pelo funcionário');
        return;
      }
      if (selectedFreightIds.length === 0) {
        alert('Por favor, selecione pelo menos um frete da lista');
        return;
      }

      // Avoid duplicates
      const alreadyRegistered = employeeEvents.find(
        (ee) =>
          ee.id !== editingEmployeeEventId &&
          ee.employeeId === selectedEmployee.id &&
          ee.isFreight &&
          ee.freightIds?.some((id) => selectedFreightIds.includes(id))
      );

      if (alreadyRegistered) {
        alert('Um ou mais dos fretes selecionados já foram registrados para este funcionário!');
        return;
      }

      const selectedFreightsInfo = calendarEvents.filter((f) => selectedFreightIds.includes(f.id));
      const description = selectedFreightsInfo.length === 1
         ? `Frete Realizado: ${selectedFreightsInfo[0].clientName}`
         : `Frete Realizado: ${selectedFreightsInfo.length} serviços`;

      try {
        if (editingEmployeeEventId) {
          await updateEmployeeEvent(editingEmployeeEventId, {
            description,
            value: payValue,
            date: payDate,
            period: '',
            observations: payObservations || undefined,
            isFreight: true,
            freightIds: selectedFreightIds
          });
        } else {
          await addEmployeeEvent({
            employeeId: selectedEmployee.id,
            description,
            value: payValue,
            date: payDate,
            period: '',
            observations: payObservations || undefined,
            isFreight: true,
            freightIds: selectedFreightIds
          });
        }
        setIsPayDialogOpen(false);
        setSelectedFreightIds([]);
        setPayValue(0);
        setPayDate(getTodayDateString());
        setPayObservations('');
        setFreightSearch('');
        setEditingEmployeeEventId(null);
      } catch (err) {
        console.error('Error registering freight event:', err);
      }
    }
  };

  const handleEditPaymentClick = (evt: EmployeeEvent) => {
    setPayDescription(evt.description);
    setPayValue(evt.value);
    setPayDate(evt.date);
    setPayPeriod(evt.period || '');
    setPayObservations(evt.observations || '');
    setPayType(evt.isFreight ? 'freight' : 'payment');
    setSelectedFreightIds(evt.freightIds || []);
    setEditingEmployeeEventId(evt.id);
    setIsPayDialogOpen(true);
  };

  const handleDeletePayment = (id: string) => {
    showConfirm(
      'Tem certeza de que deseja excluir este lançamento?',
      async () => {
        try {
          await deleteEmployeeEvent(id);
          showToast('Lançamento excluído com sucesso!', 'success');
        } catch (err) {
          console.error(err);
          showToast('Erro ao excluir o lançamento.', 'error');
        }
      },
      'Excluir Lançamento'
    );
  };

  return (
    <div className="space-y-12 pb-12 font-sans selection:bg-yellow-400 selection:text-slate-950">
      {/* Header */}
      <div className="bg-slate-900/40 p-6 rounded-3xl border border-slate-900 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-yellow-400" />
            Gestão da Equipe
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Métricas de rendimento individual, diárias de viagens e contratação de pessoal.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-4">
          <div className="w-full sm:w-auto shrink-0">
            <PeriodFilter
              period={dashboardPeriod}
              onChangePeriod={setDashboardPeriod}
              customRange={customDateRange}
              onChangeCustomRange={setCustomDateRange}
            />
          </div>
          <button
            onClick={() => setIsNewDialogOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black rounded-2xl shadow-lg shadow-yellow-400/10 active:scale-95 transition-all h-[42px] mt-auto"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" />
            Novo Funcionário
          </button>
        </div>
      </div>

      {/* ------------------- DESEMPENHO COMPARATIVO BAR CHART (TOP SECTION) ------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base font-black text-white tracking-tight flex items-center gap-2">
              <Activity className="w-5 h-5 text-yellow-400" />
              Desempenho Comparativo da Equipe
            </h3>
            <p className="text-slate-400 text-xs mt-1">
              Análise visual de entregas, faturamento e repasse financeiro de cada colaborador.
            </p>
          </div>

          {/* Interactive Filters Button Group */}
          <div className="flex bg-slate-950/80 p-1 rounded-2xl border border-slate-800/80 self-start sm:self-auto shrink-0">
            <button
              onClick={() => setMetricFilter('freights')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                metricFilter === 'freights'
                  ? 'bg-brand-yellow text-slate-950 shadow-md font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Fretes Concluídos
            </button>
            <button
              onClick={() => setMetricFilter('revenue')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                metricFilter === 'revenue'
                  ? 'bg-brand-blue text-white shadow-md font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Valor Faturado
            </button>
            <button
              onClick={() => setMetricFilter('received')}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
                metricFilter === 'received'
                  ? 'bg-blue-600 text-white shadow-md font-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Total Recebido
            </button>
          </div>
        </div>

        {/* Recharts Bar Chart Wrapper */}
        <div className="w-full h-80 pt-2">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#132d6d" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#88a6d0"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#88a6d0"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => {
                    if (metricFilter === 'freights') return val;
                    if (val >= 1000) return `R$ ${(val / 1000).toFixed(0)}k`;
                    return `R$ ${val}`;
                  }}
                />
                <Tooltip content={renderTooltipContent} cursor={{ fill: '#132d6d', opacity: 0.15 }} />
                <Bar
                  dataKey={metricFilter === 'freights' ? 'freights' : metricFilter === 'revenue' ? 'revenue' : 'received'}
                  radius={[8, 8, 0, 0]}
                  maxBarSize={60}
                >
                  {chartData.map((entry, index) => {
                    let barColor = '#F7C600'; // brand yellow
                    if (metricFilter === 'revenue') barColor = '#0A4EA3'; // brand blue
                    if (metricFilter === 'received') barColor = '#114E99'; // hover brand blue
                    return <Cell key={`cell-${index}`} fill={barColor} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-500 text-xs">
              Nenhum colaborador cadastrado para exibir gráficos.
            </div>
          )}
        </div>
      </div>

      {/* ------------------- CARDS DE RESUMO (MIDDLE SECTION) ------------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Card 1: Top performer by freight count */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[170px]">
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-400/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">Produtividade</span>
            <div className="p-2.5 bg-yellow-400/10 text-yellow-400 rounded-xl border border-yellow-400/20">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider">Quem mais trabalhou</h4>
            <h3 className="text-xl font-black text-white mt-1 truncate">
              {employeeStats.topByWork ? employeeStats.topByWork.name : 'Nenhum'}
            </h3>
            <p className="text-xs text-slate-400 mt-2 font-medium flex items-center gap-1.5">
              <span className="text-yellow-400 font-black">{employeeStats.topByWork?.freightCount || 0}</span> fretes realizados
            </p>
          </div>
        </div>

        {/* Card 2: NEW! Employee who received the most total money */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[170px]">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-400/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">Maior Repasse</span>
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider">Funcionário que mais recebeu</h4>
            <h3 className="text-xl font-black text-white mt-1 truncate">
              {employeeStats.topByReceived ? employeeStats.topByReceived.name : 'Nenhum'}
            </h3>
            <p className="text-xs text-slate-400 mt-1.5 font-bold text-yellow-400">
              {formatBRL(employeeStats.topByReceived?.paymentsReceived || 0)}
            </p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              {employeeStats.topByReceived?.paymentsCount || 0} pagamentos registrados
            </p>
          </div>
        </div>

        {/* Card 3: Total freights count */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[170px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">Volume de Entregas</span>
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total de fretes concluídos</h4>
            <h3 className="text-3xl font-black text-white mt-1">{employeeStats.totalFreightsCount}</h3>
            <p className="text-xs text-slate-500 mt-2 font-medium">Cargas distribuídas com sucesso</p>
          </div>
        </div>

        {/* Card 4: Total payouts to employees */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[170px]">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 text-[11px] font-bold uppercase tracking-wider">Folha de Custos</span>
            <div className="p-2.5 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-4">
            <h4 className="text-xs text-slate-500 font-bold uppercase tracking-wider">Valor total pago</h4>
            <h3 className="text-3xl font-black text-white mt-1">{formatBRL(employeeStats.totalPayments)}</h3>
            <p className="text-xs text-slate-500 mt-2 font-medium">Diárias, bônus e ajudas acumuladas</p>
          </div>
        </div>
      </div>

      {/* ------------------- LIST OF EMPLOYEES (BOTTOM SECTION) ------------------- */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-5 flex items-center gap-2">
          <Users className="w-4.5 h-4.5 text-yellow-400" />
          Relação de Colaboradores Cadastrados
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {employeeStats.statsList.map((emp) => {
            // Find employee profile
            const profile = employees.find((e) => e.id === emp.id);
            const initial = emp.name.substring(0, 2);

            return (
              <div
                key={emp.id}
                onClick={() => {
                  setSelectedEmployee(profile || null);
                  setPayType('payment'); // Reset forms
                }}
                className="p-5 bg-slate-950/40 border border-slate-900 rounded-2xl hover:bg-slate-950/70 hover:border-slate-800 cursor-pointer transition-all flex flex-col justify-between space-y-4"
              >
                <div className="flex items-center gap-3.5">
                  {/* Photo or Initials */}
                  {profile?.photoUrl ? (
                    <img
                      referrerPolicy="no-referrer"
                      src={profile.photoUrl}
                      alt={emp.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-slate-800"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center text-yellow-400 font-extrabold uppercase text-sm">
                      {initial}
                    </div>
                  )}

                  <div className="min-w-0">
                    <h4 className="text-sm font-extrabold text-white truncate">{emp.name}</h4>
                    <span className="text-[10px] text-yellow-400 font-bold uppercase bg-yellow-400/5 px-2 py-0.5 rounded border border-yellow-400/10 inline-block mt-0.5">
                      {emp.role}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-slate-900/60 pt-4 text-xs">
                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider mb-0.5">Total de Fretes</span>
                    <span className="text-white font-black">{emp.freightCount} realizados</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider mb-0.5">Total Recebido</span>
                    <span className="text-yellow-400 font-black">{formatBRL(emp.paymentsReceived)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider mb-0.5">Média por Frete</span>
                    <span className="text-white font-black">
                      {emp.freightCount > 0 ? formatBRL(emp.paymentsReceived / emp.freightCount) : formatBRL(0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider mb-0.5">Último Frete</span>
                    <span className="text-white font-black truncate block">
                      {emp.lastFreightDate ? emp.lastFreightDate.split('-').reverse().join('/') : 'Nenhum'}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs text-slate-500 pt-2 border-t border-slate-900/40">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" /> {emp.phone}
                  </span>
                  <span className="text-[10px] text-yellow-400 font-black flex items-center gap-1 group">
                    Histórico <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ------------------- NEW EMPLOYEE DIALOG ------------------- */}
      <AnimatePresence>
        {isNewDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-black text-white">{isEditingEmployee ? 'Editar Funcionário' : 'Adicionar Novo Funcionário'}</h2>
                  <p className="text-slate-400 text-xs">{isEditingEmployee ? 'Altere as informações do colaborador selecionado' : 'Cadastre motoristas, ajudantes ou pessoal administrativo'}</p>
                </div>
                <button
                  onClick={() => {
                    setIsNewDialogOpen(false);
                    setIsEditingEmployee(false);
                    setName('');
                    setPhone('');
                    setRole('');
                    setPhotoUrl('');
                    setEmpObservations('');
                  }}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateEmployee} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Nome */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-400 mb-1">Nome Completo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Carlos Roberto Souza"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Cargo */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Cargo *</label>
                    <select
                      required
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="" disabled>Selecione um Cargo</option>
                      <option value="Motorista">Motorista</option>
                      <option value="Ajudante">Ajudante</option>
                      <option value="Montador">Montador</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>

                  {/* Telefone */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Telefone / WhatsApp *</label>
                    <input
                      type="text"
                      required
                      placeholder="(11) 98888-7777"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Foto URL opcional */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-400 mb-1">URL da Foto da Perfil (opcional)</label>
                    <input
                      type="text"
                      placeholder="https://images.unsplash.com/photo-..."
                      value={photoUrl}
                      onChange={(e) => setPhotoUrl(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>
                </div>

                {/* Observações */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Observações / Acordos Trabalhistas</label>
                  <textarea
                    rows={3}
                    placeholder="Especifique diárias, bônus acordados, restrições de viagens, etc."
                    value={empObservations}
                    onChange={(e) => setEmpObservations(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors resize-none"
                  />
                </div>

                <div className="flex justify-end gap-3.5 pt-4 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewDialogOpen(false);
                      setIsEditingEmployee(false);
                      setName('');
                      setPhone('');
                      setRole('');
                      setPhotoUrl('');
                      setEmpObservations('');
                    }}
                    className="px-5 py-2.5 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-xl text-xs"
                  >
                    {isEditingEmployee ? 'Salvar Alterações' : 'Confirmar Contratação'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- EMPLOYEE DETAIL POPUP & REGISTER PAYMENT ------------------- */}
      <AnimatePresence>
        {selectedEmployee && (() => {
          const currentStats = employeeStats.statsList.find((s) => s.id === selectedEmployee.id);
          const totalFaturado = selectedEmployeeFreightsHistory.reduce((sum, e) => sum + (e.value || 0), 0);

          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-4xl relative overflow-hidden my-8"
              >
                <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-yellow-400/10 border border-yellow-400/25 flex items-center justify-center text-yellow-400 font-black text-sm uppercase">
                      {selectedEmployee.name.substring(0, 2)}
                    </div>
                    <div>
                      <h2 className="text-base font-black text-white">{selectedEmployee.name}</h2>
                      <p className="text-yellow-400 text-xs font-semibold uppercase">{selectedEmployee.role}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedEmployee(null);
                      setIsPayDialogOpen(false);
                      setPayType('payment');
                    }}
                    className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Layout: Info and Payments list */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  
                  {/* Employee general bio and stats card */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="bg-slate-950/45 border border-slate-900 rounded-2xl p-5 space-y-4">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-900 pb-2">
                        Cadastro do Colaborador
                      </h4>
                      <div className="text-xs space-y-2 text-slate-300">
                        <p><span className="text-slate-500 font-bold">Telefone:</span> {selectedEmployee.phone}</p>
                        <p><span className="text-slate-500 font-bold">Contratado em:</span> {selectedEmployee.createdAt ? selectedEmployee.createdAt.split('T')[0].split('-').reverse().join('/') : 'Início do CRM'}</p>
                        {selectedEmployee.observations && (
                          <div className="bg-slate-900/50 p-2.5 rounded-lg border border-slate-900 mt-2 text-slate-400 italic">
                            "{selectedEmployee.observations}"
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2 pt-3 border-t border-slate-900/55 mt-4">
                          <button
                            onClick={() => handleStartEditEmployee(selectedEmployee)}
                            className="flex-1 py-1.5 text-center text-[10px] font-black text-yellow-400 hover:text-slate-950 hover:bg-yellow-400 border border-yellow-400/25 hover:border-yellow-400 rounded-lg transition-all uppercase tracking-wider"
                          >
                            ✏️ Editar
                          </button>
                          <button
                            onClick={() => handleDeleteEmployeeClick(selectedEmployee.id, selectedEmployee.name)}
                            className="flex-1 py-1.5 text-center text-[10px] font-black text-red-400 hover:text-white hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 rounded-lg transition-all uppercase tracking-wider"
                          >
                            🗑️ Excluir
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Bento Grid Indicators of Performance */}
                    <div className="bg-slate-950/45 border border-slate-900 rounded-2xl p-5 space-y-3.5">
                      <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-900 pb-2">
                        Indicadores de Rendimento
                      </h4>
                      
                      <div className="grid grid-cols-2 gap-3.5">
                        <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-850">
                          <span className="text-[9px] text-slate-500 uppercase font-bold block">Fretes Realizados</span>
                          <span className="text-white font-black text-xs">{currentStats?.freightCount || 0}</span>
                        </div>
                        <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-850">
                          <span className="text-[9px] text-slate-500 uppercase font-bold block">Dias Trabalhados</span>
                          <span className="text-white font-black text-xs">{currentStats?.daysWorked || 0} d</span>
                        </div>
                        <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-850">
                          <span className="text-[9px] text-slate-500 uppercase font-bold block">Total Pago</span>
                          <span className="text-yellow-400 font-black text-xs">{formatBRL(currentStats?.paymentsReceived || 0)}</span>
                        </div>
                        <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-850">
                          <span className="text-[9px] text-slate-500 uppercase font-bold block">Média por Frete</span>
                          <span className="text-white font-black text-xs">
                            {currentStats && currentStats.freightCount > 0
                              ? formatBRL(currentStats.paymentsReceived / currentStats.freightCount)
                              : formatBRL(0)}
                          </span>
                        </div>
                      </div>

                      <div className="bg-slate-900 p-3 rounded-xl border border-slate-850 text-center">
                        <span className="text-[9px] text-slate-500 uppercase font-bold block">Último Frete Realizado</span>
                        <span className="text-white font-extrabold text-xs block mt-1">
                          {currentStats?.lastFreightDate
                            ? currentStats.lastFreightDate.split('-').reverse().join('/')
                            : 'Nenhum frete recente'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right panel: Payment history & pay register */}
                  <div className="lg:col-span-8 space-y-5">
                    <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-yellow-400" />
                        Lançamentos de Pagamentos / Diárias
                      </h3>
                      
                      {!isPayDialogOpen && (
                        <button
                          onClick={() => setIsPayDialogOpen(true)}
                          className="px-2.5 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-lg text-[10px] uppercase shadow"
                        >
                          Registrar Diária / Pgto
                        </button>
                      )}
                    </div>

                    {/* PAYMENT REGISTRATION FORM (Collapsible inside popup) */}
                    <AnimatePresence>
                      {isPayDialogOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="bg-slate-950 border border-slate-900 rounded-2xl p-4 shadow-xl"
                        >
                          <form onSubmit={handleCreatePayment} className="space-y-4">
                            {/* Segmented Control for payType */}
                            <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
                              <button
                                type="button"
                                onClick={() => {
                                  setPayType('payment');
                                  setPayDescription('');
                                }}
                                className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all ${
                                  payType === 'payment'
                                    ? 'bg-yellow-400 text-slate-950 font-black shadow-md'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                Registrar Diária / Pagamento
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPayType('freight');
                                  setSelectedFreightIds([]);
                                }}
                                className={`flex-1 py-2 text-center text-xs font-bold rounded-lg transition-all ${
                                  payType === 'freight'
                                    ? 'bg-yellow-400 text-slate-950 font-black shadow-md'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                Registrar Frete Realizado
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                              {/* Valor */}
                              <div>
                                <label className="block text-slate-400 font-bold mb-1">
                                  {payType === 'payment' ? 'Valor Pago (R$) *' : 'Valor recebido pelo funcionário (R$) *'}
                                </label>
                                <input
                                  type="number"
                                  required
                                  placeholder="0.00"
                                  value={payValue || ''}
                                  onChange={(e) => setPayValue(Number(e.target.value))}
                                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-yellow-400"
                                />
                              </div>

                              {/* Data */}
                              <div>
                                <label className="block text-slate-400 font-bold mb-1">Data *</label>
                                <input
                                  type="date"
                                  required
                                  value={payDate}
                                  onChange={(e) => {
                                    setPayDate(e.target.value);
                                    setRelatedFreightIds([]);
                                  }}
                                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-yellow-400"
                                />
                              </div>

                              {/* CONDITIONAL: PAYMENT FIELDS */}
                              {payType === 'payment' && (
                                <>
                                  <div className="sm:col-span-2">
                                    <label className="block text-slate-400 font-bold mb-1">Descrição do Pagamento *</label>
                                    <input
                                      type="text"
                                      required
                                      placeholder="Ex: Diária de viagem Rota SP x RJ ou Adiantamento Quinzenal"
                                      value={payDescription}
                                      onChange={(e) => setPayDescription(e.target.value)}
                                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-yellow-400"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-slate-400 font-bold mb-1">Período Referente (trabalhado)</label>
                                    <input
                                      type="text"
                                      placeholder="Ex: 01/07 a 05/07"
                                      value={payPeriod}
                                      onChange={(e) => setPayPeriod(e.target.value)}
                                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-yellow-400"
                                    />
                                  </div>

                                  {payDate && (
                                    <div className="sm:col-span-2 space-y-1.5">
                                      <label className="block text-slate-400 font-bold mb-1">
                                        Fretes realizados *
                                      </label>
                                      <div className="max-h-40 overflow-y-auto border border-slate-800 bg-slate-950 p-2.5 rounded-xl space-y-1.5 scrollbar-thin">
                                        {freightsForSelectedDate.length > 0 ? (
                                          freightsForSelectedDate.map((f) => {
                                            const isChecked = relatedFreightIds.includes(f.id);
                                            return (
                                              <label
                                                key={f.id}
                                                className={`flex items-start gap-3 p-2 rounded-xl border cursor-pointer transition-all ${
                                                  isChecked
                                                    ? 'bg-yellow-400/5 border-yellow-400/40 text-white'
                                                    : 'bg-slate-900/40 border-slate-850 text-slate-400 hover:border-slate-800 hover:bg-slate-900/80'
                                                }`}
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={isChecked}
                                                  onChange={() => {
                                                    if (isChecked) {
                                                      setRelatedFreightIds(relatedFreightIds.filter((id) => id !== f.id));
                                                    } else {
                                                      setRelatedFreightIds([...relatedFreightIds, f.id]);
                                                    }
                                                  }}
                                                  className="mt-0.5 rounded border-slate-800 text-yellow-400 focus:ring-yellow-400 bg-slate-950 w-4 h-4 cursor-pointer"
                                                />
                                                <div className="text-xs">
                                                  <p className="font-extrabold text-slate-200">
                                                    {f.time} — {f.clientName} — {f.origin.split(',')[0]} ➜ {f.destination.split(',')[0]}
                                                  </p>
                                                  <p className="text-[10px] text-slate-500 mt-0.5">
                                                    📅 {f.date.split('-').reverse().join('/')} | Faturado: {formatBRL(f.value)}
                                                  </p>
                                                </div>
                                              </label>
                                            );
                                          })
                                        ) : (
                                          <p className="text-center py-6 text-slate-600 text-xs">Nenhum frete agendado para esta data.</p>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </>
                              )}

                              {/* CONDITIONAL: FREIGHT INTEGRATED CHECKBOX SELECTION */}
                              {payType === 'freight' && (
                                <div className="sm:col-span-2 space-y-2">
                                  <label className="block text-slate-400 font-extrabold text-xs uppercase tracking-wider">
                                    Selecionar Frete(s) Realizado(s) *
                                  </label>
                                  <input
                                    type="text"
                                    placeholder="Buscar frete por cliente, origem ou destino..."
                                    value={freightSearch}
                                    onChange={(e) => setFreightSearch(e.target.value)}
                                    className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-yellow-400"
                                  />
                                  <div className="max-h-40 overflow-y-auto border border-slate-850 bg-slate-950 p-2.5 rounded-xl space-y-1.5 scrollbar-thin">
                                    {selectableFreights.length > 0 ? (
                                      selectableFreights.map((f) => {
                                        const isChecked = selectedFreightIds.includes(f.id);
                                        return (
                                          <label
                                            key={f.id}
                                            className={`flex items-start gap-3 p-2 rounded-xl border cursor-pointer transition-all ${
                                              isChecked
                                                ? 'bg-yellow-400/5 border-yellow-400/40 text-white'
                                                : 'bg-slate-900/40 border-slate-850 text-slate-400 hover:border-slate-800 hover:bg-slate-900/80'
                                            }`}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={isChecked}
                                              onChange={() => {
                                                if (isChecked) {
                                                  setSelectedFreightIds(selectedFreightIds.filter((id) => id !== f.id));
                                                } else {
                                                  setSelectedFreightIds([...selectedFreightIds, f.id]);
                                                }
                                              }}
                                              className="mt-0.5 rounded border-slate-800 text-yellow-400 focus:ring-yellow-400 bg-slate-950 w-4 h-4 cursor-pointer"
                                            />
                                            <div className="text-xs">
                                              <p className="font-extrabold text-slate-200">
                                                {f.clientName} - {f.origin.split(',')[0]} ➜ {f.destination.split(',')[0]}
                                              </p>
                                              <p className="text-[10px] text-slate-500 mt-0.5">
                                                📅 {f.date.split('-').reverse().join('/')} às {f.time} | Faturado: {formatBRL(f.value)}
                                              </p>
                                            </div>
                                          </label>
                                        );
                                      })
                                    ) : (
                                      <p className="text-center py-6 text-slate-600 text-xs">Nenhum frete encontrado.</p>
                                    )}
                                  </div>
                                </div>
                              )}

                              {/* Observações */}
                              <div className={payType === 'payment' ? '' : 'sm:col-span-2'}>
                                <label className="block text-slate-400 font-bold mb-1">Observações</label>
                                <input
                                  type="text"
                                  placeholder={payType === 'payment' ? 'Observações de pedágio, combustível...' : 'Ajudantes participantes, rateio, etc.'}
                                  value={payObservations}
                                  onChange={(e) => setPayObservations(e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-white text-xs focus:outline-none focus:border-yellow-400"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-900">
                              <button
                                type="button"
                                onClick={() => setIsPayDialogOpen(false)}
                                className="px-3.5 py-1.5 text-slate-500 hover:text-white font-bold"
                              >
                                Cancelar
                              </button>
                              <button
                                type="submit"
                                className="px-4 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-lg"
                              >
                                Salvar Lançamento
                              </button>
                            </div>
                          </form>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* PAYMENTS HISTORY LIST */}
                    <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1 scrollbar-thin">
                      {selectedEmployeeEvents.length > 0 ? (
                        selectedEmployeeEvents.map((evt) => (
                          <div
                            key={evt.id}
                            className="p-3 bg-slate-950/30 border border-slate-900 rounded-xl flex items-center justify-between text-xs"
                          >
                            <div>
                              <p className="font-extrabold text-white">{evt.description}</p>
                              <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap">
                                <span>📅 {evt.date.split('-').reverse().join('/')}</span>
                                {evt.period && <span>| ⏱ Ref: {evt.period}</span>}
                                {evt.isFreight && <span className="text-yellow-400 font-extrabold">🚚 FRETE INTEGRADO</span>}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-black text-yellow-400">+{formatBRL(evt.value)}</p>
                              <div className="flex items-center gap-2 justify-end mt-1">
                                <button
                                  onClick={() => handleEditPaymentClick(evt)}
                                  className="text-[9px] text-slate-500 hover:text-yellow-400 hover:underline font-bold"
                                >
                                  ✏️ Editar
                                </button>
                                <button
                                  onClick={() => handleDeletePayment(evt.id)}
                                  className="text-[9px] text-slate-600 hover:text-red-400 hover:underline font-bold"
                                >
                                  🗑️ Excluir
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6 text-slate-650 text-xs italic">
                          Nenhum pagamento ou diária registrada para este colaborador.
                        </div>
                      )}
                    </div>

                    {/* FREIGHT HISTORY TABLE */}
                    <div className="space-y-3 pt-4 border-t border-slate-800">
                      <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-emerald-400" />
                        Histórico de Fretes Realizados
                      </h3>
                      <div className="overflow-x-auto border border-slate-900 rounded-2xl bg-slate-950/40">
                        <table className="w-full text-left text-xs text-slate-400 border-collapse">
                          <thead>
                            <tr className="border-b border-slate-900 bg-slate-950/80 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              <th className="p-3">Cliente / Rota</th>
                              <th className="p-3">Data</th>
                              <th className="p-3 text-right">Valor Pago</th>
                              <th className="p-3 text-center">Ação</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedEmployeeFreightsHistory.length > 0 ? (
                              selectedEmployeeFreightsHistory.map((f) => {
                                const valuePaid = getFreightValueReceived(f.id);
                                return (
                                  <tr
                                    key={f.id}
                                    className="border-b border-slate-900/50 hover:bg-slate-900/30 transition-colors"
                                  >
                                    <td className="p-3">
                                      <p className="font-extrabold text-white">{f.clientName}</p>
                                      <p className="text-[10px] text-slate-500 truncate max-w-[200px]">
                                        {f.origin.split(',')[0]} ➜ {f.destination.split(',')[0]}
                                      </p>
                                    </td>
                                    <td className="p-3 font-semibold text-slate-300">
                                      {f.date.split('-').reverse().join('/')}
                                    </td>
                                    <td className="p-3 text-right font-bold text-yellow-400">
                                      {valuePaid > 0 ? formatBRL(valuePaid) : '-'}
                                    </td>
                                    <td className="p-3 text-center">
                                      <button
                                        onClick={() => setViewingFreightDetails(f)}
                                        className="px-2.5 py-1 bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-850 text-[10px] font-bold rounded-lg transition-colors"
                                      >
                                        Ver Detalhes
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            ) : (
                              <tr>
                                <td colSpan={4} className="p-6 text-center text-slate-600 italic">
                                  Nenhum frete registrado para este colaborador.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                </div>

              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* ------------------- FREIGHT DETAILS DIALOG ------------------- */}
      <AnimatePresence>
        {viewingFreightDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-emerald-400" />
              
              <div className="flex justify-between items-start mb-5">
                <div>
                  <span className="text-[10px] bg-emerald-400/10 border border-emerald-400/20 text-emerald-400 font-extrabold uppercase px-2 py-0.5 rounded">
                    Detalhes do Frete
                  </span>
                  <h3 className="text-base font-black text-white mt-2">
                    {viewingFreightDetails.clientName}
                  </h3>
                </div>
                <button
                  onClick={() => setViewingFreightDetails(null)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs text-slate-300">
                <div className="grid grid-cols-2 gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-900">
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Data e Horário</span>
                    <span className="text-white font-extrabold mt-0.5 block">
                      📅 {viewingFreightDetails.date.split('-').reverse().join('/')} às {viewingFreightDetails.time}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Status do Frete</span>
                    <span className="text-white font-extrabold mt-0.5 block">
                      🟢 {viewingFreightDetails.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Rota de Transporte</span>
                  <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-900 space-y-2">
                    <p className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0" />
                      <span className="font-extrabold text-white">Retirada:</span> {viewingFreightDetails.origin}
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                      <span className="font-extrabold text-white">Entrega:</span> {viewingFreightDetails.destination}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Caminhão Utilizado</span>
                    <span className="font-extrabold text-white bg-slate-950 px-3 py-2 rounded-xl border border-slate-900 block mt-1">
                      🚚 {viewingFreightDetails.truckId === 'sprinter' ? 'Mercedes Sprinter' : viewingFreightDetails.truckId === 'iveco' ? 'Iveco' : 'Todos'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Valor do Serviço</span>
                    <span className="font-extrabold text-emerald-400 bg-slate-950 px-3 py-2 rounded-xl border border-slate-900 block mt-1">
                      {formatBRL(viewingFreightDetails.value)}
                    </span>
                  </div>
                </div>

                {viewingFreightDetails.observations && (
                  <div>
                    <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">Observações do Frete</span>
                    <div className="bg-slate-950 p-3 rounded-2xl border border-slate-900 mt-1 whitespace-pre-wrap text-slate-400 italic">
                      "{viewingFreightDetails.observations}"
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-5 mt-5 border-t border-slate-850">
                <button
                  type="button"
                  onClick={() => setViewingFreightDetails(null)}
                  className="px-5 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-xl text-xs"
                >
                  Fechar Detalhes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
