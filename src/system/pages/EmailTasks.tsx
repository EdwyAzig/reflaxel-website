import React, { useEffect, useMemo, useState } from 'react';
import { ListTodo, CheckCircle2, Circle, Clock, AlertTriangle, Mail, RefreshCw } from 'lucide-react';
import { api } from '@cms/services/api';
import type { EmailTask } from '@cms/types';

interface EmailTasksProps {
  onNavigate: (tab: string) => void;
  onOpenEmail?: (emailId: string) => void;
}

type FilterMode = 'all' | 'pending' | 'overdue' | 'completed';

export const EmailTasks: React.FC<EmailTasksProps> = ({ onNavigate, onOpenEmail }) => {
  const [tasks, setTasks] = useState<EmailTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterMode>('pending');

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await api.getEmailTasks();
      setTasks(data);
    } catch {
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const filtered = useMemo(() => {
    const now = Date.now();
    return tasks.filter(t => {
      if (filter === 'completed') return t.isCompleted;
      if (filter === 'pending') return !t.isCompleted;
      if (filter === 'overdue') {
        return !t.isCompleted && t.dueDate && new Date(t.dueDate).getTime() < now;
      }
      return true;
    }).sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? 1 : -1;
      const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      return da - db;
    });
  }, [tasks, filter]);

  const toggleComplete = async (task: EmailTask) => {
    try {
      const updated = await api.updateEmailTask(task.id, { isCompleted: !task.isCompleted });
      setTasks(prev => prev.map(t => t.id === task.id ? updated : t));
    } catch (e: any) {
      alert(e?.message || 'Errore aggiornamento task');
    }
  };

  const counts = useMemo(() => ({
    pending: tasks.filter(t => !t.isCompleted).length,
    overdue: tasks.filter(t => !t.isCompleted && t.dueDate && new Date(t.dueDate) < new Date()).length,
    completed: tasks.filter(t => t.isCompleted).length,
  }), [tasks]);

  const filters: { id: FilterMode; label: string; count?: number }[] = [
    { id: 'pending', label: 'Da fare', count: counts.pending },
    { id: 'overdue', label: 'Scadute', count: counts.overdue },
    { id: 'completed', label: 'Completate', count: counts.completed },
    { id: 'all', label: 'Tutte' },
  ];

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-6 page-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 flex items-center gap-2">
            <ListTodo className="text-indigo-500" />
            Task Email
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Scadenze e promemoria creati dal Communication Center
          </p>
        </div>
        <button
          onClick={loadTasks}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-bold text-slate-700 transition-colors"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Aggiorna
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
              filter === f.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {f.label}
            {f.count !== undefined && f.count > 0 && (
              <span className={`ml-2 px-1.5 py-0.5 rounded-full text-[10px] ${
                filter === f.id ? 'bg-white/20' : 'bg-slate-100'
              }`}>
                {f.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400">Caricamento task...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-slate-200">
          <ListTodo className="mx-auto text-slate-300 mb-3" size={40} />
          <p className="text-slate-500 font-medium">Nessun task in questa categoria</p>
          <button
            onClick={() => onNavigate('inbox')}
            className="mt-4 text-indigo-600 font-bold text-sm hover:underline"
          >
            Vai al Communication Center
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(task => {
            const isOverdue = !task.isCompleted && task.dueDate && new Date(task.dueDate) < new Date();
            return (
              <div
                key={task.id}
                className={`bg-white rounded-xl border p-4 flex gap-4 items-start transition-colors ${
                  task.isCompleted ? 'border-slate-100 opacity-70' : isOverdue ? 'border-red-200 bg-red-50/30' : 'border-slate-200'
                }`}
              >
                <button
                  onClick={() => toggleComplete(task)}
                  className="mt-0.5 shrink-0 text-slate-400 hover:text-green-600 transition-colors"
                  title={task.isCompleted ? 'Segna come da fare' : 'Segna come completato'}
                >
                  {task.isCompleted ? (
                    <CheckCircle2 size={22} className="text-green-500" />
                  ) : (
                    <Circle size={22} />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <h3 className={`font-bold text-slate-800 ${task.isCompleted ? 'line-through text-slate-500' : ''}`}>
                    {task.title}
                  </h3>
                  {task.description && (
                    <p className="text-sm text-slate-500 mt-1">{task.description}</p>
                  )}
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-500">
                    {task.dueDate && (
                      <span className={`flex items-center gap-1 font-medium ${
                        isOverdue ? 'text-red-600' : ''
                      }`}>
                        {isOverdue ? <AlertTriangle size={12} /> : <Clock size={12} />}
                        {new Date(task.dueDate).toLocaleDateString('it-IT', {
                          day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                    )}
                    {task.assignee?.name && (
                      <span>Assegnato: {task.assignee.name}</span>
                    )}
                    {task.emailMessage?.subject && (
                      <span className="flex items-center gap-1 truncate max-w-xs">
                        <Mail size={12} />
                        {task.emailMessage.subject}
                      </span>
                    )}
                  </div>
                </div>

                {task.emailMessageId && (
                  <button
                    onClick={() => {
                      if (onOpenEmail) onOpenEmail(task.emailMessageId!);
                      else onNavigate('inbox');
                    }}
                    className="shrink-0 text-xs font-bold text-indigo-600 hover:underline"
                  >
                    Apri email
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
