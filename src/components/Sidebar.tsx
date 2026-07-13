/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useCRM } from '../contexts/CRMContext';
import {
  LayoutDashboard,
  Calendar,
  Truck,
  Users,
  Trello,
  UserCheck,
  User,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  const { activeTab, setActiveTab, logout, user } = useCRM();

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Agenda', icon: Calendar },
    { name: 'Caminhões', icon: Truck },
    { name: 'Funcionários', icon: Users },
    { name: 'Leads', icon: Trello },
    { name: 'Clientes', icon: UserCheck },
    { name: 'Perfil', icon: User },
  ];

  const handleItemClick = (tabName: string) => {
    setActiveTab(tabName);
    setMobileOpen(false);
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 border-r border-slate-900 font-sans">
      {/* Brand Logo Header */}
      <div className="flex flex-col items-center justify-center bg-brand-yellow px-6 py-6 border-b border-slate-900/50 relative shadow-md">
        <img
          src="https://i.postimg.cc/vZWyhVCB/Captura-de-tela-2026-06-18-194121.png"
          alt="Leco Fretes Logo"
          referrerPolicy="no-referrer"
          className="h-14 w-auto object-contain"
        />
        <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-black/10" />
      </div>

      {/* User Info Capsule */}
      <div className="px-4 py-4 border-b border-slate-900 bg-slate-900/20">
        <div className="flex items-center gap-3 px-2 py-1.5 rounded-xl border border-slate-900/50 bg-slate-950/40">
          <div className="w-8 h-8 rounded-full bg-brand-yellow/10 border border-brand-yellow/30 flex items-center justify-center text-brand-yellow font-bold text-sm uppercase">
            {user?.displayName ? user.displayName.substring(0, 2) : 'OP'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">
              {user?.displayName || 'Operador Leco'}
            </p>
            <p className="text-[10px] text-slate-500 truncate">
              {user?.email || 'Acesso Demonstrativo'}
            </p>
          </div>
        </div>
      </div>

      {/* Nav Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.name;

          return (
            <button
              key={item.name}
              onClick={() => handleItemClick(item.name)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                isActive
                  ? 'bg-brand-yellow text-slate-950 shadow-lg shadow-brand-yellow/10 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'stroke-[2.5] text-slate-950' : 'stroke-[2] text-brand-blue'}`} />
              <span>{item.name}</span>
              {isActive && (
                <motion.div
                  layoutId="activeIndicator"
                  className="ml-auto w-1.5 h-1.5 rounded-full bg-slate-950"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Logout button */}
      <div className="p-4 border-t border-slate-900">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-red-400 hover:bg-red-500/5 rounded-xl text-sm font-semibold transition-all"
        >
          <LogOut className="w-5 h-5 stroke-[2]" />
          <span>Sair da Conta</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (hidden on mobile) */}
      <aside className="hidden lg:block w-64 h-screen sticky top-0 shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar / Drawer (Overlay) */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black z-40 lg:hidden"
            />
            {/* Slide-out drawer */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 w-64 z-50 lg:hidden shadow-2xl h-full"
            >
              {/* Close Drawer Button */}
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-5 right-[-50px] p-2 bg-brand-yellow text-slate-950 rounded-r-xl shadow-lg lg:hidden flex items-center justify-center focus:outline-none"
              >
                <X className="w-5 h-5" />
              </button>
              <SidebarContent />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
