// Task Planner Application
(function() {
    'use strict';

    // DOM Elements
    const taskForm = document.getElementById('task-form');
    const taskInput = document.getElementById('task-input');
    const taskList = document.getElementById('task-list');
    const emptyState = document.getElementById('empty-state');
    const filterButtons = document.querySelectorAll('[data-filter]');
    const currentDateEl = document.getElementById('current-date');

    // State
    let tasks = [];
    let currentFilter = 'all';
    let editingTaskId = null;

    // Initialize
    function init() {
        loadTasks();
        renderDate();
        renderTasks();
        bindEvents();
    }

    // Display current date
    function renderDate() {
        const now = new Date();
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        currentDateEl.textContent = now.toLocaleDateString(undefined, options);
    }

    // Load tasks from localStorage
    function loadTasks() {
        try {
            const stored = localStorage.getItem('daily-tasks');
            if (stored) {
                const parsed = JSON.parse(stored);
                // Validate structure
                if (Array.isArray(parsed)) {
                    tasks = parsed.filter(task =>
                        task && typeof task.id === 'string' &&
                        typeof task.title === 'string' &&
                        typeof task.completed === 'boolean'
                    );
                }
            }
        } catch (e) {
            console.error('Failed to load tasks from localStorage:', e);
            tasks = [];
        }
    }

    // Save tasks to localStorage
    function saveTasks() {
        try {
            localStorage.setItem('daily-tasks', JSON.stringify(tasks));
        } catch (e) {
            console.error('Failed to save tasks to localStorage:', e);
        }
    }

    // Generate unique ID
    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Validate task title
    function isValidTitle(title) {
        return title && title.trim().length > 0;
    }

    // Add a new task
    function addTask(title) {
        const trimmedTitle = title.trim();
        if (!isValidTitle(trimmedTitle)) return false;

        const task = {
            id: generateId(),
            title: trimmedTitle,
            completed: false
        };

        tasks.unshift(task);
        saveTasks();
        return true;
    }

    // Toggle task completion
    function toggleTask(id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasks();
            return true;
        }
        return false;
    }

    // Delete a task
    function deleteTask(id) {
        const index = tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            tasks.splice(index, 1);
            saveTasks();
            return true;
        }
        return false;
    }

    // Edit a task
    function editTask(id, newTitle) {
        const trimmedTitle = newTitle.trim();
        if (!isValidTitle(trimmedTitle)) return false;

        const task = tasks.find(t => t.id === id);
        if (task) {
            task.title = trimmedTitle;
            saveTasks();
            return true;
        }
        return false;
    }

    // Get filtered tasks
    function getFilteredTasks() {
        switch (currentFilter) {
            case 'pending':
                return tasks.filter(t => !t.completed);
            case 'completed':
                return tasks.filter(t => t.completed);
            default:
                return tasks;
        }
    }

    // Create task element
    function createTaskElement(task) {
        const li = document.createElement('li');
        li.className = 'list-group-item task-item d-flex align-items-center';
        li.dataset.id = task.id;

        if (editingTaskId === task.id) {
            li.classList.add('editing');
            li.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} disabled>
                <input type="text" class="edit-input" value="${escapeHtml(task.title)}" aria-label="Edit task">
                <div class="task-actions">
                    <button type="button" class="btn btn-sm btn-success save-btn" aria-label="Save">Save</button>
                    <button type="button" class="btn btn-sm btn-secondary cancel-btn" aria-label="Cancel">Cancel</button>
                </div>
            `;

            const editInput = li.querySelector('.edit-input');
            editInput.focus();
            editInput.select();

            li.querySelector('.save-btn').addEventListener('click', () => handleSave(task.id, editInput.value));
            li.querySelector('.cancel-btn').addEventListener('click', handleCancel);
            editInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') handleSave(task.id, editInput.value);
                if (e.key === 'Escape') handleCancel();
            });
        } else {
            li.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} aria-label="Mark as ${task.completed ? 'pending' : 'completed'}">
                <span class="task-title ${task.completed ? 'completed' : ''}">${escapeHtml(task.title)}</span>
                <div class="task-actions">
                    <button type="button" class="btn btn-sm btn-outline-primary edit-btn" aria-label="Edit">Edit</button>
                    <button type="button" class="btn btn-sm btn-outline-danger delete-btn" aria-label="Delete">Delete</button>
                </div>
            `;

            li.querySelector('.task-checkbox').addEventListener('change', () => handleToggle(task.id));
            li.querySelector('.edit-btn').addEventListener('click', () => handleEdit(task.id));
            li.querySelector('.delete-btn').addEventListener('click', () => handleDelete(task.id));
        }

        return li;
    }

    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Render tasks
    function renderTasks() {
        const filteredTasks = getFilteredTasks();

        taskList.innerHTML = '';

        if (filteredTasks.length === 0) {
            emptyState.classList.remove('d-none');
            taskList.classList.add('d-none');
        } else {
            emptyState.classList.add('d-none');
            taskList.classList.remove('d-none');
            filteredTasks.forEach(task => {
                taskList.appendChild(createTaskElement(task));
            });
        }
    }

    // Event handlers
    function handleAdd(e) {
        e.preventDefault();
        const title = taskInput.value;
        if (addTask(title)) {
            taskInput.value = '';
            renderTasks();
        }
    }

    function handleToggle(id) {
        if (editingTaskId !== null) return;
        toggleTask(id);
        renderTasks();
    }

    function handleDelete(id) {
        if (editingTaskId !== null) return;
        deleteTask(id);
        renderTasks();
    }

    function handleEdit(id) {
        editingTaskId = id;
        renderTasks();
    }

    function handleSave(id, newTitle) {
        if (editTask(id, newTitle)) {
            editingTaskId = null;
            renderTasks();
        }
    }

    function handleCancel() {
        editingTaskId = null;
        renderTasks();
    }

    function handleFilter(e) {
        const filter = e.target.dataset.filter;
        if (filter && filter !== currentFilter) {
            currentFilter = filter;
            filterButtons.forEach(btn => {
                btn.classList.toggle('active', btn.dataset.filter === filter);
            });
            renderTasks();
        }
    }

    // Bind events
    function bindEvents() {
        taskForm.addEventListener('submit', handleAdd);
        filterButtons.forEach(btn => btn.addEventListener('click', handleFilter));
    }

    // Start the app
    init();
})();