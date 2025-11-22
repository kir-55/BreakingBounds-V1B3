// Load invite code and friends list
async function loadFriendshipData() {
    try {
        await loadInviteCode();
        await loadFriends();
        await checkInviteCode();
    } catch (error) {
        console.error('Error loading friendship data:', error);
    }
}

// Load and display invite code
async function loadInviteCode() {
    try {
        const res = await fetch(`${window.BASE_PATH}/api/friendships/invite`);
        if (!res.ok) {
            throw new Error('Failed to load invite code');
        }
        
        const data = await res.json();
        const inviteCode = data.inviteCode;
        
        // Create full invite link
        const inviteLink = `${window.location.origin}${window.BASE_PATH}/friendship?invite=${inviteCode}`;
        
        const inviteInput = document.getElementById('inviteLinkInput');
        if (inviteInput) {
            inviteInput.value = inviteLink;
        }
        
        // Generate QR code
        generateQRCode(inviteLink);
    } catch (error) {
        console.error('Error loading invite code:', error);
        if (typeof NotificationManager !== 'undefined') {
            NotificationManager.error('Failed to load invite code');
        }
    }
}

// Generate QR code for invite link using API
function generateQRCode(link) {
    const qrContainer = document.getElementById('qrCodeContainer');
    if (!qrContainer) {
        return;
    }
    
    // Clear previous QR code
    qrContainer.innerHTML = '';
    
    // Show loading state
    qrContainer.innerHTML = '<div class="spinner-border spinner-border-sm text-primary" role="status"><span class="visually-hidden">Ładowanie...</span></div>';
    
    // Use QR Server API to generate QR code
    const img = document.createElement('img');
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=2&data=${encodeURIComponent(link)}`;
    img.alt = 'Kod QR zaproszenia';
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
    img.style.borderRadius = '8px';
    img.style.display = 'block';
    
    img.onload = function() {
        qrContainer.innerHTML = '';
        qrContainer.appendChild(img);
    };
    
    img.onerror = function() {
        // Fallback: try alternative API
        const img2 = document.createElement('img');
        img2.src = `https://chart.googleapis.com/chart?chs=200x200&cht=qr&chl=${encodeURIComponent(link)}`;
        img2.alt = 'Kod QR zaproszenia';
        img2.style.maxWidth = '100%';
        img2.style.height = 'auto';
        img2.style.borderRadius = '8px';
        img2.style.display = 'block';
        
        img2.onerror = function() {
            qrContainer.innerHTML = '<p class="text-danger small">Błąd generowania kodu QR. Odśwież stronę.</p>';
        };
        
        qrContainer.innerHTML = '';
        qrContainer.appendChild(img2);
    };
    
    // Start loading image
    qrContainer.innerHTML = '';
    qrContainer.appendChild(img);
}

/**
 * Copy text to clipboard - works on all devices including mobile
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} - True if successful, false otherwise
 */
async function copyToClipboard(text) {
    // Method 1: Try modern Clipboard API (works on HTTPS and some mobile browsers)
    if (navigator.clipboard && window.isSecureContext) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (error) {
            console.log('Clipboard API failed, trying fallback:', error);
        }
    }
    
    // Method 2: Fallback for mobile devices and older browsers
    try {
        // Create a temporary textarea element
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-999999px';
        textarea.style.top = '-999999px';
        textarea.style.opacity = '0';
        textarea.setAttribute('readonly', '');
        document.body.appendChild(textarea);
        
        // Select and copy
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, text.length);
        
        // For iOS Safari
        if (navigator.userAgent.match(/ipad|iphone/i)) {
            const range = document.createRange();
            range.selectNodeContents(textarea);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            textarea.setSelectionRange(0, text.length);
        }
        
        const successful = document.execCommand('copy');
        document.body.removeChild(textarea);
        
        return successful;
    } catch (error) {
        console.error('Fallback copy failed:', error);
        return false;
    }
}

// Copy invite link to clipboard
document.addEventListener('DOMContentLoaded', () => {
    const copyBtn = document.getElementById('copyInviteBtn');
    if (copyBtn) {
        copyBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            const inviteInput = document.getElementById('inviteLinkInput');
            if (!inviteInput || !inviteInput.value) {
                if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.error('Brak linku do skopiowania');
                }
                return;
            }
            
            const textToCopy = inviteInput.value;
            const success = await copyToClipboard(textToCopy);
            
            if (success) {
                if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.success('Link zaproszeniowy skopiowany do schowka!');
                } else {
                    alert('Link zaproszeniowy skopiowany do schowka!');
                }
                
                // Update button text temporarily
                const originalHTML = copyBtn.innerHTML;
                copyBtn.innerHTML = '<i class="bi bi-check"></i> Skopiowano!';
                setTimeout(() => {
                    copyBtn.innerHTML = originalHTML;
                }, 2000);
            } else {
                // Last resort: select text and show instructions
                inviteInput.focus();
                inviteInput.select();
                inviteInput.setSelectionRange(0, 99999);
                
                if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.info('Tekst zaznaczony. Skopiuj go ręcznie (Ctrl+C lub długie naciśnięcie).');
                } else {
                    alert('Tekst został zaznaczony. Skopiuj go ręcznie (Ctrl+C lub długie naciśnięcie).');
                }
            }
        });
    }
});

// Load friends list
async function loadFriends() {
    try {
        const res = await fetch(`${window.BASE_PATH}/api/friendships/friends`);
        if (!res.ok) {
            throw new Error('Failed to load friends');
        }
        
        const data = await res.json();
        const friends = data.friends || [];
        
        const friendsList = document.getElementById('friendsList');
        if (!friendsList) return;
        
        if (friends.length === 0) {
            friendsList.innerHTML = '<p class="text-muted text-center p-3">Brak znajomych. Udostępnij swój link zaproszeniowy, aby dodać znajomych!</p>';
            return;
        }
        
        friendsList.innerHTML = friends.map(friend => `
            <div class="friend-item card mb-2">
                <div class="card-body d-flex justify-content-between align-items-center">
                    <div>
                        <h5 class="card-title mb-0">${escapeHtml(friend.friend_name)}</h5>
                        <small class="text-muted">Znajomi od ${new Date(friend.created_at).toLocaleDateString('pl-PL')}</small>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="openCreateTaskModal(${friend.friend_id}, '${escapeHtml(friend.friend_name)}')">
                        <i class="bi bi-plus-circle"></i> Dodaj zadanie
                    </button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading friends:', error);
        const friendsList = document.getElementById('friendsList');
        if (friendsList) {
            friendsList.innerHTML = '<p class="text-danger text-center p-3">Błąd ładowania znajomych. Odśwież stronę.</p>';
        }
    }
}

// Check if there's an invite code in URL and accept it
async function checkInviteCode() {
    const urlParams = new URLSearchParams(window.location.search);
    const inviteCode = urlParams.get('invite');
    
    if (inviteCode) {
        try {
            const res = await fetch(`${window.BASE_PATH}/api/friendships/accept`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ inviteCode })
            });
            
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.error || 'Failed to accept invite');
            }
            
            const data = await res.json();
            
            if (data.success) {
                if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.success('Zaproszenie do znajomych zaakceptowane! Jesteście teraz znajomymi!');
                } else {
                    alert('Zaproszenie do znajomych zaakceptowane! Jesteście teraz znajomymi!');
                }
                
                // Remove invite code from URL
                window.history.replaceState({}, document.title, window.location.pathname);
                
                // Reload friends list
                await loadFriends();
            }
        } catch (error) {
            console.error('Error accepting invite:', error);
            if (typeof NotificationManager !== 'undefined') {
                NotificationManager.error(error.message || 'Failed to accept invite');
            } else {
                alert('Błąd: ' + (error.message || 'Nie udało się zaakceptować zaproszenia'));
            }
        }
    }
}

// Open modal to create task for friend
window.openCreateTaskModal = async function(friendId, friendName) {
    const modalElement = document.getElementById('createTaskModal');
    if (!modalElement) {
        console.error('Modal element not found');
        return;
    }
    
    const modal = new bootstrap.Modal(modalElement);
    document.getElementById('friendIdInput').value = friendId;
    document.getElementById('friendNameModal').textContent = friendName;
    
    // Load categories
    await loadCategoriesForTask();
    
    modal.show();
}

// Load categories for task creation
async function loadCategoriesForTask() {
    try {
        const res = await fetch(`${window.BASE_PATH}/api/users/categories`);
        if (!res.ok) {
            throw new Error('Failed to load categories');
        }
        
        const categories = await res.json();
        const categorySelect = document.getElementById('categorySelect');
        
        if (categorySelect) {
            categorySelect.innerHTML = '<option value="">Wybierz kategorię...</option>' +
                categories.map(cat => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`).join('');
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

// Handle create task form submission
document.addEventListener('DOMContentLoaded', () => {
    const createTaskForm = document.getElementById('createTaskForm');
    if (createTaskForm) {
        createTaskForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(createTaskForm);
            const friendId = formData.get('friendId');
            const categoryId = formData.get('categoryId');
            const taskTitle = formData.get('taskTitle');
            const taskDescription = formData.get('taskDescription');
            
            if (!friendId || !categoryId || !taskTitle) {
                if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.error('Wypełnij wszystkie wymagane pola');
                } else {
                    alert('Wypełnij wszystkie wymagane pola');
                }
                return;
            }
            
            try {
                const res = await fetch(`${window.BASE_PATH}/api/friendships/create-task`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        friendId,
                        categoryId: parseInt(categoryId),
                        taskTitle,
                        taskDescription: taskDescription || ''
                    })
                });
                
                if (!res.ok) {
                    const errorData = await res.json();
                    throw new Error(errorData.error || 'Failed to create task');
                }
                
                const data = await res.json();
                
                if (data.success) {
                    if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.success('Zadanie utworzone dla znajomego!');
                } else {
                    alert('Zadanie utworzone dla znajomego!');
                }
                    
                    // Close modal
                    const modal = bootstrap.Modal.getInstance(document.getElementById('createTaskModal'));
                    if (modal) {
                        modal.hide();
                    }
                    
                    // Reset form
                    createTaskForm.reset();
                }
            } catch (error) {
                console.error('Error creating task:', error);
                if (typeof NotificationManager !== 'undefined') {
                    NotificationManager.error(error.message || 'Failed to create task');
                } else {
                    alert('Błąd: ' + (error.message || 'Nie udało się utworzyć zadania'));
                }
            }
        });
    }
});

// Utility function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Load data on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadFriendshipData);
} else {
    loadFriendshipData();
}

