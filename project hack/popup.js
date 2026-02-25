function format(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function loadData() {
    chrome.storage.local.get(["timeData"], (res) => {
        const data = res.timeData || {};
        const list = document.getElementById("list");
        list.innerHTML = "";

        const sorted = Object.entries(data)
            .filter(([_, time]) => time > 1000) // Only show sites visited for > 1s
            .sort((a, b) => b[1] - a[1]);

        if (sorted.length === 0) {
            list.innerHTML = "<p style='text-align:center'>No data tracked yet.</p>";
        }

        sorted.forEach(([domain, time]) => {
            const div = document.createElement("div");
            div.className = "item";
            div.innerHTML = `<strong>${domain}</strong>: ${format(time)}`;
            list.appendChild(div);
        });

        if (typeof drawChart === "function") {
            drawChart(sorted.slice(0, 5));
        }
    });
}

document.getElementById("reset").onclick = () => {
    if(confirm("Reset all data for today?")) {
        chrome.storage.local.set({ timeData: {} }, loadData);
    }
};

document.getElementById("addBlock").onclick = () => {
    const input = document.getElementById("blockInput");
    const site = input.value.trim().toLowerCase();
    if (!site) return;

    chrome.storage.local.get(["blocked"], res => {
        let blocked = res.blocked || [];
        if (!blocked.includes(site)) {
            blocked.push(site);
            chrome.storage.local.set({ blocked }, () => {
                input.value = "";
                alert(`${site} added to blocklist`);
            });
        }
    });
};

document.getElementById("setGoal").onclick = () => {
    const mins = document.getElementById("goalInput").value;
    if (mins > 0) {
        const goal = mins * 60000;
        chrome.storage.local.set({ goal }, () => alert("Goal saved!"));
    }
};

document.getElementById("darkToggle").onclick = () => {
    document.body.classList.toggle("dark");
};

document.addEventListener("DOMContentLoaded", loadData);