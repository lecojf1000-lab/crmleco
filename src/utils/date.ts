/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DashboardPeriod, DateRange } from '../types';

export function formatDateLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(): string {
  return formatDateLocal(new Date());
}

export function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDateLocal(d);
}

export function getDateNDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return formatDateLocal(d);
}

export function getPeriodDateRange(period: DashboardPeriod, customRange?: DateRange): DateRange {
  const now = new Date();
  const todayStr = formatDateLocal(now);
  
  switch (period) {
    case 'Hoje':
      return { start: todayStr, end: todayStr };
    case 'Ontem': {
      const yesterday = new Date();
      yesterday.setDate(now.getDate() - 1);
      return { start: formatDateLocal(yesterday), end: formatDateLocal(yesterday) };
    }
    case 'Últimos 7 dias': {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 6);
      return { start: formatDateLocal(sevenDaysAgo), end: todayStr };
    }
    case 'Este mês': {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return { start: formatDateLocal(startOfMonth), end: formatDateLocal(endOfMonth) };
    }
    case 'Mês passado': {
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      return { start: formatDateLocal(startOfLastMonth), end: formatDateLocal(endOfLastMonth) };
    }
    case 'Este ano': {
      const startOfYear = new Date(now.getFullYear(), 0, 1);
      const endOfYear = new Date(now.getFullYear(), 11, 31);
      return { start: formatDateLocal(startOfYear), end: formatDateLocal(endOfYear) };
    }
    case 'Máximo': {
      return { start: '1970-01-01', end: '2999-12-31' };
    }
    case 'Personalizado':
      return customRange || { start: formatDateLocal(now), end: todayStr };
    default:
      return { start: '1970-01-01', end: '2999-12-31' };
  }
}

export function isDateInPeriod(dateStr: string, period: DashboardPeriod, customRange?: DateRange): boolean {
  const { start, end } = getPeriodDateRange(period, customRange);
  return dateStr >= start && dateStr <= end;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function getMonthName(monthIndex: number): string {
  const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  return months[monthIndex];
}
