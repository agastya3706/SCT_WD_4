document.addEventListener('DOMContentLoaded', () => {
    // --- State ---
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    let currentFilter = 'All';
    let editingTaskId = null;

    // --- DOM Elements ---
    const currentDateEl = document.getElementById('current-date');
    const taskListEl = document.getElementById('task-list');
    
    // Add Form
    const addForm = document.getElementById('add-task-form');
    const titleInput = document.getElementById('task-title');
    const dateInput = document.getElementById('task-date');
    const timeInput = document.getElementById('task-time');
    const categoryInput = document.getElementById('task-category');
    
    // Filters
    const filterBtns = document.querySelectorAll('.filter-btn');

    // Modal
    const modal = document.getElementById('edit-modal');
    const editForm = document.getElementById('edit-task-form');
    const editTitle = document.getElementById('edit-task-title');
    const editDate = document.getElementById('edit-task-date');
    const editTime = document.getElementById('edit-task-time');
    const editCategory = document.getElementById('edit-task-category');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');

    // --- Initialization ---
    init();

    function init() {
        // Set today's date in header
        const options = { weekday: 'long', month: 'short', day: 'numeric' };
        currentDateEl.textContent = new Date().toLocaleDateString('en-US', options);

        // Set default date/time for inputs
        const now = new Date();
        const tzoffset = (new Date()).getTimezoneOffset() * 60000; // offset in milliseconds
        const localISOTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, -1);
        
        dateInput.value = localISOTime.split('T')[0];
        timeInput.value = localISOTime.split('T')[1].slice(0, 5);

        renderTasks();
    }

    // --- Event Listeners ---
    addForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addTask();
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    cancelEditBtn.addEventListener('click', closeModal);
    
    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        saveEditedTask();
    });

    // --- Logic ---
    function addTask() {
        const title = titleInput.value.trim();
        const date = dateInput.value;
        const time = timeInput.value;
        const category = categoryInput.value;

        if (!title || !date || !time || !category) return;

        const newTask = {
            id: Date.now().toString(),
            title,
            date,
            time,
            category,
            completed: false,
            createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask);
        saveTasks();
        renderTasks();

        // Reset title but keep date/time/category
        titleInput.value = '';
    }

    function toggleTask(id) {
        tasks = tasks.map(t => {
            if (t.id === id) t.completed = !t.completed;
            return t;
        });
        saveTasks();
        renderTasks();
    }

    function deleteTask(id) {
        // Add fade out animation class to the element first
        const li = document.querySelector(`[data-id="${id}"]`);
        if (li) {
            li.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => {
                tasks = tasks.filter(t => t.id !== id);
                saveTasks();
                renderTasks();
            }, 300);
        } else {
            tasks = tasks.filter(t => t.id !== id);
            saveTasks();
            renderTasks();
        }
    }

    function openEditModal(id) {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        editingTaskId = id;
        editTitle.value = task.title;
        editDate.value = task.date;
        editTime.value = task.time;
        editCategory.value = task.category;

        modal.classList.add('active');
    }

    function closeModal() {
        modal.classList.remove('active');
        editingTaskId = null;
    }

    function saveEditedTask() {
        if (!editingTaskId) return;

        const title = editTitle.value.trim();
        const date = editDate.value;
        const time = editTime.value;
        const category = editCategory.value;

        if (!title || !date || !time || !category) return;

        tasks = tasks.map(t => {
            if (t.id === editingTaskId) {
                return { ...t, title, date, time, category };
            }
            return t;
        });

        saveTasks();
        renderTasks();
        closeModal();
    }

    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    function renderTasks() {
        taskListEl.innerHTML = '';

        const filteredTasks = tasks.filter(task => {
            if (currentFilter === 'All') return true;
            return task.category === currentFilter;
        });

        if (filteredTasks.length === 0) {
            taskListEl.innerHTML = `
                <div style="text-align: center; color: var(--text-secondary); padding: 2rem;">
                    <i class="fa-solid fa-clipboard-list" style="font-size: 3rem; margin-bottom: 1rem; opacity: 0.5;"></i>
                    <p>No tasks found.</p>
                </div>
            `;
            return;
        }

        filteredTasks.forEach(task => {
            const li = document.createElement('li');
            li.className = `task-item ${task.completed ? 'completed' : ''}`;
            li.dataset.id = task.id;

            // Format date nicely
            const dateObj = new Date(`${task.date}T${task.time}`);
            const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const timeStr = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

            li.innerHTML = `
                <label class="checkbox-container">
                    <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="window.toggleTaskHandler('${task.id}')">
                    <span class="checkmark"></span>
                </label>
                
                <div class="task-content">
                    <div class="task-text">${escapeHtml(task.title)}</div>
                    <div class="task-meta">
                        <span><i class="fa-regular fa-calendar"></i> ${dateStr}, ${timeStr}</span>
                        <span class="task-category-tag">${task.category}</span>
                    </div>
                </div>

                <div class="task-actions">
                    <button class="icon-btn edit-btn" onclick="window.editTaskHandler('${task.id}')" title="Edit">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="icon-btn delete-btn" onclick="window.deleteTaskHandler('${task.id}')" title="Delete">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
            taskListEl.appendChild(li);
        });
    }

    // Expose handlers to window for inline HTML onclick attributes
    window.toggleTaskHandler = toggleTask;
    window.deleteTaskHandler = deleteTask;
    window.editTaskHandler = openEditModal;

    // Utility
    function escapeHtml(unsafe) {
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }
});
