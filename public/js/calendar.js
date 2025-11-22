// Use window.BASE_PATH directly (set in HTML)

const monthNames = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 
                    'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
const dayNames = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb'];

let currentDate = new Date();
let currentYear = currentDate.getFullYear();
let currentMonth = currentDate.getMonth() + 1;

window.loadCalendar = async function() {
    try {
        const container = document.getElementById('calendarContainer');
        if (!container) {
            console.error('Container calendarContainer not found');
            return;
        }
        
        // Check if calendar already exists - if not, show loading spinner
        const existingCalendar = container.querySelector('.calendar');
        if (!existingCalendar) {
            container.innerHTML = '<div class="text-center p-3"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Ładowanie...</span></div></div>';
        } else {
            // Calendar exists - just update it with opacity to show it's loading
            existingCalendar.style.opacity = '0.6';
            existingCalendar.style.pointerEvents = 'none';
        }
        
        const url = `${window.BASE_PATH}/api/stats/calendar?year=${currentYear}&month=${currentMonth}`;
        const res = await fetch(url, {
            credentials: 'include' // Include cookies to send userId
        });
        
        if (!res.ok) {
            if (res.status === 401) {
                throw new Error('Brak autoryzacji. Zaloguj się ponownie.');
            }
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const completions = await res.json();
        
        // Ensure completions is an object (API returns object with day numbers as keys)
        if (!completions || typeof completions !== 'object' || Array.isArray(completions)) {
            console.warn('Invalid calendar data format:', completions);
            renderCalendar({});
            return;
        }
        
        // Store completions globally for task details popup
        window.calendarCompletions = completions;
        
        renderCalendar(completions);
    } catch (error) {
        console.error('Error loading calendar:', error);
        const container = document.getElementById('calendarContainer');
        if (container) {
            container.innerHTML = `<div class="alert alert-warning" role="alert">
                <strong>Błąd ładowania kalendarza:</strong> ${error.message || 'Nieznany błąd'}<br>
                <small>Odśwież stronę lub sprawdź połączenie z serwerem.</small>
            </div>`;
        }
    }
}

function renderCalendar(completions) {
    const container = document.getElementById('calendarContainer');
    if (!container) {
        console.error('Container calendarContainer not found');
        return;
    }
    
    // Ensure completions is an object
    if (!completions || typeof completions !== 'object') {
        completions = {};
    }
    
    // Restore opacity and pointer events
    const existingCalendar = container.querySelector('.calendar');
    if (existingCalendar) {
        existingCalendar.style.opacity = '';
        existingCalendar.style.pointerEvents = '';
    }
    
    const firstDay = new Date(currentYear, currentMonth - 1, 1);
    const lastDay = new Date(currentYear, currentMonth, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === currentYear && today.getMonth() + 1 === currentMonth;
    const todayDate = today.getDate();
    
    let html = `
        <div class="calendar">
            <div class="calendar-header">
                <button class="calendar-nav-btn" onclick="previousMonth()" title="Poprzedni miesiąc">
                    <i class="bi bi-chevron-left"></i>
                </button>
                <h5>${monthNames[currentMonth - 1]} ${currentYear}</h5>
                <button class="calendar-nav-btn" onclick="nextMonth()" title="Następny miesiąc">
                    <i class="bi bi-chevron-right"></i>
                </button>
            </div>
            <div class="calendar-grid">
    `;
    
    // Day names
    dayNames.forEach(day => {
        html += `<div class="calendar-day-name">${day}</div>`;
    });
    
    // Empty cells for days before month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
        html += `<div class="calendar-day other-month"></div>`;
    }
    
    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const isToday = isCurrentMonth && day === todayDate;
        // Check if day has completions (completions object has day number as key)
        // Handle both old format (number) and new format (object with count and tasks)
        const dayData = completions[day] || completions[String(day)];
        let completionCount = 0;
        let tasks = [];
        
        if (dayData) {
            if (typeof dayData === 'number') {
                // Old format: just a number
                completionCount = dayData;
            } else if (typeof dayData === 'object') {
                // New format: object with count and tasks
                completionCount = dayData.count || 0;
                tasks = dayData.tasks || [];
            }
        }
        
        const hasCompletion = completionCount > 0;
        
        let classes = 'calendar-day';
        if (isToday) classes += ' today';
        if (hasCompletion) classes += ' completed';
        
        // Format date for display
        const dateStr = `${day}`;
        
        // Create tooltip with task details
        let tooltip = '';
        if (hasCompletion && tasks.length > 0) {
            tooltip = tasks.map(task => `• ${task}`).join('\\n');
        } else if (hasCompletion) {
            const taskWord = completionCount === 1 ? 'zadanie' : (completionCount < 5 ? 'zadania' : 'zadań');
            tooltip = `${completionCount} ${taskWord} ukończone`;
        }
        
        // Only make clickable if there are tasks to show
        const clickHandler = tasks.length > 0 ? `onclick="showDayTasks(${day}, ${currentYear}, ${currentMonth})"` : '';
        html += `<div class="${classes}" data-day="${day}" data-tasks='${JSON.stringify(tasks)}' ${clickHandler} title="${tooltip}">${dateStr}</div>`;
    }
    
    // Fill remaining cells
    const totalCells = startingDayOfWeek + daysInMonth;
    const remainingCells = 7 - (totalCells % 7);
    if (remainingCells < 7) {
        for (let i = 0; i < remainingCells; i++) {
            html += `<div class="calendar-day other-month"></div>`;
        }
    }
    
    html += `
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

window.previousMonth = function() {
    currentMonth--;
    if (currentMonth < 1) {
        currentMonth = 12;
        currentYear--;
    }
    window.loadCalendar();
};

window.nextMonth = function() {
    currentMonth++;
    if (currentMonth > 12) {
        currentMonth = 1;
        currentYear++;
    }
    window.loadCalendar();
};

// Show task details for a specific day
window.showDayTasks = function(day, year, month) {
    const dayData = window.calendarCompletions && (window.calendarCompletions[day] || window.calendarCompletions[String(day)]);
    if (!dayData) {
        return;
    }
    
    // Handle both old format (number) and new format (object)
    let tasks = [];
    if (typeof dayData === 'object' && dayData.tasks) {
        tasks = dayData.tasks;
    } else {
        // Old format or no tasks available
        return;
    }
    
    if (tasks.length === 0) {
        return;
    }
    const date = new Date(year, month - 1, day);
    const dateStr = date.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
    
    // Create or update popup
    let popup = document.getElementById('calendarTaskPopup');
    if (!popup) {
        popup = document.createElement('div');
        popup.id = 'calendarTaskPopup';
        popup.className = 'calendar-task-popup';
        document.body.appendChild(popup);
    }
    
    popup.innerHTML = `
        <div class="calendar-popup-header">
            <h6>Ukończone zadania ${dateStr}</h6>
            <button class="calendar-popup-close" onclick="closeDayTasks()">&times;</button>
        </div>
        <div class="calendar-popup-content">
            <ul class="calendar-task-list">
                ${tasks.map(task => `<li>${task}</li>`).join('')}
            </ul>
        </div>
    `;
    
    popup.style.display = 'block';
    
    // Close on outside click
    setTimeout(() => {
        document.addEventListener('click', function closeOnOutside(e) {
            if (!popup.contains(e.target) && !e.target.closest('.calendar-day')) {
                closeDayTasks();
                document.removeEventListener('click', closeOnOutside);
            }
        });
    }, 100);
};

window.closeDayTasks = function() {
    const popup = document.getElementById('calendarTaskPopup');
    if (popup) {
        popup.style.display = 'none';
    }
};

// Load calendar on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window.loadCalendar);
} else {
    window.loadCalendar();
}

