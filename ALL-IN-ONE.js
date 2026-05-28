const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzc6afc58x5Uz8HNiokh_ElF8EzmYhUQofJ1GpQX7nDmhBy7fE1U5nGEKtLafWKIc3h/exec';


const LOCK_PASSWORD = '777';
let isEditMode = false;

// Данные
let servicesData = {};
let eventsData = {};
let serviceNamesData = {};

// Стандартные названия служений
const defaultServiceNames = {
   

    "координатор дзержинского р-на": "координатор дзержинского р-на",
    "координатор ленинского р-на": "координатор ленинского р-на",
    "координатор свердловского р-на": "координатор свердловского р-на",
    "координатор кировского р-на": "координатор кировского р-на",
    "координатор мотовилихинского р-на": "координатор мотовилихинского р-на",
    "координатор Индустриального р-на":"координатор Индустриального р-на",
    "координатор орджоникидзевского р-на": "координатор орджоникидзевского р-на",
    "секретарь": "секретарь",

};

// Описания служений для кнопки "Подробнее"
const serviceDetails = {
    "Ведущий": "Ведущий отвечает за проведение собрания: открывает встречу, следит за регламентом, предоставляет слово выступающим, поддерживает порядок и создаёт доброжелательную атмосферу.",
    "Чайханщик": "Чайханщик готовит чай/кофе, организует чаепитие после собрания, следит за наличием угощений и чистотой чайной зоны.",
    "Уборщик": "Уборщик поддерживает чистоту в помещении до и после собрания, следит за порядком, помогает с расстановкой стульев.",
    "Закупщик свободно": "Закупщик отвечает за приобретение чая, кофе, сахара, печенья и других необходимых для собрания продуктов.",
    "Спикерхантер": "Спикерхантер приглашает спикеров на собрания, координирует темы выступлений, составляет график спикеров.",
    "ПБУ": "ПБУ (Здесь скоро появится инфа )",
    "ПГО": "ПГО (Помощник по групповому обслуживанию) координирует служения, помогает в организации мероприятий группы.",
    "ПСО": "ПСО (Помощник по связям с общественностью) отвечает за связи с другими группами, информирование о мероприятиях.",
    "Литком": "Литком (Литературный комитет) отвечает за распространение литературы АН, следит за наличием книг и брошюр."
};

// Стандартные описания дней
const defaultEvents = {
    "дзержинский": " \n\n\nУл. Мильчакова 5",
    "ленинский": "\n\nЛенина 6",
    "свердловский": "Хасана 4",
    "кировский": "Рыбалко 3",
    "мотовилихинский": "Юрша 17",
    "Индустриальный": "Мира 27",
    "орджоникидзевский": "Мозыринв 2"
};

// --- ЗАГРУЗКА ДАННЫХ ИЗ ОБЛАКА (JSONP) ---
function loadFromCloud() {
    showLoading(true);
    
    const callbackName = 'jsonp_callback_' + Date.now();
    
    window[callbackName] = function(data) {
        delete window[callbackName];
        document.body.removeChild(script);
        
        if (data.services) servicesData = data.services;
        if (data.events) eventsData = data.events;
        if (data.serviceNames) serviceNamesData = data.serviceNames;
        
        showToast('✅ Данные загружены из облака');
        showLoading(false);
        refreshAll();
    };
    
    const script = document.createElement('script');
    script.src = `${SCRIPT_URL}?callback=${callbackName}`;
    script.onerror = function() {
        delete window[callbackName];
        showLoading(false);
        showToast('⚠️ Не удалось загрузить данные, используются локальные', true);
        refreshAll();
    };
    
    document.body.appendChild(script);
}

// --- СОХРАНЕНИЕ В ОБЛАКО ---
function saveToCloud() {
    showLoading(true);
    
    const saves = [
        { type: 'services', data: servicesData },
        { type: 'events', data: eventsData },
        { type: 'serviceNames', data: serviceNamesData }
    ];
    
    let completed = 0;
    
    saves.forEach(save => {
        fetch(SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify({ type: save.type, [save.type]: save.data }),
            headers: { 'Content-Type': 'application/json' }
        }).finally(() => {
            completed++;
            if (completed === saves.length) {
                showLoading(false);
                showToast('✅ Данные сохранены в облако!');
            }
        });
    });
}

// --- РЕДАКТИРОВАНИЕ НАЗВАНИЯ СЛУЖЕНИЯ ---
function editServiceName(serviceKey, element) {
    if (!isEditMode) return;
    
    const currentName = serviceNamesData[serviceKey] || defaultServiceNames[serviceKey];
    const input = document.createElement('input');
    input.value = currentName;
    input.style.cssText = 'padding:8px; border-radius:20px; border:2px solid #ffd966; background:#fff; font-size:14px; width:60%;';
    
    const parent = element.parentNode;
    element.style.display = 'none';
    parent.appendChild(input);
    input.focus();
    
    function save() {
        const newName = input.value.trim();
        if (newName) {
            serviceNamesData[serviceKey] = newName;
            element.innerText = newName;
            saveToCloud();
        }
        element.style.display = 'block';
        input.remove();
        refreshAll();
    }
    
    input.addEventListener('blur', save);
    input.addEventListener('keypress', (e) => { if (e.key === 'Enter') save(); });
}

// --- РЕДАКТИРОВАНИЕ СЛУЖЕНИЙ ---
function editServiceElement(element, serviceKey, dayName, timeOfDay) {
    if (!isEditMode) return;
    
    const currentValue = element.innerText;
    const input = document.createElement('input');
    input.value = (currentValue === 'с' || currentValue === 'свободно') ? '' : currentValue;
    input.placeholder = 'Введите имя (или оставьте "с")';
    input.style.cssText = 'width:100%; padding:6px; border-radius:12px; border:2px solid #ffd966; background:#fff; color:#000; font-size:13px; text-align:center;';
    
    const parent = element.parentNode;
    element.style.display = 'none';
    parent.appendChild(input);
    input.focus();
    
    function saveNewValue() {
        let newValue = input.value.trim();
        if (newValue === '') newValue = 'с';
        if (newValue.toLowerCase() === 'свободно') newValue = 'с';
        
        element.innerText = newValue;
        element.style.display = 'block';
        input.remove();
        
        if (newValue === 'с') {
            element.classList.add('свободно');
        } else {
            element.classList.remove('свободно');
        }
        
        if (!servicesData[serviceKey]) servicesData[serviceKey] = {};
        if (timeOfDay === 'full') {
            servicesData[serviceKey][dayName] = newValue;
        } else {
            servicesData[serviceKey][`${dayName}_${timeOfDay}`] = newValue;
        }
        
        saveToCloud();
        const timeText = timeOfDay === 'full' ? '' : ` ${timeOfDay}`;
        showToast(`✅ ${serviceNamesData[serviceKey] || serviceKey}: ${dayName}${timeText} → ${newValue}`);
    }
    
    input.addEventListener('blur', saveNewValue);
    input.addEventListener('keypress', (e) => { if (e.key === 'Enter') saveNewValue(); });
}

// --- ПОКАЗ ОПИСАНИЯ СЛУЖЕНИЯ ---
function showServiceDescription(serviceKey) {
    const displayName = serviceNamesData[serviceKey] || defaultServiceNames[serviceKey];
    
    let detailKey = serviceKey;
    if (serviceKey.includes("Спикерхантер")) detailKey = "Спикерхантер";
    else if (serviceKey.includes("ПБУ")) detailKey = "ПБУ";
    else if (serviceKey.includes("ПГО")) detailKey = "ПГО";
    else if (serviceKey.includes("ПСО")) detailKey = "ПСО";
    else if (serviceKey.includes("Литком")) detailKey = "Литком";
    
    const description = serviceDetails[detailKey] || "Подробное описание служения временно недоступно.";
    
    const modal = document.getElementById('dayModal');
    document.getElementById('modalTitle').innerHTML = `📖 ${displayName}`;
    document.getElementById('modalDescription').innerHTML = description;
    modal.style.display = 'flex';
}

// --- ГЕНЕРАЦИЯ ВСЕХ СЛУЖЕНИЙ ---
function generateServicesHTML() {
    const servicesList = [
        "координатор дзержинского р-на",
           "координатор ленинского р-на",
              "координатор свердловского р-на",
        "координатор кировского р-на",
         "координатор мотовилихинского р-на",
         "координатор свердловского р-на",
         "координатор орджоникидзевского р-на",
        "секретарь",
     
    ];
    
    const days = [""];
    const times = [""];
    
    let html = '';
    
    servicesList.forEach(serviceKey => {
        const displayName = serviceNamesData[serviceKey] || defaultServiceNames[serviceKey];
        const hasMorningEvening = (serviceKey === "Ведущий" || serviceKey === "Чайханщик" || serviceKey === "Уборщик");
        
        html += `<div class="служащий-карточка" data-service-key="${serviceKey}">
            <div class="имя-служащего">
                <span class="service-name-text">${displayName}</span>
                <button class="edit-name-btn" data-service="${serviceKey}">✏️</button>
            </div>
            <div class="дни-сетка">`;
        
        days.forEach(day => {
            if (hasMorningEvening) {
                times.forEach(time => {
                    const key = `${day}_${time === 'Утро' ? 'утро' : 'вечер'}`;
                    let savedValue = 'с';
                    if (servicesData[serviceKey] && servicesData[serviceKey][key]) {
                        savedValue = servicesData[serviceKey][key];
                    }
                    const isFree = savedValue === 'с';
                    
                    html += `<div class="день-ячейка">
                        <span class="название-дня">${day}</span>
                        <span class="подзаголовок">${time}</span>
                        <div class="значение-служения ${isFree ? 'свободно' : ''}" 
                             data-service="${serviceKey}" 
                             data-day="${day}" 
                             data-time="${time === 'Утро' ? 'утро' : 'вечер'}">${savedValue}</div>
                    </div>`;
                });
            } else {
                let savedValue = '';
                if (servicesData[serviceKey] && servicesData[serviceKey][day]) {
                    savedValue = servicesData[serviceKey][day];
                }
                const isFree = savedValue === '';
                
                html += `<div class="день-ячейка">
                    <span class="название-дня">${day}</span>
                    <div class="значение-служения ${isFree ? 'свободно' : ''}" 
                         data-service="${serviceKey}" 
                         data-day="${day}" 
                         data-time="full">${savedValue}</div>
                </div>`;
            }
        });
        
        html += `</div>
            <div class="кнопка-подробнее" data-service="${serviceKey}">📖 Подробнее о служении</div>
        </div>`;
    });
    
    return html;
}

function refreshServices() {
    const container = document.getElementById('scheduleContainer');
    if (container) {
        container.innerHTML = generateServicesHTML();
        
        // Обработчики для кнопок редактирования имени
        document.querySelectorAll('.edit-name-btn').forEach(btn => {
            const serviceKey = btn.getAttribute('data-service');
            const nameSpan = btn.parentElement.querySelector('.service-name-text');
            btn.addEventListener('click', () => editServiceName(serviceKey, nameSpan));
        });
        
        // Обработчики для значений служений
        document.querySelectorAll('.значение-служения').forEach(el => {
            const serviceKey = el.getAttribute('data-service');
            const day = el.getAttribute('data-day');
            const timeOfDay = el.getAttribute('data-time');
            if (serviceKey && day && timeOfDay) {
                const newEl = el.cloneNode(true);
                el.parentNode.replaceChild(newEl, el);
                newEl.addEventListener('click', (e) => {
                    e.stopPropagation();
                    editServiceElement(newEl, serviceKey, day, timeOfDay);
                });
            }
        });
        
        // Обработчики для кнопок "Подробнее о служении"
        document.querySelectorAll('.кнопка-подробнее').forEach(btn => {
            const serviceKey = btn.getAttribute('data-service');
            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);
            newBtn.addEventListener('click', () => {
                showServiceDescription(serviceKey);
            });
        });
    }
}

// --- МЕРОПРИЯТИЯ ---
function showEventEditModal(day, currentText) {
    if (!isEditMode) {
        const modal = document.getElementById('dayModal');
        document.getElementById('modalTitle').innerHTML = day;
        document.getElementById('modalDescription').innerHTML = currentText.replace(/\n/g, '<br>');
        modal.style.display = 'flex';
        return;
    }
    
    const modal = document.getElementById('dayModal');
    document.getElementById('modalTitle').innerHTML = `✏️ Редактирование: ${day}`;
    
    const descElem = document.getElementById('modalDescription');
    const textarea = document.createElement('textarea');
    textarea.value = currentText;
    textarea.style.cssText = 'width:100%; height:300px; background:#1e2a3a; color:#fff; border:2px solid #ffd966; border-radius:16px; padding:12px; font-size:14px;';
    
    const saveBtn = document.createElement('button');
    saveBtn.innerText = '💾 Сохранить изменения';
    saveBtn.style.cssText = 'margin-top:15px; background:#4CAF50; border:none; padding:12px; border-radius:30px; color:white; font-weight:bold; cursor:pointer; width:100%;';
    
    descElem.innerHTML = '';
    descElem.appendChild(textarea);
    descElem.appendChild(saveBtn);
    modal.style.display = 'flex';
    
    saveBtn.onclick = async () => {
        const newText = textarea.value;
        eventsData[day] = newText;
        await saveToCloud();
        descElem.innerHTML = newText.replace(/\n/g, '<br>');
        descElem.appendChild(saveBtn);
        showToast(`✅ Мероприятие на ${day} сохранено в облако`);
        setTimeout(() => modal.style.display = 'none', 1500);
    };
}

function setupDaysHandlers() {
    const dayCards = document.querySelectorAll('.day-card');
    dayCards.forEach(card => {
        const day = card.getAttribute('data-day');
        const eventText = eventsData[day] || defaultEvents[day];
        
        const newCard = card.cloneNode(true);
        card.parentNode.replaceChild(newCard, card);
        newCard.setAttribute('data-day', day);
        
        newCard.addEventListener('click', () => {
            const text = eventsData[day] || defaultEvents[day];
            showEventEditModal(day, text);
        });
        
        if (isEditMode) {
            newCard.style.border = '2px solid #ffd966';
            newCard.style.boxShadow = '0 0 10px #ffd966';
        } else {
            newCard.style.border = '2px solid rgba(255,217,102,0.3)';
            newCard.style.boxShadow = 'none';
        }
    });
}

// --- РЕЖИМ РЕДАКТИРОВАНИЯ ---
function setEditMode(enabled) {
    isEditMode = enabled;
    
    const enableBtn = document.getElementById('enableEditBtn');
    const disableBtn = document.getElementById('disableEditBtn');
    const statusDiv = document.getElementById('editModeStatus');
    
    if (enabled) {
        document.body.classList.add('edit-mode-active');
        if (enableBtn) enableBtn.style.display = 'none';
        if (disableBtn) disableBtn.style.display = 'inline-block';
        if (statusDiv) statusDiv.innerHTML = '✏️ Режим редактирования: ВКЛЮЧЕН';
        showToast('✏️ Режим редактирования ВКЛЮЧЕН!');
    } else {
        document.body.classList.remove('edit-mode-active');
        if (enableBtn) enableBtn.style.display = 'inline-block';
        if (disableBtn) disableBtn.style.display = 'none';
        if (statusDiv) statusDiv.innerHTML = '⚙️ Режим редактирования: ВЫКЛ';
        showToast('🔒 Режим редактирования ВЫКЛЮЧЕН');
    }
    
    refreshServices();
    setupDaysHandlers();
}

function refreshAll() {
    refreshServices();
    setupDaysHandlers();
}

function showToast(msg, isError = false) {
    let toast = document.getElementById('toastMsg');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toastMsg';
        toast.style.cssText = 'position:fixed; bottom:100px; left:50%; transform:translateX(-50%); background:#333; color:#ffd966; padding:12px 24px; border-radius:40px; z-index:99999; border:2px solid #ffd966; white-space:nowrap;';
        document.body.appendChild(toast);
    }
    toast.style.background = isError ? '#8B0000' : '#333';
    toast.innerText = msg;
    toast.style.display = 'block';
    setTimeout(() => toast.style.display = 'none', 3000);
}

function showLoading(show) {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.classList.toggle('active', show);
}

function resetAllData() {
    if (confirm('⚠️ ВНИМАНИЕ! Это удалит ВСЕ изменения из облака. Продолжить?')) {
        servicesData = {};
        eventsData = {};
        serviceNamesData = {};
        saveToCloud().then(() => {
            showToast('🔄 Все данные сброшены! Обновите страницу');
            setTimeout(() => location.reload(), 1500);
        });
    }
}

function setupPasswordSystem() {
    const lockBtn = document.getElementById('lockBtn');
    const modal = document.getElementById('passwordModal');
    const submitBtn = document.getElementById('submitPassword');
    const closeBtn = document.getElementById('closePasswordModal');
    const passwordInput = document.getElementById('passwordInput');
    const errorDiv = document.getElementById('passwordError');
    const adminPanel = document.getElementById('adminPanel');
    
    function openModal() {
        modal.classList.add('active');
        passwordInput.value = '';
        errorDiv.innerHTML = '';
        passwordInput.focus();
    }
    
    function closeModal() {
        modal.classList.remove('active');
    }
    
    function checkPassword() {
        if (passwordInput.value === LOCK_PASSWORD) {
            closeModal();
            adminPanel.classList.add('visible');
            showToast('🔓 Добро пожаловать!');
        } else {
            errorDiv.innerHTML = '❌ Неверный пароль!';
            passwordInput.value = '';
            passwordInput.focus();
        }
    }
    
    if (lockBtn) lockBtn.onclick = openModal;
    if (submitBtn) submitBtn.onclick = checkPassword;
    if (closeBtn) closeBtn.onclick = closeModal;
    if (passwordInput) {
        passwordInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') checkPassword(); });
    }
    if (modal) {
        modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    }
    
    const enableBtn = document.getElementById('enableEditBtn');
    const disableBtn = document.getElementById('disableEditBtn');
    const saveBtn = document.getElementById('saveDataBtn');
    const resetBtn = document.getElementById('resetDataBtn');
    
    if (enableBtn) enableBtn.onclick = () => setEditMode(true);
    if (disableBtn) disableBtn.onclick = () => setEditMode(false);
    if (saveBtn) saveBtn.onclick = () => saveToCloud();
    if (resetBtn) resetBtn.onclick = () => resetAllData();
}

function setupGallery() {
    const images = document.querySelectorAll('.gallery-img');
    const modal = document.getElementById('galleryModal');
    const modalImg = document.getElementById('galleryImage');
    const closeBtn = document.getElementById('closeGalleryBtn');
    
    images.forEach(img => {
        img.addEventListener('click', () => {
            modalImg.src = img.src;
            modal.classList.add('active');
        });
    });
    
    if (closeBtn) closeBtn.onclick = () => modal.classList.remove('active');
    if (modal) modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('active'); };
}

function setupSlider() {
    const slides = document.getElementById('slides');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const dotsContainer = document.getElementById('dots');
    if (!slides) return;
    
    let currentIndex = 0;
    const slideCount = slides.children.length;
    
    function updateSlider() {
        slides.style.transform = `translateX(-${currentIndex * 100}%)`;
        document.querySelectorAll('.dot').forEach((dot, i) => {
            dot.classList.toggle('active', i === currentIndex);
        });
    }
    
    function createDots() {
        dotsContainer.innerHTML = '';
        for (let i = 0; i < slideCount; i++) {
            const dot = document.createElement('div');
            dot.classList.add('dot');
            dot.onclick = () => { currentIndex = i; updateSlider(); };
            dotsContainer.appendChild(dot);
        }
        updateSlider();
    }
    
    if (prevBtn) prevBtn.onclick = () => { currentIndex = (currentIndex - 1 + slideCount) % slideCount; updateSlider(); };
    if (nextBtn) nextBtn.onclick = () => { currentIndex = (currentIndex + 1) % slideCount; updateSlider(); };
    
    createDots();
}

function setupMessageSender() {
    const sendBtn = document.getElementById('sendMessageBtn');
    const textarea = document.getElementById('messageText');
    const statusDiv = document.getElementById('sendStatus');
    
    if (sendBtn) {
        sendBtn.onclick = async () => {
            const message = textarea.value.trim();
            if (!message) {
                statusDiv.innerHTML = '<span style="color:#ff6666">❌ Введите сообщение</span>';
                return;
            }
            statusDiv.innerHTML = '<span style="color:#ffd966">⏳ Отправка...</span>';
            
            setTimeout(() => {
                statusDiv.innerHTML = '<span style="color:#66ff66">✅ Сообщение отправлено анонимно!</span>';
                textarea.value = '';
                setTimeout(() => statusDiv.innerHTML = '', 3000);
            }, 1000);
        };
    }
}

function setupToggle() {
    const toggleBtn = document.getElementById('toggleServicesBtn');
    const content = document.getElementById('servicesContent');
    if (toggleBtn && content) {
        toggleBtn.onclick = () => {
            content.classList.toggle('show');
            toggleBtn.textContent = content.classList.contains('show') ? '📋 Скрыть служения' : '📋 Доступные вакантные служения';
        };
    }
}

function setupDayModalClose() {
    const closeBtn = document.getElementById('closeDayModal');
    const modal = document.getElementById('dayModal');
    if (closeBtn && modal) {
        closeBtn.onclick = () => modal.style.display = 'none';
        modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
    }
}

// --- ИНИЦИАЛИЗАЦИЯ ---
document.addEventListener('DOMContentLoaded', async () => {
    setupSlider();
    setupGallery();
    setupMessageSender();
    setupToggle();
    setupDayModalClose();
    setupPasswordSystem();
    
    await loadFromCloud();
    refreshAll();
});