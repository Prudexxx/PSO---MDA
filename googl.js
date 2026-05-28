const SCRIPT_URL1 = '';

function setupGoogleSender() {
    // Находим вашу существующую форму
    const form = document.getElementById('telegramForm');
    const messageInput = document.getElementById('message');
    
    if (!form) {
        console.log('Форма не найдена');
        return;
    }
    
    form.addEventListener('submit', async (e) => {
        e.preventDefault(); // Останавливаем отправку формы
        
        const text = messageInput.value.trim();
        
        if (!text) {
            showToast('❌ Введите текст перед отправкой', true);
            return;
        }
        
        // Показываем загрузку на кнопке
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = '⏳ Отправка...';
        submitBtn.disabled = true;
        
        try {
            await fetch(SCRIPT_URL1, {
                method: 'POST',
                mode: 'no-cors',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    text: text,
                    timestamp: new Date().toLocaleString('ru-RU')
                })
            });
            
            showToast('✅ Сообщение отправлено!');
            messageInput.value = ''; // очищаем поле
            
        } catch (error) {
            console.error('Ошибка:', error);
            showToast('❌ Ошибка: ' + error.message, true);
        } finally {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }
    });
}

// Функция для показа уведомлений
function showToast(message, isError = false) {
    let toast = document.getElementById('toastMsg');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toastMsg';
        toast.style.cssText = 'position:fixed; bottom:100px; left:50%; transform:translateX(-50%); background:#333; color:#ffd966; padding:12px 24px; border-radius:40px; z-index:99999; border:2px solid #ffd966; font-size:14px;';
        document.body.appendChild(toast);
    }
    toast.style.background = isError ? '#8B0000' : '#1e7a4a';
    toast.innerText = message;
    toast.style.display = 'block';
    setTimeout(() => toast.style.display = 'none', 3000);
}

// Запускаем при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    setupGoogleSender();
});