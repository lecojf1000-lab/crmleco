/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../contexts/CRMContext';
import {
  UserCheck,
  Phone,
  Calendar,
  X,
  History,
  Activity,
  DollarSign,
  ArrowUpRight,
  Sparkles,
  FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Customer } from '../types';
import { formatBRL, isDateInPeriod } from '../utils/date';
import { PeriodFilter } from './PremiumFilters';
import { updateCustomer, deleteCustomer } from '../services/db';

export default function ClientesView() {
  const {
    customers,
    dashboardPeriod,
    setDashboardPeriod,
    customDateRange,
    setCustomDateRange,
    setBookingLead,
    setActiveTab,
    showToast,
    showConfirm
  } = useCRM();

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const handleBookNewFreight = (cust: Customer) => {
    // Cast customer as partial Lead for booking bridge
    const bookingCast = {
      id: '',
      name: cust.name,
      phone: cust.phone,
      origin: '',
      destination: '',
      estimatedValue: 0,
      status: 'Novo Lead' as const,
      history: [],
      createdAt: ''
    };
    setBookingLead(bookingCast);
    // Switch to Agenda
    setActiveTab('Agenda');
  };

  // Filter customers history & calculate metrics based on period
  const filteredCustomers = useMemo(() => {
    return customers.map(cust => {
      // Filter history items by period
      const filteredHistory = (cust.history || []).filter(item => isDateInPeriod(item.date, dashboardPeriod, customDateRange));
      
      const freightCount = filteredHistory.length;
      const totalRevenue = filteredHistory.reduce((sum, item) => sum + (item.value || 0), 0);
      
      // Find last freight date from filtered history
      const sortedHistory = [...filteredHistory].sort((a, b) => b.date.localeCompare(a.date));
      const lastFreightDate = sortedHistory[0]?.date || 'N/A';

      return {
        ...cust,
        history: filteredHistory,
        freightCount,
        totalRevenue,
        lastFreightDate
      };
    });
  }, [customers, dashboardPeriod, customDateRange]);

  const selectedCustomer = useMemo(() => {
    if (!selectedCustomerId) return null;
    return filteredCustomers.find(c => c.id === selectedCustomerId) || null;
  }, [filteredCustomers, selectedCustomerId]);

  const setSelectedCustomer = (cust: Customer | null) => {
    setSelectedCustomerId(cust ? cust.id : null);
  };

  const handleDeleteCustomer = (id: string, name: string) => {
    showConfirm(
      `Tem certeza de que deseja excluir o cliente ${name}? Esta ação é irreversível e apagará todo o histórico de entregas e pagamentos de frete relacionados.`,
      async () => {
        try {
          await deleteCustomer(id);
          setSelectedCustomerId(null);
          showToast(`Cliente ${name} excluído com sucesso!`, 'success');
        } catch (err) {
          console.error(err);
          showToast(`Erro ao excluir o cliente ${name}.`, 'error');
        }
      },
      'Excluir Cliente'
    );
  };

  const handleStartEditCustomer = (cust: Customer) => {
    setEditName(cust.name);
    setEditPhone(cust.phone);
    setIsEditingCustomer(true);
  };

  const handleSaveCustomerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId) return;
    try {
      await updateCustomer(selectedCustomerId, {
        name: editName,
        phone: editPhone
      });
      setIsEditingCustomer(false);
    } catch (err) {
      console.error('Error saving customer edits:', err);
    }
  };

  return (
    <div className="space-y-6 pb-12 font-sans selection:bg-yellow-400 selection:text-slate-950">
      {/* Header */}
      <div className="bg-slate-900/40 p-6 rounded-3xl border border-slate-900 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-yellow-400" />
            Base de Clientes Fidelizados
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Clientes convertidos que possuem pelo menos 1 frete operacional concluído com sucesso.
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

      {/* Grid of customer Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.length > 0 ? (
          filteredCustomers.map((cust) => {
            const initial = cust.name.substring(0, 2);

            return (
              <div
                key={cust.id}
                onClick={() => setSelectedCustomer(cust)}
                className="p-5 bg-slate-900 border border-slate-800/80 hover:border-slate-700 hover:bg-slate-900 rounded-2xl cursor-pointer transition-all flex flex-col justify-between space-y-4 shadow shadow-slate-950/25 relative overflow-hidden group"
              >
                <div className="absolute top-0 left-0 w-1.5 h-full bg-yellow-400/20 group-hover:bg-yellow-400 transition-colors" />

                <div className="flex items-center gap-3.5 pl-1">
                  {/* Avatar Circle */}
                  <div className="w-11 h-11 rounded-xl bg-yellow-400/10 border border-yellow-400/25 flex items-center justify-center text-yellow-400 font-extrabold text-sm uppercase shrink-0">
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-white group-hover:text-yellow-400 transition-colors truncate">{cust.name}</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {cust.phone}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5 border-t border-slate-850 pt-4 text-xs pl-1">
                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Serviços</span>
                    <span className="text-white font-extrabold">{cust.freightCount} concluídos</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] font-bold uppercase tracking-wider">Total Pago</span>
                    <span className="text-yellow-400 font-black">{formatBRL(cust.totalRevenue)}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center text-xs text-slate-500 pt-2 border-t border-slate-850/60 pl-1">
                  <span className="text-[10px] font-bold">Último: {cust.lastFreightDate}</span>
                  <span className="text-[10px] text-yellow-400 font-black flex items-center gap-1 group">
                    Ver Histórico <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full p-16 text-center text-slate-500 text-sm border-2 border-dashed border-slate-900 rounded-3xl">
            Sua base de clientes está vazia. Quando um frete agendado for concluído na Agenda, o Lead correspondente ou Cliente será cadastrado aqui automaticamente com todo o seu histórico financeiro.
          </div>
        )}
      </div>

      {/* ------------------- CUSTOMER DETAILS POPUP ------------------- */}
      <AnimatePresence>
        {selectedCustomer && (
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
                    {selectedCustomer.name.substring(0, 2)}
                  </div>
                  <div>
                    <h2 className="text-base font-black text-white">{selectedCustomer.name}</h2>
                    <p className="text-slate-500 text-xs mt-0.5 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> {selectedCustomer.phone}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Action buttons bar */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3.5 pb-5 border-b border-slate-850 mb-6 text-center">
                {/* Book New Freight */}
                <button
                  onClick={() => handleBookNewFreight(selectedCustomer)}
                  className="p-3 bg-yellow-400 hover:bg-yellow-300 text-slate-950 rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow shadow-yellow-400/10 sm:col-span-1"
                >
                  <Calendar className="w-5 h-5 stroke-[2.5]" />
                  Novo Frete
                </button>

                {/* Call */}
                <a
                  href={`tel:${selectedCustomer.phone.replace(/\D/g, '')}`}
                  className="p-3 bg-slate-950 border border-slate-800 text-slate-200 hover:text-white hover:bg-slate-850 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Phone className="w-4.5 h-4.5 text-yellow-400" />
                  Ligar
                </a>

                {/* WhatsApp */}
                <a
                  href={`https://wa.me/55${selectedCustomer.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-3 bg-slate-950 border border-slate-800 text-slate-200 hover:text-white hover:bg-slate-850 rounded-2xl text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Phone className="w-4.5 h-4.5 text-emerald-400" />
                  WhatsApp
                </a>

                {/* Edit Customer */}
                <button
                  onClick={() => handleStartEditCustomer(selectedCustomer)}
                  className="p-3 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 hover:text-white hover:bg-slate-850 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <span className="text-sky-400">✏️</span>
                  Editar
                </button>

                {/* Delete Customer */}
                <button
                  onClick={() => handleDeleteCustomer(selectedCustomer.id, selectedCustomer.name)}
                  className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/25 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all"
                >
                  <span>🗑️</span>
                  Excluir
                </button>
              </div>

              {/* Grid: Financial status vs Complete delivery log list */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                
                {/* Left card: customer financial bio */}
                <div className="lg:col-span-4 bg-slate-950/45 border border-slate-900 rounded-2xl p-5 space-y-4">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-900 pb-2">Status Financeiro</h3>
                  <div className="text-xs space-y-3.5 text-slate-300">
                    <p className="flex justify-between">
                      <span className="text-slate-500">Último Serviço:</span>
                      <span className="font-extrabold">{selectedCustomer.lastFreightDate}</span>
                    </p>
                    <p className="flex justify-between">
                      <span className="text-slate-500">Quantidade Fretes:</span>
                      <span className="font-extrabold text-white">{selectedCustomer.freightCount}</span>
                    </p>
                    <div className="pt-2 border-t border-slate-900/60 flex justify-between items-center">
                      <span className="text-slate-500 font-bold">Total Faturado</span>
                      <span className="text-yellow-400 font-black text-sm">{formatBRL(selectedCustomer.totalRevenue)}</span>
                    </div>
                  </div>
                </div>

                {/* Right panel: History lists of delivered freights */}
                <div className="lg:col-span-8 space-y-4">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-800">
                    <History className="w-4.5 h-4.5 text-yellow-400" />
                    Histórico Completo de Entregas
                  </h3>

                  <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1 scrollbar-thin">
                    {selectedCustomer.history && selectedCustomer.history.length > 0 ? (
                      selectedCustomer.history.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-4 bg-slate-950/30 border border-slate-900 rounded-2xl flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-extrabold text-white">{item.description}</p>
                            <p className="text-[10px] text-slate-500 mt-1 flex items-center gap-1.5">
                              <span>📅 Concluído em: {item.date}</span>
                              <span>|</span>
                              <span className="text-emerald-400 font-bold uppercase">{item.type}</span>
                            </p>
                          </div>
                          <span className="text-yellow-400 font-black shrink-0 ml-4">
                            {formatBRL(item.value)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-10 text-slate-650 text-xs">
                        Nenhum frete concluído registrado para este cliente.
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ------------------- EDIT CUSTOMER DIALOG ------------------- */}
      <AnimatePresence>
        {isEditingCustomer && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1.5 bg-yellow-400" />

              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-base font-black text-white">Editar Cadastro do Cliente</h2>
                  <p className="text-slate-400 text-xs">Altere o nome ou número de contato deste cliente fidelizado</p>
                </div>
                <button
                  onClick={() => setIsEditingCustomer(false)}
                  className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveCustomerEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Nome do Cliente *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nome completo do cliente"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Telefone / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    placeholder="(11) 99999-9999"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-slate-850">
                  <button
                    type="button"
                    onClick={() => setIsEditingCustomer(false)}
                    className="px-4 py-2 bg-slate-950 text-slate-400 font-bold rounded-xl text-xs hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black rounded-xl text-xs"
                  >
                    Salvar Alterações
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
