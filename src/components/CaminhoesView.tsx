/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../contexts/CRMContext';
import {
  Truck as TruckIcon,
  Wrench,
  Droplet,
  Fuel,
  Disc,
  Sparkles,
  FileText,
  ShieldCheck,
  MoreHorizontal,
  Plus,
  Calendar,
  X,
  History,
  Activity,
  TrendingDown,
  Info,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addTruckEvent, deleteTruckEvent } from '../services/db';
import { TruckEvent, TruckEventType, TruckId } from '../types';
import { formatBRL, getTodayDateString, isDateInPeriod } from '../utils/date';
import { PeriodFilter } from './PremiumFilters';

const DEFAULT_TRUCKS = [
  {
    id: 'sprinter' as TruckId,
    name: 'Mercedes Sprinter',
    plate: '',
    model: '',
    imageUrl: 'https://i.postimg.cc/XYzVpWM7/Captura-de-tela-2026-06-18-193704.png'
  },
  {
    id: 'iveco' as TruckId,
    name: 'Iveco',
    plate: '',
    model: '',
    imageUrl: 'https://i.postimg.cc/tJM6BfZ5/Captura-de-tela-2026-06-18-193643.png'
  }
];

export default function CaminhoesView() {
  const {
    truckEvents,
    calendarEvents,
    dashboardPeriod,
    setDashboardPeriod,
    customDateRange,
    setCustomDateRange
  } = useCRM();

  const [selectedTruckId, setSelectedTruckId] = useState<TruckId>('sprinter');
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  // Form Fields
  const [type, setType] = useState<TruckEventType>('Combustível');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [value, setValue] = useState(0);
  const [date, setDate] = useState(getTodayDateString());
  const [observations, setObservations] = useState('');

  // Selected Truck Object
  const selectedTruck = useMemo(() => {
    return DEFAULT_TRUCKS.find(t => t.id === selectedTruckId);
  }, [selectedTruckId]);

  // Filter collections based on period
  const filteredTruckEventsGlobal = useMemo(() => {
    return truckEvents.filter((e) => isDateInPeriod(e.date, dashboardPeriod, customDateRange));
  }, [truckEvents, dashboardPeriod, customDateRange]);

  const filteredCalendarEventsGlobal = useMemo(() => {
    return calendarEvents.filter((e) => isDateInPeriod(e.date, dashboardPeriod, customDateRange));
  }, [calendarEvents, dashboardPeriod, customDateRange]);

  // Selected Truck Events (Expenses)
  const selectedTruckEvents = useMemo(() => {
    return filteredTruckEventsGlobal.filter(e => e.truckId === selectedTruckId);
  }, [filteredTruckEventsGlobal, selectedTruckId]);

  // Calculations for selected truck
  const metrics = useMemo(() => {
    const totalExpenses = selectedTruckEvents.reduce((sum, e) => sum + (e.value || 0), 0);
    const eventsCount = selectedTruckEvents.length;

    // Last event calculation (sorting by date descending)
    const sorted = [...selectedTruckEvents].sort((a, b) => b.date.localeCompare(a.date));
    const lastEvent = sorted[0]?.title || 'Nenhum';
    const lastEventDate = sorted[0]?.date || 'N/A';

    return {
      totalExpenses,
      eventsCount,
      lastEvent,
      lastEventDate
    };
  }, [selectedTruckEvents]);

  const handleOpenDetailForTruck = (truckId: TruckId) => {
    setSelectedTruckId(truckId);
    setShowRegisterForm(false);
    clearForm();
    setIsDetailDialogOpen(true);
  };

  const handleRegisterEventForTruck = (truckId: TruckId) => {
    setSelectedTruckId(truckId);
    setShowRegisterForm(true);
    clearForm();
    setIsDetailDialogOpen(true);
  };

  const clearForm = () => {
    setType('Combustível');
    setTitle('');
    setDescription('');
    setValue(0);
    setDate(getTodayDateString());
    setObservations('');
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !value) {
      alert('Por favor, preencha o Título e o Valor');
      return;
    }

    try {
      await addTruckEvent({
        truckId: selectedTruckId,
        type,
        title,
        description,
        value,
        date,
        observations,
        photoUrl: undefined
      });
      clearForm();
      setShowRegisterForm(false);
    } catch (err) {
      console.error('Error creating truck event:', err);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (window.confirm('Excluir este registro de despesa?')) {
      try {
        await deleteTruckEvent(id);
      } catch (err) {
        console.error('Error deleting event:', err);
      }
    }
  };

  // Event icon helper
  const getEventIcon = (t: TruckEventType) => {
    switch (t) {
      case 'Manutenção':
        return <Wrench className="w-4 h-4 text-orange-400" />;
      case 'Troca de óleo':
        return <Droplet className="w-4 h-4 text-cyan-400" />;
      case 'Combustível':
        return <Fuel className="w-4 h-4 text-yellow-400" />;
      case 'Pneu':
        return <Disc className="w-4 h-4 text-rose-400" />;
      case 'Lavagem':
        return <Sparkles className="w-4 h-4 text-indigo-400" />;
      case 'Documento':
        return <FileText className="w-4 h-4 text-emerald-400" />;
      case 'Seguro':
        return <ShieldCheck className="w-4 h-4 text-blue-400" />;
      default:
        return <MoreHorizontal className="w-4 h-4 text-slate-400" />;
    }
  };

  // Event color badge helper
  const getEventBadgeClass = (t: TruckEventType) => {
    switch (t) {
      case 'Manutenção': return 'bg-orange-500/10 text-orange-400 border border-orange-500/20';
      case 'Troca de óleo': return 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20';
      case 'Combustível': return 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
      case 'Pneu': return 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
      case 'Lavagem': return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20';
      case 'Documento': return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
      case 'Seguro': return 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border border-slate-500/20';
    }
  };

  return (
    <div className="space-y-8 pb-12 font-sans selection:bg-yellow-400 selection:text-slate-950">
      {/* Header and Fleet Overview */}
      <div className="bg-slate-900/40 p-6 rounded-3xl border border-slate-900 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2" id="header-caminhoes">
            <TruckIcon className="w-6 h-6 text-yellow-400" />
            Controle de Frota
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Gestão de despesas, manutenções periódicas e faturamento por veículo. Clique em qualquer caminhão para abrir os detalhes.
          </p>
        </div>
        <div className="shrink-0 w-full lg:w-auto">
          <PeriodFilter
            period={dashboardPeriod}
            onChangePeriod={setDashboardPeriod}
            customRange={customDateRange}
            onChangeCustomRange={setCustomDateRange}
          />
        </div>
      </div>

      {/* Two Large Trucks Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8" id="trucks-grid">
        {DEFAULT_TRUCKS.map((truck) => {
          // Dynamic calculation for status
          const isEnServicio = filteredCalendarEventsGlobal.some(
            (e) => e.truckId === truck.id && (e.status === 'Em andamento' || e.status === 'Agendado' || e.status === 'Confirmado')
          );
          
          const truckEvts = filteredTruckEventsGlobal.filter(e => e.truckId === truck.id);
          const expensesCount = truckEvts.length;
          const totalSpent = truckEvts.reduce((sum, e) => sum + (e.value || 0), 0);

          const isEnManutencao = truckEvts.some(e => e.type === 'Manutenção');
          const status = isEnManutencao ? 'Manutenção' : (isEnServicio ? 'Em serviço' : 'Disponível');

          return (
            <motion.div
              key={truck.id}
              id={`truck-card-${truck.id}`}
              onClick={() => handleOpenDetailForTruck(truck.id)}
              whileHover={{ scale: 1.01, y: -4 }}
              className="group relative cursor-pointer h-[380px] rounded-3xl overflow-hidden border border-slate-850 hover:border-yellow-400/50 hover:shadow-yellow-400/5 transition-all shadow-xl flex flex-col justify-between p-6 bg-slate-950"
            >
              {/* Image background with cover ratio */}
              <img
                referrerPolicy="no-referrer"
                src={imageErrors[truck.id] ? 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600&q=80' : truck.imageUrl}
                alt={truck.name}
                onError={() => setImageErrors(prev => ({ ...prev, [truck.id]: true }))}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />

              {/* Dark overlay for text legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-slate-950/30 group-hover:via-slate-950/50 transition-all duration-300 rounded-3xl" />

              {/* Top Section over image */}
              <div className="relative z-10 flex items-start justify-end w-full">
                {/* Status Badge */}
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                  status === 'Disponível'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : status === 'Em serviço'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${
                    status === 'Disponível' 
                      ? 'bg-emerald-400 animate-pulse' 
                      : status === 'Em serviço'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-rose-400 animate-pulse'
                  }`} />
                  {status}
                </span>
              </div>

              {/* Bottom Section over image */}
              <div className="relative z-10 w-full space-y-4">
                <div className="space-y-1">
                  <h2 className="text-2xl font-black text-white group-hover:text-yellow-400 transition-colors">
                    {truck.name}
                  </h2>
                </div>

                {/* Registrar Evento button */}
                <button
                  id={`btn-register-event-${truck.id}`}
                  onClick={(e) => {
                    e.stopPropagation(); // Avoid opening details dialog directly
                    handleRegisterEventForTruck(truck.id);
                  }}
                  className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 active:scale-[0.98] text-slate-950 text-xs font-black rounded-2xl shadow-lg shadow-yellow-400/10 transition-all text-center uppercase tracking-wider flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  Registrar Evento
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* ------------------- DETAIL DIALOG FOR TRUCK (POPUP) ------------------- */}
      <AnimatePresence>
        {isDetailDialogOpen && selectedTruck && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto backdrop-blur-sm" id="detail-modal-container">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-4xl relative overflow-hidden my-8 shadow-2xl"
              id={`truck-detail-modal-${selectedTruckId}`}
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              {/* Close and Header */}
              <div className="flex justify-between items-start mb-6 pb-4 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 rounded-2xl">
                    <TruckIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-black text-white">{selectedTruck.name}</h2>
                      {selectedTruck.plate && (
                        <span className="bg-yellow-400 text-slate-950 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                          {selectedTruck.plate}
                        </span>
                      )}
                    </div>
                    {selectedTruck.model && (
                      <p className="text-slate-400 text-xs mt-0.5">{selectedTruck.model}</p>
                    )}
                  </div>
                </div>
                <button
                  id="btn-close-modal"
                  onClick={() => setIsDetailDialogOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
                {/* Resumo grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="metrics-summary-grid">
                  <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Total de Gastos</span>
                    <span className="text-xl font-black text-rose-400">{formatBRL(metrics.totalExpenses)}</span>
                  </div>

                  <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Quantidade de Eventos</span>
                    <span className="text-xl font-black text-yellow-400">{metrics.eventsCount}</span>
                  </div>

                  <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Último Evento</span>
                    <span className="text-sm font-bold text-white truncate block" title={metrics.lastEvent}>{metrics.lastEvent}</span>
                  </div>

                  <div className="bg-slate-950/40 border border-slate-850 p-4 rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Data do Último Evento</span>
                    <span className="text-sm font-bold text-slate-300 block">{metrics.lastEventDate}</span>
                  </div>
                </div>

                {/* Form Trigger Button */}
                <div className="flex justify-between items-center bg-slate-950/20 p-4 border border-slate-850 rounded-2xl">
                  <div>
                    <h3 className="text-sm font-black text-white">Precisa lançar uma nova despesa?</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Adicione combustíveis, manutenções, peças e mais.</p>
                  </div>
                  <button
                    id="btn-trigger-register-form"
                    onClick={() => setShowRegisterForm(!showRegisterForm)}
                    className="flex items-center gap-1.5 px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black rounded-xl transition-all"
                  >
                    {showRegisterForm ? (
                      <>
                        <X className="w-4 h-4" /> Fechar Formulário
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" /> Registrar Evento
                      </>
                    )}
                  </button>
                </div>

                {/* Collapsible Register Event Form */}
                <AnimatePresence>
                  {showRegisterForm && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                      id="register-event-form-section"
                    >
                      <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-5 space-y-4">
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                          <Plus className="w-4 h-4 text-yellow-400" />
                          Registrar Novo Evento
                        </h3>

                        <form onSubmit={handleCreateEvent} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Tipo do Evento *</label>
                              <select
                                value={type}
                                onChange={(e) => setType(e.target.value as TruckEventType)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                              >
                                <option value="Combustível">Combustível</option>
                                <option value="Manutenção">Manutenção</option>
                                <option value="Troca de óleo">Troca de óleo</option>
                                <option value="Pneu">Pneu</option>
                                <option value="Lavagem">Lavagem</option>
                                <option value="Documento">Documento</option>
                                <option value="Seguro">Seguro</option>
                                <option value="Outro">Outro</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Título *</label>
                              <input
                                type="text"
                                required
                                placeholder="Ex: Abastecimento Diesel S10"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Valor Gasto (R$) *</label>
                              <input
                                type="number"
                                step="any"
                                required
                                placeholder="0,00"
                                value={value || ''}
                                onChange={(e) => setValue(Number(e.target.value))}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Descrição</label>
                              <input
                                type="text"
                                placeholder="Ex: Posto Graal - Rod. dos Bandeirantes"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Data *</label>
                              <input
                                type="date"
                                required
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Observações</label>
                            <textarea
                              rows={2.5}
                              placeholder="Observações ou detalhes adicionais..."
                              value={observations}
                              onChange={(e) => setObservations(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-slate-200 text-xs focus:outline-none focus:border-yellow-400 transition-colors resize-none"
                            />
                          </div>

                          <button
                            type="submit"
                            id="btn-save-event"
                            className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black rounded-xl shadow-md transition-all uppercase tracking-wider"
                          >
                            Salvar Evento
                          </button>
                        </form>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* History Section below */}
                <div className="space-y-4" id="history-section">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-yellow-400" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Histórico de Eventos</h4>
                  </div>

                  <div className="space-y-3">
                    {selectedTruckEvents.length > 0 ? (
                      [...selectedTruckEvents]
                        .sort((a, b) => b.date.localeCompare(a.date))
                        .map((evt) => (
                          <div
                            key={evt.id}
                            className="p-4 bg-slate-950/40 border border-slate-850 rounded-2xl flex items-center justify-between gap-4 group hover:border-slate-800 transition-all"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className={`p-2.5 rounded-xl shrink-0 ${getEventBadgeClass(evt.type)}`}>
                                {getEventIcon(evt.type)}
                              </div>
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-xs font-black text-white truncate">{evt.title}</h4>
                                  <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded ${getEventBadgeClass(evt.type)}`}>
                                    {evt.type}
                                  </span>
                                </div>
                                {evt.description && (
                                  <p className="text-[10px] text-slate-400 leading-relaxed">{evt.description}</p>
                                )}
                                {evt.observations && (
                                  <p className="text-[10px] text-yellow-400/85 italic leading-relaxed">
                                    <span className="font-bold text-slate-500 not-italic uppercase tracking-wider text-[8px] mr-1">Obs:</span>
                                    {evt.observations}
                                  </p>
                                )}
                                <span className="text-[9px] text-slate-500 font-bold block flex items-center gap-1 pt-1">
                                  <Calendar className="w-3 h-3" /> {evt.date}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-xs font-black text-rose-400">-{formatBRL(evt.value)}</p>
                              <button
                                onClick={() => handleDeleteEvent(evt.id)}
                                className="text-[9px] text-slate-500 hover:text-red-400 hover:underline mt-1 font-bold block"
                              >
                                Excluir
                              </button>
                            </div>
                          </div>
                        ))
                    ) : (
                      <div className="text-center py-12 text-slate-500 text-xs border border-dashed border-slate-850 rounded-2xl bg-slate-950/10">
                        Nenhum evento registrado para este veículo.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
