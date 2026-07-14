/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../contexts/CRMContext';
import {
  Trello,
  Plus,
  Phone,
  MessageCircle,
  Calendar,
  X,
  Edit2,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Activity,
  DollarSign,
  MapPin,
  Clock,
  User,
  AlertTriangle,
  Flame,
  FileText,
  Tag,
  Briefcase,
  HelpCircle,
  Truck,
  CheckCircle,
  CalendarCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { addLead, updateLead, deleteLead, addCalendarEvent } from '../services/db';
import { Lead, LeadStatus, LeadPriority, LeadTemperature, LeadSource, NegotiationReason, LostReason, LeadHistoryItem } from '../types';
import { formatBRL } from '../utils/date';

export default function LeadsView() {
  const { leads, setBookingLead, setActiveTab, showToast, showConfirm } = useCRM();

  // Active UI States
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeDetailTab, setActiveDetailTab] = useState<'geral' | 'qualificacao' | 'proposta' | 'historico'>('geral');
  const [isNewDialogOpen, setIsNewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  
  // "Perdido" Reason Dialog State
  const [lostReasonDialog, setLostReasonDialog] = useState<{ isOpen: boolean; leadId: string; nextStatus: LeadStatus } | null>(null);
  const [selectedLostReason, setSelectedLostReason] = useState<LostReason>('Fechou com concorrente');

  // Confirmar Frete Modal States
  const [confirmFreightDialog, setConfirmFreightDialog] = useState<{ isOpen: boolean; leadId: string; oldStatus: LeadStatus } | null>(null);
  const [freightValue, setFreightValue] = useState<number>(0);
  const [freightOrigin, setFreightOrigin] = useState<string>('');
  const [freightDestination, setFreightDestination] = useState<string>('');
  const [freightDate, setFreightDate] = useState<string>('');
  const [freightTime, setFreightTime] = useState<string>('08:00');
  const [freightTruck, setFreightTruck] = useState<string>('Todos');

  // New Lead Form States
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [leadSource, setLeadSource] = useState<LeadSource>('WhatsApp');
  const [priority, setPriority] = useState<LeadPriority>('Média');
  const [temperature, setTemperature] = useState<LeadTemperature>('🌤 Morno');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [estimatedValue, setEstimatedValue] = useState(0);
  const [observations, setObservations] = useState('');

  // Edit Lead Form States
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editLeadSource, setEditLeadSource] = useState<LeadSource>('WhatsApp');
  const [editPriority, setEditPriority] = useState<LeadPriority>('Média');
  const [editTemperature, setEditTemperature] = useState<LeadTemperature>('🌤 Morno');
  const [editOrigin, setEditOrigin] = useState('');
  const [editDestination, setEditDestination] = useState('');
  const [editEstimatedValue, setEditEstimatedValue] = useState(0);
  const [editObservations, setEditObservations] = useState('');
  const [editStatus, setEditStatus] = useState<LeadStatus>('Novo Lead');
  
  // Qualification fields
  const [desiredDate, setDesiredDate] = useState('');
  const [desiredTime, setDesiredTime] = useState('08:00');
  const [transportItems, setTransportItems] = useState('');
  const [itemsQuantity, setItemsQuantity] = useState('');
  const [needsHelper, setNeedsHelper] = useState<'Sim' | 'Não'>('Não');

  // Quote sent fields
  const [quoteSentDate, setQuoteSentDate] = useState('');

  // Negotiation fields
  const [negotiationReason, setNegotiationReason] = useState<NegotiationReason>('Aguardando confirmação');

  // Kanban Columns (Excluding 'Concluído' as requested: Concluído lead is removed from Leads board and synced to Customers)
  const stages: LeadStatus[] = [
    'Novo Lead',
    'Qualificação',
    'Orçamento Enviado',
    'Negociação',
    'Frete Confirmado',
    'Em Execução',
    'Perdido'
  ];

  // Helper to determine Monday/Pipedrive style colors for headers
  const getStageColor = (stage: LeadStatus) => {
    switch (stage) {
      case 'Novo Lead':
        return 'border-yellow-500/30 text-yellow-400 bg-yellow-500/10';
      case 'Qualificação':
        return 'border-sky-500/30 text-sky-400 bg-sky-500/10';
      case 'Orçamento Enviado':
        return 'border-amber-500/30 text-amber-500 bg-amber-500/10';
      case 'Negociação':
        return 'border-indigo-500/30 text-indigo-400 bg-indigo-500/10';
      case 'Frete Confirmado':
        return 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10';
      case 'Em Execução':
        return 'border-teal-500/30 text-teal-400 bg-teal-500/10';
      case 'Perdido':
        return 'border-rose-500/30 text-rose-400 bg-rose-500/10';
      default:
        return 'border-slate-800 text-slate-400 bg-slate-900/50';
    }
  };

  const getPriorityBadge = (p: LeadPriority) => {
    switch (p) {
      case 'Urgente':
        return 'bg-red-500/10 text-red-400 border border-red-500/20';
      case 'Alta':
        return 'bg-amber-500/10 text-amber-500 border border-amber-500/20';
      case 'Média':
        return 'bg-yellow-400/10 text-yellow-400 border border-yellow-400/20';
      case 'Baixa':
        return 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
    }
  };

  // Group leads by active stages
  const leadsByStage = useMemo(() => {
    const map: { [key in LeadStatus]: Lead[] } = {
      'Novo Lead': [],
      'Qualificação': [],
      'Orçamento Enviado': [],
      'Negociação': [],
      'Frete Confirmado': [],
      'Em Execução': [],
      'Concluído': [],
      'Perdido': []
    };
    leads.forEach((l) => {
      if (map[l.status]) {
        map[l.status].push(l);
      }
    });
    return map;
  }, [leads]);

  // Helper to determine if a quote lead is stale (> 3 days in "Orçamento Enviado")
  const isStaleQuote = (lead: Lead) => {
    if (lead.status !== 'Orçamento Enviado' || !lead.quoteSentDate) return false;
    const sent = new Date(lead.quoteSentDate);
    const today = new Date();
    sent.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diffTime = today.getTime() - sent.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 3;
  };

  const getStaleDaysCount = (lead: Lead) => {
    if (!lead.quoteSentDate) return 0;
    const sent = new Date(lead.quoteSentDate);
    const today = new Date();
    sent.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    const diffTime = today.getTime() - sent.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Create a Lead (automatically entering "Novo Lead")
  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      alert('Por favor, insira Nome e Telefone para cadastrar.');
      return;
    }

    try {
      await addLead({
        name,
        phone,
        city: city || 'Não informada',
        leadSource,
        priority,
        temperature,
        origin: '',
        destination: '',
        estimatedValue: 0,
        status: 'Novo Lead',
        observations
      });

      // Reset form fields
      setName('');
      setPhone('');
      setCity('');
      setLeadSource('WhatsApp');
      setPriority('Média');
      setTemperature('🌤 Morno');
      setObservations('');
      setIsNewDialogOpen(false);
    } catch (err) {
      console.error('Error adding lead:', err);
    }
  };

  // Handler for Stage Shifters / Status movements
  const handleMoveStage = async (leadId: string, currentStatus: LeadStatus, direction: 'next' | 'prev') => {
    const currentIndex = stages.indexOf(currentStatus);
    let newIndex = currentIndex;
    if (direction === 'next' && currentIndex < stages.length - 1) {
      newIndex += 1;
    } else if (direction === 'prev' && currentIndex > 0) {
      newIndex -= 1;
    }

    if (newIndex !== currentIndex) {
      const newStatus = stages[newIndex];
      
      // If moving to 'Perdido', force reason selection modal first!
      if (newStatus === 'Perdido') {
        setSelectedLostReason('Fechou com concorrente');
        setLostReasonDialog({ isOpen: true, leadId, nextStatus: 'Perdido' });
        return;
      }

      // If moving to 'Frete Confirmado', force the confirmation dialog first!
      if (newStatus === 'Frete Confirmado') {
        const lead = leads.find(l => l.id === leadId);
        if (lead) {
          setFreightValue(lead.estimatedValue || 0);
          setFreightOrigin(lead.origin || '');
          setFreightDestination(lead.destination || '');
          setFreightDate(lead.desiredDate || new Date().toISOString().split('T')[0]);
          setFreightTime(lead.desiredTime || '08:00');
          setFreightTruck('Todos');
          setConfirmFreightDialog({
            isOpen: true,
            leadId,
            oldStatus: currentStatus
          });
        }
        return;
      }

      await applyStageUpdate(leadId, currentStatus, newStatus);
    }
  };

  // Confirm Freight dialog submit handler (creates calendar event & updates lead stage/fields)
  const handleConfirmFreight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmFreightDialog) return;
    const { leadId, oldStatus } = confirmFreightDialog;

    // Validation
    const errors: string[] = [];
    if (!freightValue || freightValue <= 0) errors.push('Valor do Frete é obrigatório e deve ser maior que zero.');
    if (!freightOrigin.trim()) errors.push('Endereço de Origem é obrigatório.');
    if (!freightDestination.trim()) errors.push('Endereço de Destino é obrigatório.');
    if (!freightDate) errors.push('Data do Frete é obrigatória.');
    if (!freightTime) errors.push('Horário do Frete é obrigatório.');
    if (!freightTruck) errors.push('Caminhão é obrigatório.');

    if (errors.length > 0) {
      alert(errors.join('\n'));
      return;
    }

    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    try {
      const obsParts: string[] = [];
      if (lead.transportItems) obsParts.push(`O que será transportado: ${lead.transportItems}`);
      if (lead.itemsQuantity) obsParts.push(`Quantidade: ${lead.itemsQuantity}`);
      if (lead.needsHelper) obsParts.push(`Ajudante: ${lead.needsHelper}`);
      if (lead.observations) obsParts.push(`Obs: ${lead.observations}`);
      const concatenatedObs = obsParts.join(' | ');

      // Map the truck selection correctly to 'sprinter' | 'iveco' | 'todos'
      let mappedTruck = 'todos';
      if (freightTruck === 'Mercedes Sprinter') mappedTruck = 'sprinter';
      else if (freightTruck === 'Iveco') mappedTruck = 'iveco';

      // 1. Create a document in the Agenda (calendar collection)
      await addCalendarEvent({
        clientName: lead.name,
        clientPhone: lead.phone,
        origin: freightOrigin,
        destination: freightDestination,
        date: freightDate,
        time: freightTime,
        value: freightValue,
        observations: concatenatedObs,
        truckId: mappedTruck,
        status: 'Agendado',
        leadId: leadId,
        employeeId: ''
      });

      // 2. Update the lead document directly with these specific requested fields:
      const updatedHistory: LeadHistoryItem[] = [
        {
          date: new Date().toISOString().split('T')[0],
          text: `Frete confirmado e integrado à Agenda. Veículo: "${freightTruck}", Valor: ${formatBRL(freightValue)}.`
        },
        ...(lead.history || [])
      ];

      await updateLead(leadId, {
        status: 'Frete Confirmado',
        valorFrete: freightValue,
        enderecoOrigem: freightOrigin,
        enderecoDestino: freightDestination,
        dataFrete: freightDate,
        horarioFrete: freightTime,
        caminhao: freightTruck,
        history: updatedHistory,
        updatedAt: new Date().toISOString()
      });

      // Update selectedLead details if open
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead({
          ...selectedLead,
          status: 'Frete Confirmado',
          valorFrete: freightValue,
          enderecoOrigem: freightOrigin,
          enderecoDestino: freightDestination,
          dataFrete: freightDate,
          horarioFrete: freightTime,
          caminhao: freightTruck,
          history: updatedHistory
        });
      }

      setConfirmFreightDialog(null);
      alert('Frete confirmado e integrado à Agenda com sucesso!');
    } catch (err) {
      console.error('Error confirming freight:', err);
      alert('Erro ao confirmar o frete.');
    }
  };

  // Apply actual DB update for status shifting
  const applyStageUpdate = async (leadId: string, oldStatus: LeadStatus, newStatus: LeadStatus, additionalUpdates: Partial<Lead> = {}) => {
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    // Automatically set quoteSentDate if moving into 'Orçamento Enviado' and not already set
    const extraFields: Partial<Lead> = { ...additionalUpdates };
    if (newStatus === 'Orçamento Enviado' && !lead.quoteSentDate && !additionalUpdates.quoteSentDate) {
      extraFields.quoteSentDate = new Date().toISOString().split('T')[0];
    }

    const updatedHistory: LeadHistoryItem[] = [
      {
        date: new Date().toISOString().split('T')[0],
        text: `Estágio atualizado de "${oldStatus}" para "${newStatus}".`
      },
      ...(lead.history || [])
    ];

    try {
      await updateLead(leadId, {
        status: newStatus,
        history: updatedHistory,
        updatedAt: new Date().toISOString(),
        ...extraFields
      });

      // Synchronize popup details view if currently active
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead({
          ...selectedLead,
          status: newStatus,
          history: updatedHistory,
          ...extraFields
        });
      }
    } catch (err) {
      console.error('Error shifting lead stage:', err);
    }
  };

  // Lost Reason Modal submission
  const handleSaveLostReason = async () => {
    if (!lostReasonDialog) return;
    const { leadId, nextStatus } = lostReasonDialog;
    const lead = leads.find(l => l.id === leadId);
    if (!lead) return;

    const updatedHistory: LeadHistoryItem[] = [
      {
        date: new Date().toISOString().split('T')[0],
        text: `Lead marcado como Perdido. Motivo: "${selectedLostReason}".`
      },
      ...(lead.history || [])
    ];

    try {
      await updateLead(leadId, {
        status: nextStatus,
        lostReason: selectedLostReason,
        history: updatedHistory,
        updatedAt: new Date().toISOString()
      });

      setLostReasonDialog(null);

      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead({
          ...selectedLead,
          status: nextStatus,
          lostReason: selectedLostReason,
          history: updatedHistory
        });
      }
    } catch (err) {
      console.error('Error setting lost reason:', err);
    }
  };

  // Detail Dialog loader
  const handleOpenDetailModal = (lead: Lead) => {
    setSelectedLead(lead);
    setActiveDetailTab('geral');
  };

  // Edit Dialog launcher
  const handleOpenEditDialog = (lead: Lead) => {
    setEditName(lead.name);
    setEditPhone(lead.phone);
    setEditCity(lead.city || '');
    setEditLeadSource(lead.leadSource || 'WhatsApp');
    setEditPriority(lead.priority || 'Média');
    setEditTemperature(lead.temperature || '🌤 Morno');
    setEditOrigin(lead.origin || '');
    setEditDestination(lead.destination || '');
    setEditEstimatedValue(lead.estimatedValue || 0);
    setEditObservations(lead.observations || '');
    setEditStatus(lead.status);

    // Qualification fields
    setDesiredDate(lead.desiredDate || '');
    setDesiredTime(lead.desiredTime || '08:00');
    setTransportItems(lead.transportItems || '');
    setItemsQuantity(lead.itemsQuantity || '');
    setNeedsHelper(lead.needsHelper || 'Não');

    // Proposal
    setQuoteSentDate(lead.quoteSentDate || '');

    // Negotiation
    setNegotiationReason(lead.negotiationReason || 'Aguardando confirmação');

    setIsEditDialogOpen(true);
  };

  // Edit Dialog save
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;

    // If moving to 'Frete Confirmado' from another status, force the confirmation dialog first!
    if (editStatus === 'Frete Confirmado' && selectedLead.status !== 'Frete Confirmado') {
      setIsEditDialogOpen(false);
      setFreightValue(editEstimatedValue || 0);
      setFreightOrigin(editOrigin || '');
      setFreightDestination(editDestination || '');
      setFreightDate(desiredDate || new Date().toISOString().split('T')[0]);
      setFreightTime(desiredTime || '08:00');
      setFreightTruck('Todos');
      setConfirmFreightDialog({
        isOpen: true,
        leadId: selectedLead.id,
        oldStatus: selectedLead.status
      });
      return;
    }

    // Build log text depending on if stage was changed
    const stageChanged = editStatus !== selectedLead.status;
    const logText = stageChanged 
      ? `Dados cadastrais atualizados e estágio alterado de "${selectedLead.status}" para "${editStatus}".`
      : 'Dados do lead atualizados.';

    const historyItem: LeadHistoryItem = {
      date: new Date().toISOString().split('T')[0],
      text: logText
    };

    const updates: Partial<Lead> = {
      name: editName,
      phone: editPhone,
      city: editCity,
      leadSource: editLeadSource,
      priority: editPriority,
      temperature: editTemperature,
      origin: editOrigin,
      destination: editDestination,
      estimatedValue: editEstimatedValue,
      status: editStatus,
      observations: editObservations,
      desiredDate,
      desiredTime,
      transportItems,
      itemsQuantity,
      needsHelper,
      quoteSentDate,
      negotiationReason,
      history: [historyItem, ...(selectedLead.history || [])],
      updatedAt: new Date().toISOString()
    };

    try {
      await updateLead(selectedLead.id, updates);
      setIsEditDialogOpen(false);
      
      // Update selected lead details to reflect saved values
      setSelectedLead({
        ...selectedLead,
        ...updates
      });
    } catch (err) {
      console.error('Error saving lead edits:', err);
    }
  };

  // Delete lead handler
  const handleDeleteLead = (leadId: string) => {
    showConfirm(
      'Tem certeza de que deseja excluir este Lead permanentemente?',
      async () => {
        try {
          await deleteLead(leadId);
          setSelectedLead(null);
          showToast('Lead excluído com sucesso!', 'success');
        } catch (err) {
          console.error(err);
          showToast('Erro ao excluir o Lead.', 'error');
        }
      },
      'Excluir Lead'
    );
  };

  // Booking transition to Agenda view
  const handleScheduleFreight = (lead: Lead) => {
    setBookingLead(lead);
    setActiveTab('Agenda');
  };

  return (
    <div className="space-y-6 pb-12 font-sans selection:bg-yellow-400 selection:text-slate-950">
      
      {/* ------------------- HEADER ------------------- */}
      <div className="bg-slate-900/40 p-6 rounded-3xl border border-slate-900 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Trello className="w-6 h-6 text-yellow-400" />
            Funil de Vendas (CRM Leads)
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Gestão profissional de contatos comerciais, coleta de detalhes de carga e acompanhamento de propostas.
          </p>
        </div>
        <button
          onClick={() => setIsNewDialogOpen(true)}
          className="flex items-center gap-2 px-5 py-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black rounded-2xl shadow-lg shadow-yellow-400/10 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          Novo Lead
        </button>
      </div>

      {/* ------------------- KANBAN BOARD ------------------- */}
      <div className="overflow-x-auto pb-6 scrollbar-thin">
        <div className="flex gap-4 min-w-[1440px] px-1">
          {stages.map((stage) => {
            const columnLeads = leadsByStage[stage] || [];
            const columnTotalValue = columnLeads.reduce((sum, l) => sum + (l.estimatedValue || 0), 0);
            const headerStyle = getStageColor(stage);

            return (
              <div
                key={stage}
                className="w-80 shrink-0 bg-slate-950/40 border border-slate-900 rounded-3xl p-4 flex flex-col max-h-[640px] overflow-hidden"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-900/60 mb-4 shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${headerStyle}`}>
                        {stage}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-bold mt-1.5">{columnLeads.length} {columnLeads.length === 1 ? 'card' : 'cards'}</p>
                  </div>
                  <span className="text-[10px] font-black text-yellow-400 bg-yellow-400/5 px-2 py-1 rounded-md border border-yellow-400/10">
                    {formatBRL(columnTotalValue)}
                  </span>
                </div>

                {/* Cards Container */}
                <div className="flex-1 space-y-3.5 overflow-y-auto pr-1 scrollbar-thin">
                  {columnLeads.length > 0 ? (
                    columnLeads.map((lead) => {
                      const isStale = isStaleQuote(lead);
                      const staleDays = getStaleDaysCount(lead);
                      
                      return (
                        <div
                          key={lead.id}
                          onClick={() => handleOpenDetailModal(lead)}
                          className="p-4 bg-slate-900 border border-slate-800/80 hover:border-slate-700 rounded-2xl cursor-pointer transition-all space-y-3.5 shadow-lg shadow-slate-950/30 group relative overflow-hidden active:scale-[0.99]"
                        >
                          {/* Accent border */}
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-yellow-400/30 group-hover:bg-yellow-400 transition-colors" />

                          {/* Stale Warning Badge */}
                          {isStale && (
                            <div className="flex items-center gap-1 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[9px] font-black px-2 py-1 rounded-md animate-pulse">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>ALERTA: Sem resposta há {staleDays} dias</span>
                            </div>
                          )}

                          {/* Contact core */}
                          <div className="space-y-1 pl-1">
                            <h4 className="text-xs font-black text-white group-hover:text-yellow-400 transition-colors truncate">
                              {lead.name}
                            </h4>
                            <p className="text-[10px] text-slate-500 font-medium">{lead.phone}</p>
                          </div>

                          {/* Metadata row (City, Source, Entry Date) */}
                          <div className="grid grid-cols-2 gap-2 text-[9px] text-slate-400 pl-1">
                            <div className="bg-slate-950/40 px-2 py-1 rounded-lg truncate">
                              <span className="text-slate-600 font-bold mr-1">Cid:</span> {lead.city || 'S/I'}
                            </div>
                            <div className="bg-slate-950/40 px-2 py-1 rounded-lg truncate">
                              <span className="text-slate-600 font-bold mr-1">Origem:</span> {lead.leadSource || 'WhatsApp'}
                            </div>
                          </div>

                          {/* Address routes */}
                          {(lead.origin || lead.destination) && (
                            <div className="bg-slate-950/60 p-2.5 rounded-xl text-[9px] text-slate-400 space-y-1.5 pl-2 border border-slate-900">
                              {lead.origin && (
                                <p className="truncate flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
                                  <span className="truncate">{lead.origin}</span>
                                </p>
                              )}
                              {lead.destination && (
                                <p className="truncate flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 shrink-0" />
                                  <span className="truncate">{lead.destination}</span>
                                </p>
                              )}
                            </div>
                          )}

                          {/* Badges: Priority & Temperature */}
                          <div className="flex flex-wrap gap-1.5 pl-1">
                            <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${getPriorityBadge(lead.priority || 'Média')}`}>
                              {lead.priority || 'Média'}
                            </span>
                            <span className="text-[9px] bg-slate-950 px-1.5 py-0.5 rounded border border-slate-850 font-medium">
                              {lead.temperature || '🌤 Morno'}
                            </span>
                          </div>

                          {/* Footer: Value & Stage Movers */}
                          <div className="pt-2.5 border-t border-slate-850 flex items-center justify-between pl-1">
                            <span className="text-xs font-black text-yellow-400">
                              {formatBRL(lead.estimatedValue || 0)}
                            </span>
                            
                            {/* Arrow stage controls */}
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => handleMoveStage(lead.id, lead.status, 'prev')}
                                disabled={stages.indexOf(lead.status) === 0}
                                className="p-1 hover:bg-slate-800 hover:text-white text-slate-500 rounded disabled:opacity-20 disabled:pointer-events-none transition-colors"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleMoveStage(lead.id, lead.status, 'next')}
                                disabled={stages.indexOf(lead.status) === stages.length - 1}
                                className="p-1 hover:bg-slate-800 hover:text-white text-slate-500 rounded disabled:opacity-20 disabled:pointer-events-none transition-colors"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center py-24 text-slate-700 text-[10px] text-center border-2 border-dashed border-slate-900 rounded-3xl p-4">
                      <Briefcase className="w-6 h-6 text-slate-800 mb-2" />
                      Sem leads nesta coluna
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ------------------- NEW LEAD DIALOG ------------------- */}
      <AnimatePresence>
        {isNewDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-xl relative overflow-hidden my-8"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-black text-white">Criar Novo Lead</h2>
                  <p className="text-slate-400 text-xs">Insira as informações comerciais para cadastrar o lead</p>
                </div>
                <button
                  onClick={() => setIsNewDialogOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleCreateLead} className="space-y-4">
                
                {/* General Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-400 mb-1">Nome Completo / Empresa *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Carlos Roberto Mudanças"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Telefone / WhatsApp *</label>
                    <input
                      type="text"
                      required
                      placeholder="(11) 99999-9999"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Cidade do Lead</label>
                    <input
                      type="text"
                      placeholder="Ex: São Paulo"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Channel / Source */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Origem do Lead</label>
                    <select
                      value={leadSource}
                      onChange={(e) => setLeadSource(e.target.value as LeadSource)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Instagram">Instagram</option>
                      <option value="Site">Site</option>
                      <option value="Indicação">Indicação</option>
                      <option value="Outro">Outro</option>
                    </select>
                  </div>

                  {/* Priority */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Prioridade</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as LeadPriority)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="Baixa">🟢 Baixa</option>
                      <option value="Média">🟡 Média</option>
                      <option value="Alta">🟠 Alta</option>
                      <option value="Urgente">🔴 Urgente</option>
                    </select>
                  </div>

                  {/* Temperature */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Temperatura do Lead</label>
                    <select
                      value={temperature}
                      onChange={(e) => setTemperature(e.target.value as LeadTemperature)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    >
                      <option value="❄ Frio">❄ Frio</option>
                      <option value="🌤 Morno">🌤 Morno</option>
                      <option value="🔥 Quente">🔥 Quente</option>
                    </select>
                  </div>
                </div>

                {/* Observations */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Observações do Lead</label>
                  <textarea
                    rows={2}
                    placeholder="Ex: Itens adicionais, restrições de horários, etc."
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors resize-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={() => setIsNewDialogOpen(false)}
                    className="px-5 py-2.5 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-xl text-xs active:scale-95 transition-all"
                  >
                    Salvar Lead
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- LEAD DETAIL POPUP (Monday / Pipedrive details) ------------------- */}
      <AnimatePresence>
        {selectedLead && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-4xl relative overflow-hidden my-8"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              {/* Title Header */}
              <div className="flex justify-between items-start mb-5 pb-4 border-b border-slate-850">
                <div>
                  <h2 className="text-xl font-black text-white">{selectedLead.name}</h2>
                  <div className="flex flex-wrap gap-2 mt-2 items-center">
                    <span className="text-[10px] text-yellow-400 font-black uppercase bg-yellow-400/5 px-2.5 py-1 rounded-md border border-yellow-400/10">
                      Estágio: {selectedLead.status}
                    </span>
                    <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-md ${getPriorityBadge(selectedLead.priority || 'Média')}`}>
                      Prioridade: {selectedLead.priority || 'Média'}
                    </span>
                    <span className="text-[10px] text-slate-300 font-black uppercase bg-slate-950 px-2.5 py-1 rounded-md border border-slate-850">
                      Termômetro: {selectedLead.temperature || '🌤 Morno'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedLead(null)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Communication Hub */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6 text-center">
                {/* Call */}
                <a
                  href={`tel:${selectedLead.phone.replace(/\D/g, '')}`}
                  className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white hover:bg-slate-850 rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all"
                >
                  <Phone className="w-5 h-5 text-yellow-400" />
                  <span>Telefonar</span>
                </a>

                {/* WhatsApp */}
                <a
                  href={`https://wa.me/55${selectedLead.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white hover:bg-slate-850 rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all"
                >
                  <MessageCircle className="w-5 h-5 text-emerald-400" />
                  <span>WhatsApp</span>
                </a>

                {/* Agendar Frete (Bridge to Calendar) */}
                <button
                  onClick={() => handleScheduleFreight(selectedLead)}
                  className="p-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-2xl text-xs font-extrabold flex flex-col items-center justify-center gap-1.5 shadow-lg shadow-yellow-400/5 col-span-2 sm:col-span-1 active:scale-95 transition-all"
                >
                  <Calendar className="w-5 h-5 stroke-[2.5]" />
                  <span>Agendar Frete</span>
                </button>

                {/* Edit */}
                <button
                  onClick={() => handleOpenEditDialog(selectedLead)}
                  className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white hover:bg-slate-850 rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all"
                >
                  <Edit2 className="w-5 h-5 text-sky-400" />
                  <span>Editar Lead</span>
                </button>

                {/* Delete */}
                <button
                  onClick={() => handleDeleteLead(selectedLead.id)}
                  className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/25 rounded-2xl text-xs font-bold flex flex-col items-center justify-center gap-1.5 transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                  <span>Excluir Lead</span>
                </button>
              </div>

              {/* Grouped Tabs Menu */}
              <div className="flex border-b border-slate-850 mb-6 gap-2 overflow-x-auto scrollbar-none">
                <button
                  onClick={() => setActiveDetailTab('geral')}
                  className={`px-4 py-2 text-xs font-extrabold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${
                    activeDetailTab === 'geral'
                      ? 'border-yellow-400 text-yellow-400'
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Contatos & Origem
                </button>
                <button
                  onClick={() => setActiveDetailTab('qualificacao')}
                  className={`px-4 py-2 text-xs font-extrabold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${
                    activeDetailTab === 'qualificacao'
                      ? 'border-yellow-400 text-yellow-400'
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Qualificação de Frete
                </button>
                <button
                  onClick={() => setActiveDetailTab('proposta')}
                  className={`px-4 py-2 text-xs font-extrabold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${
                    activeDetailTab === 'proposta'
                      ? 'border-yellow-400 text-yellow-400'
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Orçamento & Negociação
                </button>
                <button
                  onClick={() => setActiveDetailTab('historico')}
                  className={`px-4 py-2 text-xs font-extrabold uppercase tracking-wider border-b-2 transition-colors whitespace-nowrap ${
                    activeDetailTab === 'historico'
                      ? 'border-yellow-400 text-yellow-400'
                      : 'border-transparent text-slate-500 hover:text-slate-300'
                  }`}
                >
                  Logs de Interações ({selectedLead.history?.length || 0})
                </button>
              </div>

              {/* Tab Contents */}
              <div className="min-h-[260px] bg-slate-950/40 border border-slate-900 rounded-2xl p-5">
                
                {/* 1. Tab: Geral */}
                {activeDetailTab === 'geral' && (
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
                      <User className="w-4 h-4 text-yellow-400" />
                      Informações Cadastrais
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Telefone / WhatsApp:</span>
                        <span className="font-extrabold text-white">{selectedLead.phone}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Cidade:</span>
                        <span className="font-bold text-white">{selectedLead.city || 'Não informada'}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Origem Marketing (Lead):</span>
                        <span className="font-bold text-yellow-400">{selectedLead.leadSource || 'WhatsApp'}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Estimativa Financeira:</span>
                        <span className="font-black text-yellow-400">{formatBRL(selectedLead.estimatedValue || 0)}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Data de Entrada:</span>
                        <span className="font-semibold">{selectedLead.createdAt?.split('T')[0] || 'Hoje'}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Última Atualização:</span>
                        <span className="font-semibold">{selectedLead.updatedAt?.split('T')[0] || selectedLead.createdAt?.split('T')[0] || 'Sem alterações'}</span>
                      </p>
                    </div>

                    {selectedLead.observations && (
                      <div className="mt-4 bg-slate-900/80 border border-slate-850 p-4 rounded-xl text-slate-400 italic leading-relaxed text-[11px]">
                        "Observações iniciais: {selectedLead.observations}"
                      </div>
                    )}
                  </div>
                )}

                {/* 2. Tab: Qualificação (Freight Details) */}
                {activeDetailTab === 'qualificacao' && (
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-sky-400" />
                      Coleta de Dados de Frete
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Endereço de Origem:</span>
                        <span className="font-extrabold text-white">{selectedLead.origin || 'Não cadastrado'}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Endereço de Destino:</span>
                        <span className="font-extrabold text-white">{selectedLead.destination || 'Não cadastrado'}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Data Desejada:</span>
                        <span className="font-bold text-white">{selectedLead.desiredDate ? selectedLead.desiredDate.split('-').reverse().join('/') : 'A definir'}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Horário Desejado:</span>
                        <span className="font-bold text-white">{selectedLead.desiredTime || 'A definir'}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Precisa de Ajudante?</span>
                        <span className={`font-bold px-2 py-0.5 rounded ${selectedLead.needsHelper === 'Sim' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-900 text-slate-400'}`}>
                          {selectedLead.needsHelper || 'Não'}
                        </span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Quantidade de Itens:</span>
                        <span className="font-bold text-white">{selectedLead.itemsQuantity || 'Não informado'}</span>
                      </p>
                    </div>

                    <div className="bg-slate-900/80 border border-slate-850 p-4 rounded-xl space-y-2 mt-4">
                      <p className="text-xs font-bold text-slate-400">Itens a serem transportados:</p>
                      <p className="text-[11px] text-slate-300 leading-relaxed italic">
                        {selectedLead.transportItems ? `"${selectedLead.transportItems}"` : 'Nenhum item descrito ainda.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* 3. Tab: Orçamento & Negociação */}
                {activeDetailTab === 'proposta' && (
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
                      <DollarSign className="w-4 h-4 text-amber-500" />
                      Proposta de Orçamento
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Valor do Orçamento:</span>
                        <span className="font-black text-yellow-400 text-sm">{formatBRL(selectedLead.estimatedValue || 0)}</span>
                      </p>
                      <p className="flex justify-between border-b border-slate-900/40 pb-2">
                        <span className="text-slate-500">Data de Envio da Proposta:</span>
                        <span className="font-bold text-white">{selectedLead.quoteSentDate ? selectedLead.quoteSentDate.split('-').reverse().join('/') : 'Não enviada'}</span>
                      </p>
                      
                      {selectedLead.status === 'Negociação' && (
                        <p className="flex justify-between border-b border-slate-900/40 pb-2 col-span-1 md:col-span-2">
                          <span className="text-slate-500">Motivo da Negociação em Andamento:</span>
                          <span className="font-extrabold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">{selectedLead.negotiationReason || 'Aguardando confirmação'}</span>
                        </p>
                      )}

                      {selectedLead.status === 'Perdido' && (
                        <p className="flex justify-between border-b border-slate-900/40 pb-2 col-span-1 md:col-span-2 text-rose-400">
                          <span className="text-slate-500">Motivo de Perda do Lead:</span>
                          <span className="font-extrabold bg-rose-500/10 px-2.5 py-1 rounded border border-rose-500/20">{selectedLead.lostReason || 'Não informado'}</span>
                        </p>
                      )}
                    </div>

                    {isStaleQuote(selectedLead) && (
                      <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 text-rose-400 text-xs flex items-center gap-3 mt-4">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="font-black">Acompanhamento Excedido (Lead Estagnado)</p>
                          <p className="text-[10px] text-rose-500/80 mt-0.5">Este lead está na coluna "Orçamento Enviado" há {getStaleDaysCount(selectedLead)} dias. Faça um follow-up ativo com o cliente!</p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Tab: Logs */}
                {activeDetailTab === 'historico' && (
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
                      <Activity className="w-4.5 h-4.5 text-yellow-400" />
                      Histórico e Rastreabilidade do Lead
                    </h3>

                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
                      {selectedLead.history && selectedLead.history.length > 0 ? (
                        selectedLead.history.map((log, idx) => (
                          <div
                            key={idx}
                            className="p-3 bg-slate-900/60 border border-slate-850 rounded-xl flex items-start gap-3 text-xs text-slate-300"
                          >
                            <span className="text-[10px] bg-slate-950 text-slate-500 font-extrabold py-0.5 px-2 rounded-md border border-slate-900 shrink-0">
                              {log.date.split('-').reverse().join('/')}
                            </span>
                            <span className="leading-relaxed">{log.text}</span>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-12 text-slate-600 text-xs">
                          Sem logs gerados para este lead.
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>
              
              <div className="flex justify-end gap-3 mt-6 border-t border-slate-850 pt-5">
                <button
                  onClick={() => setSelectedLead(null)}
                  className="px-5 py-2.5 bg-slate-950 hover:bg-slate-900 text-slate-400 font-bold rounded-xl text-xs transition-colors"
                >
                  Fechar Detalhes
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- EDIT LEAD FORM DIALOG (Full Fields Management) ------------------- */}
      <AnimatePresence>
        {isEditDialogOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-2xl relative overflow-hidden my-8"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              <div className="flex justify-between items-start mb-6 border-b border-slate-850 pb-4">
                <div>
                  <h2 className="text-lg font-black text-white">Editar Lógica e Cadastro do Lead</h2>
                  <p className="text-slate-400 text-xs">Mapeie todos os detalhes do frete no funil de vendas</p>
                </div>
                <button
                  onClick={() => setIsEditDialogOpen(false)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-5 max-h-[520px] overflow-y-auto pr-1 scrollbar-thin">
                
                {/* 1. SEÇÃO CADASTRO BÁSICO */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-yellow-400 uppercase tracking-widest border-b border-slate-900 pb-1.5">1. Cadastro & Contato</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Nome Completo / Razão Social *</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Telefone / WhatsApp *</label>
                      <input
                        type="text"
                        required
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Cidade do Lead</label>
                      <input
                        type="text"
                        value={editCity}
                        onChange={(e) => setEditCity(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Canal de Origem</label>
                      <select
                        value={editLeadSource}
                        onChange={(e) => setEditLeadSource(e.target.value as LeadSource)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      >
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Instagram">Instagram</option>
                        <option value="Site">Site</option>
                        <option value="Indicação">Indicação</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Prioridade</label>
                      <select
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as LeadPriority)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      >
                        <option value="Baixa">🟢 Baixa</option>
                        <option value="Média">🟡 Média</option>
                        <option value="Alta">🟠 Alta</option>
                        <option value="Urgente">🔴 Urgente</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Temperatura de Negócio</label>
                      <select
                        value={editTemperature}
                        onChange={(e) => setEditTemperature(e.target.value as LeadTemperature)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      >
                        <option value="❄ Frio">❄ Frio</option>
                        <option value="🌤 Morno">🌤 Morno</option>
                        <option value="🔥 Quente">🔥 Quente</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 2. SEÇÃO QUALIFICAÇÃO DE FRETE */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-bold text-sky-400 uppercase tracking-widest border-b border-slate-900 pb-1.5">2. Qualificação do Frete (Rotas e Itens)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Endereço de Origem (Endereço Completo)</label>
                      <input
                        type="text"
                        placeholder="Ex: Av. Paulista, 1000 - SP"
                        value={editOrigin}
                        onChange={(e) => setEditOrigin(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Endereço de Destino (Endereço Completo)</label>
                      <input
                        type="text"
                        placeholder="Ex: Rua das Flores, 450 - RJ"
                        value={editDestination}
                        onChange={(e) => setEditDestination(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Data Desejada para o Frete</label>
                      <input
                        type="date"
                        value={desiredDate}
                        onChange={(e) => setDesiredDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Horário Desejado</label>
                      <input
                        type="time"
                        value={desiredTime}
                        onChange={(e) => setDesiredTime(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Quantidade aproximada de Itens</label>
                      <input
                        type="text"
                        placeholder="Ex: 15 caixas, 2 camas, etc."
                        value={itemsQuantity}
                        onChange={(e) => setItemsQuantity(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Precisa de Ajudante?</label>
                      <select
                        value={needsHelper}
                        onChange={(e) => setNeedsHelper(e.target.value as 'Sim' | 'Não')}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      >
                        <option value="Sim">Sim</option>
                        <option value="Não">Não</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">O que será transportado? (Descrição)</label>
                      <input
                        type="text"
                        placeholder="Ex: Geladeira, armário desmontado, mesa de vidro e pertences leves em caixas"
                        value={transportItems}
                        onChange={(e) => setTransportItems(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. SEÇÃO PROPOSTAS E NEGOCIAÇÃO */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-xs font-bold text-amber-500 uppercase tracking-widest border-b border-slate-900 pb-1.5">3. Orçamento & Negociação</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Valor do Orçamento (R$)</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={editEstimatedValue || ''}
                        onChange={(e) => setEditEstimatedValue(Number(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Data de Envio do Orçamento</label>
                      <input
                        type="date"
                        value={quoteSentDate}
                        onChange={(e) => setQuoteSentDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Motivo de Negociação (Se aplicável)</label>
                      <select
                        value={negotiationReason}
                        onChange={(e) => setNegotiationReason(e.target.value as NegotiationReason)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      >
                        <option value="Aguardando confirmação">Aguardando confirmação</option>
                        <option value="Solicitou desconto">Solicitou desconto</option>
                        <option value="Alterou data">Alterou data</option>
                        <option value="Comparando preços">Comparando preços</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Estágio Comercial Atual</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as LeadStatus)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400"
                      >
                        {stages.map((stg) => (
                          <option key={stg} value={stg}>
                            {stg}
                          </option>
                        ))}
                        {/* Support "Concluído" if coming from calendar triggers */}
                        <option value="Concluído">✅ Concluído (Fidelizado)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Observations */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 mb-1">Observações / Notas Internas</label>
                  <textarea
                    rows={2}
                    placeholder="Quaisquer notas relevantes do histórico de ligações ou negociação"
                    value={editObservations}
                    onChange={(e) => setEditObservations(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 resize-none"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={() => setIsEditDialogOpen(false)}
                    className="px-5 py-2.5 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-xl text-xs"
                  >
                    Salvar Dados
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- FORCE LOST REASON DIALOG ------------------- */}
      <AnimatePresence>
        {lostReasonDialog?.isOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-rose-500" />

              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-md font-black text-white">Justificativa de Perda (Obrigatório)</h2>
                  <p className="text-slate-400 text-xs mt-1">Selecione o motivo da perda para alimentar os relatórios</p>
                </div>
                <button
                  onClick={() => setLostReasonDialog(null)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-2">Motivo Principal:</label>
                  <select
                    value={selectedLostReason}
                    onChange={(e) => setSelectedLostReason(e.target.value as LostReason)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-rose-500 transition-colors"
                  >
                    <option value="Fechou com concorrente">🚫 Fechou com concorrente</option>
                    <option value="Valor acima do esperado">💸 Valor acima do esperado (Preço)</option>
                    <option value="Desistiu">💭 Desistiu de realizar o serviço</option>
                    <option value="Não respondeu">⏳ Não respondeu contatos</option>
                    <option value="Mudou de planos">🗺 Mudou de planos / Destino</option>
                    <option value="Outro">⚙ Outro</option>
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={() => setLostReasonDialog(null)}
                    className="px-4 py-2 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleSaveLostReason}
                    className="px-4 py-2 bg-rose-500 hover:bg-rose-400 text-white font-black rounded-xl text-xs active:scale-95 transition-all"
                  >
                    Salvar & Marcar Perdido
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- CONFIRM FREIGHT DIALOG ------------------- */}
      <AnimatePresence>
        {confirmFreightDialog?.isOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-lg relative overflow-hidden my-8"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              <div className="flex justify-between items-start mb-4">
                <div>
                  <h2 className="text-md font-black text-white flex items-center gap-2">
                    🚚 Confirmar Frete & Integrar Agenda
                  </h2>
                  <p className="text-slate-400 text-xs mt-1">
                    Preencha as informações obrigatórias para alocar o veículo e gerar o evento na Agenda.
                  </p>
                </div>
                <button
                  onClick={() => setConfirmFreightDialog(null)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmFreight} className="space-y-4">
                {/* Valor do Frete */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Valor do Frete (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="Ex: 450.00"
                    required
                    value={freightValue || ''}
                    onChange={(e) => setFreightValue(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                </div>

                {/* Origem */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Endereço de Origem *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Pinheiros, São Paulo - SP"
                    value={freightOrigin}
                    onChange={(e) => setFreightOrigin(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                </div>

                {/* Destino */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Endereço de Destino *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Campinas - SP"
                    value={freightDestination}
                    onChange={(e) => setFreightDestination(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Data do Frete */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Data do Frete *</label>
                    <input
                      type="date"
                      required
                      value={freightDate}
                      onChange={(e) => setFreightDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>

                  {/* Horário */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Horário *</label>
                    <input
                      type="time"
                      required
                      value={freightTime}
                      onChange={(e) => setFreightTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                    />
                  </div>
                </div>

                {/* Caminhão */}
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Veículo / Caminhão *</label>
                  <select
                    required
                    value={freightTruck}
                    onChange={(e) => setFreightTruck(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  >
                    <option value="Todos">Todos (A definir)</option>
                    <option value="Mercedes Sprinter">Mercedes Sprinter</option>
                    <option value="Iveco">Iveco</option>
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-850 mt-6">
                  <button
                    type="button"
                    onClick={() => setConfirmFreightDialog(null)}
                    className="px-4 py-2 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-xl text-xs active:scale-95 transition-all flex items-center gap-1"
                  >
                    Confirmar & Integrar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
