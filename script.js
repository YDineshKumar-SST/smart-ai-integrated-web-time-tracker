let taskList = JSON.parse(localStorage.getItem('tasks')) || [];
let elapsedTime = parseInt(localStorage.getItem('timer_elapsedTime')) || 0;
let isRunning = localStorage.getItem('timer_isRunning') === 'true';
let startTime = parseInt(localStorage.getItem('timer_startTime')) || Date.now();
let timerInterval;

let websiteStats = JSON.parse(localStorage.getItem('websiteStats')) || [];
let currentWebsite = null;
let websiteStartTime = null;

// Theme preference
let currentTheme = localStorage.getItem('theme') || 'light';

// Initialize theme on page load
function initializeTheme() {
    // Apply theme attribute on the document body so CSS selectors match
    try { document.body.setAttribute('data-theme', currentTheme); } catch (e) { document.documentElement.setAttribute('data-theme', currentTheme); }
    updateThemeToggleIcon();
}

function toggleTheme() {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', currentTheme);
    try { document.body.setAttribute('data-theme', currentTheme); } catch (e) { document.documentElement.setAttribute('data-theme', currentTheme); }
    updateThemeToggleIcon();
}

function updateThemeToggleIcon() {
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
        toggle.textContent = currentTheme === 'light' ? '🌙' : '☀️';
        toggle.title = currentTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
    }
}

function timeToString(time) {
    let hh = Math.floor(time / 3600000);
    let mm = Math.floor((time % 3600000) / 60000);
    let ss = Math.floor((time % 60000) / 1000);
    return `${hh.toString().padStart(2, "0")}:${mm.toString().padStart(2, "0")}:${ss.toString().padStart(2, "0")}`;
}



function resetTimer() {
    clearInterval(timerInterval);
    elapsedTime = 0; 
    isRunning = false;
    const disp = document.getElementById("display");
    if (disp) disp.innerHTML = "00:00:00";
    const tlabel = document.getElementById('timerLabel');
    if (tlabel) tlabel.innerText = "No task selected";
    localStorage.setItem('timer_elapsedTime', '0');
    localStorage.setItem('timer_isRunning', 'false');
    localStorage.removeItem('timer_label');
}

async function autoTrack(name, url) {
    if (currentWebsite && websiteStartTime) saveWebsiteTime();
    currentWebsite = name;
    websiteStartTime = Date.now();
    
    try {
        if (url) {
            try { window.open(url, '_blank'); } catch(e) { console.warn('open url failed', e); }
        }
    } catch (e) { console.warn(e); }

    try {
        resetTimer();
        const tl = document.getElementById('timerLabel');
        if (tl) tl.innerText = `Studying: ${name}`;
        localStorage.setItem('timer_label', `Studying: ${name}`);
        startTimer();
    } catch (e) {
        console.warn('autoTrack UI update failed', e);
    }
}

function saveWebsiteTime() {
    if (!currentWebsite || !websiteStartTime) return;
    const timeSpent = Date.now() - websiteStartTime;
    const existingIndex = websiteStats.findIndex(w => w.name === currentWebsite);
    
    if (existingIndex >= 0) {
        websiteStats[existingIndex].totalTime += timeSpent;
        websiteStats[existingIndex].lastVisit = new Date().toISOString();
        websiteStats[existingIndex].visits += 1;
    } else {
        websiteStats.push({
            name: currentWebsite, totalTime: timeSpent, visits: 1,
            lastVisit: new Date().toISOString()
        });
    }
    localStorage.setItem('websiteStats', JSON.stringify(websiteStats));
    renderWebsiteStats();
}

setInterval(() => {
    try {
        if (currentWebsite && websiteStartTime) {
            const timeSpent = Date.now() - websiteStartTime;
            const existingIndex = websiteStats.findIndex(w => w.name === currentWebsite);
            if (existingIndex >= 0) {
                websiteStats[existingIndex].totalTime += timeSpent;
                websiteStats[existingIndex].lastVisit = new Date().toISOString();
                websiteStats[existingIndex].visits += 1;
            } else {
                websiteStats.push({name: currentWebsite, totalTime: timeSpent, visits:1, lastVisit: new Date().toISOString()});
            }
            localStorage.setItem('websiteStats', JSON.stringify(websiteStats));
            websiteStartTime = Date.now();
            renderWebsiteStats();
        }
    } catch (e) {
        console.warn('periodic website save failed', e);
    }
}, 5000);

// --- UI Rendering ---
function renderTasks() {
    const container = document.getElementById('tasksContainer');
    if (taskList.length === 0) {
        container.innerHTML = '<div class="no-tasks-message">📝 No tasks yet.</div>';
        return;
    }
    container.innerHTML = taskList.map(task => `
        <div class="task-card ${task.completed ? 'completed' : ''} priority-${task.priority}">
            <input type="checkbox" ${task.completed ? 'checked' : ''} onclick="toggleTask(${task.id})">
            <div class="task-info">
                <span class="task-title">${escapeHtml(task.title)}</span>
                <div class="task-meta">📅 ${formatDate(task.dueDate)} ${task.dueTime ? '⏰ ' + task.dueTime : ''}</div>
            </div>
            <button class="btn-icon" onclick="autoTrack('${escapeHtml(task.title)}', '${escapeHtml(task.link)}')">⏱️</button>
            <button class="btn-icon" onclick="deleteTask(${task.id})" style="background:#dc3545;color:#fff;">🗑️</button>
        </div>
    `).join('');
}

// Add task from the input fields in the UI
function addTaskFromInput() {
    const title = (document.getElementById('taskTitle') || {}).value || '';
    const dueDate = (document.getElementById('dueDate') || {}).value || new Date().toISOString();
    const priority = (document.getElementById('priority') || {}).value || 'medium';
    const link = (document.getElementById('taskLink') || {}).value || '';
    if (!title.trim()) { alert('Please enter a task description'); return; }
    const id = Date.now();
    const newTask = { id, title: title.trim(), dueDate, dueTime: '', priority, link, completed: false };
    taskList.push(newTask);
    localStorage.setItem('tasks', JSON.stringify(taskList));
    renderTasks();
    // clear inputs
    if (document.getElementById('taskTitle')) document.getElementById('taskTitle').value = '';
    if (document.getElementById('taskLink')) document.getElementById('taskLink').value = '';
}

function renderWebsiteStats() {
    const container = document.getElementById('websiteStatsContainer');
    if (!container) return;
    const sorted = [...websiteStats].sort((a, b) => b.totalTime - a.totalTime);
    container.innerHTML = sorted.map(stat => `
        <div class="website-stat-card">
            <div class="stat-header"><span class="stat-name">🌐 ${stat.name}</span><span class="stat-time">${formatDuration(stat.totalTime)}</span></div>
            <div class="stat-details"><span>Visits: ${stat.visits}</span></div>
            <button class="btn-delete-stat" onclick="deleteWebsiteStatsItem('${escapeHtml(stat.name)}')">Delete</button>
        </div>
    `).join('');
}

// simple task toggler (was previously referenced but not defined)
function toggleTask(id) {
    const idx = taskList.findIndex(t => t.id === id);
    if (idx >= 0) {
        taskList[idx].completed = !taskList[idx].completed;
        localStorage.setItem('tasks', JSON.stringify(taskList));
        renderTasks();
    }
}

// Delete a FocusFlow task
function deleteTask(id) {
    if (!confirm('Delete this task?')) return;
    taskList = taskList.filter(t => t.id !== id);
    localStorage.setItem('tasks', JSON.stringify(taskList));
    renderTasks();
}

// Delete a website stats entry
function deleteWebsiteStatsItem(name) {
    if (!confirm(`Delete tracked time for ${name}?`)) return;
    websiteStats = websiteStats.filter(w => w.name !== name);
    localStorage.setItem('websiteStats', JSON.stringify(websiteStats));
    renderWebsiteStats();
}

// stub timer starter - full timer logic can be added later
function startTimer(resume = false) {
    // placeholder: existing UI shows elapsed time but no persistent timer implemented
    if (!resume) {
        startTime = Date.now();
        isRunning = true;
        localStorage.setItem('timer_isRunning', 'true');
        localStorage.setItem('timer_startTime', String(startTime));
    }
    // interval logic omitted for brevity
}

// --- Utilities ---
function isValidUrl(s) { try { new URL(s); return true; } catch { return false; } }
function escapeHtml(t) { return t.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m])); }
function formatDate(d) { return new Date(d).toLocaleDateString('en-US', {month:'short', day:'numeric'}); }

// helper to format milliseconds as minutes string
// Friendly duration formatter: show seconds for <60s, minutes+seconds otherwise
function formatDuration(ms) {
    if (!ms || ms <= 0) return '0s';
    const totalSec = Math.floor(ms/1000);
    if (totalSec < 60) return `${totalSec} s`;
    const m = Math.floor(totalSec/60);
    const s = totalSec % 60;
    return s === 0 ? `${m} min` : `${m}m ${s}s`;
}

// drawChart copied from extension chart.js
function drawChart(data) {
    const canvas=document.getElementById("extChart");
    if (!canvas) return;
    const ctx=canvas.getContext("2d");

    ctx.clearRect(0,0,canvas.width,canvas.height);

    const max=Math.max(...data.map(d=>d[1]),1);
    const barWidth=40;

    data.forEach((item,index)=>{
        const height=(item[1]/max)*100;
        ctx.fillStyle="#007bff";
        ctx.fillRect(index*50+10,140-height,barWidth,height);
    });
}

// load data originally used by Popup of the extension
// Render extension result (can be called from storage read OR from postMessage)
function renderExtensionResult(res, timestamp) {
    const list = document.getElementById("extList");
    const blockedEl = document.getElementById("extBlockedList");
    const goalEl = document.getElementById("extGoalDisplay");
    const goalUrlEl = document.getElementById("extGoalUrlDisplay");
    const goalStatusEl = document.getElementById("extGoalStatus");
    const warnEl = document.getElementById("extWarning");
    const lastSyncEl = document.getElementById("extLastSync");
    const debugEl = document.getElementById('extDebug');

    const data = res.timeData || {};
    if (list) {
        list.innerHTML = "";
        const sorted = Object.entries(data).sort((a,b)=>b[1]-a[1]);
        // show only 5 items starting from extListCarouselIndex
        const start = extListCarouselIndex;
        const visibleItems = sorted.slice(start, start + 5);
        visibleItems.forEach(([domain,time]) => {
            const div = document.createElement("div");
            div.className = 'ext-list-item';
            div.innerHTML = `<strong>${domain}</strong> <span class="ext-time">${formatDuration(time)}</span>`;
            list.appendChild(div);
        });
        // update carousel button states
        const prevBtn = document.getElementById('extListPrev');
        const nextBtn = document.getElementById('extListNext');
        if (prevBtn) prevBtn.disabled = (start === 0);
        if (nextBtn) nextBtn.disabled = (start + 5 >= sorted.length);
        drawChart(sorted.slice(0,5));
    }
    if (blockedEl) {
        blockedEl.textContent = (res.blocked || []).length ? (res.blocked || []).join(", ") : 'None';
    }
    if (goalEl && res.goal) {
        const goalTime = typeof res.goal === 'object' ? res.goal.time : res.goal;
        goalEl.textContent = goalTime ? formatMinutes(goalTime) : 'Not set';
    } else if (goalEl) {
        goalEl.textContent = 'Not set';
    }
    if (goalUrlEl && typeof res.goal === 'object' && res.goal.url) {
        try {
            goalUrlEl.textContent = new URL(res.goal.url).hostname;
        } catch (e) {
            goalUrlEl.textContent = res.goal.url;
        }
    } else if (goalUrlEl) {
        goalUrlEl.textContent = 'Not set';
    }
    if (goalStatusEl && typeof res.goal === 'object' && res.goal.url && res.goal.time) {
        const goalTime = res.goal.time || 0;
        let goalUrl = res.goal.url;
        try {
            goalUrl = new URL(goalUrl).hostname;
        } catch(e) {}
        const currentTime = data[goalUrl] || 0;
        if (currentTime >= goalTime) {
            goalStatusEl.textContent = '✅ Goal Completed!';
            goalStatusEl.style.color = '#08b981';
        } else {
            const remaining = goalTime - currentTime;
            goalStatusEl.textContent = `In Progress: ${formatDuration(remaining)} remaining`;
            goalStatusEl.style.color = '#f59e0b';
        }
    } else if (goalStatusEl) {
        goalStatusEl.textContent = 'Not started';
        goalStatusEl.style.color = '#f59e0b';
    }
    if (lastSyncEl) {
        if (timestamp) lastSyncEl.textContent = new Date(timestamp).toLocaleTimeString();
        else if (localStorage.getItem('ext_lastSync')) lastSyncEl.textContent = new Date(localStorage.getItem('ext_lastSync')).toLocaleTimeString();
        else lastSyncEl.textContent = new Date().toLocaleTimeString();
    }
    // debug output kept hidden by default; enable `showExtDebug` to display
    const showExtDebug = false;
    if (debugEl && showExtDebug) {
        debugEl.textContent = JSON.stringify(res, null, 2);
        debugEl.style.display = 'block';
    } else if (debugEl) {
        debugEl.style.display = 'none';
    }
}

// Delete tracked time for a specific domain
function deleteSiteTime(domain) {
    if (!domain) return;
    if (window.chrome && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['timeData'], (res) => {
            const data = res.timeData || {};
            if (data.hasOwnProperty(domain)) {
                delete data[domain];
                chrome.storage.local.set({ timeData: data }, () => {
                    loadExtensionData();
                });
            }
        });
    } else {
        const data = JSON.parse(localStorage.getItem('ext_timeData') || '{}');
        if (data.hasOwnProperty(domain)) {
            delete data[domain];
            localStorage.setItem('ext_timeData', JSON.stringify(data));
            loadExtensionData();
        }
    }
}

function loadExtensionData() {
    if (window.chrome && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(["timeData","blocked","goal"], res => {
            renderExtensionResult(res);
        });
    } else {
        const goalData = localStorage.getItem('ext_goal');
        let goal = goalData ? JSON.parse(goalData) : null;
        // Handle backwards compatibility: if it's just a number, convert to object
        if (typeof goal === 'number') {
            goal = { time: goal, url: null };
        }
        const res = {
            timeData: JSON.parse(localStorage.getItem('ext_timeData') || '{}'),
            blocked: JSON.parse(localStorage.getItem('ext_blocked') || '[]'),
            goal: goal
        };
        renderExtensionResult(res);
    }
}

// attach listeners for extension controls
function wireExtensionControls() {
    const addBtn = document.getElementById("extAddBlock");
    if (addBtn) {
        addBtn.onclick = () => {
            const site = document.getElementById("extBlockInput").value;
            if (!site) return;
            if (window.chrome && chrome.storage && chrome.storage.local) {
                chrome.storage.local.get(["blocked"], res => {
                    let blocked = res.blocked || [];
                    if (!blocked.includes(site)) {
                        blocked.push(site);
                        chrome.storage.local.set({blocked}, loadExtensionData);
                    }
                });
            } else {
                let blocked = JSON.parse(localStorage.getItem('ext_blocked')||'[]');
                if (!blocked.includes(site)) {
                    blocked.push(site);
                    localStorage.setItem('ext_blocked', JSON.stringify(blocked));
                    loadExtensionData();
                }
            }
        };
    }
    }
    const goalBtn = document.getElementById("extSetGoal");
    if (goalBtn) {
        goalBtn.onclick = () => {
            const goalTime = parseInt(document.getElementById("extGoalInput").value);
            const goalUrl = document.getElementById("extGoalUrlInput").value.trim();
            if (!isNaN(goalTime) && goalTime > 0) {
                const goalObj = {
                    time: goalTime * 60000,  // convert minutes to ms
                    url: goalUrl || null
                };
                if (window.chrome && chrome.storage && chrome.storage.local) {
                    chrome.storage.local.set({goal: goalObj}, loadExtensionData);
                } else {
                    localStorage.setItem('ext_goal', JSON.stringify(goalObj));
                    loadExtensionData();
                }
                // Clear inputs
                document.getElementById("extGoalInput").value = '';
                document.getElementById("extGoalUrlInput").value = '';
            }
        };
    }
    const resetBtn = document.getElementById("extReset");
    if (resetBtn) {
        resetBtn.onclick = () => {
            if (window.chrome && chrome.storage && chrome.storage.local) {
                chrome.storage.local.set({timeData:{}, goal: null}, loadExtensionData);
            } else {
                localStorage.setItem('ext_timeData','{}');
                localStorage.removeItem('ext_goal');
                loadExtensionData();
            }
        };
    }


// --- Coding Nav (quick access) ---
let codingNavTasks = JSON.parse(localStorage.getItem('codingNavTasks') || '[]');
let extListCarouselIndex = 0;  // track carousel position for Tracker Pro


function saveCodingNav() {
    localStorage.setItem('codingNavTasks', JSON.stringify(codingNavTasks));
}

function renderCodingNav() {
    const nav = document.getElementById('codingNav');
    if (!nav) return;
    nav.innerHTML = '';
    // default quick links fallback
    const defaults = [
        {id: 'gmail', name: 'Gmail', url: 'https://mail.google.com'},
        {id: 'github', name: 'GitHub', url: 'https://github.com'}
    ];
    const items = [...defaults, ...codingNavTasks];
    items.forEach(item => {
        const btn = document.createElement('button');
        btn.className = 'code-btn';
        btn.title = item.url || '';
        btn.innerHTML = `<span>${item.name}</span>`;
        btn.onclick = () => {
            // open the url directly to ensure navigation works even if other code errors
            if (item.url) {
                try { window.open(item.url, '_blank'); } catch (e) { console.warn('open failed', e); }
            }
            autoTrack(item.name, item.url);
        };
        // delete control for user items (use span to avoid nested button)
        if (item.id && codingNavTasks.find(t=>t.id===item.id)) {
            btn.style.position = 'relative';
            const del = document.createElement('span');
            del.className = 'delete-coding-btn';
            del.innerText = '✕';
            del.onclick = (e) => { e.stopPropagation(); deleteCodingNavTask(item.id); };
            btn.appendChild(del);
        }
        nav.appendChild(btn);
    });
}

function addCodingNavTask() {
    const name = document.getElementById('codingTaskName').value.trim();
    const url = document.getElementById('codingTaskUrl').value.trim();
    if (!name) return alert('Enter a task name');
    // normalize url: prepend https:// if missing
    let finalUrl = url;
    if (finalUrl && !/^https?:\/\//i.test(finalUrl)) finalUrl = 'https://' + finalUrl;
    const id = 'c' + Date.now();
    codingNavTasks.push({id, name, url: finalUrl});
    saveCodingNav();
    renderCodingNav();
    document.getElementById('codingTaskName').value = '';
    document.getElementById('codingTaskUrl').value = '';
}

function deleteCodingNavTask(id) {
    codingNavTasks = codingNavTasks.filter(t => t.id !== id);
    saveCodingNav();
    renderCodingNav();
}



window.onload = () => {
    if (isRunning) { elapsedTime = Date.now() - startTime; startTimer(true); }
    renderTasks();
    renderWebsiteStats();
    renderCodingNav();
    loadExtensionData();
    wireExtensionControls();
};

// Listen for extension storage changes and update UI in real-time
if (window.chrome && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && (changes.timeData || changes.blocked || changes.goal)) {
            loadExtensionData();
        }
    });
} else {
    // Fallback: poll localStorage every 5s when not running inside extension
    setInterval(loadExtensionData, 5000);
}

// Wire ext refresh button
document.addEventListener('DOMContentLoaded', () => {
    // Initialize theme
    initializeTheme();
    
    // Load aim and API key
    loadAimAndApiKey();
    
    // Theme toggle button
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', toggleTheme);
    }
    
    // Aim and API settings
    const aimBtn = document.getElementById('extSetAim');
    if (aimBtn) aimBtn.addEventListener('click', saveAim);
    
    const apiBtn = document.getElementById('extSetApiKey');
    if (apiBtn) apiBtn.addEventListener('click', saveApiKey);
    
    const analyzeBtn = document.getElementById('analyzeBtn');
    if (analyzeBtn) analyzeBtn.addEventListener('click', runAIAnalysis);
    
    const refresh = document.getElementById('extRefresh');
    if (refresh) refresh.addEventListener('click', () => { loadExtensionData(); });
    
    // Wire carousel buttons for Tracker Pro
    const prevBtn = document.getElementById('extListPrev');
    const nextBtn = document.getElementById('extListNext');
    
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (extListCarouselIndex > 0) {
                extListCarouselIndex--;
                loadExtensionData();
            }
        });
    }
    
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const data = JSON.parse(localStorage.getItem('ext_timeData') || '{}');
            if (extListCarouselIndex + 5 < Object.keys(data).length) {
                extListCarouselIndex++;
                loadExtensionData();
            }
        });
    }

    // Make extList scroll by one item on mouse wheel for mouse roller experience
    const extList = document.getElementById('extList');
    if (extList) {
        const ITEM_HEIGHT = 84 + 10; // item height + gap (should match CSS)
        // Use non-passive listener so we can call preventDefault for precise snapping
        extList.addEventListener('wheel', function(e) {
            if (e.deltaY === 0) return;
            e.preventDefault();
            const dir = e.deltaY > 0 ? 1 : -1;
            extList.scrollBy({ top: dir * ITEM_HEIGHT, left: 0, behavior: 'smooth' });
        }, { passive: false });
    }
});

// Listen for messages posted by content_inject.js (immediate updates)
window.addEventListener('message', (event) => {
    if (!event.data || event.data.source !== 'ext_sync') return;
    const payload = event.data.payload || {};
    const ts = event.data.timestamp || new Date().toISOString();
    try {
        // Ensure goal is in correct format
        if (payload.goal && typeof payload.goal === 'number') {
            payload.goal = { time: payload.goal, url: null };
        }
        renderExtensionResult(payload, ts);
    } catch (e) {
        console.warn('Failed to render extension payload', e);
    }
});

// --- AI Bot Functions ---
// Simple AI bot response function
function askAI() {
    const input = document.getElementById('userInput');
    const response = document.getElementById('response');
    
    if (!input || !response) return;
    
    const query = input.value.trim();
    if (!query) {
        response.innerText = 'Please ask something...';
        return;
    }
    
    // Show thinking state
    response.classList.add('thinking');
    response.innerText = 'Thinking...';
    
    // Simulate API call with timeout
    setTimeout(() => {
        let reply = generateAIResponse(query);
        response.classList.remove('thinking');
        response.innerText = reply;
        input.value = '';
    }, 800);
}

// Generate a contextual response based on query
function generateAIResponse(query) {
    const lower = query.toLowerCase();
    
    // Simple keyword-based responses
    if (lower.includes('hello') || lower.includes('hi')) {
        return 'Hello! How can I help you? 😊';
    }
    if (lower.includes('task')) {
        return 'You can add new tasks in FocusFlow. Enter the task description and click the "Add Task" button.';
    }
    if (lower.includes('track')) {
        return 'Tracker Pro extension tracks your website visits. Scroll down to see top sites.';
    }
    if (lower.includes('help')) {
        return 'Ask me anything! I can help you with FocusFlow, tracking, and task management.';
    }
    if (lower.includes('thank')) {
        return 'You\'re welcome! 🙏 Can I help you with anything else?';
    }
    
    // Default response
    return `Your question: "${query}"\n\nSorry, I don't have complete information about this. Please ask a question related to tasks/tracking.`;
}

// Voice input function stub
function micBtn() {
    const response = document.getElementById('response');
    if (!response) return;
    
    // Check if web speech API is available
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        response.innerText = 'Voice API not available';
        return;
    }
    
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';  // Set to English
    recognition.start();
    
    response.innerText = 'Listening...';
    
    recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
        }
        const input = document.getElementById('userInput');
        if (input) {
            input.value = transcript;
            askAI();
        }
    };
    
    recognition.onerror = (event) => {
        response.innerText = `❌ Voice error: ${event.error}`;
    };
}

// ===== AI ANALYSIS BOT FUNCTIONS =====
let userAim = localStorage.getItem('userAim') || '';
let userApiKey = localStorage.getItem('userApiKey') || '';
let aiAnalysisInterval;

// Load aim and API key on page load
function loadAimAndApiKey() {
    userAim = localStorage.getItem('userAim') || '';
    userApiKey = localStorage.getItem('userApiKey') || '';
    
    const aimDisplay = document.getElementById('currentAimDisplay');
    const apiStatus = document.getElementById('apiKeyStatus');
    
    if (aimDisplay) {
        aimDisplay.textContent = userAim || 'Not set';
        aimDisplay.style.color = userAim ? 'var(--text-dark)' : '#ef4444';
    }
    
    if (apiStatus) {
        apiStatus.textContent = userApiKey ? '✅ Configured' : '❌ Not configured';
        apiStatus.style.color = userApiKey ? '#10b981' : '#ef4444';
    }
    
    const aimInput = document.getElementById('userAim');
    if (aimInput) aimInput.value = userAim;
    
    // Show initial welcome message
    const chatBox = document.getElementById('aiChat');
    if (chatBox && chatBox.children.length === 0) {
        const welcomeMsg = document.createElement('div');
        welcomeMsg.className = 'ai-message system';
        welcomeMsg.textContent = '👋 Welcome! Set your aim & API key below to start getting personalized suggestions.';
        chatBox.appendChild(welcomeMsg);
    }
    
    // Start periodic analysis if API key exists
    if (userApiKey && userAim) {
        startPeriodicAnalysis();
    }
}

// Save user's aim
function saveAim() {
    const aimInput = document.getElementById('userAim');
    if (!aimInput) return;
    
    userAim = aimInput.value.trim();
    if (!userAim) {
        alert('Please enter your aim!');
        return;
    }
    
    localStorage.setItem('userAim', userAim);
    const aimDisplay = document.getElementById('currentAimDisplay');
    if (aimDisplay) {
        aimDisplay.textContent = userAim;
        aimDisplay.style.color = 'var(--text-dark)';
    }
    
    // Start periodic analysis if API key is also configured
    if (userApiKey) {
        startPeriodicAnalysis();
    }
    
    alert('Aim saved! 🎯 AI will now analyze your progress toward this goal.');
}

// Save API key
function saveApiKey() {
    const keyInput = document.getElementById('userApiKey');
    if (!keyInput) return;
    
    userApiKey = keyInput.value.trim();
    if (!userApiKey) {
        alert('Please enter your API key!\n\nGet it from:\n• OpenAI: https://platform.openai.com/api-keys\n• Google Gemini: https://aistudio.google.com/app/apikey');
        return;
    }
    
    localStorage.setItem('userApiKey', userApiKey);
    const apiStatus = document.getElementById('apiKeyStatus');
    if (apiStatus) {
        apiStatus.textContent = '✅ Configured';
        apiStatus.style.color = '#10b981';
    }
    
    // Start periodic analysis if aim is also configured
    if (userAim) {
        startPeriodicAnalysis();
    }
    
    // Hide modal and remove blur
    try { hideApiKeySettings(); } catch (e) {}

    alert('API Key saved securely! 🔐\n\nAI Analysis is now active. I will:\n• Analyze your progress every 30 minutes\n• Give personalized suggestions\n• Track toward your goal');
}

// Show the API key modal and blur background
function showApiKeySettings() {
    const modal = document.getElementById('apiKeyModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    // Ensure UI reflects current values
    loadAimAndApiKey();
    const input = document.getElementById('userApiKey');
    if (input) input.focus();
}

// Hide the API key modal and remove blur
function hideApiKeySettings() {
    const modal = document.getElementById('apiKeyModal');
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.classList.remove('modal-open');
}

// Get system data for analysis
function getSystemData() {
    return {
        tasks: taskList || [],
        websiteStats: websiteStats || [],
        elapsedTime: elapsedTime,
        aim: userAim,
        blockedSites: JSON.parse(localStorage.getItem('ext_blockedSites') || '[]'),
        goal: JSON.parse(localStorage.getItem('ext_timeData') || '{}').goal || null
    };
}

// Add message to AI chat
function addAIMessage(text, isBot = true) {
    const chatBox = document.getElementById('aiChat');
    if (!chatBox) return;
    
    const msgDiv = document.createElement('div');
    msgDiv.className = `ai-message ${isBot ? 'bot' : 'user'}`;
    msgDiv.textContent = text;
    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Send message to AI and get analysis
async function sendAIMessage() {
    const input = document.getElementById('aiMessageInput');
    if (!input) return;
    
    const message = input.value.trim();
    if (!message) return;
    
    addAIMessage(message, false);
    input.value = '';
    
    if (!userApiKey) {
        addAIMessage('⚠️ Please configure your API key in the settings first!', true);
        return;
    }
    
    if (!userAim) {
        addAIMessage('⚠️ Please set your aim in the settings first!', true);
        return;
    }
    
    addAIMessage('Analyzing...', true);
    
    try {
        const systemData = getSystemData();
        const response = await callOpenAIAPI(message, systemData);
        
        // Remove "Analyzing..." message
        const msgs = document.querySelectorAll('.ai-message.bot');
        if (msgs.length > 0) {
            msgs[msgs.length - 1].textContent = response;
        }
    } catch (error) {
        addAIMessage(`❌ Error: ${error.message}`, true);
    }
}

// Call OpenAI API
async function callOpenAIAPI(userMessage, systemData) {
    // Proxy the request to the local server which holds the secret API key
    const resp = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aim: userAim, message: userMessage, systemData })
    });

    if (!resp.ok) {
        let errText = '';
        try {
            const errJson = await resp.json();
            errText = errJson.error || errJson.details || JSON.stringify(errJson);
        } catch (e) {
            try { errText = await resp.text(); } catch(e) { errText = '' }
        }
        throw new Error('Server analysis failed: ' + (errText || resp.statusText || resp.status));
    }
    const json = await resp.json();
    // server returns { text } for freeform messages
    return json.text || (json.raw ? json.raw : JSON.stringify(json));
}

// Start periodic analysis (every 30 minutes)
function startPeriodicAnalysis() {
    if (aiAnalysisInterval) clearInterval(aiAnalysisInterval);
    
    aiAnalysisInterval = setInterval(() => {
        if (userApiKey && userAim) {
            // Run analysis in background without showing alert
            getPeriodicAnalysis();
        }
    }, 30 * 60 * 1000); // Every 30 minutes
}

// Get periodic analysis without user interaction
async function getPeriodicAnalysis() {
    try {
        const systemData = getSystemData();
        const analysisPrompt = `You are a productivity coach. User's aim: "${userAim}"\n\nQuick analysis of their progress:\n- Tasks: ${systemData.tasks.length}\n- Time spent: ${Math.floor(systemData.elapsedTime / 60000)}/${systemData.goal ? systemData.goal.time : '?'} minutes\n- Blocked sites: ${systemData.blockedSites.length}\n\nGive ONE specific improvement suggestion in under 50 words.`;
        
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: analysisPrompt }],
                max_tokens: 100,
                temperature: 0.7
            })
        });
        
        if (response.ok) {
            const data = await response.json();
            const suggestion = data.choices[0].message.content;
            // Add to chat silently
            const chatBox = document.getElementById('aiChat');
            if (chatBox) {
                const msgDiv = document.createElement('div');
                msgDiv.className = 'ai-message bot';
                msgDiv.innerHTML = `<strong>💡 Suggestion from AI:</strong> ${suggestion}`;
                chatBox.appendChild(msgDiv);
                chatBox.scrollTop = chatBox.scrollHeight;
            }
        }
    } catch (error) {
        console.log('Periodic analysis skipped:', error.message);
    }
}

// Run automatic AI analysis
async function runAIAnalysis() {
    if (!userApiKey) {
        alert('⚠️ Please configure your API key first!');
        return;
    }
    
    if (!userAim) {
        alert('⚠️ Please set your aim first!');
        return;
    }
    
    addAIMessage('📊 Analyzing your progress, tasks and web usage...', true);
    
    try {
        const systemData = getSystemData();
        const resp = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ aim: userAim, tasks: taskList, systemData })
        });
        if (!resp.ok) {
            let errText = '';
            try { const errJson = await resp.json(); errText = errJson.error || errJson.details || JSON.stringify(errJson); } catch(e) { try { errText = await resp.text(); } catch{} }
            throw new Error('Server analysis failed: ' + (errText || resp.statusText || resp.status));
        }
        const json = await resp.json();
        const analysis = json.text || (json.raw ? json.raw : JSON.stringify(json));

        const msgs = document.querySelectorAll('.ai-message.bot');
        if (msgs.length > 0) msgs[msgs.length - 1].textContent = analysis;
    } catch (error) {
        addAIMessage(`❌ Analysis failed: ${error.message}`, true);
    }
}

// Handle AI input keypress
function handleAIInput(event) {
    if (event.key === 'Enter') {
        sendAIMessage();
    }
}

// Wire up settings button handlers when DOM is ready
// Settings are now handled in main DOMContentLoaded event above




























































