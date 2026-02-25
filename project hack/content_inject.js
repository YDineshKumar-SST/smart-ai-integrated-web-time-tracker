
function syncToPageStorage() {
    try {
        chrome.storage.local.get(["timeData","blocked","goal"], (res) => {
            try {
                window.localStorage.setItem('ext_timeData', JSON.stringify(res.timeData || {}));
                window.localStorage.setItem('ext_blocked', JSON.stringify(res.blocked || []));
                window.localStorage.setItem('ext_goal', String(res.goal || 0));
                const ts = new Date().toISOString();
                window.localStorage.setItem('ext_lastSync', ts);
                window.postMessage({ source: 'ext_sync', timestamp: ts, payload: res }, '*');
            } catch (e) {
                console.warn('content_inject: failed to write page localStorage', e);
            }
        });
    } catch (err) {
        console.warn('content_inject: chrome.storage not available', err);
    }
}

syncToPageStorage();

if (chrome && chrome.storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local' && (changes.timeData || changes.blocked || changes.goal)) {
            syncToPageStorage();
        }
    });
}

setInterval(syncToPageStorage, 5000);
