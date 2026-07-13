/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useCRM } from '../contexts/CRMContext';
import { Truck, KeyRound, Mail, User, AlertCircle, ShieldAlert } from 'lucide-react';

export default function LoginScreen() {
  const { loginEmail, registerEmail, loginGuest } = useCRM();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        if (!name) throw new Error('Por favor, informe seu nome.');
        await registerEmail(name, email, password);
      } else {
        await loginEmail(email, password);
      }
    } catch (err: any) {
      const errMsg = err.message || '';
      const errCode = err.code || '';
      if (errCode === 'auth/invalid-credential' || errMsg.includes('auth/invalid-credential')) {
        setError('E-mail ou senha incorretos.');
      } else if (errCode === 'auth/weak-password' || errMsg.includes('auth/weak-password')) {
        setError('A senha deve ter pelo menos 6 caracteres.');
      } else if (errCode === 'auth/email-already-in-use' || errMsg.includes('auth/email-already-in-use')) {
        setError('Este e-mail já está em uso.');
      } else {
        setError(err.message || 'Erro ao realizar login.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = async () => {
    setError('');
    setLoading(true);
    try {
      await loginGuest();
    } catch (err) {
      setError('Erro ao acessar como demonstração.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 font-sans selection:bg-brand-yellow selection:text-slate-950">
      {/* Brand Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-8 flex flex-col items-center"
      >
        <div className="p-6 bg-brand-yellow rounded-3xl shadow-xl shadow-brand-yellow/10 mb-4 hover:scale-105 transition-transform duration-300 flex items-center justify-center max-w-[280px]">
          <img
            src="https://i.postimg.cc/vZWyhVCB/Captura-de-tela-2026-06-18-194121.png"
            alt="Leco Fretes Logo"
            referrerPolicy="no-referrer"
            className="h-16 w-auto object-contain"
            id="brand-logo"
          />
        </div>
        <p className="text-slate-400 mt-2 text-sm max-w-xs mx-auto">
          Sistema de Gestão e CRM para Transporte e Logística Comercial
        </p>
      </motion.div>

      {/* Main Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-8 relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1.5 bg-brand-yellow" />

        <div className="mb-6 text-center">
          <h2 className="text-xl font-bold text-white">
            {isRegister ? 'Criar Nova Conta' : 'Acesse o Painel CRM'}
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            {isRegister
              ? 'Insira seus dados para começar a gerenciar seus fretes'
              : 'Entre com seu login ou use o acesso demonstrativo completo'}
          </p>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-4 p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Nome Completo</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                  <User className="w-4.5 h-4.5" />
                </span>
                <input
                  type="text"
                  required
                  placeholder="Seu nome completo"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-brand-yellow transition-colors placeholder:text-slate-600"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 font-medium">E-mail Corporativo</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                <Mail className="w-4.5 h-4.5" />
              </span>
              <input
                type="email"
                required
                placeholder="exemplo@lecofretes.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-brand-yellow transition-colors placeholder:text-slate-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 font-medium">Senha de Acesso</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                <KeyRound className="w-4.5 h-4.5" />
              </span>
              <input
                type="password"
                required
                placeholder="Sua senha secreta"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-brand-yellow transition-colors placeholder:text-slate-600"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-brand-yellow text-slate-950 font-bold rounded-xl text-sm hover:bg-brand-yellow/90 active:scale-[0.98] transition-all disabled:opacity-50 disabled:scale-100 shadow-lg shadow-brand-yellow/10 hover:shadow-brand-yellow/20"
          >
            {loading ? 'Processando...' : isRegister ? 'Confirmar Registro' : 'Entrar no Sistema'}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-800"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-slate-900 px-3 text-slate-500">Ou</span>
          </div>
        </div>

        {/* Demo Button */}
        <button
          onClick={handleDemoAccess}
          disabled={loading}
          className="w-full py-3 bg-slate-950 border border-slate-800 text-white font-semibold rounded-xl text-sm hover:bg-slate-850 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          <ShieldAlert className="w-4 h-4 text-brand-yellow" />
          Acessar como Demonstração (Sem Registro)
        </button>

        {/* Register switcher */}
        <div className="mt-6 text-center text-xs">
          <button
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
            }}
            className="text-brand-yellow hover:underline hover:text-brand-yellow font-medium transition-colors"
          >
            {isRegister ? 'Já possui conta? Faça Login' : 'Não tem conta? Cadastre-se'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
