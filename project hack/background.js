let activeDomain = null;
let startTime = null;

// Ensure state is restored if the Service Worker woke up
chrome.runtime.onStartup.addListener(() => {
    chrome.storage.local.get(["activeDomain"], (res) => {
        activeDomain = res.activeDomain || null;
        startTime = Date.now();
    });
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
    const tab = await chrome.tabs.get(activeInfo.tabId);
    handleTab(tab);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (tab.active && changeInfo.status === "complete") {
        handleTab(tab);
    }
});

// CRITICAL: Handle when the window loses focus (user switches to Excel, etc.)
chrome.windows.onFocusChanged.addListener((windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        saveTime();
        activeDomain = null;
    } else {
        chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
            if (tabs[0]) handleTab(tabs[0]);
        });
    }
});

function handleTab(tab) {
    if (!tab.url || !tab.url.startsWith("http")) {
        saveTime();
        activeDomain = null;
        return;
    }

    const url = new URL(tab.url);
    const newDomain = url.hostname;

    if (newDomain !== activeDomain) {
        saveTime(); // Close previous session
        activeDomain = newDomain;
        startTime = Date.now();
        // Persist the domain so if the worker sleeps, we know what we were tracking
        chrome.storage.local.set({ activeDomain: newDomain });
    }
    checkBlocked(activeDomain, tab.id);
}

function saveTime() {
    if (!activeDomain || !startTime) return;

    const duration = Date.now() - startTime;
    const domainToSave = activeDomain; // Capture in closure

    chrome.storage.local.get(["timeData", "today"], (res) => {
        let data = res.timeData || {};
        const todayStr = new Date().toDateString();

        // Daily reset logic
        if (res.today !== todayStr) {
            data = {};
            chrome.storage.local.set({ today: todayStr });
        }

        data[domainToSave] = (data[domainToSave] || 0) + duration;

        chrome.storage.local.set({ timeData: data }, () => {
            checkGoal(data[domainToSave]);
        });
    });

    startTime = Date.now(); 
}

setInterval(saveTime, 5000);