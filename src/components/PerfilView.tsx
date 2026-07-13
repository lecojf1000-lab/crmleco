/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useCRM } from '../contexts/CRMContext';
import { updatePassword, updateProfile, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  User,
  Mail,
  KeyRound,
  Sparkles,
  LogOut,
  AlertCircle,
  CheckCircle,
  Eye,
  Settings,
  Paintbrush
} from 'lucide-react';
import { motion } from 'motion/react';

export default function PerfilView() {
  const { user, logout } = useCRM();

  const [name, setName] = useState(user?.displayName || '');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setLoading(true);

    try {
      if (auth.currentUser) {
        await updateProfile(auth.currentUser, { displayName: name });
        setSuccessMsg('Nome do perfil atualizado com sucesso!');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao atualizar dados do perfil.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('A senha deve possuir pelo menos 6 caracteres.');
      return;
    }
    setLoading(true);

    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPassword);
        setSuccessMsg('Sua senha foi alterada com sucesso!');
        setNewPassword('');
      }
    } catch (err: any) {
      if (err.code === 'auth/requires-recent-login') {
        // Offer password reset email instead
        setErrorMsg('Por segurança, esta operação requer login recente. Enviando e-mail de redefinição de senha...');
        if (user?.email) {
          await sendPasswordResetEmail(auth, user.email);
          setSuccessMsg('E-mail de redefinição enviado com sucesso para o seu endereço cadastrado!');
        }
      } else {
        setErrorMsg(err.message || 'Erro ao alterar a senha.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12 font-sans selection:bg-yellow-400 selection:text-slate-950">
      {/* Header */}
      <div className="bg-slate-900/40 p-6 rounded-3xl border border-slate-900">
        <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
          <Settings className="w-6 h-6 text-yellow-400" />
          Meu Perfil de Acesso
        </h1>
        <p className="text-slate-400 text-xs mt-1">
          Gerenciamento de credenciais de login corporativo, segurança da conta e preferências visuais.
        </p>
      </div>

      {/* Alert notices */}
      {successMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-2xl flex items-center gap-3"
        >
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </motion.div>
      )}

      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-2xl flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </motion.div>
      )}

      {/* Profile Bio Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-center gap-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-400/5 rounded-bl-full pointer-events-none" />

        <div className="w-20 h-20 rounded-2xl bg-yellow-400/10 border border-yellow-400/30 flex items-center justify-center text-yellow-400 font-extrabold uppercase text-3xl shrink-0">
          {user?.displayName ? user.displayName.substring(0, 2) : 'OP'}
        </div>

        <div className="text-center md:text-left min-w-0 flex-1 space-y-1">
          <h2 className="text-lg font-black text-white">{user?.displayName || 'Operador Leco'}</h2>
          <p className="text-slate-400 text-xs flex items-center justify-center md:justify-start gap-1.5">
            <Mail className="w-4 h-4 text-slate-500" /> {user?.email || 'Acesso Anônimo (Demonstração)'}
          </p>
          <span className="text-[10px] font-bold uppercase tracking-widest text-yellow-400 bg-yellow-400/5 border border-yellow-400/10 px-2.5 py-1 rounded inline-block mt-2">
            Administrador Master
          </span>
        </div>

        <button
          onClick={logout}
          className="px-5 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold rounded-2xl text-xs flex items-center gap-2 transition-colors shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Sair da Conta
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Profile update form */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-3">
            <User className="w-4.5 h-4.5 text-yellow-400" />
            Dados Cadastrais
          </h3>

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1.5">Nome de Exibição</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
                placeholder="Seu nome"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1.5">Endereço de E-mail</label>
              <input
                type="email"
                disabled
                value={user?.email || 'demonstracao@lecofretes.com'}
                className="w-full bg-slate-950/60 border border-slate-900 rounded-xl px-4 py-2.5 text-slate-500 text-xs cursor-not-allowed"
              />
              <span className="text-[9px] text-slate-600 font-bold block mt-1.5">Para alterar o e-mail cadastrado, contate o suporte.</span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-bold rounded-xl text-xs shadow transition-all active:scale-[0.98]"
            >
              {loading ? 'Processando...' : 'Salvar Dados'}
            </button>
          </form>
        </div>

        {/* Password change form */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-800 pb-3">
            <KeyRound className="w-4.5 h-4.5 text-yellow-400" />
            Segurança da Conta
          </h3>

          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1.5">Nova Senha de Acesso</label>
              <input
                type="password"
                required
                placeholder="Mínimo 6 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-yellow-400 transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-slate-950 border border-slate-800 hover:bg-slate-850 text-white font-bold rounded-xl text-xs transition-all active:scale-[0.98]"
            >
              {loading ? 'Processando...' : 'Alterar Minha Senha'}
            </button>
          </form>
        </div>
      </div>

      {/* Visual Identity / Brand Details Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
            <Paintbrush className="w-4.5 h-4.5 text-yellow-400" />
            Tema e Identidade Visual (Leco Fretes)
          </h3>
          <p className="text-slate-400 text-xs">Identidade corporativa padronizada para toda a empresa.</p>
        </div>

        <div className="flex gap-2 items-center shrink-0">
          <div className="w-6 h-6 rounded-full bg-yellow-400 border border-yellow-300" title="Amarelo Dominante" />
          <div className="w-6 h-6 rounded-full bg-slate-950 border border-slate-800" title="Azul Escuro" />
          <span className="text-xs text-slate-400 font-bold ml-2">Padrão Premium Corporativo Ativo</span>
        </div>
      </div>
    </div>
  );
}
