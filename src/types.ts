/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TruckId = string;

export type TruckEventType =
  | 'Manutenção'
  | 'Troca de óleo'
  | 'Combustível'
  | 'Pneu'
  | 'Lavagem'
  | 'Documento'
  | 'Seguro'
  | 'Outro';

export interface TruckEvent {
  id: string;
  truckId: TruckId;
  type: TruckEventType;
  title: string;
  description: string;
  value: number;
  date: string; // YYYY-MM-DD
  photoUrl?: string;
  observations?: string;
  createdAt: string;
}

export interface Truck {
  id: TruckId;
  name: string;
  plate: string;
  model: string;
  imageUrl: string;
}

export interface Employee {
  id: string;
  name: string;
  phone: string;
  role: string;
  photoUrl?: string;
  observations?: string;
  createdAt: string;
}

export interface EmployeeEvent {
  id: string;
  employeeId: string;
  description: string;
  value: number;
  date: string; // YYYY-MM-DD
  period: string; // e.g., '01/07 a 05/07'
  observations?: string;
  createdAt: string;
  isFreight?: boolean;
  freightIds?: string[];
  relatedFreights?: string[];
}

export type CalendarEventStatus =
  | 'Agendado'
  | 'Confirmado'
  | 'Em andamento'
  | 'Concluído'
  | 'Cancelado';

export interface CalendarEvent {
  id: string;
  clientName: string;
  clientPhone: string;
  origin: string;
  destination: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  value: number;
  observations?: string;
  employeeId: string; // Responsible employee
  truckId: TruckId; // Mercedes Sprinter or Iveco
  status: CalendarEventStatus;
  leadId?: string; // Reference to Lead if from a lead
  createdAt: string;
}

export type LeadStatus =
  | 'Novo Lead'
  | 'Qualificação'
  | 'Orçamento Enviado'
  | 'Negociação'
  | 'Frete Confirmado'
  | 'Em Execução'
  | 'Concluído'
  | 'Perdido';

export type LeadPriority = 'Urgente' | 'Alta' | 'Média' | 'Baixa';
export type LeadTemperature = '🔥 Quente' | '🌤 Morno' | '❄ Frio';
export type LeadSource = 'Instagram' | 'WhatsApp' | 'Site' | 'Indicação' | 'Outro';

export type NegotiationReason =
  | 'Solicitou desconto'
  | 'Alterou data'
  | 'Comparando preços'
  | 'Aguardando confirmação'
  | 'Outro';

export type LostReason =
  | 'Fechou com concorrente'
  | 'Valor acima do esperado'
  | 'Desistiu'
  | 'Não respondeu'
  | 'Mudou de planos'
  | 'Outro';

export interface LeadAttachment {
  name: string;
  url: string;
}

export interface LeadHistoryItem {
  date: string;
  text: string;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  city: string; // added city
  leadSource: LeadSource; // marketing origin (Instagram, WhatsApp, etc.)
  priority: LeadPriority; // priority (Urgente, Alta, Média, Baixa)
  temperature: LeadTemperature; // temperature (🔥 Quente, 🌤 Morno, ❄ Frio)
  status: LeadStatus;
  
  // Qualificação (coleta de informações do frete)
  origin: string;
  destination: string;
  desiredDate?: string; // YYYY-MM-DD
  desiredTime?: string; // HH:MM
  transportItems?: string; // o que será transportado
  itemsQuantity?: string; // quantidade aproximada de itens
  needsHelper?: 'Sim' | 'Não'; // precisa de ajudante?
  
  // Orçamento Enviado
  estimatedValue: number;
  quoteSentDate?: string; // YYYY-MM-DD
  
  // Negociação
  negotiationReason?: NegotiationReason;
  
  // Perdido
  lostReason?: LostReason;

  observations?: string;
  attachments?: LeadAttachment[];
  history: LeadHistoryItem[];
  createdAt: string;
  updatedAt?: string; // for checking last update date

  // Real-world operation fields added for Frete Confirmado flow
  valorFrete?: number;
  enderecoOrigem?: string;
  enderecoDestino?: string;
  dataFrete?: string;
  horarioFrete?: string;
  caminhao?: string;
}

export interface CustomerHistoryItem {
  date: string;
  type: string; // e.g. "Frete Concluído"
  value: number;
  description: string;
}

export interface Customer {
  id: string; // can be the same as leadId or clientPhone
  name: string;
  phone: string;
  totalRevenue: number;
  freightCount: number;
  lastFreightDate: string;
  history: CustomerHistoryItem[];
  createdAt: string;
}

export type DashboardPeriod =
  | 'Hoje'
  | 'Ontem'
  | 'Últimos 7 dias'
  | 'Este mês'
  | 'Mês passado'
  | 'Este ano'
  | 'Máximo'
  | 'Personalizado';

export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
}
