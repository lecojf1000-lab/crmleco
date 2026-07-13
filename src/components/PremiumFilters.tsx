/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, ChevronDown, Check, Truck, Users, Search, X } from 'lucide-react';
import { DashboardPeriod, DateRange, Employee } from '../types';

// ==========================================
// 1. REUSABLE PERIOD FILTER COMPONENT
// ==========================================
interface PeriodFilterProps {
  period: DashboardPeriod;
  onChangePeriod: (period: DashboardPeriod) => void;
  customRange: DateRange;
  onChangeCustomRange: (range: DateRange) => void;
}

export function PeriodFilter({
  period,
  onChangePeriod,
  customRange,
  onChangeCustomRange
}: PeriodFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showCustomRangePicker, setShowCustomRangePicker] = useState(false);
  const [startDate, setStartDate] = useState(customRange.start);
  const [endDate, setEndDate] = useState(customRange.end);

  const options: { value: DashboardPeriod; label: string }[] = [
    { value: 'Hoje', label: 'Hoje' },
    { value: 'Ontem', label: 'Ontem' },
    { value: 'Últimos 7 dias', label: 'Últimos 7 dias' },
    { value: 'Este mês', label: 'Este mês' },
    { value: 'Mês passado', label: 'Mês passado' },
    { value: 'Este ano', label: 'Este ano' },
    { value: 'Máximo', label: 'Máximo (todos os registros)' },
    { value: 'Personalizado', label: 'Personalizado...' }
  ];

  const currentLabel = useMemo(() => {
    if (period === 'Personalizado') {
      return `Personalizado (${customRange.start} a ${customRange.end})`;
    }
    return options.find(o => o.value === period)?.label || period;
  }, [period, customRange]);

  const handleSelectOption = (opt: DashboardPeriod) => {
    if (opt === 'Personalizado') {
      setShowCustomRangePicker(true);
    } else {
      onChangePeriod(opt);
      setIsOpen(false);
      setShowCustomRangePicker(false);
    }
  };

  const handleApplyCustom = () => {
    onChangeCustomRange({ start: startDate, end: endDate });
    onChangePeriod('Personalizado');
    setIsOpen(false);
    setShowCustomRangePicker(false);
  };

  return (
    <div className="relative inline-block w-full sm:w-72 font-sans">
      <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Período de Visualização</label>
      <button
        id="btn-period-filter-trigger"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900 border ${
          isOpen ? 'border-brand-yellow ring-2 ring-brand-yellow/20' : 'border-slate-800'
        } hover:border-brand-yellow/50 text-slate-200 text-xs font-bold transition-all text-left shadow-lg cursor-pointer`}
      >
        <span className="flex items-center gap-2 truncate">
          <Calendar className="w-4 h-4 text-brand-yellow shrink-0" />
          <span className="truncate">{currentLabel}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180 text-brand-yellow' : ''}`} />
      </button>

      {/* Dropdown Backdrop to close click-outside */}
      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => { setIsOpen(false); setShowCustomRangePicker(false); }} />
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden"
            id="period-filter-dropdown"
          >
            {!showCustomRangePicker ? (
              <div className="p-1.5 space-y-0.5 max-h-80 overflow-y-auto">
                {options.map((opt) => {
                  const isSelected = period === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleSelectOption(opt.value)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-brand-yellow text-slate-950'
                          : 'text-slate-400 hover:text-white hover:bg-slate-850'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-2">
                  <span className="text-xs font-black text-white flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-brand-yellow" />
                    Intervalo Customizado
                  </span>
                  <button
                    onClick={() => setShowCustomRangePicker(false)}
                    className="p-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Data Inicial</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-brand-yellow"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Data Final</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-white text-xs focus:outline-none focus:border-brand-yellow"
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center gap-2 pt-2 border-t border-slate-800/60">
                  <button
                    onClick={() => setShowCustomRangePicker(false)}
                    className="w-1/2 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold rounded-xl transition-colors"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={handleApplyCustom}
                    className="w-1/2 py-2 bg-brand-yellow hover:bg-brand-yellow/90 text-slate-950 text-xs font-black rounded-xl shadow-lg shadow-brand-yellow/5 transition-all"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


// ==========================================
// 2. REUSABLE TRUCK SELECT COMPONENT
// ==========================================
interface TruckFilterProps {
  value: string; // 'all' | 'sprinter' | 'iveco'
  onChange: (val: string) => void;
}

export function TruckFilter({ value, onChange }: TruckFilterProps) {
  const [isOpen, setIsOpen] = useState(false);

  const options = [
    { value: 'all', label: 'Todos os caminhões' },
    { value: 'sprinter', label: 'Mercedes Sprinter' },
    { value: 'iveco', label: 'Iveco' }
  ];

  const currentOption = useMemo(() => {
    return options.find(o => o.value === value) || options[0];
  }, [value]);

  return (
    <div className="relative inline-block w-full sm:w-64 font-sans">
      <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Caminhão</label>
      <button
        id="btn-truck-filter-trigger"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900 border ${
          isOpen ? 'border-brand-yellow ring-2 ring-brand-yellow/20' : 'border-slate-800'
        } hover:border-brand-yellow/50 text-slate-200 text-xs font-bold transition-all text-left shadow-lg cursor-pointer`}
      >
        <span className="flex items-center gap-2 truncate">
          <Truck className="w-4 h-4 text-brand-yellow shrink-0" />
          <span className="truncate">
            {currentOption.label}
          </span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180 text-brand-yellow' : ''}`} />
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden"
            id="truck-filter-dropdown"
          >
            <div className="p-1.5 space-y-0.5">
              {options.map((opt) => {
                const isSelected = value === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-brand-yellow text-slate-950'
                        : 'text-slate-400 hover:text-white hover:bg-slate-850'
                    }`}
                  >
                    <div>
                      <span className="block">{opt.label}</span>
                    </div>
                    {isSelected && <Check className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


// ==========================================
// 3. REUSABLE EMPLOYEE MULTI SELECT COMPONENT
// ==========================================
interface EmployeeMultiSelectProps {
  employees: Employee[];
  selectedIds: string[]; // empty or holds specific IDs
  onChange: (ids: string[]) => void;
}

export function EmployeeMultiSelect({
  employees,
  selectedIds,
  onChange
}: EmployeeMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  
  // Keep local checked state that is updated on clicking, then applied on clicking "Aplicar"
  const [localChecked, setLocalChecked] = useState<string[]>([]);

  // Sync local checked state with selectedIds when opened
  const handleOpenDropdown = () => {
    // If selectedIds is empty, it means "none applied explicitly" (or we default to all checked)
    // To make it easy: let's copy selectedIds. If empty, maybe copy empty, or if we want them all checked initially:
    setLocalChecked(selectedIds);
    setSearch('');
    setIsOpen(true);
  };

  // Filtered employees based on search text
  const filteredList = useMemo(() => {
    return employees.filter(emp =>
      emp.name.toLowerCase().includes(search.toLowerCase()) ||
      emp.role.toLowerCase().includes(search.toLowerCase())
    );
  }, [employees, search]);

  const toggleLocalChecked = (id: string) => {
    if (localChecked.includes(id)) {
      setLocalChecked(localChecked.filter(item => item !== id));
    } else {
      setLocalChecked([...localChecked, id]);
    }
  };

  const handleSelectAll = () => {
    const allIds = employees.map(e => e.id);
    setLocalChecked(allIds);
  };

  const handleClearAll = () => {
    setLocalChecked([]);
  };

  const handleApply = () => {
    onChange(localChecked);
    setIsOpen(false);
  };

  // Display text on the closed button
  const triggerText = useMemo(() => {
    if (selectedIds.length === 0) {
      return 'Selecionar funcionários';
    }
    if (selectedIds.length === employees.length) {
      return 'Todos os funcionários';
    }
    if (selectedIds.length === 1) {
      const found = employees.find(e => e.id === selectedIds[0]);
      return found ? found.name : '1 Selecionado';
    }
    return `${selectedIds.length} selecionados`;
  }, [selectedIds, employees]);

  return (
    <div className="relative inline-block w-full sm:w-64 font-sans">
      <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Funcionários</label>
      <button
        id="btn-employee-multiselect-trigger"
        onClick={isOpen ? () => setIsOpen(false) : handleOpenDropdown}
        className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900 border ${
          isOpen ? 'border-brand-yellow ring-2 ring-brand-yellow/20' : 'border-slate-800'
        } hover:border-brand-yellow/50 text-slate-200 text-xs font-bold transition-all text-left shadow-lg cursor-pointer`}
      >
        <span className="flex items-center gap-2 truncate">
          <Users className="w-4 h-4 text-brand-yellow shrink-0" />
          <span className="truncate">{triggerText}</span>
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform duration-300 shrink-0 ${isOpen ? 'rotate-180 text-brand-yellow' : ''}`} />
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col w-[290px] sm:w-[320px]"
            id="employee-multiselect-dropdown"
          >
            {/* Search Box */}
            <div className="p-3 border-b border-slate-850 bg-slate-950/20 flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Pesquisar funcionário..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              {search && (
                <button onClick={() => setSearch('')} className="text-slate-400 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Checkboxes List */}
            <div className="p-2 space-y-0.5 max-h-56 overflow-y-auto">
              {filteredList.length > 0 ? (
                filteredList.map((emp) => {
                  const isChecked = localChecked.includes(emp.id);
                  return (
                    <div
                      key={emp.id}
                      onClick={() => toggleLocalChecked(emp.id)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-850 cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}} // handled by parent div onClick
                        className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-brand-yellow focus:ring-brand-yellow/20 focus:ring-offset-slate-900"
                      />
                      <div className="min-w-0">
                        <span className="block truncate">{emp.name}</span>
                        <span className="block text-[9px] text-slate-500 font-medium">{emp.role}</span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-6 text-slate-500 text-xs font-medium">
                  Nenhum funcionário encontrado
                </div>
              )}
            </div>

            {/* Bottom Actions Panel */}
            <div className="p-3 border-t border-slate-850 bg-slate-950/30 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={handleSelectAll}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Selecionar Todos
                </button>
                <button
                  onClick={handleClearAll}
                  className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Limpar Seleção
                </button>
              </div>

              <button
                onClick={handleApply}
                className="w-full py-2.5 bg-brand-yellow hover:bg-brand-yellow/90 active:scale-[0.99] text-slate-950 text-xs font-black rounded-xl shadow-lg shadow-brand-yellow/5 transition-all uppercase tracking-wider text-center cursor-pointer"
              >
                Aplicar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
