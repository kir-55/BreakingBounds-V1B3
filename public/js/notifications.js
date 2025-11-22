// Notification system
const NotificationManager = {
    container: null,
    
    init() {
        this.container = document.getElementById('notificationContainer');
        if (!this.container) {
            this.container = document.createElement('div');
            this.container.id = 'notificationContainer';
            this.container.className = 'notification-container';
            document.body.appendChild(this.container);
        }
    },
    
    show(message, type = 'info', title = null, duration = 5000) {
        if (!this.container) {
            this.init();
        }
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        
        const icons = {
            success: '✓',
            error: '✕',
            warning: '⚠',
            info: 'ℹ'
        };
        
        const titles = {
            success: 'Sukces',
            error: 'Błąd',
            warning: 'Ostrzeżenie',
            info: 'Informacja'
        };
        
        notification.innerHTML = `
            <div class="notification-icon">${icons[type] || icons.info}</div>
            <div class="notification-content">
                ${title ? `<div class="notification-title">${title}</div>` : ''}
                <div class="notification-message">${message}</div>
            </div>
            <button class="notification-close" onclick="this.parentElement.remove()">×</button>
        `;
        
        this.container.appendChild(notification);
        
        // Auto remove after duration
        if (duration > 0) {
            setTimeout(() => {
                notification.classList.add('hiding');
                setTimeout(() => {
                    if (notification.parentElement) {
                        notification.remove();
                    }
                }, 300);
            }, duration);
        }
        
        return notification;
    },
    
    success(message, title = 'Sukces', duration = 5000) {
        return this.show(message, 'success', title, duration);
    },
    
    error(message, title = 'Błąd', duration = 7000) {
        return this.show(message, 'error', title, duration);
    },
    
    warning(message, title = 'Ostrzeżenie', duration = 6000) {
        return this.show(message, 'warning', title, duration);
    },
    
    info(message, title = 'Informacja', duration = 5000) {
        return this.show(message, 'info', title, duration);
    }
};

// Initialize on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => NotificationManager.init());
} else {
    NotificationManager.init();
}
