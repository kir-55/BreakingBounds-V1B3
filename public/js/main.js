function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

const RANDOM_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';

function animateTextReveal(element, finalText, duration = 1000) {
    if (!element || !finalText) return;
    
    const textLength = finalText.length;
    const startTime = Date.now();
    
    function getRandomChar() {
        return RANDOM_CHARS[Math.floor(Math.random() * RANDOM_CHARS.length)];
    }
    
    function animate() {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        const easeOutCubic = 1 - Math.pow(1 - progress, 3);
        const revealedLength = Math.floor(easeOutCubic * textLength);
        
        let displayText = '';
        for (let i = 0; i < textLength; i++) {
            if (i < revealedLength) {
                displayText += finalText[i];
            } else {
                displayText += getRandomChar();
            }
        }
        
        element.textContent = displayText;
        
        if (progress < 1) {
            const updateInterval = progress < 0.3 ? 30 : progress < 0.7 ? 50 : 80;
            setTimeout(animate, updateInterval);
        } else {
            element.textContent = finalText;
        }
    }
    
    animate();
}

function generateTaskHTML(task, taskId, isCompleted, animateTitle = false) {
    const friendBadge = task.given_by_friend_id && task.given_by_friend_name 
        ? `<div class="task-friend-badge">
            <i class="bi bi-person-heart"></i> Od ${escapeHtml(task.given_by_friend_name)}
           </div>`
        : '';
    
    const titleContent = animateTitle ? '' : escapeHtml(task.title);
    
    return `
        ${friendBadge}
        <div class="task-category">${task.category_name || 'Brak kategorii'}</div>
        <div class="task-title" id="taskTitle_${taskId}">${titleContent}</div>
        <div class="task-description">${task.description || ''}</div>
        <div class="form-check">
                <input class="form-check-input task-checkbox" type="checkbox" id="taskCheckbox" 
                       ${isCompleted ? 'checked disabled' : ''} 
                       ${isCompleted ? '' : 'onchange="toggleTask(' + taskId + ', this)"'}>
            <label class="form-check-label" for="taskCheckbox">
                ${isCompleted ? 'Zadanie ukończone!' : 'Oznacz jako ukończone'}
            </label>
        </div>
    `;
}

async function loadDashboard() {
    try {
        const profileRes = await fetch(`${window.BASE_PATH}/api/users/profile`);
        const profile = await profileRes.json();
        
        if (profile.error) {
            window.location.href = `${window.BASE_PATH}/login`;
            return;
        }
        
        document.getElementById('userLevel').textContent = profile.level || 1;
        document.getElementById('userStreak').textContent = profile.streak || 0;
        
        // Sync mobile menu stats
        const mobileLevel = document.getElementById('mobileUserLevel');
        const mobileStreak = document.getElementById('mobileUserStreak');
        if (mobileLevel) mobileLevel.textContent = profile.level || 1;
        if (mobileStreak) mobileStreak.textContent = profile.streak || 0;
        
        const experience = Number(profile.experience) || 0;
        updateLevelProgress(experience);
        
        try {
            const difficultyRes = await fetch(`${window.BASE_PATH}/api/users/difficulty`);
            if (difficultyRes.ok) {
                const difficultyData = await difficultyRes.json();
                const difficultyNames = { 1: 'Łatwy', 2: 'Średni', 3: 'Trudny' };
                const difficultyText = difficultyNames[difficultyData.level] || 'Łatwy';
                const difficultyElement = document.getElementById('difficultyLevel');
                if (difficultyElement) {
                    difficultyElement.textContent = difficultyText;
                }
                const mobileDifficulty = document.getElementById('mobileDifficultyLevel');
                if (mobileDifficulty) {
                    mobileDifficulty.textContent = difficultyText;
                }
            }
        } catch (error) {
            console.error('Error loading difficulty level:', error);
            const difficultyElement = document.getElementById('difficultyLevel');
            if (difficultyElement) {
                difficultyElement.textContent = 'Łatwy';
            }
            const mobileDifficulty = document.getElementById('mobileDifficultyLevel');
            if (mobileDifficulty) {
                mobileDifficulty.textContent = 'Łatwy';
            }
        }
        
        await loadDailyTask();
        
        await loadFriendTasks();
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

async function loadDailyTask() {
    try {
        const res = await fetch(`${window.BASE_PATH}/api/tasks/daily`);
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const task = await res.json();
        const taskContainer = document.getElementById('dailyTask');
        
        if (!taskContainer) {
            console.error('Container dailyTask not found');
            return;
        }
        
        if (task && task.given_by_friend_id) {
            taskContainer.innerHTML = `
                <p class="text-muted">Brak zadania na dziś. Kliknij przycisk "+", aby utworzyć nowe zadanie.</p>
            `;
            updateButtonStates({ canCreate: true });
            return;
        }
        
        if (!task || !task.title) {
            if (task && task.canCreate) {
                taskContainer.innerHTML = `
                    <p class="text-muted">Brak zadania na dziś. Kliknij przycisk "+", aby utworzyć nowe zadanie.</p>
                `;
            } else {
                taskContainer.innerHTML = `
                    <p class="text-muted">Brak zadania na dziś. Sprawdź ustawienia kategorii.</p>
                `;
            }
            updateButtonStates(task);
            return;
        }
        
        const isCompleted = task.is_completed === 1 || task.difficulty_at_completion !== null;
        const taskId = task.task_id || task.id;
        
        if (!taskId) {
            taskContainer.innerHTML = `
                <p class="text-muted">Błąd: brak ID zadania.</p>
            `;
            updateButtonStates(task);
            return;
        }
        
        const taskWithoutFriendBadge = { ...task };
        taskWithoutFriendBadge.given_by_friend_id = null;
        taskWithoutFriendBadge.given_by_friend_name = null;
        
        const shouldAnimate = !isCompleted;
        taskContainer.innerHTML = generateTaskHTML(taskWithoutFriendBadge, taskId, isCompleted, shouldAnimate);
        
        if (shouldAnimate && taskWithoutFriendBadge.title) {
            const titleElement = document.getElementById(`taskTitle_${taskId}`);
            if (titleElement) {
                animateTextReveal(titleElement, taskWithoutFriendBadge.title, 1000);
            }
        }
        
        updateButtonStates(task);
        
        if (isCompleted) {
            taskContainer.classList.add('completed');
        } else {
            taskContainer.classList.remove('completed');
        }
    } catch (error) {
        console.error('Error loading task:', error);
        const taskContainer = document.getElementById('dailyTask');
        if (taskContainer) {
            taskContainer.innerHTML = `
                <p class="text-danger">Błąd ładowania zadania. Odśwież stronę.</p>
            `;
        }
    }
}

function updateButtonStates(task) {
    const createBtn = document.getElementById('createBtn');
    const rerollBtn = document.getElementById('rerollBtn');
    
    if (createBtn) {
        // canCreate is true when there's no active task (even if there are completed tasks)
        const canCreate = task && (task.canCreate === true || (task.hasActiveTask === false));
        createBtn.disabled = !canCreate;
    }
    
    if (rerollBtn) {
        const canReroll = task && task.canReroll === true;
        rerollBtn.disabled = !canReroll;
    }
}

window.toggleTask = async function(taskId, checkboxElement) {
    let checkbox = checkboxElement;
    if (!checkbox) {
        checkbox = document.getElementById('taskCheckbox');
        if (!checkbox) {
            checkbox = document.getElementById(`friendTaskCheckbox_${taskId}`);
        }
    }
    
    if (!checkbox) {
        console.error('Checkbox not found for task:', taskId);
        return;
    }
    
    const isChecked = checkbox.checked;
    
    if (isChecked) {
        try {
            const res = await fetch(`${window.BASE_PATH}/api/tasks/complete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ taskId })
            });
            
            if (!res.ok) {
                throw new Error(`HTTP error! status: ${res.status}`);
            }
            
            const result = await res.json();
            
            if (result.success) {
                checkbox.disabled = true;
                
                const isFriendTask = checkbox.id && checkbox.id.startsWith('friendTaskCheckbox_');
                
                if (isFriendTask) {
                    const friendTaskCard = checkbox.closest('.friend-task-card');
                    if (friendTaskCard) {
                        friendTaskCard.classList.add('completed');
                    }
                } else {
                    const taskContainer = document.getElementById('dailyTask');
                    if (taskContainer) {
                        taskContainer.classList.add('completed');
                    }
                }
                await Promise.all([
                    loadDailyTask(),
                    loadFriendTasks()
                ]);
                
                const levelElement = document.getElementById('userLevel');
                const streakElement = document.getElementById('userStreak');
                if (levelElement) levelElement.textContent = result.level || 1;
                if (streakElement) streakElement.textContent = result.streak || 0;
                
                const mobileLevel = document.getElementById('mobileUserLevel');
                const mobileStreak = document.getElementById('mobileUserStreak');
                if (mobileLevel) mobileLevel.textContent = result.level || 1;
                if (mobileStreak) mobileStreak.textContent = result.streak || 0;
                
                if (result.experience !== undefined && result.experience !== null) {
                    updateLevelProgress(Number(result.experience) || 0);
                } else {
                    try {
                        const profileRes = await fetch(`${window.BASE_PATH}/api/users/profile`);
                        if (profileRes.ok) {
                            const profile = await profileRes.json();
                            const experience = Number(profile.experience) || 0;
                            updateLevelProgress(experience);
                        }
                    } catch (err) {
                        console.error('Error loading profile for experience:', err);
                    }
                }
                
                if (typeof loadCalendar === 'function') {
                    loadCalendar();
                }
                
                if (typeof refreshStatistics === 'function') {
                    refreshStatistics();
                }
                
                if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.success('Gratulacje! Zadanie ukończone! 🎉');
                } else {
                    alert('Gratulacje! Zadanie ukończone! 🎉');
                }
            } else {
                throw new Error(result.error || 'Nieznany błąd');
            }
        } catch (error) {
            console.error('Error completing task:', error);
            checkbox.checked = false;
            if (typeof NotificationManager !== 'undefined') {
                NotificationManager.error('Błąd zapisywania. Spróbuj ponownie.');
            } else {
                alert('Błąd zapisywania. Spróbuj ponownie.');
            }
        }
    }
};

window.createNewTask = async function() {
    const btn = document.getElementById('createBtn');
    if (btn && btn.disabled) {
        return;
    }
    
    if (btn) {
        btn.disabled = true;
        const icon = btn.querySelector('i');
        if (icon) {
            icon.classList.add('spinning');
        }
    }
    
    try {
        const url = `${window.BASE_PATH}/api/tasks/create`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json'
            },
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({ error: `HTTP error! status: ${res.status}` }));
            throw new Error(errorData.error || `HTTP error! status: ${res.status}`);
        }
        
        const task = await res.json();
        const taskContainer = document.getElementById('dailyTask');
        
        if (!taskContainer) {
            throw new Error('Container dailyTask not found');
        }
        
        if (task.error || !task || !task.title) {
            const errorMsg = task.error || 'Brak zadania na dziś. Sprawdź ustawienia kategorii.';
            taskContainer.innerHTML = `
                <p class="text-danger">${errorMsg}</p>
            `;
            if (typeof NotificationManager !== 'undefined') {
                NotificationManager.warning(errorMsg);
            }
            updateButtonStates(task);
            return;
        }
        
        if (task.given_by_friend_id) {
            const errorMsg = 'Nie można utworzyć zadania od znajomego w tej sekcji.';
            taskContainer.innerHTML = `
                <p class="text-danger">${errorMsg}</p>
            `;
            if (typeof NotificationManager !== 'undefined') {
                NotificationManager.error(errorMsg);
            }
            updateButtonStates(task);
            return;
        }
        
        const isCompleted = task.is_completed === 1 || task.difficulty_at_completion !== null;
        const taskId = task.task_id || task.id;
        
        if (!taskId) {
            taskContainer.innerHTML = `
                <p class="text-danger">Błąd: brak ID zadania.</p>
            `;
            updateButtonStates(task);
            return;
        }
        
        const taskWithoutFriendBadge = { ...task };
        taskWithoutFriendBadge.given_by_friend_id = null;
        taskWithoutFriendBadge.given_by_friend_name = null;
        
        const shouldAnimate = !isCompleted;
        taskContainer.innerHTML = generateTaskHTML(taskWithoutFriendBadge, taskId, isCompleted, shouldAnimate);
        
        if (shouldAnimate && taskWithoutFriendBadge.title) {
            const titleElement = document.getElementById(`taskTitle_${taskId}`);
            if (titleElement) {
                animateTextReveal(titleElement, taskWithoutFriendBadge.title, 5000);
            }
        }
        
        updateButtonStates(task);
        
        if (isCompleted) {
            taskContainer.classList.add('completed');
        } else {
            taskContainer.classList.remove('completed');
        }
        
        if (typeof loadCalendar === 'function') {
            loadCalendar();
        }
        
        if (typeof refreshStatistics === 'function') {
            refreshStatistics();
        }
        
        if (typeof NotificationManager !== 'undefined') {
            NotificationManager.success('Nowe zadanie zostało utworzone!');
        }
    } catch (error) {
        console.error('Error creating task:', error);
        const taskContainer = document.getElementById('dailyTask');
        if (taskContainer) {
            const errorMsg = error.message || 'Nie udało się utworzyć nowego zadania';
            taskContainer.innerHTML = `
                <p class="text-danger">Błąd: ${errorMsg}</p>
            `;
        }
        
        if (typeof NotificationManager !== 'undefined') {
            NotificationManager.error(error.message || 'Nie udało się utworzyć nowego zadania. Spróbuj ponownie.');
        } else {
            alert('Błąd tworzenia nowego zadania: ' + (error.message || 'Spróbuj ponownie'));
        }
    } finally {
        if (btn) {
            const icon = btn.querySelector('i');
            if (icon) {
                icon.classList.remove('spinning');
            }
            loadDailyTask();
        }
    }
};

window.rerollTask = async function() {
    const btn = document.getElementById('rerollBtn');
    if (btn && btn.disabled) {
        return;
    }
    
    if (btn) {
        btn.disabled = true;
        const icon = btn.querySelector('i');
        if (icon) {
            icon.classList.add('spinning');
        }
    }
    
    try {
        const url = `${window.BASE_PATH}/api/tasks/reroll`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json'
            },
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({ error: `HTTP error! status: ${res.status}` }));
            throw new Error(errorData.error || `HTTP error! status: ${res.status}`);
        }
        
        const task = await res.json();
        const taskContainer = document.getElementById('dailyTask');
        
        if (!taskContainer) {
            throw new Error('Container dailyTask not found');
        }
        
        if (task.error || !task || !task.title) {
            const errorMsg = task.error || 'Brak zadania na dziś. Sprawdź ustawienia kategorii.';
            taskContainer.innerHTML = `
                <p class="text-danger">${errorMsg}</p>
            `;
            if (typeof NotificationManager !== 'undefined') {
                NotificationManager.warning(errorMsg);
            }
            updateButtonStates(task);
            return;
        }
        
        if (task.given_by_friend_id) {
            const errorMsg = 'Nie można losować zadania od znajomego w tej sekcji.';
            taskContainer.innerHTML = `
                <p class="text-danger">${errorMsg}</p>
            `;
            if (typeof NotificationManager !== 'undefined') {
                NotificationManager.error(errorMsg);
            }
            updateButtonStates(task);
            return;
        }
        
        const isCompleted = task.is_completed === 1 || task.difficulty_at_completion !== null;
        const taskId = task.task_id || task.id;
        
        if (!taskId) {
            taskContainer.innerHTML = `
                <p class="text-danger">Błąd: brak ID zadania.</p>
            `;
            updateButtonStates(task);
            return;
        }
        
        const taskWithoutFriendBadge = { ...task };
        taskWithoutFriendBadge.given_by_friend_id = null;
        taskWithoutFriendBadge.given_by_friend_name = null;
        
        const shouldAnimate = !isCompleted;
        taskContainer.innerHTML = generateTaskHTML(taskWithoutFriendBadge, taskId, isCompleted, shouldAnimate);
        
        if (shouldAnimate && taskWithoutFriendBadge.title) {
            const titleElement = document.getElementById(`taskTitle_${taskId}`);
            if (titleElement) {
                animateTextReveal(titleElement, taskWithoutFriendBadge.title, 5000);
            }
        }
        
        updateButtonStates(task);
        
        if (isCompleted) {
            taskContainer.classList.add('completed');
        } else {
            taskContainer.classList.remove('completed');
        }
        
        if (typeof loadCalendar === 'function') {
            loadCalendar();
        }
        
        if (typeof refreshStatistics === 'function') {
            refreshStatistics();
        }
        
        if (typeof NotificationManager !== 'undefined') {
            NotificationManager.success('Zadanie zostało wylosowane ponownie!');
        }
    } catch (error) {
        console.error('Error rerolling task:', error);
        const taskContainer = document.getElementById('dailyTask');
        if (taskContainer) {
            const errorMsg = error.message || 'Nie udało się wylosować zadania ponownie';
            taskContainer.innerHTML = `
                <p class="text-danger">Błąd: ${errorMsg}</p>
            `;
        }
        
        if (typeof NotificationManager !== 'undefined') {
            NotificationManager.error(error.message || 'Nie udało się wylosować zadania ponownie. Spróbuj ponownie.');
        } else {
            alert('Błąd losowania zadania: ' + (error.message || 'Spróbuj ponownie'));
        }
    } finally {
        if (btn) {
            const icon = btn.querySelector('i');
            if (icon) {
                icon.classList.remove('spinning');
            }
            loadDailyTask();
        }
    }
};

function updateLevelProgress(experience) {
    const progressBar = document.getElementById('levelProgressBar');
    if (!progressBar) return;
    
    const exp = Number(experience) || 0;
    const expInCurrentLevel = exp % 50;
    const progressPercent = Math.max(0, Math.min(100, (expInCurrentLevel / 50) * 100));
    
    progressBar.style.width = `${progressPercent}%`;
    progressBar.setAttribute('aria-valuenow', progressPercent);
    progressBar.setAttribute('aria-valuemin', 0);
    progressBar.setAttribute('aria-valuemax', 100);
}

async function loadFriendTasks() {
    try {
        const res = await fetch(`${window.BASE_PATH}/api/tasks/friends`);
        if (!res.ok) {
            const friendTasksSection = document.getElementById('friendTasksSection');
            if (friendTasksSection) {
                friendTasksSection.style.display = 'none';
            }
            return;
        }
        
        const data = await res.json();
        const tasks = data.tasks || [];
        
        const friendTasksContainer = document.getElementById('friendTasks');
        const friendTasksSection = document.getElementById('friendTasksSection');
        
        if (!friendTasksContainer || !friendTasksSection) return;
        
        if (tasks.length === 0) {
            friendTasksSection.style.display = 'none';
            return;
        }
        
        friendTasksSection.style.display = 'block';
        friendTasksContainer.innerHTML = tasks.map(task => {
            const isCompleted = task.is_completed === 1 || task.difficulty_at_completion !== null;
            const taskId = task.task_id || task.id;
            const friendName = task.given_by_friend_name || 'Znajomy';
            
            return `
                <div class="task-card friend-task-card ${isCompleted ? 'completed' : ''} mb-3">
                    <div class="task-friend-badge">
                        <i class="bi bi-person-heart"></i> Od ${escapeHtml(friendName)}
                    </div>
                    <div class="task-category">${escapeHtml(task.category_name || 'Brak kategorii')}</div>
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-description">${escapeHtml(task.description || '')}</div>
                    <div class="form-check">
                        <input class="form-check-input task-checkbox" type="checkbox" 
                               id="friendTaskCheckbox_${taskId}" 
                               ${isCompleted ? 'checked disabled' : ''} 
                               ${isCompleted ? '' : `onchange="toggleTask(${taskId}, this)"`}>
                        <label class="form-check-label" for="friendTaskCheckbox_${taskId}">
                            ${isCompleted ? 'Zadanie ukończone!' : 'Oznacz jako ukończone'}
                        </label>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading friend tasks:', error);
        const friendTasksSection = document.getElementById('friendTasksSection');
        if (friendTasksSection) {
            friendTasksSection.style.display = 'none';
        }
    }
}

function initMobileMenu() {
    const hamburgerBtn = document.getElementById('hamburgerMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuClose = document.getElementById('mobileMenuClose');
    const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');
    
    if (!hamburgerBtn || !mobileMenu) return;
    
    function openMenu() {
        mobileMenu.classList.add('active');
        hamburgerBtn.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    
    function closeMenu() {
        mobileMenu.classList.remove('active');
        hamburgerBtn.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    hamburgerBtn.addEventListener('click', openMenu);
    if (mobileMenuClose) {
        mobileMenuClose.addEventListener('click', closeMenu);
    }
    if (mobileMenuOverlay) {
        mobileMenuOverlay.addEventListener('click', closeMenu);
    }
    
    const menuLinks = mobileMenu.querySelectorAll('.mobile-menu-link');
    menuLinks.forEach(link => {
        link.addEventListener('click', () => {
            setTimeout(closeMenu, 100);
        });
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        loadDashboard();
        initMobileMenu();
    });
} else {
    loadDashboard();
    initMobileMenu();
}

