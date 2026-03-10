console.log("🎓 LockDown Student Script Loaded");

const BACKEND = "https://learning.edutechindia.com/browser";
const WINDOWS_INSTALLER = "https://learning.edutechindia.com/browser/installer/EdutechLockDownBrowser.exe";
const MAC_INSTALLER = "https://learning.edutechindia.com/browser/installer/EdutechLockDownBrowser.dmg";

function getPlatformName() {
  const d = navigator.userAgentData;
  if (d && typeof d.platform === "string") return d.platform;
  return navigator.platform || "";
}

function getInstallerURL() {
  const p = getPlatformName().toLowerCase();
  if (p.includes("mac")) return MAC_INSTALLER;
  return WINDOWS_INSTALLER;
}

/* ----------------------------------------
   Open LockDown Protocol
---------------------------------------- */
function openLockDown(url, password) {
  window.location.href =
    `lockdown://open?url=${encodeURIComponent(url)}&password=${encodeURIComponent(password || "")}`;
}

/* ----------------------------------------
   Remove Popup
---------------------------------------- */
function removePopup() {
  const existing = document.getElementById("lockdown-ui");
  if (existing) existing.remove();
  popupVisible = false;
}

/* ----------------------------------------
   Premium Popup UI
---------------------------------------- */
function showLockdownUI(password) {

  if (popupVisible) return;
  popupVisible = true;

  const overlay = document.createElement("div");
  overlay.id = "lockdown-ui";

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    backdrop-filter: blur(6px);
    background: rgba(0,0,0,0.55);
    z-index: 999999999;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Segoe UI', sans-serif;
    animation: fadeIn .3s ease;
  `;

  overlay.innerHTML = `
    <div style="
      width: 460px;
      background: white;
      border-radius: 14px;
      padding: 40px;
      text-align: center;
      box-shadow: 0 20px 45px rgba(0,0,0,0.25);
      animation: slideUp .35s ease;
    ">

      <div style="
        width: 72px;
        height: 72px;
        margin: 0 auto 20px;
        border-radius: 50%;
        background: linear-gradient(135deg,#1a237e,#3949ab);
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:32px;
        color:white;
        animation: pulse 1.8s infinite;
      ">
        🔒
      </div>

      <h2 style="margin:0;font-weight:600;">
        Secure Exam Environment Required
      </h2>

      <p style="margin-top:14px;color:#555;font-size:14px;line-height:1.6;">
        This assessment must be accessed using the LockDown Browser.
      </p>

      <button id="ldb-install"
        style="
          width:100%;
          margin-top:28px;
          padding:14px;
          border:none;
          border-radius:8px;
          font-size:15px;
          font-weight:600;
          background: linear-gradient(135deg,#1a237e,#3949ab);
          color:white;
          cursor:pointer;
        ">
        Install LockDown Browser
      </button>

      <button id="ldb-open"
        style="
          width:100%;
          margin-top:14px;
          padding:14px;
          border:none;
          border-radius:8px;
          font-size:15px;
          font-weight:600;
          background:#2e7d32;
          color:white;
          cursor:pointer;
        ">
        Open LockDown Browser
      </button>

      <div style="margin-top:18px;font-size:12px;color:#888;">
        Powered by EduTech Secure System
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  /* Animations */
  const style = document.createElement("style");
  style.textContent = `
    @keyframes fadeIn {
      from { opacity:0 }
      to { opacity:1 }
    }
    @keyframes slideUp {
      from { transform: translateY(20px); opacity:0 }
      to { transform: translateY(0); opacity:1 }
    }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(57,73,171,0.6); }
      70% { box-shadow: 0 0 0 18px rgba(57,73,171,0); }
      100% { box-shadow: 0 0 0 0 rgba(57,73,171,0); }
    }
  `;
  document.head.appendChild(style);

  document.getElementById("ldb-install").onclick = () => {
    window.location.href = getInstallerURL();
  };

  document.getElementById("ldb-open").onclick = () => {
    openLockDown(location.href, password);
  };
}

/* ----------------------------------------
   Check LockDown Status
---------------------------------------- */
async function checkLockDown() {

  const url = new URL(location.href);

  // Only quiz summary page
  if (!url.pathname.includes("quiz_summary.d2l")) {
    removePopup();
    return;
  }

  const quizId = url.searchParams.get("qi");
  if (!quizId) {
    removePopup();
    return;
  }

  try {
    const res = await fetch(
      `${BACKEND}/get_quiz_password?quiz_id=${quizId}`,
      { headers: { Accept: "application/json" } }
    );

    if (!res.ok) return;

    const data = await res.json();

    console.log("🔍 LockDown API Response:", data);

    if (!data.success) {
      removePopup();
      return;
    }

    // 🔥 CRITICAL FIX
    if (Number(data.lockdown_enabled) === 1) {
      showLockdownUI(data.password || "");
    } else {
      console.log("🚫 LockDown disabled");
      removePopup();
    }

  } catch (err) {
    console.error("LockDown fetch failed:", err);
  }
}

/* ----------------------------------------
   Run On Page Load
---------------------------------------- */
window.addEventListener("load", () => {
  setTimeout(checkLockDown, 800);
});