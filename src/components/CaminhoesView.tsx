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
import { addTruckEvent, deleteTruckEvent, updateTruck, updateTruckEvent } from '../services/db';
import { TruckEvent, TruckEventType, TruckId } from '../types';
import { formatBRL, getTodayDateString, isDateInPeriod } from '../utils/date';
import { PeriodFilter } from './PremiumFilters';

export default function CaminhoesView() {
  const {
    trucks,
    truckEvents,
    calendarEvents,
    dashboardPeriod,
    setDashboardPeriod,
    customDateRange,
    setCustomDateRange,
    addTruck,
    deleteTruck,
    showToast,
    showConfirm
  } = useCRM();

  const [selectedTruckId, setSelectedTruckId] = useState<string>('');
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  // Form Fields for new event
  const [type, setType] = useState<TruckEventType>('Combustível');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [value, setValue] = useState(0);
  const [date, setDate] = useState(getTodayDateString());
  const [observations, setObservations] = useState('');
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // Form Fields for new truck
  const [isRegisterTruckOpen, setIsRegisterTruckOpen] = useState(false);
  const [isEditingTruck, setIsEditingTruck] = useState(false);
  const [newTruckName, setNewTruckName] = useState('');
  const [newTruckPlate, setNewTruckPlate] = useState('');
  const [newTruckModel, setNewTruckModel] = useState('');
  const [newTruckImage, setNewTruckImage] = useState('');

  // Selected Truck Object
  const selectedTruck = useMemo(() => {
    if (selectedTruckId) {
      const found = trucks.find(t => t.id === selectedTruckId);
      if (found) return found;
    }
    return trucks[0] || null;
  }, [trucks, selectedTruckId]);

  const activeTruckId = selectedTruck?.id || '';

  const handleCreateTruck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTruckName) return;
    try {
      const img = newTruckImage.trim() || 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=600&q=80';
      if (isEditingTruck && selectedTruck) {
        await updateTruck(selectedTruck.id, {
          name: newTruckName.trim(),
          plate: newTruckPlate.trim(),
          model: newTruckModel.trim(),
          imageUrl: img
        });
      } else {
        await addTruck({
          name: newTruckName.trim(),
          plate: newTruckPlate.trim(),
          model: newTruckModel.trim(),
          imageUrl: img
        });
      }
      setNewTruckName('');
      setNewTruckPlate('');
      setNewTruckModel('');
      setNewTruckImage('');
      setIsRegisterTruckOpen(false);
      setIsEditingTruck(false);
    } catch (err) {
      console.error('Error saving truck:', err);
    }
  };

  const handleStartEditTruck = () => {
    if (!selectedTruck) return;
    setNewTruckName(selectedTruck.name);
    setNewTruckPlate(selectedTruck.plate || '');
    setNewTruckModel(selectedTruck.model || '');
    setNewTruckImage(selectedTruck.imageUrl || '');
    setIsEditingTruck(true);
    setIsRegisterTruckOpen(true);
  };

  const handleDeleteTruck = (id: string, name: string) => {
    showConfirm(
      `Tem certeza que deseja excluir o caminhão ${name}? Todos os eventos vinculados a ele continuarão no histórico.`,
      async () => {
        try {
          await deleteTruck(id);
          setIsDetailDialogOpen(false);
          showToast(`Caminhão ${name} excluído com sucesso!`, 'success');
        } catch (err) {
          console.error(err);
          showToast(`Erro ao excluir o caminhão ${name}.`, 'error');
        }
      },
      'Excluir Caminhão'
    );
  };

  // Filter collections based on period
  const filteredTruckEventsGlobal = useMemo(() => {
    return truckEvents.filter((e) => isDateInPeriod(e.date, dashboardPeriod, customDateRange));
  }, [truckEvents, dashboardPeriod, customDateRange]);

  const filteredCalendarEventsGlobal = useMemo(() => {
    return calendarEvents.filter((e) => isDateInPeriod(e.date, dashboardPeriod, customDateRange));
  }, [calendarEvents, dashboardPeriod, customDateRange]);

  // Selected Truck Events (Expenses)
  const selectedTruckEvents = useMemo(() => {
    return filteredTruckEventsGlobal.filter(e => e.truckId === activeTruckId);
  }, [filteredTruckEventsGlobal, activeTruckId]);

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
    setEditingEventId(null);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !value) {
      alert('Por favor, preencha o Título e o Valor');
      return;
    }

    try {
      if (editingEventId) {
        await updateTruckEvent(editingEventId, {
          type,
          title,
          description,
          value,
          date,
          observations
        });
      } else {
        await addTruckEvent({
          truckId: activeTruckId,
          type,
          title,
          description,
          value,
          date,
          observations,
          photoUrl: undefined
        });
      }
      clearForm();
      setShowRegisterForm(false);
    } catch (err) {
      console.error('Error saving truck event:', err);
    }
  };

  const handleEditEventClick = (evt: TruckEvent) => {
    setType(evt.type);
    setTitle(evt.title);
    setDescription(evt.description || '');
    setValue(evt.value);
    setDate(evt.date);
    setObservations(evt.observations || '');
    setEditingEventId(evt.id);
    setShowRegisterForm(true);
  };

  const handleDeleteEvent = (id: string) => {
    showConfirm(
      'Tem certeza que deseja excluir este registro de despesa?',
      async () => {
        try {
          await deleteTruckEvent(id);
          showToast('Registro de despesa excluído com sucesso!', 'success');
        } catch (err) {
          console.error(err);
          showToast('Erro ao excluir o registro de despesa.', 'error');
        }
      },
      'Excluir Despesa'
    );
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
        <div className="flex flex-col sm:flex-row items-center gap-4 shrink-0 w-full lg:w-auto">
          <button
            id="btn-add-new-truck"
            onClick={() => setIsRegisterTruckOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black rounded-xl transition-all uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            Cadastrar Caminhão
          </button>
          <PeriodFilter
            period={dashboardPeriod}
            onChangePeriod={setDashboardPeriod}
            customRange={customDateRange}
            onChangeCustomRange={setCustomDateRange}
          />
        </div>
      </div>

      {/* Trucks Cards Grid */}
      {trucks.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/20 border border-dashed border-slate-850 rounded-3xl" id="no-trucks-view">
          <TruckIcon className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-black text-white">Nenhum Caminhão Cadastrado</h3>
          <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
            Não há veículos cadastrados no sistema. Clique em "Cadastrar Caminhão" acima para adicionar um novo veículo e começar o gerenciamento de frota.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8" id="trucks-grid">
          {trucks.map((truck) => {
            // Dynamic calculation for status
            const isEnServicio = filteredCalendarEventsGlobal.some(
              (e) => e.truckId === truck.id && (e.status === 'Em andamento' || e.status === 'Agendado' || e.status === 'Confirmado')
            );
            
            const truckEvts = filteredTruckEventsGlobal.filter(e => e.truckId === truck.id);
            const status = truckEvts.some(e => e.type === 'Manutenção') ? 'Manutenção' : (isEnServicio ? 'Em serviço' : 'Disponível');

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
                <div className="relative z-10 flex items-start justify-between w-full">
                  {truck.plate && (
                    <span className="bg-yellow-400 text-slate-950 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider">
                      {truck.plate}
                    </span>
                  )}
                  <div className="flex-1" />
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
                    {truck.model && (
                      <p className="text-slate-300 text-xs">{truck.model}</p>
                    )}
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
      )}

      {/* ------------------- DETAIL DIALOG FOR TRUCK (POPUP) ------------------- */}
      <AnimatePresence>
        {isDetailDialogOpen && selectedTruck && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto backdrop-blur-sm" id="detail-modal-container">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-4xl relative overflow-hidden my-8 shadow-2xl"
              id={`truck-detail-modal-${selectedTruck.id}`}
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
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleStartEditTruck}
                    className="px-3 py-1.5 text-yellow-400 hover:text-white hover:bg-yellow-400/20 border border-yellow-400/20 hover:border-yellow-400/40 rounded-xl transition-all text-[10px] font-black uppercase tracking-wider"
                  >
                    ✏️ Editar Veículo
                  </button>
                  <button
                    onClick={() => handleDeleteTruck(selectedTruck.id, selectedTruck.name)}
                    className="px-3 py-1.5 text-red-400 hover:text-white hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 rounded-xl transition-all text-[10px] font-black uppercase tracking-wider"
                  >
                    Excluir Veículo
                  </button>
                  <button
                    id="btn-close-modal"
                    onClick={() => setIsDetailDialogOpen(false)}
                    className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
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
                              <div className="flex items-center gap-2 justify-end mt-1">
                                <button
                                  onClick={() => handleEditEventClick(evt)}
                                  className="text-[9px] text-slate-500 hover:text-yellow-400 hover:underline font-bold"
                                >
                                  ✏️ Editar
                                </button>
                                <button
                                  onClick={() => handleDeleteEvent(evt.id)}
                                  className="text-[9px] text-slate-500 hover:text-red-400 hover:underline font-bold"
                                >
                                  🗑️ Excluir
                                </button>
                              </div>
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

      {/* ------------------- REGISTER NEW TRUCK DIALOG (POPUP) ------------------- */}
      <AnimatePresence>
        {isRegisterTruckOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 overflow-y-auto backdrop-blur-sm" id="register-truck-modal-container">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg relative overflow-hidden my-8 shadow-2xl"
              id="register-truck-modal"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              <div className="flex justify-between items-start mb-6 pb-4 border-b border-slate-800/80">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 rounded-2xl">
                    <TruckIcon className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-white">{isEditingTruck ? 'Editar Veículo' : 'Cadastrar Novo Veículo'}</h2>
                    <p className="text-slate-400 text-xs mt-0.5">{isEditingTruck ? 'Edite as informações do caminhão selecionado.' : 'Adicione um novo caminhão à frota do CRM.'}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsRegisterTruckOpen(false);
                    setIsEditingTruck(false);
                  }}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateTruck} className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Nome do Veículo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Mercedes Sprinter, Iveco Daily"
                    value={newTruckName}
                    onChange={(e) => setNewTruckName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Placa (Opcional)</label>
                    <input
                      type="text"
                      placeholder="Ex: ABC-1234"
                      value={newTruckPlate}
                      onChange={(e) => setNewTruckPlate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">Modelo / Ano (Opcional)</label>
                    <input
                      type="text"
                      placeholder="Ex: Sprinter 416 CDI"
                      value={newTruckModel}
                      onChange={(e) => setNewTruckModel(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">URL da Imagem (Opcional)</label>
                  <input
                    type="text"
                    placeholder="https://..."
                    value={newTruckImage}
                    onChange={(e) => setNewTruckImage(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Deixe em branco para usar uma imagem padrão de caminhão.</p>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 mt-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black rounded-xl shadow-md transition-all uppercase tracking-wider"
                >
                  {isEditingTruck ? 'Salvar Alterações' : 'Confirmar Cadastro'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
