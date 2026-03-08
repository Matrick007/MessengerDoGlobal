// Функции поиска для index.html

let currentSearchType = 'users';

// Инициализация поиска при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    initSearch();
});

function initSearch() {
    const searchInput = document.getElementById('search-input');
    const searchTabs = document.querySelectorAll('.search-tabs .tab');
    const searchResults = document.getElementById('search-results');
    
    if (!searchInput) return;
    
    // Обработчик ввода текста
    searchInput.addEventListener('input', function() {
        handleChatSearch(this.value);
    });
    
    // Обработчик клика на табы
    searchTabs.forEach(tab => {
        tab.addEventListener('click', function() {
            // Убираем active у всех табов
            searchTabs.forEach(t => t.classList.remove('active'));
            // Добавляем active текущему
            this.classList.add('active');
            currentSearchType = this.dataset.type;
            
            // Если есть текст в поиске, перезапускаем поиск
            if (searchInput.value.trim()) {
                handleChatSearch(searchInput.value);
            }
        });
    });
    
    // Закрытие результатов при клике вне
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.search-container')) {
            if (searchResults) {
                searchResults.style.display = 'none';
            }
        }
    });
}

function handleChatSearch(query) {
    const searchResults = document.getElementById('search-results');
    if (!searchResults) return;
    
    query = query.trim();
    
    if (query.length < 1) {
        searchResults.style.display = 'none';
        searchResults.innerHTML = '';
        return;
    }
    
    // Вызываем API поиска
    fetch(`/search?q=${encodeURIComponent(query)}`)
        .then(response => response.json())
        .then(data => {
            displaySearchResults(data);
        })
        .catch(error => {
            console.error('Search error:', error);
        });
}

function displaySearchResults(data) {
    const searchResults = document.getElementById('search-results');
    if (!searchResults) return;
    
    let results = [];
    const users = data.users || [];
    const groups = data.groups || [];
    const channels = data.channels || [];
    
    // Фильтруем по текущему типу поиска
    if (currentSearchType === 'users' || currentSearchType === 'all') {
        results = results.concat(users.map(u => ({...u, type: 'user'})));
    }
    if (currentSearchType === 'groups' || currentSearchType === 'all') {
        results = results.concat(groups.map(g => ({...g, type: 'group'})));
    }
    if (currentSearchType === 'channels' || currentSearchType === 'all') {
        results = results.concat(channels.map(c => ({...c, type: 'channel'})));
    }
    
    if (results.length === 0) {
        searchResults.innerHTML = '<div style="text-align: center; color: #888; padding: 20px;">Ничего не найдено</div>';
        searchResults.style.display = 'block';
        return;
    }
    
    searchResults.innerHTML = results.map(item => {
        if (item.type === 'user') {
            return `
                <div class="search-result-item" onclick="openChat('${item.username}')">
                    <div class="avatar">${item.username[0].toUpperCase()}</div>
                    <div class="chat-info">
                        <h4>@${item.username}</h4>
                        <p>Пользователь</p>
                    </div>
                </div>
            `;
        } else if (item.type === 'group') {
            return `
                <div class="search-result-item" onclick="handleGroupClick('${item.name}')">
                    <div class="avatar" style="background: linear-gradient(135deg, #9b59b6, #8e44ad);">
                        <i class="fas fa-users" style="font-size: 20px;"></i>
                    </div>
                    <div class="chat-info">
                        <h4>${item.name}</h4>
                        <p>Группа</p>
                    </div>
                </div>
            `;
        } else if (item.type === 'channel') {
            return `
                <div class="search-result-item" onclick="handleChannelClick('${item.name}')">
                    <div class="avatar" style="background: linear-gradient(135deg, #3498db, #2980b9);">
                        <i class="fas fa-bullhorn" style="font-size: 20px;"></i>
                    </div>
                    <div class="chat-info">
                        <h4>${item.name}</h4>
                        <p>Канал</p>
                    </div>
                </div>
            `;
        }
    }).join('');
    
    searchResults.style.display = 'block';
}

// Обработчик клика на группу
function handleGroupClick(groupName) {
    // Проверить, является ли пользователь админом группы
    fetch(`/check_group_admin/${groupName}`)
        .then(response => response.json())
        .then(data => {
            if (data.is_admin) {
                // Если админ - переходим на страницу настроек
                window.location.href = `/group/${groupName}/settings`;
            } else {
                // Если не админ - показываем модальное окно
                showGroupInfoModal(groupName, data);
            }
        })
        .catch(error => {
            console.error('Error checking group admin:', error);
            // По умолчанию показываем модальное окно
            showGroupInfoModal(groupName, {is_admin: false});
        });
}

// Показать модальное окно группы (как у канала)
function showGroupInfoModal(groupName, data) {
    // Создаем модальное окно, если его нет
    let modal = document.getElementById('group-info-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'group-info-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(20px);
            z-index: 1000;
            display: none;
            justify-content: center;
            align-items: center;
        `;
        document.body.appendChild(modal);
    }
    
    modal.innerHTML = `
        <div style="
            background: rgba(18, 16, 15, 0.95);
            backdrop-filter: blur(30px);
            border: 1px solid rgba(255, 140, 66, 0.2);
            border-radius: 32px;
            padding: 40px;
            width: 90%;
            max-width: 400px;
            box-shadow: 0 30px 60px rgba(0, 0, 0, 0.5);
            position: relative;
            text-align: center;
        ">
            <button onclick="closeGroupInfoModal()" style="
                position: absolute;
                top: 15px;
                right: 15px;
                background: none;
                border: none;
                color: #888;
                font-size: 24px;
                cursor: pointer;
            ">&times;</button>
            
            <div style="
                width: 80px;
                height: 80px;
                border-radius: 50%;
                background: linear-gradient(135deg, #9b59b6, #8e44ad);
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0 auto 20px;
            ">
                <i class="fas fa-users" style="font-size: 36px; color: white;"></i>
            </div>
            
            <h3 style="
                font-size: 24px;
                font-weight: 700;
                margin-bottom: 10px;
                background: linear-gradient(135deg, #9b59b6, #8e44ad);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            ">${groupName}</h3>
            
            <p style="color: #888; margin-bottom: 20px;">Группа</p>
            
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                <button onclick="joinGroup('${groupName}')" style="
                    padding: 12px 24px;
                    background: linear-gradient(135deg, #9b59b6, #8e44ad);
                    border: none;
                    border-radius: 24px;
                    color: white;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.3s;
                ">Присоединиться</button>
                
                <button onclick="openGroupChat('${groupName}')" style="
                    padding: 12px 24px;
                    background: rgba(255, 255, 255, 0.1);
                    border: 1px solid rgba(255, 140, 66, 0.3);
                    border-radius: 24px;
                    color: white;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.3s;
                ">Открыть чат</button>
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
}

function closeGroupInfoModal() {
    const modal = document.getElementById('group-info-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function joinGroup(groupName) {
    fetch(`/join_group/${groupName}`, { method: 'POST' })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('Вы присоединились к группе!');
                closeGroupInfoModal();
                window.location.reload();
            } else {
                alert(data.error || 'Ошибка при присоединении');
            }
        });
}

function openGroupChat(groupName) {
    // Закрыть модальное окно и открыть чат группы
    closeGroupInfoModal();
    // Функция openGroup должна быть определена в основном скрипте
    if (typeof openGroup === 'function') {
        openGroup(groupName);
    } else {
        // Если функция не определена, просто перезагрузим страницу с группой
        window.location.href = `/?group=${groupName}`;
    }
}

// Обработчик клика на канал
function handleChannelClick(channelName) {
    // Проверить, является ли пользователь админом канала
    fetch(`/user_channel_role/${channelName}`)
        .then(response => response.json())
        .then(data => {
            if (data.role === 'Admin') {
                // Если админ - переходим на страницу настроек
                window.location.href = `/channel/${channelName}/settings`;
            } else {
                // Если не админ - показываем модальное окно канала
                showChannelInfoModal(channelName);
            }
        })
        .catch(error => {
            console.error('Error checking channel role:', error);
            showChannelInfoModal(channelName);
        });
}

// Показать модальное окно канала
function showChannelInfoModal(channelName) {
    let modal = document.getElementById('channel-info-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'channel-info-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.8);
            backdrop-filter: blur(20px);
            z-index: 1000;
            display: none;
            justify-content: center;
            align-items: center;
        `;
        document.body.appendChild(modal);
    }
    
    modal.innerHTML = `
        <div style="
            background: rgba(18, 16, 15, 0.95);
            backdrop-filter: blur(30px);
            border: 1px solid rgba(52, 152, 219, 0.2);
            border-radius: 32px;
            padding: 40px;
            width: 90%;
            max-width: 400px;
            box-shadow: 0 30px 60px rgba(0, 0, 0, 0.5);
            position: relative;
            text-align: center;
        ">
            <button onclick="closeChannelInfoModal()" style="
                position: absolute;
                top: 15px;
                right: 15px;
                background: none;
                border: none;
                color: #888;
                font-size: 24px;
                cursor: pointer;
            ">&times;</button>
            
            <div style="
                width: 80px;
                height: 80px;
                border-radius: 50%;
                background: linear-gradient(135deg, #3498db, #2980b9);
                display: flex;
                align-items: center;
                justify-content: center;
                margin: 0 auto 20px;
            ">
                <i class="fas fa-bullhorn" style="font-size: 36px; color: white;"></i>
            </div>
            
            <h3 style="
                font-size: 24px;
                font-weight: 700;
                margin-bottom: 10px;
                background: linear-gradient(135deg, #3498db, #2980b9);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            ">${channelName}</h3>
            
            <p style="color: #888; margin-bottom: 20px;">Канал</p>
            
            <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                <button onclick="joinChannel('${channelName}')" style="
                    padding: 12px 24px;
                    background: linear-gradient(135deg, #3498db, #2980b9);
                    border: none;
                    border-radius: 24px;
                    color: white;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.3s;
                ">Подписаться</button>
                
                <button onclick="openChannelChat('${channelName}')" style="
                    padding: 12px 24px;
                    background: rgba(255, 255, 255, 0.1);
                    border: 1px solid rgba(255, 140, 66, 0.3);
                    border-radius: 24px;
                    color: white;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.3s;
                ">Открыть канал</button>
            </div>
        </div>
    `;
    
    modal.style.display = 'flex';
}

function closeChannelInfoModal() {
    const modal = document.getElementById('channel-info-modal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function joinChannel(channelName) {
    fetch(`/join_channel/${channelName}`, { method: 'POST' })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('Вы подписались на канал!');
                closeChannelInfoModal();
                window.location.reload();
            } else {
                alert(data.error || 'Ошибка при подписке');
            }
        });
}

function openChannelChat(channelName) {
    closeChannelInfoModal();
    if (typeof openChannel === 'function') {
        openChannel(channelName);
    } else {
        window.location.href = `/?channel=${channelName}`;
    }
}
