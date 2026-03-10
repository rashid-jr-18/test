console.log("🔥 Instructor LockDown Panel Loaded");

const API_BASE = "https://learning.edutechindia.com/browser";

let initialized = false;
let uiInterval = null;

/* ----------------------------------------
   Extract Quiz & Course IDs
---------------------------------------- */
function extractIds() {
    const url = new URL(location.href);
    const opt = url.searchParams.get("optOutUrl");
    if (!opt) return {};

    const decoded = decodeURIComponent(opt);

    return {
        quizId: decoded.match(/qi=(\d+)/)?.[1] || null,
        courseId: decoded.match(/ou=(\d+)/)?.[1] || null
    };
}

/* ----------------------------------------
   Deep Shadow DOM Search
---------------------------------------- */
function deepFind(selector) {
    let stack = [document];
    while (stack.length) {
        const node = stack.pop();
        try {
            const found = node.querySelector(selector);
            if (found) return found;
        } catch {}
        if (node.shadowRoot) stack.push(node.shadowRoot);
        if (node.children) stack.push(...node.children);
    }
    return null;
}

function readValue(id) {
    const el = deepFind(`d2l-input-text#${id}`);
    if (!el) return "";
    if (el.shadowRoot) {
        const input = el.shadowRoot.querySelector("input");
        return input?.value?.trim() || "";
    }
    return el.getAttribute("value") || "";
}

/* ----------------------------------------
   Floating Lock Button
---------------------------------------- */
function buildFloatingIcon() {
    if (document.getElementById("ldb-fab")) return;

    const fab = document.createElement("div");
    fab.id = "ldb-fab";
    fab.innerHTML = "🔒";

    fab.style.cssText = `
        position: fixed;
        bottom: 28px;
        right: 28px;
        width: 64px;
        height: 64px;
        background: linear-gradient(135deg,#1a237e,#3949ab);
        color: white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 30px;
        cursor: pointer;
        z-index: 999999999;
        box-shadow: 0 12px 28px rgba(0,0,0,0.25);
        transition: all .25s ease;
    `;

    fab.onmouseenter = () => {
        fab.style.transform = "scale(1.1)";
        fab.style.boxShadow = "0 18px 35px rgba(0,0,0,0.35)";
    };

    fab.onmouseleave = () => {
        fab.style.transform = "scale(1)";
        fab.style.boxShadow = "0 12px 28px rgba(0,0,0,0.25)";
    };

    fab.onclick = togglePanel;

    document.body.appendChild(fab);
}

/* ----------------------------------------
   Build Premium Panel
---------------------------------------- */
function buildPanel() {

    if (document.getElementById("ldb-panel")) return;

    const panel = document.createElement("div");
    panel.id = "ldb-panel";
    panel.dataset.visible = "false";

    panel.style.cssText = `
        position: fixed;
        top: 0;
        right: -420px;
        width: 400px;
        height: 100vh;
        background: #ffffff;
        font-family: 'Segoe UI', sans-serif;
        z-index: 999999998;
        box-shadow: -8px 0 30px rgba(0,0,0,0.18);
        transition: right .35s ease;
        display: flex;
        flex-direction: column;
    `;

    panel.innerHTML = `
        <div style="
            padding: 28px;
            background: linear-gradient(135deg,#1a237e,#3949ab);
            color: white;
        ">
            <h2 style="margin:0;font-weight:600;">LockDown Browser</h2>
            <div style="font-size:13px;opacity:.8;margin-top:6px;">
                Secure Exam Enforcement
            </div>
        </div>

        <div style="padding:28px;flex:1;overflow:auto;">

            <div style="margin-bottom:24px;">
                <div style="font-size:13px;color:#666;">Status</div>
                <div id="ldb-status"
                     style="margin-top:6px;font-weight:600;
                            padding:6px 14px;
                            display:inline-block;
                            border-radius:20px;
                            background:#f5f5f5;">
                    Disabled
                </div>
            </div>

            <div style="margin-bottom:24px;">
                <div style="font-size:13px;color:#666;">Quiz</div>
                <div id="ldb-quiz"
                     style="margin-top:6px;font-weight:500;color:#333;">
                    —
                </div>
            </div>

            <div style="margin-bottom:24px;">
                <div style="font-size:13px;color:#666;">Password</div>
                <div id="ldb-pass"
                     style="margin-top:6px;font-weight:500;color:#333;">
                    —
                </div>
            </div>

            <div style="
                display:flex;
                align-items:center;
                justify-content:space-between;
                margin-top:35px;
            ">
                <span style="font-weight:500;">Enable LockDown</span>

                <label class="ldb-switch">
                    <input type="checkbox" id="ldb-toggle">
                    <span class="ldb-slider"></span>
                </label>
            </div>

            <button id="ldb-save"
                style="
                    margin-top:35px;
                    width:100%;
                    padding:15px;
                    border:none;
                    border-radius:10px;
                    font-size:15px;
                    font-weight:600;
                    background: linear-gradient(135deg,#1a237e,#3949ab);
                    color:white;
                    cursor:pointer;
                    transition:.25s;
                ">
                Save Settings
            </button>

            <div style="margin-top:15px;font-size:12px;color:#888;">
                Last Saved:
                <span id="ldb-sync">—</span>
            </div>
        </div>
    `;

    document.body.appendChild(panel);

    /* Modern Toggle CSS */
    const style = document.createElement("style");
    style.textContent = `
        .ldb-switch {
            position: relative;
            width: 52px;
            height: 26px;
        }

        .ldb-switch input {
            opacity: 0;
            width: 0;
            height: 0;
        }

        .ldb-slider {
            position: absolute;
            cursor: pointer;
            inset: 0;
            background: #ccc;
            border-radius: 26px;
            transition: .3s;
        }

        .ldb-slider:before {
            content: "";
            position: absolute;
            height: 20px;
            width: 20px;
            left: 3px;
            bottom: 3px;
            background: white;
            border-radius: 50%;
            transition: .3s;
        }

        .ldb-switch input:checked + .ldb-slider {
            background: #2e7d32;
        }

        .ldb-switch input:checked + .ldb-slider:before {
            transform: translateX(26px);
        }
    `;
    document.head.appendChild(style);
}

/* ----------------------------------------
   Slide Toggle
---------------------------------------- */
function togglePanel() {
    const panel = document.getElementById("ldb-panel");
    const open = panel.dataset.visible === "true";

    panel.style.right = open ? "-420px" : "0";
    panel.dataset.visible = open ? "false" : "true";
}

/* ----------------------------------------
   UI Loop
---------------------------------------- */
function uiLoop() {

    const quizTitle = readValue("quiz-name");
    const password = readValue("password-input");
    const toggle = document.getElementById("ldb-toggle");

    if (!toggle) return;

    document.getElementById("ldb-quiz").textContent =
        quizTitle || "—";

    if (toggle.checked) {
        document.getElementById("ldb-status").textContent = "Enabled";
        document.getElementById("ldb-status").style.background = "#e8f5e9";
        document.getElementById("ldb-status").style.color = "#2e7d32";
        document.getElementById("ldb-pass").textContent =
            password ? "••••••" : "Not Set";
    } else {
        document.getElementById("ldb-status").textContent = "Disabled";
        document.getElementById("ldb-status").style.background = "#f5f5f5";
        document.getElementById("ldb-status").style.color = "#777";
        document.getElementById("ldb-pass").textContent = "—";
    }
}

/* ----------------------------------------
   Save
---------------------------------------- */
async function saveToDB(quizId, courseId) {

    const enabled =
        document.getElementById("ldb-toggle").checked;

    const password = readValue("password-input");
    const quizTitle = readValue("quiz-name");

    await fetch(`${API_BASE}/save_quiz_password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            quiz_id: quizId,
            course_id: courseId,
            quiz_title: quizTitle || "",
            password: password || "",
            lockdown_enabled: enabled ? 1 : 0
        })
    });

    document.getElementById("ldb-status").textContent = "Saved ✅";
    document.getElementById("ldb-sync").textContent =
        new Date().toLocaleString();
}

/* ----------------------------------------
   INIT (SAFE)
---------------------------------------- */
function initLockDown() {

    if (initialized) return;

    const { quizId, courseId } = extractIds();
    if (!quizId || !courseId) return;

    buildPanel();
    buildFloatingIcon();

    document
        .getElementById("ldb-save")
        .addEventListener("click", () =>
            saveToDB(quizId, courseId)
        );

    uiInterval = setInterval(uiLoop, 1200);

    initialized = true;

    console.log("✅ LockDown UI Initialized");
}

window.addEventListener("load", () => {
    setTimeout(initLockDown, 1000);
});
