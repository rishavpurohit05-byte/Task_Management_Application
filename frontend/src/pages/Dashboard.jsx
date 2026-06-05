import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useSocket } from '../hooks/useSocket';
import TaskForm from '../components/TaskForm';
import TaskCard from '../components/TaskCard';

export default function Dashboard() {
  const { user, token, logout, api } = useAuth();
  const { dark, toggle } = useTheme();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState({ status: '', priority: '', sort: 'created_at' });
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const fetchTasks = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter.status) params.set('status', filter.status);
      if (filter.priority) params.set('priority', filter.priority);
      if (filter.sort) params.set('sort', filter.sort);
      const res = await api.get(`/tasks?${params}`);
      setTasks(res.data.tasks);
    } catch {}
  }, [api, filter]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  useSocket(token, {
    task_created: (data) => setTasks(prev => [data, ...prev]),
    task_updated: (data) => setTasks(prev => prev.map(t => t.id === data.id ? data : t)),
    task_deleted: (data) => setTasks(prev => prev.filter(t => t.id !== data.id))
  });

  const handleCreate = () => { setEditingTask(null); setShowForm(true); };
  const handleEdit = (task) => { setEditingTask(task); setShowForm(true); };
  const handleDelete = async (id) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks(prev => prev.filter(t => t.id !== id));
    } catch {}
  };
  const handleFormClose = () => { setShowForm(false); setEditingTask(null); };
  const handleFormSubmit = async (data) => {
    try {
      if (editingTask) {
        await api.put(`/tasks/${editingTask.id}`, data);
      } else {
        await api.post('/tasks', data);
      }
      handleFormClose();
    } catch {}
  };

  const sc = {
    all: tasks.length,
    pending: tasks.filter(t => t.status === 'pending').length,
    in_progress: tasks.filter(t => t.status === 'in_progress').length,
    completed: tasks.filter(t => t.status === 'completed').length
  };

  const c = (status) => setFilter(f => ({ ...f, status }));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 transition-colors">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800 dark:text-white">Task Manager</h1>
          <div className="flex items-center gap-3">
            <button onClick={toggle} className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 px-2 py-1">
              {dark ? '☀️' : '🌙'}
            </button>
            <span className="text-sm text-gray-500 dark:text-gray-400">{user?.username}</span>
            <button onClick={logout} className="text-sm text-red-600 hover:underline">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total', count: sc.all, cls: '', onClick: () => c('') },
            { label: 'Pending', count: sc.pending, cls: 'text-yellow-600 dark:text-yellow-400', onClick: () => c('pending') },
            { label: 'In Progress', count: sc.in_progress, cls: 'text-blue-600 dark:text-blue-400', onClick: () => c('in_progress') },
            { label: 'Completed', count: sc.completed, cls: 'text-green-600 dark:text-green-400', onClick: () => c('completed') },
          ].map(item => (
            <div key={item.label} onClick={item.onClick}
              className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700 cursor-pointer transition-colors">
              <p className={`text-2xl font-bold ${item.cls}`}>{item.count}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap gap-2">
            <select value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}
              className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-sm outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white transition-colors">
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
            <select value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}
              className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-sm outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white transition-colors">
              <option value="">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <select value={filter.sort} onChange={e => setFilter(f => ({ ...f, sort: e.target.value }))}
              className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1.5 text-sm outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white transition-colors">
              <option value="created_at">Newest</option>
              <option value="due_date">Due Date</option>
              <option value="priority">Priority</option>
            </select>
          </div>
          <button onClick={handleCreate}
            className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 transition">
            + New Task
          </button>
        </div>

        {showForm && (
          <div className="fixed inset-0 bg-black/40 dark:bg-black/60 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto transition-colors">
              <h2 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">{editingTask ? 'Edit Task' : 'New Task'}</h2>
              <TaskForm task={editingTask} onSubmit={handleFormSubmit} onCancel={handleFormClose} />
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tasks.map(task => (
            <TaskCard key={task.id} task={task} onEdit={handleEdit} onDelete={handleDelete} />
          ))}
          {tasks.length === 0 && (
            <div className="col-span-full text-center py-16 text-gray-400 dark:text-gray-500">
              <p className="text-lg">No tasks found</p>
              <p className="text-sm mt-1">Create your first task to get started</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
