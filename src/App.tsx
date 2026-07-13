/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CRMProvider, useCRM } from './contexts/CRMContext';
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import AgendaView from './components/AgendaView';
import CaminhoesView from './components/CaminhoesView';
import FuncionariosView from './components/FuncionariosView';
import LeadsView from './components/LeadsView';
import ClientesView from './components/ClientesView';
import PerfilView from './components/PerfilView';
import { Menu, Loader2, Sparkles, Truck } from 'lucide-react';
import { motion } from 'motion/react';

function MainAppContent() {
  const { user, loadingAuth, loadingData, activeTab } = useCRM();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // 1. Auth Loading State
  if (loadingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-10 h-10 text-brand-yellow animate-spin" />
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-4">Carregando CRM...</p>
      </div>
    );
  }

  // 2. Unauthenticated state (Login / Register / Demo)
  if (!user) {
    return <LoginScreen />;
  }

  // 3. Authenticated Data Loading state (with beautiful Skeleton mock loaders)
  if (loadingData) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 space-y-4">
        <div className="inline-flex items-center justify-center p-5 bg-brand-yellow rounded-3xl shadow-xl shadow-brand-yellow/10 mb-2">
          <img
            src="https://i.postimg.cc/vZWyhVCB/Captura-de-tela-2026-06-18-194121.png"
            alt="Leco Fretes Logo"
            referrerPolicy="no-referrer"
            className="h-12 w-auto object-contain animate-pulse"
          />
        </div>
        <p className="text-sm font-black text-white">Sincronizando Banco de Dados Real-time...</p>
        <p className="text-slate-500 text-xs max-w-xs text-center leading-relaxed">
          Carregando faturamento, frotas, motoristas e funil comercial do Leco Fretes.
        </p>
        
        {/* Skeleton Box Mock UI */}
        <div className="w-full max-w-md p-4 bg-slate-900 rounded-2xl border border-slate-800 space-y-3.5 animate-pulse">
          <div className="h-4 bg-slate-800 rounded w-1/3" />
          <div className="h-2 bg-slate-800 rounded w-1/2" />
          <div className="grid grid-cols-3 gap-2.5 pt-3">
            <div className="h-10 bg-slate-800 rounded-xl" />
            <div className="h-10 bg-slate-800 rounded-xl" />
            <div className="h-10 bg-slate-800 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  // 4. View routing
  const renderActiveView = () => {
    switch (activeTab) {
      case 'Dashboard':
        return <DashboardView />;
      case 'Agenda':
        return <AgendaView />;
      case 'Caminhões':
        return <CaminhoesView />;
      case 'Funcionários':
        return <FuncionariosView />;
      case 'Leads':
        return <LeadsView />;
      case 'Clientes':
        return <ClientesView />;
      case 'Perfil':
        return <PerfilView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans selection:bg-brand-yellow selection:text-slate-950">
      {/* Sidebar (with mobile drawer popup inside) */}
      <Sidebar mobileOpen={mobileMenuOpen} setMobileOpen={setMobileMenuOpen} />

      {/* Main layout container */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Mobile Header */}
        <header className="lg:hidden h-16 bg-slate-950 border-b border-slate-900 px-6 flex items-center justify-between sticky top-0 z-30 shrink-0">
          <div className="flex items-center bg-brand-yellow px-4 py-1.5 rounded-xl shadow-md">
            <img
              src="https://i.postimg.cc/vZWyhVCB/Captura-de-tela-2026-06-18-194121.png"
              alt="Leco Fretes Logo"
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain"
            />
          </div>

          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 bg-slate-900 border border-slate-800 rounded-xl text-slate-400 hover:text-white"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Content View viewport */}
        <main className="flex-1 overflow-y-auto px-6 py-8 md:px-10 md:py-10 max-w-7xl mx-auto w-full">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            {renderActiveView()}
          </motion.div>
        </main>

      </div>
    </div>
  );
}

export default function App() {
  return (
    <CRMProvider>
      <MainAppContent />
    </CRMProvider>
  );
}
