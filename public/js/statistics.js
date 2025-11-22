// Use window.BASE_PATH directly (set in HTML)

let weeklyChart = null;
let categoryChart = null;
let isLoadingStatistics = false;

// Load all statistics
async function loadStatistics() {
    // Prevent multiple simultaneous calls
    if (isLoadingStatistics) {
        return;
    }
    
    isLoadingStatistics = true;
    try {
        await Promise.all([
            loadWeeklyChart(),
            loadCategoryStats(),
            loadDifficultyStats()
        ]);
    } catch (error) {
        console.error('Error loading statistics:', error);
    } finally {
        isLoadingStatistics = false;
    }
}

// Load weekly chart
async function loadWeeklyChart() {
    // Check if the element exists before making the API call
    const container = document.getElementById('weeklyChart');
    if (!container) {
        // Element doesn't exist on this page, skip loading
        return;
    }
    
    try {
        // Wait for Chart.js to be loaded
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js is not loaded yet, waiting...');
            // Wait a bit and try again
            setTimeout(() => {
                if (typeof Chart !== 'undefined') {
                    loadWeeklyChart();
                } else {
                    console.error('Chart.js was not loaded after 1 second');
                    if (container && container.parentElement) {
                        container.parentElement.innerHTML = '<p class="text-danger text-center p-3">Błąd: Biblioteka wykresów nie została załadowana</p>';
                    }
                }
            }, 1000);
            return;
        }
        
        const url = `${window.BASE_PATH}/api/stats/weekly-chart`;
        console.log('Loading chart from:', url);
        
        const res = await fetch(url, {
            credentials: 'include'
        });
        
        if (!res.ok) {
            const errorText = await res.text();
            console.error('HTTP error:', res.status, errorText);
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const data = await res.json();
        console.log('Otrzymane dane wykresu:', data);
        
        if (!data || !Array.isArray(data)) {
            throw new Error('Invalid API data format');
        }
        
        renderWeeklyChart(data);
    } catch (error) {
        console.error('Error loading weekly chart:', error);
        const container = document.getElementById('weeklyChart');
        if (container && container.parentElement) {
            container.parentElement.innerHTML = `<p class="text-danger text-center p-3">Błąd ładowania wykresu: ${error.message || 'Nieznany błąd'}</p>`;
        }
    }
}

// Render weekly chart using Chart.js
function renderWeeklyChart(data) {
    const ctx = document.getElementById('weeklyChart');
    if (!ctx) {
        console.error('Canvas element #weeklyChart not found');
        return;
    }
    
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.error('Chart.js is not loaded!');
        const container = ctx.parentElement;
        if (container) {
            container.innerHTML = '<p class="text-danger text-center p-3">Błąd: Chart.js nie został załadowany</p>';
        }
        return;
    }
    
    // Validate data
    if (!data || !Array.isArray(data) || data.length === 0) {
        console.warn('No data to display in chart:', data);
        const container = ctx.parentElement;
        if (container) {
            container.innerHTML = '<p class="text-muted text-center p-3">Brak danych do wyświetlenia</p>';
        }
        return;
    }
    
    // Destroy existing chart if it exists
    if (weeklyChart) {
        weeklyChart.destroy();
        weeklyChart = null;
    }
    
    const labels = data.map(d => d.day);
    const counts = data.map(d => parseInt(d.count) || 0);
    
    // Create chart with minimal, aesthetic design
    weeklyChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Ukończone zadania',
                data: counts,
                backgroundColor: 'rgba(180, 59, 255, 0.4)',
                borderColor: 'rgba(180, 59, 255, 1)',
                borderWidth: 1.5,
                borderRadius: 6,
                borderSkipped: false,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false, // Allow full width/height control
            layout: {
                padding: {
                    top: 10,
                    bottom: 10,
                    left: 5,
                    right: 5
                }
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    enabled: true,
                    backgroundColor: 'rgba(180, 59, 255, 0.95)',
                    titleColor: '#FFFFFF',
                    bodyColor: '#FFFFFF',
                    padding: 10,
                    titleFont: {
                        size: 13,
                        weight: '600'
                    },
                    bodyFont: {
                        size: 12
                    },
                    cornerRadius: 6,
                    displayColors: false,
                    callbacks: {
                        title: function(context) {
                            return context[0].label;
                        },
                        label: function(context) {
                            const count = context.parsed.y;
                            if (count === 0) return 'Brak zadań';
                            const taskWord = count === 1 ? 'zadanie' : (count < 5 ? 'zadania' : 'zadań');
                            return `${count} ${taskWord}`;
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    max: Math.max(...counts, 1) + 1, // Add padding at top
                    ticks: {
                        stepSize: 1,
                        precision: 0,
                        font: {
                            size: 11,
                            family: "'Montserrat', sans-serif"
                        },
                        color: '#666',
                        padding: 8
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.04)',
                        drawBorder: false,
                        lineWidth: 1
                    }
                },
                x: {
                    ticks: {
                        font: {
                            size: 11,
                            weight: '600',
                            family: "'Montserrat', sans-serif"
                        },
                        color: '#333',
                        padding: 10
                    },
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
    
    console.log('Chart rendered successfully:', { labels, counts });
}

// Load category statistics
async function loadCategoryStats() {
    // Check if the element exists before making the API call
    const canvas = document.getElementById('categoryChart');
    if (!canvas) {
        // Element doesn't exist on this page, skip loading
        return;
    }
    
    try {
        const res = await fetch(`${window.BASE_PATH}/api/stats/by-category`, {
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const data = await res.json();
        renderCategoryStats(data);
    } catch (error) {
        console.error('Error loading category statistics:', error);
        if (canvas && canvas.parentElement) {
            canvas.parentElement.innerHTML = '<p class="text-muted text-center p-3">Błąd ładowania statystyk</p>';
        }
    }
}

// Render category statistics as radial chart
function renderCategoryStats(data) {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) {
        // Silently return if element doesn't exist (might be on a different page)
        return;
    }
    
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.error('Chart.js is not loaded!');
        const container = ctx.parentElement;
        if (container) {
            container.innerHTML = '<p class="text-danger text-center p-3">Błąd: Chart.js nie został załadowany</p>';
        }
        return;
    }
    
    // Validate data
    if (!data || !Array.isArray(data) || data.length === 0) {
        console.warn('No category data to display in chart:', data);
        const container = ctx.parentElement;
        if (container) {
            container.innerHTML = '<p class="text-muted text-center p-3">No completed tasks in categories</p>';
        }
        return;
    }
    
    // Destroy existing chart if it exists
    if (categoryChart) {
        categoryChart.destroy();
        categoryChart = null;
    }
    
    // Calculate total for percentage
    const total = data.reduce((sum, item) => sum + item.count, 0);
    
    // Category colors for the chart
    const categoryColors = [
        'rgba(255, 107, 107, 0.8)',   // Red
        'rgba(78, 205, 196, 0.8)',    // Teal
        'rgba(69, 183, 209, 0.8)',    // Blue
        'rgba(255, 160, 122, 0.8)',  // Light Salmon
        'rgba(152, 216, 200, 0.8)',  // Mint
        'rgba(247, 220, 111, 0.8)',  // Yellow
        'rgba(187, 143, 206, 0.8)',  // Purple
        'rgba(133, 193, 226, 0.8)',  // Sky Blue
        'rgba(248, 183, 57, 0.8)',   // Orange
        'rgba(130, 224, 170, 0.8)'   // Green
    ];
    
    const borderColors = [
        '#FF6B6B',   // Red
        '#4ECDC4',   // Teal
        '#45B7D1',   // Blue
        '#FFA07A',   // Light Salmon
        '#98D8C8',   // Mint
        '#F7DC6F',   // Yellow
        '#BB8FCE',   // Purple
        '#85C1E2',   // Sky Blue
        '#F8B739',   // Orange
        '#82E0AA'    // Green
    ];
    
    const labels = data.map(category => category.name);
    const counts = data.map(category => parseInt(category.count) || 0);
    const backgroundColors = categoryColors.slice(0, data.length);
    const borderColorsArray = borderColors.slice(0, data.length);
    
    // Create doughnut chart
    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                label: 'Tasks by Category',
                data: counts,
                backgroundColor: backgroundColors,
                borderColor: borderColorsArray,
                borderWidth: 2,
                hoverOffset: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            layout: {
                padding: {
                    top: 10,
                    bottom: 10,
                    left: 10,
                    right: 10
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    onClick: () => {}, // Disable legend clicks to prevent category exclusion
                    labels: {
                        padding: 12,
                        font: {
                            size: 11,
                            family: "'Montserrat', sans-serif",
                            weight: '500'
                        },
                        color: '#333',
                        usePointStyle: true,
                        pointStyle: 'circle'
                    }
                },
                tooltip: {
                    enabled: true,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#FFFFFF',
                    bodyColor: '#FFFFFF',
                    padding: 12,
                    titleFont: {
                        size: 13,
                        weight: '600',
                        family: "'Montserrat', sans-serif"
                    },
                    bodyFont: {
                        size: 12,
                        family: "'Montserrat', sans-serif"
                    },
                    cornerRadius: 8,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const percentage = total > 0 ? Math.round((value / total) * 100) : 0;
                            return `${label}: ${value} ${value === 1 ? 'task' : 'tasks'} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
    
    console.log('Category chart rendered successfully:', { labels, counts });
}

// Load difficulty statistics
async function loadDifficultyStats() {
    // Check if the element exists before making the API call
    const container = document.getElementById('difficultyStats');
    if (!container) {
        // Element doesn't exist on this page, skip loading
        return;
    }
    
    try {
        const res = await fetch(`${window.BASE_PATH}/api/stats/by-difficulty`, {
            credentials: 'include'
        });
        
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const data = await res.json();
        renderDifficultyStats(data);
    } catch (error) {
        console.error('Error loading difficulty statistics:', error);
        if (container) {
            container.innerHTML = '<p class="text-muted text-center p-3">Błąd ładowania statystyk</p>';
        }
    }
}

// Render difficulty statistics
function renderDifficultyStats(data) {
    const container = document.getElementById('difficultyStats');
    if (!container) return;
    
    if (!data || data.length === 0) {
        container.innerHTML = '<p class="text-muted text-center p-3">Brak ukończonych zadań</p>';
        return;
    }
    
    // Calculate total for percentage
    const total = data.reduce((sum, item) => sum + item.count, 0);
    
    // Difficulty colors - using purple palette
    const difficultyColors = {
        1: { bg: 'rgba(233, 200, 253, 0.3)', border: 'rgba(180, 59, 255, 0.8)', text: '#B43BFF' },
        2: { bg: 'rgba(213, 141, 255, 0.3)', border: 'rgba(213, 141, 255, 0.8)', text: '#D58DFF' },
        3: { bg: 'rgba(180, 59, 255, 0.3)', border: 'rgba(180, 59, 255, 1)', text: '#B43BFF' }
    };
    
    let html = '<div class="difficulty-stats">';
    data.forEach(diff => {
        const percentage = total > 0 ? Math.round((diff.count / total) * 100) : 0;
        const colors = difficultyColors[diff.difficulty] || { bg: 'rgba(180, 59, 255, 0.1)', border: 'rgba(180, 59, 255, 0.8)', text: '#B43BFF' };
        
        html += `
            <div class="stat-item-row">
                <div class="stat-item-info">
                    <span class="stat-item-name" style="color: ${colors.text}">${diff.name}</span>
                    <span class="stat-item-value">${diff.count} ${diff.count === 1 ? 'zadanie' : (diff.count < 5 ? 'zadania' : 'zadań')}</span>
                </div>
                <div class="stat-item-bar">
                    <div class="stat-item-bar-fill" style="width: ${percentage}%; background: ${colors.border}"></div>
                </div>
                <div class="stat-item-percentage">${percentage}%</div>
            </div>
        `;
    });
    html += '</div>';
    
    container.innerHTML = html;
}

// Refresh statistics (called after task completion)
window.refreshStatistics = function() {
    loadStatistics();
};

// Load statistics on page load - wait for Chart.js
function initStatistics() {
    // Check if Chart.js is loaded
    if (typeof Chart === 'undefined') {
        console.warn('Chart.js is not loaded yet, waiting...');
        setTimeout(initStatistics, 100);
        return;
    }
    
    // Chart.js is loaded, proceed with loading statistics
    loadStatistics();
}

// Load statistics on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStatistics);
} else {
    initStatistics();
}
