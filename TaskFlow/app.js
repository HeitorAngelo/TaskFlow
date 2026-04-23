
const App = (() => {
  
  let state = {
    tasks: [],
    projects: [
      { id: 'p1', name: 'Trabalho', color: '#7c6af5' },
      { id: 'p2', name: 'Pessoal', color: '#4ade80' },
      { id: 'p3', name: 'Estudo', color: '#60a5fa' },
      { id: 'p4', name: 'Casa', color: '#fbbf24' },
    ],
    filter: 'all',
    search: '',
    sortBy: 'created',
    view: 'list',
    editingTask: null,
  };

  
  const seedTasks = [
    { id: uid(), title: 'Reunião de alinhamento com a equipe', done: false, priority: 'high', category: 'Trabalho', project: 'p1', dueDate: today(0), notes: 'Preparar slides antes', createdAt: Date.now() - 5e5 },
    { id: uid(), title: 'Ler capítulo 3 do livro de TypeScript', done: false, priority: 'medium', category: 'Estudo', project: 'p3', dueDate: today(2), notes: '', createdAt: Date.now() - 4e5 },
    { id: uid(), title: 'Fazer compras da semana', done: false, priority: 'low', category: 'Casa', project: 'p4', dueDate: today(1), notes: 'Frutas, legumes e café', createdAt: Date.now() - 3e5 },
    { id: uid(), title: 'Enviar relatório mensal', done: true, priority: 'high', category: 'Trabalho', project: 'p1', dueDate: today(-1), notes: '', createdAt: Date.now() - 2e5 },
    { id: uid(), title: 'Academia — treino de pernas', done: false, priority: 'medium', category: 'Pessoal', project: 'p2', dueDate: today(0), notes: '', createdAt: Date.now() - 1e5 },
    { id: uid(), title: 'Revisar pull request do João', done: false, priority: 'high', category: 'Trabalho', project: 'p1', dueDate: today(-1), notes: 'Foco no módulo de autenticação', createdAt: Date.now() },
  ];
  state.tasks = seedTasks;

  
  function uid() {
    return 't_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
  }
  function today(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  }
  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    const t = new Date(); t.setHours(0,0,0,0);
    const diff = Math.round((d - t) / 86400000);
    if (diff === 0) return 'Hoje';
    if (diff === 1) return 'Amanhã';
    if (diff === -1) return 'Ontem';
    if (diff < 0) return `${Math.abs(diff)} dias atrás`;
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  }
  function isOverdue(dateStr) {
    if (!dateStr) return false;
    return new Date(dateStr + 'T00:00:00') < new Date(new Date().setHours(0,0,0,0));
  }
  function isToday(dateStr) {
    return dateStr === today(0);
  }
  function saveTasks() {
    try { localStorage.setItem('taskflow_tasks', JSON.stringify(state.tasks)); } catch(e) {}
  }
  function loadTasks() {
    try {
      const saved = localStorage.getItem('taskflow_tasks');
      if (saved) state.tasks = JSON.parse(saved);
    } catch(e) {}
  }
  function saveProjects() {
    try { localStorage.setItem('taskflow_projects', JSON.stringify(state.projects)); } catch(e) {}
  }
  function loadProjects() {
    try {
      const saved = localStorage.getItem('taskflow_projects');
      if (saved) state.projects = JSON.parse(saved);
    } catch(e) {}
  }

  
  function getFilteredTasks() {
    let tasks = [...state.tasks];

    
    if (state.search) {
      const q = state.search.toLowerCase();
      tasks = tasks.filter(t => t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q));
    }

    
    switch (state.filter) {
      case 'active': tasks = tasks.filter(t => !t.done); break;
      case 'done': tasks = tasks.filter(t => t.done); break;
      case 'today': tasks = tasks.filter(t => isToday(t.dueDate)); break;
      case 'overdue': tasks = tasks.filter(t => isOverdue(t.dueDate) && !t.done); break;
      case 'high': tasks = tasks.filter(t => t.priority === 'high'); break;
    }

    
    tasks.sort((a, b) => {
      switch (state.sortBy) {
        case 'due': return (a.dueDate || '9999') < (b.dueDate || '9999') ? -1 : 1;
        case 'priority': {
          const p = { high: 0, medium: 1, low: 2 };
          return p[a.priority] - p[b.priority];
        }
        case 'name': return a.title.localeCompare(b.title);
        default: return b.createdAt - a.createdAt;
      }
    });

    return tasks;
  }

  
  function getStats() {
    const all = state.tasks;
    const done = all.filter(t => t.done).length;
    const overdue = all.filter(t => isOverdue(t.dueDate) && !t.done).length;
    const todayCount = all.filter(t => isToday(t.dueDate) && !t.done).length;
    return { total: all.length, done, active: all.length - done, overdue, today: todayCount };
  }

  
  function renderStats() {
    const s = getStats();
    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    document.getElementById('stat-total').textContent = s.total;
    document.getElementById('stat-active').textContent = s.active;
    document.getElementById('stat-done').textContent = s.done;
    document.getElementById('stat-overdue').textContent = s.overdue;
    document.getElementById('progress-pct').textContent = pct + '%';
    document.getElementById('progress-fill').style.width = pct + '%';
  }

  
  function renderNavCounts() {
    const s = getStats();
    document.getElementById('count-all').textContent = state.tasks.length;
    document.getElementById('count-active').textContent = s.active;
    document.getElementById('count-done').textContent = s.done;
    document.getElementById('count-today').textContent = s.today;
    document.getElementById('count-overdue').textContent = s.overdue;
  }

  
  function renderTasks() {
    const tasks = getFilteredTasks();
    const container = document.getElementById('task-list');
    const kanbanBoard = document.getElementById('kanban-board');

    if (state.view === 'kanban') {
      container.style.display = 'none';
      kanbanBoard.style.display = 'grid';
      renderKanban(tasks);
      return;
    }

    container.style.display = 'flex';
    kanbanBoard.style.display = 'none';

    if (tasks.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📭</div>
          <p>Nenhuma tarefa encontrada.</p>
        </div>`;
      return;
    }

    container.innerHTML = tasks.map(task => renderTaskItem(task)).join('');
    attachTaskListeners();
  }

  function renderTaskItem(task) {
    const dueLabel = task.dueDate ? formatDate(task.dueDate) : '';
    const dueCls = isOverdue(task.dueDate) && !task.done ? 'overdue' : isToday(task.dueDate) ? 'today' : '';
    const doneCls = task.done ? 'done' : '';
    const prioClass = `priority-${task.priority}`;
    const checkedCls = task.done ? 'checked' : '';
    const prioTag = {
      high: '<span class="tag tag-priority-high">🔴 Alta</span>',
      medium: '<span class="tag tag-priority-medium">🟡 Média</span>',
      low: '<span class="tag tag-priority-low">🟢 Baixa</span>',
    }[task.priority] || '';

    return `
      <div class="task-item ${doneCls} ${prioClass}" data-id="${task.id}">
        <div class="task-check ${checkedCls}" data-check="${task.id}">${task.done ? '✓' : ''}</div>
        <div class="task-body">
          <div class="task-title">${escHtml(task.title)}</div>
          <div class="task-meta">
            ${task.category ? `<span class="tag tag-category">${escHtml(task.category)}</span>` : ''}
            ${prioTag}
            ${dueLabel ? `<span class="task-due ${dueCls}">📅 ${dueLabel}</span>` : ''}
            ${task.notes ? `<span class="task-due">📝 Nota</span>` : ''}
          </div>
        </div>
        <div class="task-actions">
          <button class="action-btn" data-edit="${task.id}" title="Editar">✏️</button>
          <button class="action-btn delete" data-delete="${task.id}" title="Excluir">🗑️</button>
        </div>
      </div>`;
  }

  
  function renderKanban(tasks) {
    const board = document.getElementById('kanban-board');
    const cols = [
      { key: 'todo', label: 'A fazer', color: '#7c6af5', tasks: tasks.filter(t => !t.done && t.priority === 'high') },
      { key: 'doing', label: 'Em andamento', color: '#fbbf24', tasks: tasks.filter(t => !t.done && t.priority !== 'high') },
      { key: 'done', label: 'Concluídas', color: '#4ade80', tasks: tasks.filter(t => t.done) },
    ];

    board.innerHTML = cols.map(col => `
      <div class="kanban-col">
        <div class="kanban-col-header">
          <span class="kanban-dot" style="background:${col.color}"></span>
          ${col.label}
          <span class="nav-count" style="margin-left:auto">${col.tasks.length}</span>
        </div>
        ${col.tasks.length === 0
          ? `<div style="color:var(--text-faint);font-size:13px;text-align:center;padding:24px 0">Vazio</div>`
          : col.tasks.map(t => `
              <div class="kanban-task" data-id="${t.id}">
                <div style="font-size:14px;margin-bottom:6px">${escHtml(t.title)}</div>
                <div style="font-size:12px;color:var(--text-faint)">${t.category || ''} ${t.dueDate ? '· ' + formatDate(t.dueDate) : ''}</div>
              </div>`).join('')
        }
      </div>`).join('');
  }

  
  function attachTaskListeners() {
    // Checkboxes
    document.querySelectorAll('[data-check]').forEach(el => {
      el.addEventListener('click', () => toggleTask(el.dataset.check));
    });
    // Edit
    document.querySelectorAll('[data-edit]').forEach(el => {
      el.addEventListener('click', () => openEditModal(el.dataset.edit));
    });
    // Delete
    document.querySelectorAll('[data-delete]').forEach(el => {
      el.addEventListener('click', () => deleteTask(el.dataset.delete));
    });
  }

  
  function addTask(data) {
    if (!data.title.trim()) return;
    const task = {
      id: uid(),
      title: data.title.trim(),
      done: false,
      priority: data.priority || 'medium',
      category: data.category || '',
      project: data.project || null,
      dueDate: data.dueDate || '',
      notes: data.notes || '',
      createdAt: Date.now(),
    };
    state.tasks.unshift(task);
    saveTasks();
    renderAll();
    toast('✅ Tarefa adicionada!');
  }

  function toggleTask(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    task.done = !task.done;
    saveTasks();
    renderAll();
    if (task.done) toast('🎉 Tarefa concluída!');
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter(t => t.id !== id);
    saveTasks();
    renderAll();
    toast('🗑️ Tarefa excluída.');
  }

  function updateTask(id, data) {
    const idx = state.tasks.findIndex(t => t.id === id);
    if (idx < 0) return;
    state.tasks[idx] = { ...state.tasks[idx], ...data };
    saveTasks();
    renderAll();
    toast('💾 Tarefa atualizada!');
  }

  
  function openEditModal(id) {
    const task = state.tasks.find(t => t.id === id);
    if (!task) return;
    state.editingTask = id;
    document.getElementById('edit-title').value = task.title;
    document.getElementById('edit-priority').value = task.priority;
    document.getElementById('edit-category').value = task.category || '';
    document.getElementById('edit-due').value = task.dueDate || '';
    document.getElementById('edit-notes').value = task.notes || '';
    document.getElementById('edit-modal').classList.add('open');
  }
  function closeEditModal() {
    state.editingTask = null;
    document.getElementById('edit-modal').classList.remove('open');
  }

  
  function openProjectModal() {
    document.getElementById('proj-modal').classList.add('open');
    document.getElementById('proj-name').value = '';
    document.getElementById('proj-color').value = '#7c6af5';
  }
  function closeProjectModal() {
    document.getElementById('proj-modal').classList.remove('open');
  }
  function addProject() {
    const name = document.getElementById('proj-name').value.trim();
    const color = document.getElementById('proj-color').value;
    if (!name) return;
    const proj = { id: uid(), name, color };
    state.projects.push(proj);
    saveProjects();
    renderProjects();
    closeProjectModal();
    toast('📁 Projeto criado!');
  }

  
  function renderProjects() {
    const list = document.getElementById('project-list');
    list.innerHTML = state.projects.map(p => `
      <div class="project-item" data-filter-proj="${p.id}">
        <span class="proj-dot" style="background:${p.color}"></span>
        <span>${escHtml(p.name)}</span>
      </div>`).join('');
    document.querySelectorAll('[data-filter-proj]').forEach(el => {
      el.addEventListener('click', () => {
        // Filter by project (show tasks of that project)
        state.filter = 'all';
        const projId = el.dataset.filterProj;
        const proj = state.projects.find(p => p.id === projId);
        // Simple: filter tasks by project name in category
        state.search = proj ? proj.name : '';
        document.getElementById('search-input').value = state.search;
        setFilter('all');
      });
    });
  }

  
  function toast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span>${msg}</span>`;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 2500);
  }

  
  function setFilter(filter) {
    state.filter = filter;
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const active = document.querySelector(`[data-filter="${filter}"]`);
    if (active) active.classList.add('active');
    renderTasks();
  }

  
  function setView(view) {
    state.view = view;
    document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`[data-view="${view}"]`).classList.add('active');
    renderTasks();
  }

  
  function escHtml(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function renderAll() {
    renderStats();
    renderNavCounts();
    renderTasks();
  }

  
  function init() {
    loadTasks();
    loadProjects();

    
    document.getElementById('btn-add-task').addEventListener('click', () => {
      addTask({
        title: document.getElementById('new-title').value,
        priority: document.getElementById('new-priority').value,
        category: document.getElementById('new-category').value,
        dueDate: document.getElementById('new-due').value,
      });
      document.getElementById('new-title').value = '';
      document.getElementById('new-due').value = '';
    });

    
    document.getElementById('new-title').addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('btn-add-task').click();
    });

    
    document.querySelectorAll('[data-filter]').forEach(el => {
      el.addEventListener('click', () => setFilter(el.dataset.filter));
    });

    
    document.getElementById('search-input').addEventListener('input', e => {
      state.search = e.target.value;
      renderTasks();
    });

    
    document.getElementById('sort-select').addEventListener('change', e => {
      state.sortBy = e.target.value;
      renderTasks();
    });

    
    document.querySelectorAll('[data-view]').forEach(b => {
      b.addEventListener('click', () => setView(b.dataset.view));
    });

    
    document.querySelectorAll('.filter-btn').forEach(b => {
      b.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        setFilter(b.dataset.filterBtn);
      });
    });

    
    document.getElementById('btn-save-edit').addEventListener('click', () => {
      if (!state.editingTask) return;
      updateTask(state.editingTask, {
        title: document.getElementById('edit-title').value,
        priority: document.getElementById('edit-priority').value,
        category: document.getElementById('edit-category').value,
        dueDate: document.getElementById('edit-due').value,
        notes: document.getElementById('edit-notes').value,
      });
      closeEditModal();
    });
    document.getElementById('btn-cancel-edit').addEventListener('click', closeEditModal);
    document.getElementById('edit-modal').addEventListener('click', e => { if (e.target.id === 'edit-modal') closeEditModal(); });

    
    document.getElementById('btn-new-project').addEventListener('click', openProjectModal);
    document.getElementById('btn-save-proj').addEventListener('click', addProject);
    document.getElementById('btn-cancel-proj').addEventListener('click', closeProjectModal);
    document.getElementById('proj-modal').addEventListener('click', e => { if (e.target.id === 'proj-modal') closeProjectModal(); });

    
    document.getElementById('menu-toggle')?.addEventListener('click', () => {
      document.querySelector('.sidebar').classList.toggle('open');
    });

    renderProjects();
    renderAll();
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', App.init);
