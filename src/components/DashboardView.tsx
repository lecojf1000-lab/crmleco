/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../contexts/CRMContext';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Trello,
  UserCheck,
  CalendarDays,
  FileText,
  Truck,
  Activity,
  Calendar,
  Sparkles,
  Award,
  ChevronRight,
  Filter
} from 'lucide-react';
import { motion } from 'motion/react';
import { isDateInPeriod, formatBRL, getPeriodDateRange } from '../utils/date';
import { DashboardPeriod, CalendarEvent, TruckEvent, EmployeeEvent, Lead, Customer, LostReason } from '../types';
import { PeriodFilter, TruckFilter, EmployeeMultiSelect } from './PremiumFilters';

export default function DashboardView() {
  const {
    calendarEvents,
    truckEvents,
    employeeEvents,
    leads,
    customers,
    employees,
    dashboardPeriod,
    setDashboardPeriod,
    customDateRange,
    setCustomDateRange,
    dashboardTruckFilter,
    setDashboardTruckFilter,
    dashboardEmployeeFilter,
    setDashboardEmployeeFilter
  } = useCRM();

  // Filtered Collections based on period, truck, and employee
  const filteredEvents = useMemo(() => {
    return calendarEvents.filter((e) => {
      // 1. Date check
      const dateOk = isDateInPeriod(e.date, dashboardPeriod, customDateRange);
      if (!dateOk) return false;

      // 2. Truck check
      if (dashboardTruckFilter !== 'all' && e.truckId !== dashboardTruckFilter) {
        return false;
      }

      // 3. Employee check
      if (dashboardEmployeeFilter.length > 0 && !dashboardEmployeeFilter.includes(e.employeeId)) {
        return false;
      }

      return true;
    });
  }, [calendarEvents, dashboardPeriod, customDateRange, dashboardTruckFilter, dashboardEmployeeFilter]);

  const filteredTruckEvents = useMemo(() => {
    // If we are filtering by specific employees, truck events are excluded since they are vehicle overhead
    if (dashboardEmployeeFilter.length > 0) return [];

    return truckEvents.filter((e) => {
      // 1. Date check
      const dateOk = isDateInPeriod(e.date, dashboardPeriod, customDateRange);
      if (!dateOk) return false;

      // 2. Truck check
      if (dashboardTruckFilter !== 'all' && e.truckId !== dashboardTruckFilter) {
        return false;
      }

      return true;
    });
  }, [truckEvents, dashboardPeriod, customDateRange, dashboardTruckFilter, dashboardEmployeeFilter]);

  const filteredEmployeeEvents = useMemo(() => {
    // If we are filtering by a specific truck, general employee overhead events are excluded
    if (dashboardTruckFilter !== 'all') return [];

    return employeeEvents.filter((e) => {
      // 1. Date check
      const dateOk = isDateInPeriod(e.date, dashboardPeriod, customDateRange);
      if (!dateOk) return false;

      // 2. Employee check
      if (dashboardEmployeeFilter.length > 0 && !dashboardEmployeeFilter.includes(e.employeeId)) {
        return false;
      }

      return true;
    });
  }, [employeeEvents, dashboardPeriod, customDateRange, dashboardTruckFilter, dashboardEmployeeFilter]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const date = l.createdAt?.split('T')[0] || '';
      return isDateInPeriod(date, dashboardPeriod, customDateRange);
    });
  }, [leads, dashboardPeriod, customDateRange]);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const date = c.createdAt?.split('T')[0] || '';
      return isDateInPeriod(date, dashboardPeriod, customDateRange);
    });
  }, [customers, dashboardPeriod, customDateRange]);

  // Calculations
  const metrics = useMemo(() => {
    // 1. Faturamento: Sum of concluded freights
    const concludedFreights = filteredEvents.filter((e) => e.status === 'Concluído');
    const faturamento = concludedFreights.reduce((sum, e) => sum + (e.value || 0), 0);

    // 2. Gastos Caminhões
    const gastosCaminhoes = filteredTruckEvents.reduce((sum, e) => sum + (e.value || 0), 0);

    // 3. Gastos Funcionários
    const gastosFuncionarios = filteredEmployeeEvents.reduce((sum, e) => sum + (e.value || 0), 0);

    // 4. Total Gastos
    const totalGastos = gastosCaminhoes + gastosFuncionarios;

    // 5. Lucro
    const lucro = faturamento - totalGastos;

    // 6. Fretes Agendados (Not Concluded or Cancelled)
    const fretesAgendados = filteredEvents.filter(
      (e) => e.status === 'Agendado' || e.status === 'Confirmado' || e.status === 'Em andamento'
    ).length;

    // 7. Fretes Concluidos Count
    const fretesConcluidosCount = concludedFreights.length;

    // 8. Eventos registrados (Truck expenses + employee expenses)
    const totalEventosRegistrados = filteredTruckEvents.length + filteredEmployeeEvents.length;

    return {
      faturamento,
      gastosCaminhoes,
      gastosFuncionarios,
      totalGastos,
      lucro,
      fretesAgendados,
      fretesConcluidosCount,
      totalEventosRegistrados,
      leadsCount: filteredLeads.length,
      customersCount: filteredCustomers.length
    };
  }, [filteredEvents, filteredTruckEvents, filteredEmployeeEvents, filteredLeads, filteredCustomers]);

  // 1. Charts calculations: Faturamento por Período
  const chartData = useMemo(() => {
    const concluded = filteredEvents.filter((e) => e.status === 'Concluído');
    
    // Group by date
    const dateMap: { [key: string]: number } = {};
    concluded.forEach((e) => {
      dateMap[e.date] = (dateMap[e.date] || 0) + e.value;
    });

    const sortedDates = Object.keys(dateMap).sort();
    if (sortedDates.length === 0) {
      return [{ label: 'Sem dados', value: 0 }];
    }

    // Limit to max 10 points for elegant rendering in SVG
    const points = sortedDates.map((date) => {
      const parts = date.split('-');
      const label = parts.length === 3 ? `${parts[2]}/${parts[1]}` : date;
      return { label, value: dateMap[date] };
    });

    if (points.length < 5) {
      // Add padding points for aesthetic curve
      return [{ label: '', value: 0 }, ...points, { label: '', value: 0 }];
    }

    return points;
  }, [filteredEvents]);

  const maxChartValue = useMemo(() => {
    const vals = chartData.map((d) => d.value);
    return Math.max(...vals, 1000);
  }, [chartData]);

  // 2. Conversion leads per stage
  const leadStages = useMemo(() => {
    const stages = [
      'Novo Lead',
      'Qualificação',
      'Orçamento Enviado',
      'Negociação',
      'Frete Confirmado',
      'Em Execução',
      'Perdido',
      'Concluído'
    ];
    return stages.map((stage) => {
      const count = filteredLeads.filter((l) => l.status === stage).length;
      return { stage, count };
    });
  }, [filteredLeads]);

  // Conversion rate and Lost reasons analytics
  const conversionRate = useMemo(() => {
    const totalLeads = filteredLeads.length;
    if (totalLeads === 0) return 0;
    const wonCount = filteredLeads.filter((l) => l.status === 'Concluído').length;
    return (wonCount / totalLeads) * 100;
  }, [filteredLeads]);

  const lostReasonsData = useMemo(() => {
    const reasons: LostReason[] = [
      'Fechou com concorrente',
      'Valor acima do esperado',
      'Desistiu',
      'Não respondeu',
      'Mudou de planos',
      'Outro'
    ];
    return reasons.map((reason) => {
      const count = filteredLeads.filter((l) => l.status === 'Perdido' && l.lostReason === reason).length;
      return { reason, count };
    }).filter(r => r.count > 0).sort((a, b) => b.count - a.count);
  }, [filteredLeads]);

  // 3. Employee leaderboard (Major revenue generated - Sum of finished freights assigned to them)
  const employeeLeaderboard = useMemo(() => {
    // Total services per employee
    const concluded = filteredEvents.filter((e) => e.status === 'Concluído');
    const empMap: { [key: string]: { name: string; totalRevenue: number; count: number } } = {};

    concluded.forEach((evt) => {
      const empId = evt.employeeId;
      if (!empId) return;

      if (!empMap[empId]) {
        const empObj = employees.find(e => e.id === empId);
        const name = empObj ? empObj.name : (empId === 'emp_carlos' ? 'Carlos Souza' : empId === 'emp_ana' ? 'Ana Silva' : empId === 'emp_marcos' ? 'Marcos Lima' : 'Funcionário');
        empMap[empId] = { name, totalRevenue: 0, count: 0 };
      }
      empMap[empId].totalRevenue += evt.value || 0;
      empMap[empId].count += 1;
    });

    const activeEmployeesToShow = dashboardEmployeeFilter.length > 0 
      ? employees.filter(e => dashboardEmployeeFilter.includes(e.id))
      : employees;

    activeEmployeesToShow.forEach((emp) => {
      if (!empMap[emp.id]) {
        empMap[emp.id] = {
          name: emp.name,
          totalRevenue: 0,
          count: 0
        };
      }
    });

    return Object.values(empMap).sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [filteredEvents, employees, dashboardEmployeeFilter]);

  // 4. Recurrent clients
  const recurrentClients = useMemo(() => {
    const clientMap: { [phone: string]: { name: string; phone: string; freightCount: number; totalRevenue: number } } = {};
    const concluded = filteredEvents.filter((e) => e.status === 'Concluído');
    
    concluded.forEach((evt) => {
      const phone = evt.clientPhone;
      if (!phone) return;

      if (!clientMap[phone]) {
        clientMap[phone] = {
          name: evt.clientName,
          phone,
          freightCount: 0,
          totalRevenue: 0
        };
      }
      clientMap[phone].freightCount += 1;
      clientMap[phone].totalRevenue += evt.value || 0;
    });

    return Object.values(clientMap).filter((c) => c.freightCount > 1).sort((a, b) => b.freightCount - a.freightCount);
  }, [filteredEvents]);

  return (
    <div className="space-y-8 pb-12 font-sans selection:bg-yellow-400 selection:text-slate-950">
      {/* Header and Filter Control Panel */}
      <div className="bg-slate-900/40 p-6 rounded-3xl border border-slate-900 flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-yellow-400" />
              Dashboard
            </h1>
            <p className="text-slate-400 text-xs mt-1">
              Análise em tempo real do faturamento, despesas e conversão comercial do CRM.
            </p>
          </div>
        </div>

        {/* Filters Panel - Aligned horizontally on desktop and stacked on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-slate-850 pt-6" id="dashboard-filters-panel">
          <PeriodFilter
            period={dashboardPeriod}
            onChangePeriod={setDashboardPeriod}
            customRange={customDateRange}
            onChangeCustomRange={setCustomDateRange}
          />
          <TruckFilter
            value={dashboardTruckFilter}
            onChange={setDashboardTruckFilter}
          />
          <EmployeeMultiSelect
            employees={employees}
            selectedIds={dashboardEmployeeFilter}
            onChange={setDashboardEmployeeFilter}
          />
        </div>
      </div>

      {/* Primary Indicator Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {/* Faturamento */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-400/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Faturamento</span>
            <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{formatBRL(metrics.faturamento)}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium flex items-center gap-1">
            <span className="text-emerald-400 font-bold">●</span> Em fretes concluídos no período
          </p>
        </motion.div>

        {/* Lucro */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-400/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Lucro Líquido</span>
            <div className={`p-2.5 rounded-xl border ${
              metrics.lucro >= 0
                ? 'bg-yellow-400/10 text-yellow-400 border-yellow-400/20'
                : 'bg-red-500/10 text-red-400 border-red-500/20'
            }`}>
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <h3 className={`text-2xl font-black ${metrics.lucro >= 0 ? 'text-yellow-400' : 'text-red-400'}`}>
            {formatBRL(metrics.lucro)}
          </h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Faturamento menos despesas operacionais
          </p>
        </motion.div>

        {/* Total Gastos */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-red-400/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Despesas Totais</span>
            <div className="p-2.5 bg-red-500/10 text-red-400 rounded-xl border border-red-500/20">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{formatBRL(metrics.totalGastos)}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium flex items-center justify-between">
            <span>Caminhões + Equipe</span>
            <span className="text-slate-400 font-bold">{((metrics.totalGastos / (metrics.faturamento || 1)) * 100).toFixed(0)}% receita</span>
          </p>
        </motion.div>

        {/* Leads */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Novos Leads</span>
            <div className="p-2.5 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <Trello className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{metrics.leadsCount}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Negociações iniciadas no período
          </p>
        </motion.div>

        {/* Clientes */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Novos Clientes</span>
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{metrics.customersCount}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Leads convertidos por fretes concluídos
          </p>
        </motion.div>

        {/* Fretes Agendados */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Fretes em Fluxo</span>
            <div className="p-2.5 bg-yellow-400/10 text-yellow-400 rounded-xl border border-yellow-400/20">
              <CalendarDays className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{metrics.fretesAgendados}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Agendados, confirmados ou em trânsito
          </p>
        </motion.div>

        {/* Fretes Concluídos */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Serviços Concluídos</span>
            <div className="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl border border-purple-500/20">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{metrics.fretesConcluidosCount}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">
            Entregas efetuadas com sucesso
          </p>
        </motion.div>

        {/* Despesas com Frota */}
        <motion.div
          whileHover={{ y: -4 }}
          className="bg-slate-900 border border-slate-800/80 rounded-3xl p-6 shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Gastos Caminhões</span>
            <div className="p-2.5 bg-orange-500/10 text-orange-400 rounded-xl border border-orange-500/20">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white">{formatBRL(metrics.gastosCaminhoes)}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium flex items-center justify-between">
            <span>Manutenção + Combustível</span>
            <span className="text-orange-400 font-bold">{metrics.totalEventosRegistrados} registros</span>
          </p>
        </motion.div>
      </div>

      {/* Secondary Expenses Breakdown & Event Count Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <h4 className="text-slate-400 text-xs font-bold uppercase tracking-wider">Custo com Equipe</h4>
            <h3 className="text-2xl font-black text-white">{formatBRL(metrics.gastosFuncionarios)}</h3>
            <p className="text-[11px] text-slate-500">Salários, ajudas de custo e diárias de viagem</p>
          </div>
          <div className="w-full md:w-1/2 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-400">Distribuição Financeira</span>
              <span className="text-white">
                {((metrics.gastosFuncionarios / (metrics.totalGastos || 1)) * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-yellow-400 rounded-full"
                style={{ width: `${(metrics.gastosFuncionarios / (metrics.totalGastos || 1)) * 100}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <h4 className="text-slate-400 text-xs font-bold uppercase tracking-wider">Histórico de Eventos</h4>
            <h3 className="text-2xl font-black text-white">{metrics.totalEventosRegistrados}</h3>
            <p className="text-[11px] text-slate-500">Eventos de frota e equipe inseridos no período</p>
          </div>
          <div className="w-full md:w-1/2 space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-400">Eventos Caminhões ({filteredTruckEvents.length})</span>
              <span className="text-white">
                {((filteredTruckEvents.length / (metrics.totalEventosRegistrados || 1)) * 100).toFixed(0)}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-400 rounded-full"
                style={{ width: `${(filteredTruckEvents.length / (metrics.totalEventosRegistrados || 1)) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Graphs Grid (Using highly crafted custom SVGs) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* SVG Area Chart: Faturamento ao longo do tempo */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:col-span-8 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400" />
                Histórico de Faturamento ({dashboardPeriod})
              </h3>
              <p className="text-slate-500 text-xs">Acompanhamento de receita operacional em tempo real</p>
            </div>
            <span className="text-xs bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded-full font-bold">
              {formatBRL(metrics.faturamento)}
            </span>
          </div>

          {/* SVG Area Chart */}
          <div className="h-64 w-full relative flex items-end">
            {chartData.length > 1 && chartData[0].label !== 'Sem dados' ? (
              <div className="w-full h-full flex flex-col justify-between">
                <svg className="w-full h-48 mt-4 overflow-visible" viewBox="0 0 500 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22c55e" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Area path */}
                  <path
                    d={`
                      M 0 100
                      ${chartData
                        .map((point, index) => {
                          const x = (index / (chartData.length - 1)) * 500;
                          const y = 100 - (point.value / maxChartValue) * 85;
                          return `L ${x} ${y}`;
                        })
                        .join(' ')}
                      L 500 100 Z
                    `}
                    fill="url(#areaGrad)"
                  />

                  {/* Line path */}
                  <path
                    d={chartData
                      .map((point, index) => {
                        const x = (index / (chartData.length - 1)) * 500;
                        const y = 100 - (point.value / maxChartValue) * 85;
                        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
                      })
                      .join(' ')}
                    fill="none"
                    stroke="#22c55e"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Circles */}
                  {chartData.map((point, index) => {
                    const x = (index / (chartData.length - 1)) * 500;
                    const y = 100 - (point.value / maxChartValue) * 85;
                    return (
                      <circle
                        key={index}
                        cx={x}
                        cy={y}
                        r="4"
                        className="fill-slate-950 stroke-emerald-400 stroke-2 hover:r-6 cursor-pointer transition-all"
                      />
                    );
                  })}
                </svg>

                {/* X Axis Labels */}
                <div className="flex justify-between text-[10px] text-slate-500 font-bold px-2 border-t border-slate-800/60 pt-2.5">
                  {chartData.map((d, i) => (
                    <span key={i}>{d.label}</span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 text-xs">
                <Calendar className="w-8 h-8 text-slate-700 mb-2" />
                Sem faturamento registrado neste período.
              </div>
            )}
          </div>
        </div>

        {/* Rentabilidade Circular Progress / Split representation */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:col-span-4 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <DollarSign className="w-4 h-4 text-yellow-400" />
              Rentabilidade
            </h3>
            <p className="text-slate-500 text-xs mb-6">Proporção de sobra financeira líquida</p>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center space-y-4 py-4">
            {metrics.faturamento > 0 ? (
              <>
                <div className="relative w-36 h-36 flex items-center justify-center">
                  {/* Circular SVG Ring */}
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      stroke="#132d6d"
                      strokeWidth="12"
                      fill="transparent"
                    />
                    <circle
                      cx="72"
                      cy="72"
                      r="60"
                      stroke="#F7C600"
                      strokeWidth="12"
                      fill="transparent"
                      strokeDasharray={377}
                      strokeDashoffset={Math.max(
                        0,
                        377 - (377 * Math.max(0, metrics.lucro)) / metrics.faturamento
                      )}
                      strokeLinecap="round"
                      className="transition-all duration-1000"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-2xl font-black text-white">
                      {((Math.max(0, metrics.lucro) / metrics.faturamento) * 100).toFixed(0)}%
                    </span>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Margem</span>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-xs text-slate-400">
                    Sua empresa reteve <span className="text-yellow-400 font-bold">{formatBRL(metrics.lucro)}</span> de lucro dos <span className="text-white font-bold">{formatBRL(metrics.faturamento)}</span> gerados.
                  </p>
                </div>
              </>
            ) : (
              <div className="text-center py-6 text-slate-500 text-xs">
                Não há faturamento para calcular margem de lucro.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Grid: Leads Conversion & Employee Rankings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Kanban Lead Stages Conversion */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:col-span-7 shadow-xl">
          <div className="mb-6">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Trello className="w-4 h-4 text-sky-400" />
              Funil de Leads (Monday/Pipedrive)
            </h3>
            <p className="text-slate-500 text-xs mt-1">Status e quantidade de leads em cada estágio comercial</p>
          </div>

          <div className="space-y-3.5">
            {leadStages.map((stage, idx) => {
              const maxCount = Math.max(...leadStages.map((s) => s.count), 1);
              const percentage = (stage.count / maxCount) * 100;

              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-sky-400" />
                      {stage.stage}
                    </span>
                    <span className="text-slate-400 font-bold">{stage.count} {stage.count === 1 ? 'lead' : 'leads'}</span>
                  </div>
                  <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.8, delay: idx * 0.05 }}
                      className="h-full bg-gradient-to-r from-sky-400 to-indigo-500 rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Employee Performance Leaderboard */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 lg:col-span-5 shadow-xl">
          <div className="mb-6">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <Award className="w-4 h-4 text-yellow-400" />
              Rendimento da Equipe
            </h3>
            <p className="text-slate-500 text-xs mt-1">Ranking de faturamento gerado por funcionário</p>
          </div>

          {employeeLeaderboard.length > 0 ? (
            <div className="space-y-4">
              {employeeLeaderboard.map((emp, idx) => {
                const colors = ['border-yellow-400 bg-yellow-400/10 text-yellow-400', 'border-slate-300 bg-slate-300/10 text-slate-300', 'border-amber-600 bg-amber-600/10 text-amber-600'];
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between p-3.5 bg-slate-950/45 border border-slate-900 rounded-2xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-full border flex items-center justify-center font-black text-sm shrink-0 ${colors[idx] || 'border-slate-800 bg-slate-800/10 text-slate-400'}`}>
                        {idx + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white truncate">{emp.name}</p>
                        <p className="text-[10px] text-slate-500 font-medium">{emp.count} {emp.count === 1 ? 'frete' : 'fretes'} concluídos</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black text-yellow-400">{formatBRL(emp.totalRevenue)}</p>
                      <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Gerado</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-500 text-xs">
              Sem dados de serviços concluídos vinculados a funcionários.
            </div>
          )}
        </div>

      </div>

      {/* Lead Conversion and Losses analytics */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        
        {/* Conversion rate card */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:col-span-4 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              Taxa de Conversão
            </h3>
            <p className="text-slate-500 text-xs">Percentual de leads convertidos em vendas concluídas</p>
          </div>
          
          <div className="py-6 flex flex-col items-center justify-center">
            <div className="relative w-28 h-28 flex items-center justify-center">
              <svg className="absolute w-full h-full -rotate-90">
                <circle
                  cx="56"
                  cy="56"
                  r="46"
                  className="stroke-slate-950 fill-none"
                  strokeWidth="8"
                />
                <circle
                  cx="56"
                  cy="56"
                  r="46"
                  className="stroke-emerald-400 fill-none"
                  strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 46}`}
                  strokeDashoffset={`${2 * Math.PI * 46 * (1 - conversionRate / 100)}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="text-center">
                <p className="text-2xl font-black text-white">{conversionRate.toFixed(1)}%</p>
                <p className="text-[8px] uppercase font-bold text-slate-500 tracking-wider">Leads Convertidos</p>
              </div>
            </div>
          </div>
          
          <p className="text-[11px] text-slate-400 text-center leading-relaxed">
            De um total de <span className="text-white font-bold">{filteredLeads.length} leads</span>, <span className="text-emerald-400 font-bold">{filteredLeads.filter(l => l.status === 'Concluído').length} foram concluídos</span> com sucesso.
          </p>
        </div>

        {/* Lost reasons ranking */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:col-span-8 shadow-xl">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5 mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              Análise de Perdas (Lost Reasons)
            </h3>
            <p className="text-slate-500 text-xs">Distribuição dos motivos de perda para otimização comercial</p>
          </div>

          <div className="mt-6 space-y-3.5">
            {lostReasonsData.length > 0 ? (
              lostReasonsData.map((item, idx) => {
                const totalLost = filteredLeads.filter(l => l.status === 'Perdido').length || 1;
                const ratio = (item.count / totalLost) * 100;
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300 font-bold">{item.reason}</span>
                      <span className="text-slate-400 text-[11px]">
                        {item.count} {item.count === 1 ? 'lead' : 'leads'} ({ratio.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${ratio}%` }}
                        className="h-full bg-rose-500 rounded-full"
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-600 text-xs italic">
                Nenhum lead marcado como "Perdido" no período selecionado.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Recurrent Customers Widget */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
              <UserCheck className="w-4.5 h-4.5 text-indigo-400" />
              Clientes Recorrentes (Fidelidade)
            </h3>
            <p className="text-slate-500 text-xs mt-1">Clientes que realizaram mais de um serviço</p>
          </div>
          <span className="text-[10px] uppercase font-black text-slate-500 bg-slate-950 px-2.5 py-1 rounded-full border border-slate-850">
            {recurrentClients.length} Fidelizados
          </span>
        </div>

        {recurrentClients.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recurrentClients.map((cust, idx) => (
              <div
                key={idx}
                className="p-4 bg-slate-950/40 border border-slate-900 rounded-2xl flex flex-col justify-between space-y-3"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white truncate">{cust.name}</h4>
                    <p className="text-[10px] text-slate-500 font-medium">{cust.phone}</p>
                  </div>
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-md font-bold shrink-0">
                    {cust.freightCount} Fretes
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-900/80 flex justify-between items-center text-xs">
                  <span className="text-slate-500">Total Faturado</span>
                  <span className="text-yellow-400 font-black">{formatBRL(cust.totalRevenue)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-slate-500 text-xs">
            Nenhum cliente com mais de 1 frete concluído ainda.
          </div>
        )}
      </div>

    </div>
  );
}
