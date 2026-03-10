console.log("🔥 Instructor LockDown Panel Loaded ");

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

function deepSelector(selector) {
    let stack = [document];
    while (stack.length) {
        const node = stack.pop();
        try {
            let found = node.querySelector(selector);
            if (found) return found;
        } catch {}
        if (node.shadowRoot) stack.push(node.shadowRoot);
        if (node.children) stack.push(...node.children);
    }
    return null;
}

function readValue(id) {
    const el = deepSelector(`d2l-input-text#${id}`);
    if (!el) return null;

    const shadow = el.shadowRoot;
    if (shadow) {
        let input = shadow.querySelector("input");
        if (input) return input.value.trim();
    }
    return el.getAttribute("value");
}

(async function () {
    const { quizId, courseId } = extractIds();
    if (!quizId || !courseId) return console.log("❌ Unable to extract IDs");

    setInterval(async () => {
        const quizTitle = readValue("quiz-name");
        const password = readValue("password-input");

        console.log("👀 Scan:", { quizTitle, password });

        if (!password) return;

        const payload = {
            type: "SAVE_QUIZ",
            quiz_id: quizId,
            course_id: courseId,
            quiz_title: quizTitle || "",
            password
        };

        chrome.runtime.sendMessage(payload);

    }, 1500);
})();
