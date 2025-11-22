// Use window.BASE_PATH directly (set in HTML)

async function loadSettings() {
    try {
        // Load user profile
        const profileRes = await fetch(`${window.BASE_PATH}/api/users/profile`);
        const profile = await profileRes.json();
        
        if (profile.error) {
            window.location.href = `${window.BASE_PATH}/login`;
            return;
        }
        
        // Fill form
        document.getElementById('nameInput').value = profile.name || '';
        document.getElementById('ageInput').value = profile.age || '';
        document.getElementById('genderSelect').value = profile.gender || '';
        
        // Set difficulty preference
        const difficultySelect = document.getElementById('difficultySelect');
        if (profile.difficulty_preference === null) {
            difficultySelect.value = 'auto';
        } else {
            difficultySelect.value = profile.difficulty_preference.toString();
        }
        
        // Load categories
        try {
            const categoriesRes = await fetch(`${window.BASE_PATH}/api/users/categories`);
            
            if (!categoriesRes.ok) {
                throw new Error(`HTTP error! status: ${categoriesRes.status}`);
            }
            
            const allCategories = await categoriesRes.json();
            
            if (!allCategories || !Array.isArray(allCategories)) {
                throw new Error('Invalid categories data format');
            }
            
            if (allCategories.length === 0) {
                const container = document.getElementById('categoriesContainer');
                if (container) {
                    container.innerHTML = '<p class="text-danger">Nie znaleziono kategorii. Skontaktuj się z administratorem.</p>';
                }
                return;
            }
            
            const userCategoryIds = profile.categories ? profile.categories.map(c => c.id) : [];
            
            const container = document.getElementById('categoriesContainer');
            if (!container) {
                console.error('categoriesContainer not found');
                return;
            }
            
            container.innerHTML = '';
            allCategories.forEach(cat => {
                const div = document.createElement('div');
                div.className = 'category-checkbox';
                const isChecked = userCategoryIds.includes(cat.id);
                div.innerHTML = `
                    <input type="checkbox" name="categoryIds" value="${cat.id}" id="cat${cat.id}" ${isChecked ? 'checked' : ''}>
                    <label for="cat${cat.id}"><strong>${cat.name}</strong><br><small>${cat.description || ''}</small></label>
                `;
                container.appendChild(div);
            });
            
            console.log(`Loaded ${allCategories.length} categories`);
        } catch (error) {
            console.error('Error loading categories:', error);
            const container = document.getElementById('categoriesContainer');
            if (container) {
                container.innerHTML = `<p class="text-danger">Błąd ładowania kategorii: ${error.message}. Odśwież stronę.</p>`;
            }
        }
        
        // Setup form submit
        document.getElementById('settingsForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const data = {
                name: formData.get('name'),
                age: formData.get('age') ? parseInt(formData.get('age')) : null,
                gender: formData.get('gender') || null,
                categoryIds: Array.from(document.querySelectorAll('input[name="categoryIds"]:checked')).map(cb => parseInt(cb.value)),
                difficultyPreference: formData.get('difficultyPreference')
            };
            
            if (data.categoryIds.length === 0) {
                alert('Wybierz przynajmniej jedną kategorię!');
                return;
            }
            
            try {
                const res = await fetch(`${window.BASE_PATH}/api/users/update`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                if (!res.ok) {
                    const errorData = await res.json().catch(() => ({ error: 'Save error' }));
                    throw new Error(errorData.error || 'Error saving settings');
                }
                
                const result = await res.json();
                if (result.error) {
                    if (typeof NotificationManager !== 'undefined') {
                        NotificationManager.error(result.error);
                    } else {
                        alert('Error: ' + result.error);
                    }
                } else {
                    if (typeof NotificationManager !== 'undefined') {
                        NotificationManager.success('Ustawienia zapisane pomyślnie!');
                        setTimeout(() => {
                            window.location.href = `${window.BASE_PATH}/dashboard`;
                        }, 1000);
                    } else {
                        alert('Ustawienia zapisane pomyślnie!');
                        window.location.href = `${window.BASE_PATH}/dashboard`;
                    }
                }
            } catch (error) {
                alert('Error: ' + error.message);
            }
        });
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Load settings on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadSettings);
} else {
    loadSettings();
}

