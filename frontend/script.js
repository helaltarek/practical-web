async function apiRequest(url, options = {}) {
  const response = await fetch(`http://localhost:3000${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  });
  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }
  return response.json();
}

if (document.getElementById('loginForm')) {
  const loginForm = document.getElementById('loginForm');
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    try {
      const data = await apiRequest('/login', {
        method: 'POST',
        body: JSON.stringify({ username })
      });
      localStorage.setItem('userId', data.id);
      window.location.href = 'todo.html';
    } catch (error) {
      alert('Login failed: ' + error.message);
    }
  });
}

if (document.querySelector('.board')) {
  const userId = localStorage.getItem('userId');
  if (!userId) {
    window.location.href = 'index.html';
  }

  const columns = {
    'New': document.getElementById('new'),
    'Active': document.getElementById('active'),
    'Closed': document.getElementById('closed')
  };

  async function loadTasks() {
    try {
      const tasks = await apiRequest(`/tasks?userId=${userId}`);
      Object.values(columns).forEach(col => {
        col.innerHTML = '';
        if (col.id === 'new') {
          col.innerHTML = '<button class="new-item-btn">+ New item</button>';
        }
      });

      tasks.forEach(task => {
        const card = document.createElement('div');
        card.className = 'task-card';
        if (task.status === 'Closed') {
          card.classList.add('closed');
        }
        card.innerHTML = `
          <div class="task-title">${task.text}</div>
          <div class="task-id">#${task.id}</div>
        `;
        card.draggable = true;
        card.dataset.id = task.id;
        card.dataset.status = task.status;

        const colName = getColumnName(task.status);
        if (columns[colName]) {
          columns[colName].appendChild(card);
        }
      });

      updateCounts(tasks);
    } catch (error) {
      alert('Failed to load tasks: ' + error.message);
    }
  }

  function getColumnName(status) {
    return status || 'New';
  }

  function updateCounts(tasks) {
    const counts = {};
    tasks.forEach(task => {
      const col = getColumnName(task.status);
      counts[col] = (counts[col] || 0) + 1;
    });
    document.querySelectorAll('.column-count').forEach(el => {
      const colName = el.previousElementSibling.textContent;
      el.textContent = counts[colName] || 0;
    });
  }

  document.addEventListener('click', async (e) => {
    if (e.target.classList.contains('new-item-btn')) {
      const text = prompt('Enter new task:');
      if (text) {
        try {
          await apiRequest('/tasks', {
            method: 'POST',
            body: JSON.stringify({ userId, text, status: 'New' })
          });
          loadTasks();
        } catch (error) {
          alert('Failed to add task: ' + error.message);
        }
      }
    }
  });

  let draggedTask = null;

  document.addEventListener('dragstart', (e) => {
    if (e.target.classList.contains('task-card')) {
      draggedTask = e.target;
    }
  });

  document.addEventListener('dragover', (e) => {
    e.preventDefault();
  });

  document.addEventListener('drop', async (e) => {
    if (draggedTask && e.target.classList.contains('column-body')) {
      const newStatus = e.target.closest('.column').dataset.status;
      const taskId = draggedTask.dataset.id;
      try {
        await apiRequest(`/tasks/${taskId}`, {
          method: 'PUT',
          body: JSON.stringify({ status: mapStatus(newStatus) })
        });
        loadTasks();
      } catch (error) {
        alert('Failed to update task: ' + error.message);
      }
    }
  });

  function mapStatus(colName) {
    return colName;
  }

  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('logout-btn')) {
      localStorage.removeItem('userId');
      window.location.href = 'index.html';
    }
  });

  loadTasks();
}
