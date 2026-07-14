/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useCRM } from '../contexts/CRMContext';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Phone,
  User,
  Truck as TruckIcon,
  CheckCircle,
  AlertCircle,
  X,
  FileText,
  CalendarDays
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addCalendarEvent, updateCalendarEvent, deleteCalendarEvent } from '../services/db';
import { CalendarEvent, CalendarEventStatus, TruckId } from '../types';
import { formatBRL, getTodayDateString } from '../utils/date';

type CalendarViewMode = 'Dia' | 'Semana' | 'Mês';

export default function AgendaView() {
  const {
    calendarEvents,
    employees,
    trucks,
    bookingLead,
    setBookingLead,
    employeeEvents,
    showToast,
    showConfirm
  } = useCRM();

  const drivers = employees.filter((emp) => emp.role === 'Motorista');

  const [viewMode, setViewMode] = useState<CalendarViewMode>('Mês');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  
  // Dialog States
  const [isNewDialogOpen, setIsNewDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  // Form Fields
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [time, setTime] = useState('08:00');
  const [value, setValue] = useState(0);
  const [observations, setObservations] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [truckId, setTruckId] = useState<TruckId>('sprinter');
  const [status, setStatus] = useState<CalendarEventStatus>('Agendado');

  // Load Lead for booking if passed from Leads
  useEffect(() => {
    if (bookingLead) {
      setClientName(bookingLead.name || '');
      setClientPhone(bookingLead.phone || '');
      setOrigin(bookingLead.origin || '');
      setDestination(bookingLead.destination || '');
      setValue(bookingLead.estimatedValue || 0);
      
      // Combine qualification details into calendar observations to avoid duplicating notes
      const obsParts: string[] = [];
      if (bookingLead.transportItems) obsParts.push(`O que será transportado: ${bookingLead.transportItems}`);
      if (bookingLead.itemsQuantity) obsParts.push(`Quantidade aproximada: ${bookingLead.itemsQuantity}`);
      if (bookingLead.needsHelper) obsParts.push(`Precisa de ajudante? ${bookingLead.needsHelper}`);
      if (bookingLead.observations) obsParts.push(`Observações: ${bookingLead.observations}`);
      setObservations(obsParts.join('\n'));
      
      setDate(bookingLead.desiredDate || getTodayDateString());
      setTime(bookingLead.desiredTime || '08:00');
      // Set default employee if available
      if (drivers.length > 0) {
        setEmployeeId(drivers[0].id);
      }
      setTruckId('sprinter');
      setStatus('Agendado');
      setIsNewDialogOpen(true);
    }
  }, [bookingLead, employees, drivers]);

  // Reset Form
  const resetForm = () => {
    setClientName('');
    setClientPhone('');
    setOrigin('');
    setDestination('');
    setDate(getTodayDateString());
    setTime('08:00');
    setValue(0);
    setObservations('');
    if (drivers.length > 0) {
      setEmployeeId(drivers[0].id);
    } else {
      setEmployeeId('');
    }
    setTruckId('sprinter');
    setStatus('Agendado');
    setBookingLead(null); // Clear context reference on close
  };

  const handleOpenNewDialog = (selectedDateString?: string) => {
    resetForm();
    if (selectedDateString) {
      setDate(selectedDateString);
    }
    setIsNewDialogOpen(true);
  };

  const handleCloseNewDialog = () => {
    setIsNewDialogOpen(false);
    setBookingLead(null);
  };

  // Create Event
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !origin || !destination || !employeeId) {
      alert('Por favor, preencha os campos obrigatórios (Cliente, Origem, Destino e Funcionário)');
      return;
    }

    try {
      await addCalendarEvent({
        clientName,
        clientPhone,
        origin,
        destination,
        date,
        time,
        value,
        observations,
        employeeId,
        truckId,
        status,
        leadId: bookingLead?.id || undefined
      });
      setIsNewDialogOpen(false);
      resetForm();
    } catch (err) {
      console.error('Error creating event:', err);
    }
  };

  // Edit / Update Event
  const handleOpenEditDialog = (evt: CalendarEvent) => {
    setSelectedEvent(evt);
    setClientName(evt.clientName);
    setClientPhone(evt.clientPhone || '');
    setOrigin(evt.origin);
    setDestination(evt.destination);
    setDate(evt.date);
    setTime(evt.time);
    setValue(evt.value);
    setObservations(evt.observations || '');
    setEmployeeId(evt.employeeId);
    setTruckId(evt.truckId);
    setStatus(evt.status);
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;

    try {
      await updateCalendarEvent(selectedEvent.id, {
        clientName,
        clientPhone,
        origin,
        destination,
        date,
        time,
        value,
        observations,
        employeeId,
        truckId,
        status
      });
      setSelectedEvent(null);
    } catch (err) {
      console.error('Error updating event:', err);
    }
  };

  const handleDeleteEvent = () => {
    if (!selectedEvent) return;
    showConfirm(
      'Tem certeza de que deseja excluir este agendamento?',
      async () => {
        try {
          await deleteCalendarEvent(selectedEvent.id);
          setSelectedEvent(null);
          showToast('Agendamento excluído com sucesso!', 'success');
        } catch (err) {
          console.error(err);
          showToast('Erro ao excluir o agendamento.', 'error');
        }
      },
      'Excluir Agendamento'
    );
  };

  // Date Nav helpers
  const handlePrevPeriod = () => {
    const next = new Date(currentDate);
    if (viewMode === 'Mês') {
      next.setMonth(currentDate.getMonth() - 1);
    } else if (viewMode === 'Semana') {
      next.setDate(currentDate.getDate() - 7);
    } else {
      next.setDate(currentDate.getDate() - 1);
    }
    setCurrentDate(next);
  };

  const handleNextPeriod = () => {
    const next = new Date(currentDate);
    if (viewMode === 'Mês') {
      next.setMonth(currentDate.getMonth() + 1);
    } else if (viewMode === 'Semana') {
      next.setDate(currentDate.getDate() + 7);
    } else {
      next.setDate(currentDate.getDate() + 1);
    }
    setCurrentDate(next);
  };

  // Calculations for Month Calendar
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    // First day of current month
    const firstDayIndex = new Date(year, month, 1).getDay();
    // Number of days in current month
    const totalDays = new Date(year, month + 1, 0).getDate();
    // Number of days in previous month
    const prevMonthDays = new Date(year, month, 0).getDate();

    const days: Array<{ dateStr: string; dayNum: number; isCurrentMonth: boolean }> = [];

    // Prev Month days to fill start of grid
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const prevDate = new Date(year, month - 1, prevMonthDays - i);
      days.push({
        dateStr: prevDate.toISOString().split('T')[0],
        dayNum: prevMonthDays - i,
        isCurrentMonth: false
      });
    }

    // Current Month days
    for (let i = 1; i <= totalDays; i++) {
      const current = new Date(year, month, i);
      days.push({
        dateStr: current.toISOString().split('T')[0],
        dayNum: i,
        isCurrentMonth: true
      });
    }

    // Next Month days to complete standard 42-cell grid
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      const nextDate = new Date(year, month + 1, i);
      days.push({
        dateStr: nextDate.toISOString().split('T')[0],
        dayNum: i,
        isCurrentMonth: false
      });
    }

    return days;
  }, [currentDate]);

  // Calculations for Week Calendar (7 Days of current week)
  const weekDays = useMemo(() => {
    const dayOfWeek = currentDate.getDay(); // 0-6
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - dayOfWeek);

    const days: Array<{ dateStr: string; label: string; dayNum: number }> = [];
    const labels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push({
        dateStr: d.toISOString().split('T')[0],
        label: labels[i],
        dayNum: d.getDate()
      });
    }
    return days;
  }, [currentDate]);

  // Month Title helper
  const periodLabel = useMemo(() => {
    const months = [
      'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
      'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
    ];
    if (viewMode === 'Mês') {
      return `${months[currentDate.getMonth()]} de ${currentDate.getFullYear()}`;
    } else if (viewMode === 'Semana') {
      const start = weekDays[0];
      const end = weekDays[6];
      const startParts = start.dateStr.split('-');
      const endParts = end.dateStr.split('-');
      return `Semana: ${startParts[2]}/${startParts[1]} a ${endParts[2]}/${endParts[1]}`;
    } else {
      const dateStr = currentDate.toISOString().split('T')[0].split('-');
      return `${dateStr[2]}/${dateStr[1]}/${dateStr[0]}`;
    }
  }, [currentDate, viewMode, weekDays]);

  // Status style helper
  const getStatusBadgeClass = (s: CalendarEventStatus) => {
    switch (s) {
      case 'Agendado':
        return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      case 'Confirmado':
        return 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/20';
      case 'Em andamento':
        return 'bg-purple-500/10 text-purple-400 border border-purple-500/20';
      case 'Concluído':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'Cancelado':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  };

  return (
    <div className="space-y-6 pb-12 font-sans selection:bg-yellow-400 selection:text-slate-950">
      {/* Header and Control Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-900/40 p-6 rounded-3xl border border-slate-900">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-yellow-400" />
            Agenda de Fretes
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Planejamento operacional, alocação de equipe e frota de transporte.
          </p>
        </div>

        {/* View mode toggle + Nav */}
        <div className="flex flex-wrap items-center gap-3">
          {/* View Toggles */}
          <div className="bg-slate-950 p-1.5 rounded-2xl flex items-center gap-1 border border-slate-800">
            {(['Dia', 'Semana', 'Mês'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  viewMode === mode
                    ? 'bg-yellow-400 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center bg-slate-950 border border-slate-800 rounded-2xl p-1">
            <button
              onClick={handlePrevPeriod}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-xs font-black text-white px-3.5 min-w-40 text-center">
              {periodLabel}
            </span>
            <button
              onClick={handleNextPeriod}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Quick trigger */}
          <button
            onClick={() => handleOpenNewDialog()}
            className="flex items-center gap-2 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black rounded-2xl shadow-lg shadow-yellow-400/10 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Novo Agendamento
          </button>
        </div>
      </div>

      {/* ------------------- MONTH VIEW ------------------- */}
      {viewMode === 'Mês' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
          {/* Days of Week Header */}
          <div className="grid grid-cols-7 border-b border-slate-800 bg-slate-950/40 text-center py-3 text-xs font-bold text-slate-400">
            <span>Dom</span>
            <span>Seg</span>
            <span>Ter</span>
            <span>Qua</span>
            <span>Qui</span>
            <span>Sex</span>
            <span>Sáb</span>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 grid-rows-6 divide-x divide-y divide-slate-800/60 bg-slate-900/10 min-h-[500px]">
            {calendarDays.map((cell, idx) => {
              // Filter events for this specific day
              const dayEvents = calendarEvents.filter((e) => e.date === cell.dateStr);

              return (
                <div
                  key={idx}
                  onClick={() => handleOpenNewDialog(cell.dateStr)}
                  className={`p-2.5 min-h-24 hover:bg-slate-950/40 cursor-pointer transition-colors flex flex-col justify-between group ${
                    cell.isCurrentMonth ? '' : 'opacity-30'
                  } ${cell.dateStr === getTodayDateString() ? 'bg-yellow-400/5 border-yellow-400/20' : ''}`}
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className={`text-xs font-black p-1 rounded-lg w-6 h-6 flex items-center justify-center ${
                      cell.dateStr === getTodayDateString()
                        ? 'bg-yellow-400 text-slate-950'
                        : 'text-slate-400 group-hover:text-white'
                    }`}>
                      {cell.dayNum}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 bg-slate-800 text-slate-400 rounded-md">
                        {dayEvents.length} F
                      </span>
                    )}
                  </div>

                  {/* List Events inside cells */}
                  <div className="flex-1 space-y-1.5 overflow-y-auto max-h-28 pr-1 mt-1 scrollbar-thin">
                    {dayEvents.map((evt) => (
                      <div
                        key={evt.id}
                        onClick={(e) => {
                          e.stopPropagation(); // Prevent opening new dialog
                          handleOpenEditDialog(evt);
                        }}
                        className={`p-1.5 rounded-lg text-[10px] font-bold truncate transition-all border shadow-sm ${
                          evt.status === 'Concluído'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20'
                            : evt.status === 'Cancelado'
                            ? 'bg-red-500/10 text-red-400 border-red-500/25 hover:bg-red-500/20'
                            : 'bg-yellow-400/10 text-yellow-400 border-yellow-400/25 hover:bg-yellow-400/20'
                        }`}
                      >
                        <span className="font-black text-[9px] mr-1 bg-black/35 px-1 rounded-sm">{evt.time}</span>
                        {evt.clientName}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ------------------- WEEK VIEW ------------------- */}
      {viewMode === 'Semana' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl grid grid-cols-7 divide-x divide-slate-800 min-h-[420px]">
          {weekDays.map((cell, idx) => {
            const dayEvents = calendarEvents.filter((e) => e.date === cell.dateStr);

            return (
              <div
                key={idx}
                onClick={() => handleOpenNewDialog(cell.dateStr)}
                className={`p-4 flex flex-col hover:bg-slate-950/20 cursor-pointer transition-all ${
                  cell.dateStr === getTodayDateString() ? 'bg-yellow-400/5' : ''
                }`}
              >
                {/* Header */}
                <div className="text-center pb-4 border-b border-slate-850/60 mb-4">
                  <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider">{cell.label}</p>
                  <p className={`text-lg font-black mt-1 mx-auto w-8 h-8 rounded-full flex items-center justify-center ${
                    cell.dateStr === getTodayDateString()
                      ? 'bg-yellow-400 text-slate-950 shadow-md'
                      : 'text-white'
                  }`}>
                    {cell.dayNum}
                  </p>
                </div>

                {/* Content */}
                <div className="flex-1 space-y-2.5">
                  {dayEvents.length > 0 ? (
                    dayEvents.map((evt) => (
                      <div
                        key={evt.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditDialog(evt);
                        }}
                        className={`p-3 rounded-2xl text-xs space-y-2 border transition-all ${
                          evt.status === 'Concluído'
                            ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/10'
                            : evt.status === 'Cancelado'
                            ? 'bg-red-500/5 text-red-400 border-red-500/20 hover:bg-red-500/10'
                            : 'bg-yellow-400/5 text-yellow-400 border-yellow-400/20 hover:bg-yellow-400/10'
                        }`}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-extrabold text-[10px] uppercase bg-black/40 px-1.5 py-0.5 rounded text-white">{evt.time}</span>
                          <span className="text-[9px] font-bold opacity-80">{evt.truckId === 'sprinter' ? 'Mercedes Sprinter' : evt.truckId === 'iveco' ? 'Iveco' : 'Todos'}</span>
                        </div>
                        <p className="font-extrabold truncate text-white">{evt.clientName}</p>
                        <div className="text-[10px] text-slate-400 space-y-1">
                          <p className="truncate">📍 O: {evt.origin}</p>
                          <p className="truncate">📍 D: {evt.destination}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-650 text-[10px] text-center pt-10">
                      Disponível
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ------------------- DAY VIEW ------------------- */}
      {viewMode === 'Dia' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="pb-4 border-b border-slate-800 flex justify-between items-center">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Linha do Tempo Comercial</span>
            <span className="text-xs font-black text-yellow-400 bg-yellow-400/10 border border-yellow-400/25 px-2.5 py-1 rounded-full">
              {calendarEvents.filter((e) => e.date === currentDate.toISOString().split('T')[0]).length} Serviços
            </span>
          </div>

          <div className="space-y-3.5">
            {(() => {
              const dayStr = currentDate.toISOString().split('T')[0];
              const dayEvents = calendarEvents
                .filter((e) => e.date === dayStr)
                .sort((a, b) => a.time.localeCompare(b.time));

              if (dayEvents.length === 0) {
                return (
                  <div className="text-center py-16 text-slate-500 text-sm">
                    Nenhum frete agendado para este dia. Clique em "Novo Agendamento" para começar.
                  </div>
                );
              }

              return dayEvents.map((evt) => (
                <div
                  key={evt.id}
                  onClick={() => handleOpenEditDialog(evt)}
                  className="p-5 bg-slate-950/40 border border-slate-900 rounded-2xl flex flex-col md:flex-row md:items-center md:justify-between gap-4 cursor-pointer hover:bg-slate-950/70 transition-all border-l-4 border-l-yellow-400"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 shrink-0 text-center">
                      <Clock className="w-5 h-5 text-yellow-400 mx-auto" />
                      <span className="text-[10px] font-black text-white block mt-1">{evt.time}</span>
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-bold text-white">{evt.clientName}</h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-500" /> {evt.clientPhone}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" /> {evt.origin} ➔ {evt.destination}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 justify-between md:justify-end border-t border-slate-900/60 md:border-t-0 pt-3 md:pt-0">
                    <div className="text-left md:text-right">
                      <p className="text-xs text-slate-500">Valor Estimado</p>
                      <p className="text-sm font-black text-yellow-400">{formatBRL(evt.value)}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusBadgeClass(evt.status)}`}>
                      {evt.status}
                    </span>
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>
      )}

      {/* ------------------- NEW BOOKING DIALOG ------------------- */}
      <AnimatePresence>
        {isNewDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-2xl relative overflow-hidden my-8"
            >
              {/* Top border decor */}
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-black text-white">Criar Agendamento de Frete</h2>
                  <p className="text-slate-400 text-xs">Preencha os dados do cliente e da entrega</p>
                </div>
                <button
                  onClick={handleCloseNewDialog}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateEvent} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Cliente */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Cliente *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nome completo do cliente"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Telefone */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Telefone / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="(11) 99999-9999"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Origem */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Origem do Frete *</label>
                    <input
                      type="text"
                      required
                      placeholder="Cidade - Estado ou endereço inicial"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Destino */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Destino final do Frete *</label>
                    <input
                      type="text"
                      required
                      placeholder="Cidade - Estado ou endereço final"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Data */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Data *</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Hora */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Horário *</label>
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Valor cobrado */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Valor do Frete (R$)</label>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={value || ''}
                      onChange={(e) => setValue(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Caminhão */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Veículo Alocado</label>
                    <select
                      value={truckId}
                      onChange={(e) => setTruckId(e.target.value as TruckId)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="sprinter">Mercedes Sprinter</option>
                      <option value="iveco">Iveco</option>
                      <option value="todos">Todos (A definir)</option>
                    </select>
                  </div>

                  {/* Funcionário Responsável */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Motorista Responsável *</label>
                    <select
                      required
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="">Selecione um motorista</option>
                      {drivers.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status Inicial */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Status do Frete</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as CalendarEventStatus)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="Agendado">Agendado</option>
                      <option value="Confirmado">Confirmado</option>
                      <option value="Em andamento">Em andamento</option>
                      <option value="Concluído">Concluído</option>
                      <option value="Cancelado">Cancelado</option>
                    </select>
                  </div>
                </div>

                {/* Observações */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Observações do Serviço</label>
                  <textarea
                    rows={3}
                    placeholder="Especifique os itens que serão transportados, orientações especiais de carga, ajudantes contratados, etc."
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors resize-none"
                  />
                </div>

                <div className="flex justify-end gap-3.5 pt-4 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={handleCloseNewDialog}
                    className="px-5 py-2.5 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-brand-yellow hover:bg-brand-yellow/90 text-slate-950 font-black rounded-xl text-xs transition-all duration-200 shadow-md shadow-brand-yellow/10"
                  >
                    Agendar Frete
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- DETAIL / EDIT DIALOG ------------------- */}
      <AnimatePresence>
        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-2xl relative overflow-hidden my-8"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-brand-yellow" />

              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-black text-white">Editar Detalhes do Frete</h2>
                  <p className="text-slate-400 text-xs">Atualize os valores, motorista alocado ou status operacional</p>
                </div>
                <button
                  onClick={() => setSelectedEvent(null)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleUpdateEvent} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Cliente */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Cliente *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nome completo do cliente"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Telefone */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Telefone / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="(11) 99999-9999"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Origem */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Origem do Frete *</label>
                    <input
                      type="text"
                      required
                      placeholder="Cidade - Estado ou endereço inicial"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Destino */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Destino final do Frete *</label>
                    <input
                      type="text"
                      required
                      placeholder="Cidade - Estado ou endereço final"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Data */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Data *</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Hora */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Horário *</label>
                    <input
                      type="time"
                      required
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Valor cobrado */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Valor do Frete (R$)</label>
                    <input
                      type="number"
                      placeholder="0.00"
                      value={value || ''}
                      onChange={(e) => setValue(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Caminhão */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Veículo Alocado</label>
                    <select
                      value={truckId}
                      onChange={(e) => setTruckId(e.target.value as TruckId)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="sprinter">Mercedes Sprinter</option>
                      <option value="iveco">Iveco</option>
                      <option value="todos">Todos (A definir)</option>
                    </select>
                  </div>

                  {/* Funcionário Responsável */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Motorista Responsável *</label>
                    <select
                      required
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="">Selecione um motorista</option>
                      {drivers.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.name} ({emp.role})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Status */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Status do Frete</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as CalendarEventStatus)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="Agendado">Agendado</option>
                      <option value="Confirmado">Confirmado</option>
                      <option value="Em andamento">Em andamento</option>
                      <option value="Concluído">Concluído</option>
                      <option value="Cancelado">Cancelado</option>
                    </select>
                  </div>
                </div>

                {/* Observações */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Observações do Serviço</label>
                  <textarea
                    rows={3}
                    placeholder="Especifique os itens que serão transportados, orientações especiais de carga, ajudantes contratados, etc."
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors resize-none"
                  />
                </div>

                {/* Equipe e Lançamentos Vinculados */}
                {selectedEvent && (
                  <div className="space-y-2 border-t border-slate-850 pt-4">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      👥 Equipe e Lançamentos de Pagamento
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {/* Motorista Principal */}
                      <div className="p-3 bg-slate-950/40 border border-slate-850 rounded-2xl flex flex-col justify-between">
                        <div>
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Motorista Responsável</span>
                          {(() => {
                            const mainDriver = employees.find((e) => e.id === employeeId);
                            return mainDriver ? (
                              <p className="font-extrabold text-white text-xs mt-1">{mainDriver.name}</p>
                            ) : (
                              <p className="text-slate-500 text-xs italic mt-1">Nenhum motorista selecionado</p>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Outros Participantes / Lançamentos */}
                      <div className="p-3 bg-slate-950/40 border border-slate-850 rounded-2xl flex flex-col justify-between sm:col-span-1">
                        <div>
                          <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Pagamentos Realizados</span>
                          {(() => {
                            const relatedEvents = (employeeEvents || []).filter(
                              (evt) => evt.isFreight && evt.freightIds?.includes(selectedEvent.id)
                            );
                            if (relatedEvents.length === 0) {
                              return <p className="text-slate-500 text-xs italic mt-1">Nenhum outro participante com lançamento neste frete.</p>;
                            }
                            return (
                              <div className="space-y-1.5 mt-2">
                                {relatedEvents.map((evt) => {
                                  const emp = employees.find((e) => e.id === evt.employeeId);
                                  return (
                                    <div key={evt.id} className="flex justify-between items-center text-[11px] text-slate-300">
                                      <span>
                                        🧑‍💻 <strong className="text-white">{emp?.name || 'Funcionário'}</strong>
                                      </span>
                                      <span className="text-brand-yellow font-extrabold">+{formatBRL(evt.value)}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-between items-center pt-4 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={handleDeleteEvent}
                    className="px-5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold rounded-xl text-xs transition-colors"
                  >
                    Excluir Agendamento
                  </button>
                  
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedEvent(null)}
                      className="px-5 py-2.5 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-brand-yellow hover:bg-brand-yellow/90 text-slate-950 font-black rounded-xl text-xs transition-all duration-200 shadow-md shadow-brand-yellow/10"
                    >
                      Salvar Alterações
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
