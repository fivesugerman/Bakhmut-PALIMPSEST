// UCL, Bartlett, RC5 | PALIMPSEST: BAKHMUT
import { AuthApi, auth, db, FsApi } from "../firebase/firebaseClient.js";

// 初始化图标
if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
}

// 1. 获取 URL 参数与状态
const qs = new URLSearchParams(window.location.search);
const room = qs.get("room");
const isPublic = qs.get("public") === "1";

// 2. 抓取 UI 元素 (确保与 CSS 类名一致)
const panelToolbar = document.querySelector(".panel.toolbar");
// 这里的 .sliders 对应你放置滑块的面板，.chat-container 对应聊天面板
const panelSliders = document.querySelector(".panel.sliders"); 
const panelChat = document.querySelector(".panel.chat-container"); 

/**
 * 切换面板显示/隐藏
 * 配合 CSS 中的 transition 实现平滑效果
 */
function togglePanel(el) {
    if (!el) return;
    // 使用 classList 切换，CSS 中应定义 .hidden { display: none !important; } 或 opacity: 0
    el.classList.toggle("hidden");
}

// 3. 绑定侧边栏与快捷键交互
const btnToggleToolbar = document.getElementById("btnToggleToolbar");
const btnToggleParams = document.getElementById("btnToggleParams");
const btnToggleChat = document.getElementById("btnToggleChat");

if (btnToggleToolbar) btnToggleToolbar.onclick = () => togglePanel(panelToolbar);
if (btnToggleParams) btnToggleParams.onclick = () => togglePanel(panelSliders);
if (btnToggleChat) btnToggleChat.onclick = () => togglePanel(panelChat);

// 苹果风格快捷键：数字键快速切换面板
window.addEventListener("keydown", (e) => {
    // 如果正在输入文字，则不触发快捷键
    if (e.target && (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT")) return;
    
    switch(e.key) {
        case "1": togglePanel(panelToolbar); break;
        case "2": togglePanel(panelSliders); break;
        case "3": togglePanel(panelChat); break;
    }
});

// 4. 返回导航逻辑
const btnBack = document.getElementById("btnBack");
if (btnBack) {
    btnBack.onclick = () => {
        // 如果是公开链接，返回首页；否则返回项目大厅
        window.location.href = isPublic ? "../index.html" : "../library/library.html";
    };
}

/**
 * 验证该地块是否存在于 Firebase 中
 */
async function ensureSpaceExists(uid, roomKey) {
    const ref = FsApi.doc(db, "users", uid, "spaces", roomKey);
    const snap = await FsApi.getDoc(ref);
    return snap.exists();
}

// 5. 身份验证与 3D 场景启动流
AuthApi.onAuthStateChanged(auth, async (user) => {
    // 安全检查：如果没有房间号，直接踢回大厅
    if (!room) {
        window.location.replace(isPublic ? "../index.html" : "../library/library.html");
        return;
    }

    if (isPublic) {
        // 公开测试模式：如果没登录，自动进行匿名登录
        if (!user) {
            try {
                await AuthApi.signInAnonymously();
            } catch (e) {
                console.warn("Public Mode: Anonymous sign-in failed", e);
            }
        }
        startThreeScene(user?.uid || "public_user");
        return;
    }

    // 私有模式：必须登录且拥有该房间权限
    if (!user) {
        window.location.replace("../index.html");
        return;
    }

    const ok = await ensureSpaceExists(user.uid, room);
    if (!ok) {
        console.error("Space not found or permission denied.");
        window.location.replace("../library/library.html");
        return;
    }

    startThreeScene(user.uid);
});

/**
 * 正式启动 3D 环境
 * 传递 room 和 uid 变量给 three.js
 */
async function startThreeScene(uid) {
    console.log(`Starting PALIMPSEST Terminal: Room[${room}] User[${uid}]`);
    
    // 将变量挂载到全局，方便 three.js 获取
    window.currentRoom = room;
    window.currentUser = uid;

    try {
        await import("./three.js");
    } catch (err) {
        console.error("Failed to load 3D engine:", err);
    }
}