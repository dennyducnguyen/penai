import { WORKFLOWS_UI } from "./ui-workflows.js";
import { DATABASE_UI } from "./ui-database.js";
import { CHAT_UI } from "./ui-chat.js";
import { LIBRARY_EDITOR_UI } from "./ui-library-editor.js";

/**
 * Web UI PenAI — Dashboard SPA (vanilla, inline, không cần build step).
 * Sidebar nhiều mục bao phủ mọi subsystem. Hash router (#/section).
 */
export const INDEX_HTML = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%%BRAND_NAME%%</title>
<link rel="icon" href="%%BRAND_LOGO%%">
<style>
  /* Nền/chữ trung tính. Màu thương hiệu (--accent, --accent2, --star, nền trang đăng nhập)
     do máy chủ chèn theo khối branding trong file cấu hình (apps/server/src/branding.ts). */
  :root { color-scheme: light dark; --border:#8883; --bg:#fff; --fg:#0f172a; --side:#f3f6fb; --card:#fff; }
  @media (prefers-color-scheme: dark) { :root { --bg:#0b1220; --fg:#e5ecf6; --side:#0f172a; --card:#111a2e; --border:#ffffff22; } }
  %%BRAND_CSS%%
  * { box-sizing: border-box; }
  html { height: 100%; -webkit-text-size-adjust: 100%; }
  body { font-family: system-ui, sans-serif; margin: 0; height: 100vh; height: var(--app-h, 100dvh); overflow: hidden; display: flex; flex-direction: column; background: var(--bg); color: var(--fg); }
  a { color: var(--accent2); }
  input, textarea, select, button { font: inherit; padding: 8px 10px; border-radius: 8px; border: 1px solid var(--border); background: rgba(128,128,128,.08); color: inherit; }
  input:focus, textarea:focus, select:focus { outline: 2px solid var(--accent); }
  button { cursor: pointer; border: 0; background: var(--accent); color: #fff; font-weight: 500; }
  button.ghost { background: transparent; border: 1px solid var(--border); color: inherit; font-weight: 400; }
  button.sm { padding: 4px 9px; font-size: .82rem; }
  button:disabled { opacity: .5; cursor: not-allowed; }
  header { display: flex; align-items: center; gap: 12px; padding: 10px 16px; border-bottom: 1px solid var(--border); }
  header h1 { font-size: 1.05rem; margin: 0; display: flex; align-items: center; gap: 8px; }
  header h1 .brand-logo { width: 26px; height: 26px; border-radius: 6px; }
  header .grow { flex: 1; }
  .layout { flex: 1; display: flex; min-height: 0; }
  nav.side { width: 210px; background: var(--side); border-right: 1px solid var(--border); overflow-y: auto; padding: 8px; flex-shrink: 0; }
  nav.side a { display: flex; align-items: center; gap: 9px; padding: 8px 11px; border-radius: 8px; text-decoration: none; color: inherit; font-size: .9rem; margin-bottom: 1px; }
  nav.side a:hover { background: rgba(128,128,128,.12); }
  nav.side a.active { background: var(--accent); color: #fff; }
  nav.side .grp { font-size: .68rem; text-transform: uppercase; opacity: .5; padding: 12px 11px 4px; letter-spacing: .04em; }
  main { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 20px 24px; }
  /* Trang chiếm trọn khung (Chat, Inbox): chỉ vùng tin nhắn cuộn, cả trang đứng yên */
  main.fill { display: flex; flex-direction: column; overflow: hidden; padding: 0; }
  main.fill.pad { padding: 16px 20px 12px; }
  .nav-toggle { display: none; background: transparent; border: 1px solid var(--border); color: inherit; padding: 5px 10px; font-size: 1.1rem; line-height: 1; }
  .nav-back { display: none; }
  nav.side .mob { display: none; }
  #toastBox { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%) translateY(20px); z-index: 1000; max-width: min(520px, 92vw); padding: 10px 16px; border-radius: 12px; background: #111827ee; color: #fff; font-size: .9rem; box-shadow: 0 10px 30px #0005; opacity: 0; pointer-events: none; transition: opacity .18s, transform .18s; }
  #toastBox.on { opacity: 1; transform: translateX(-50%); }
  #toastBox.err { background: #b91c1cee; }
  .quick { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; margin-bottom: 14px; }
  .quick a { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--card); text-decoration: none; color: inherit; font-weight: 500; }
  .quick a:hover { border-color: var(--accent2); }
  .quick a span { font-size: 1.3rem; }
  .stat.link { cursor: pointer; } .stat.link:hover { border-color: var(--accent2); }
  @media (max-width: 760px) {
    header { padding: 8px 10px; gap: 8px; }
    header h1 { font-size: 1rem; }
    .nav-toggle { display: inline-flex; }
    #wsinfo, #who, #btnPass, #btnLogout { display: none !important; }
    .user-badge > span:last-child { display: none; }
    nav.side { position: fixed; z-index: 60; top: 0; bottom: 0; left: 0; width: 80%; max-width: 300px; transform: translateX(-105%); transition: transform .22s ease; box-shadow: 0 0 40px #0006; padding-top: max(8px, env(safe-area-inset-top)); padding-bottom: max(8px, env(safe-area-inset-bottom)); }
    body.nav-open nav.side { transform: none; }
    body.nav-open .nav-back { display: block; position: fixed; inset: 0; z-index: 55; background: #0006; }
    nav.side a { padding: 11px 12px; font-size: .95rem; }
    nav.side .mob { display: flex; }
    main { padding: 12px 12px 24px; }
    main.fill.pad { padding: 10px 10px 8px; }
    h2.page { font-size: 1.15rem; }
    .sub { font-size: .82rem; margin-bottom: 10px; }
    .card { padding: 12px; overflow-x: auto; }
    input, textarea, select { font-size: 16px; }
    .row > input, .row > select, .row > textarea { min-width: 0; }
    dialog { width: 96vw !important; max-width: 96vw !important; padding: 14px !important; max-height: 92dvh; }
    .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .stat { padding: 10px 12px; } .stat .n { font-size: 1.4rem; }
    .quick { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    #toastBox { bottom: max(16px, env(safe-area-inset-bottom)); }
  }
  h2.page { margin: 0 0 4px; font-size: 1.3rem; }
  .sub { opacity: .6; font-size: .88rem; margin-bottom: 16px; }
  .card { border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-bottom: 14px; background: var(--card); }
  .card h3 { margin: 0 0 10px; font-size: .98rem; }
  .upg-cl h2 { font-size: 1rem; margin: 14px 0 6px; } .upg-cl h3 { font-size: .92rem; } .upg-cl ul { padding-left: 18px; }
  .row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .row > input, .row > select, .row > textarea { flex: 1; min-width: 130px; }
  .memory-textarea { display: block; width: 100%; min-height: 180px; resize: vertical; line-height: 1.5; }
  .memory-meta { display: grid; grid-template-columns: minmax(160px,.8fr) minmax(120px,.5fr) minmax(220px,1fr) auto; gap: 10px; align-items: end; margin-top: 10px; }
  .memory-meta label { margin-top: 0; }
  .memory-meta input, .memory-meta select { width: 100%; }
  .memory-edit-dialog { width: 780px; max-width: 94vw; padding: 20px; }
  .memory-edit-dialog .memory-textarea { min-height: 260px; }
  .dialog-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 14px; }
  @media (max-width: 760px) { .memory-meta { grid-template-columns: 1fr; } .memory-meta button { width: 100%; } }
  label { font-size: .8rem; opacity: .75; display: block; margin: 8px 0 3px; }
  .muted { opacity: .6; font-size: .85rem; }
  .err { color: #ef4444; } .ok { color: #22c55e; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 8px 9px; border-bottom: 1px solid var(--border); font-size: .88rem; vertical-align: top; }
  th { font-weight: 600; opacity: .7; font-size: .78rem; text-transform: uppercase; }
  code { background: rgba(128,128,128,.15); padding: 1px 5px; border-radius: 5px; font-size: .84em; }
  .pill { display: inline-block; padding: 1px 8px; border-radius: 999px; font-size: .72rem; border: 1px solid var(--border); }
  .stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; }
  .stat { border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; background: var(--card); }
  .stat .n { font-size: 1.8rem; font-weight: 700; }
  .stat .l { opacity: .6; font-size: .82rem; }
  /* chat */
  #chatWrap { display: flex; flex-direction: column; height: calc(100vh - 130px); }
  #log { flex: 1; overflow: auto; display: flex; flex-direction: column; gap: 10px; padding: 4px; }
  .msg { padding: 9px 13px; border-radius: 12px; max-width: 80%; white-space: pre-wrap; word-break: break-word; }
  .msg.user { align-self: flex-end; background: var(--accent); color: #fff; }
  .msg.bot { align-self: flex-start; background: rgba(128,128,128,.16); white-space: normal; line-height: 1.5; }
  .msg.bot > :first-child { margin-top: 0; } .msg.bot > :last-child { margin-bottom: 0; }
  .msg.bot p { margin: 0 0 .6em; }
  .msg.bot h1, .msg.bot h2, .msg.bot h3, .msg.bot h4 { margin: .7em 0 .35em; line-height: 1.3; }
  .msg.bot h1 { font-size: 1.2rem; } .msg.bot h2 { font-size: 1.1rem; } .msg.bot h3 { font-size: 1rem; } .msg.bot h4 { font-size: .95rem; }
  .msg.bot ul, .msg.bot ol { margin: .3em 0 .6em; padding-left: 1.5em; }
  .msg.bot li { margin: .15em 0; }
  .msg.bot li > ul, .msg.bot li > ol { margin: .15em 0; }
  .msg.bot pre { background: rgba(0,0,0,.28); color: #e5ecf6; padding: 10px 12px; border-radius: 8px; overflow-x: auto; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .82rem; line-height: 1.45; margin: .5em 0; white-space: pre; }
  .msg.bot pre code { background: transparent; padding: 0; font-size: inherit; }
  .msg.bot code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .msg.bot blockquote { margin: .5em 0; padding: 4px 12px; border-left: 3px solid var(--accent2); opacity: .85; }
  .msg.bot table { width: auto; margin: .5em 0; border: 1px solid var(--border); font-size: .85rem; }
  .msg.bot th, .msg.bot td { padding: 5px 9px; border: 1px solid var(--border); text-transform: none; opacity: 1; font-size: .85rem; }
  .msg.bot th { background: rgba(128,128,128,.12); font-weight: 600; }
  .msg.bot hr { border: 0; border-top: 1px solid var(--border); margin: .8em 0; }
  .msg.bot a { word-break: break-all; }
  .msg.bot img { max-width: 100%; border-radius: 8px; }
  .msg.tool { align-self: flex-start; font-family: ui-monospace, monospace; font-size: .76rem; opacity: .7; background: rgba(128,128,128,.1); }
  .chatbar { display: flex; gap: 8px; padding-top: 10px; align-items: center; }
  .chatbar input[type=text] { flex: 1; }
  .chatbar .clip { background: transparent; border: 1px solid var(--border); color: inherit; font-size: 1.05rem; padding: 7px 10px; }
  .chatbar .clip:hover { background: rgba(128,128,128,.12); }
  #pend { display: flex; flex-wrap: wrap; gap: 6px; padding-top: 8px; }
  #pend:empty { display: none; }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; border: 1px solid var(--border); border-radius: 999px; font-size: .8rem; background: rgba(128,128,128,.1); max-width: 260px; }
  .chip img { width: 26px; height: 26px; object-fit: cover; border-radius: 6px; }
  .chip .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .chip .x { cursor: pointer; opacity: .6; padding: 0 2px; } .chip .x:hover { opacity: 1; }
  .chip a { color: inherit; text-decoration: none; }
  .msg .atts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .msg.user .chip { background: rgba(255,255,255,.18); border-color: rgba(255,255,255,.35); color: #fff; }
  .msg.user .atts img.thumb { max-width: 220px; max-height: 180px; border-radius: 10px; display: block; }
  .files { align-self: flex-start; display: flex; flex-wrap: wrap; gap: 8px; max-width: 80%; }
  .fcard { display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--card); text-decoration: none; color: inherit; font-size: .85rem; }
  .fcard:hover { border-color: var(--accent2); }
  .fcard .ic { font-size: 1.3rem; } .fcard .meta { opacity: .6; font-size: .74rem; }
  .fimg { display: block; } .fimg img { max-width: min(420px, 100%); max-height: 360px; border-radius: 10px; border: 1px solid var(--border); display: block; }
  #chatWrap.drop { outline: 2px dashed var(--accent2); outline-offset: -4px; }
  dialog { border: 1px solid var(--border); border-radius: 12px; background: var(--card); color: inherit; max-width: 90vw; }
  dialog::backdrop { background: #0008; }
  /* Nút × góc phải trên của mọi popup (gắn tự động khi mở) */
  .dlg-x { position: absolute; top: 8px; right: 10px; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 8px; background: transparent; color: var(--muted); font-size: 22px; line-height: 32px; cursor: pointer; z-index: 2; }
  .dlg-x:hover { background: var(--border); color: inherit; }
  dialog > h3:first-of-type, dialog > h2:first-of-type { padding-right: 34px; }
  /* ===== Thư viện file (26/09/2026) ===== */
  .lib-grid { display: grid; grid-template-columns: 270px 1fr; gap: 12px; align-items: start; }
  @media (max-width: 860px) { .lib-grid { grid-template-columns: 1fr; } }
  .lib-side { max-height: calc(100vh - 170px); overflow: auto; }
  .lib-scope { display: flex; justify-content: space-between; gap: 8px; padding: 7px 9px; border-radius: 8px; cursor: pointer; font-size: .86rem; }
  .lib-scope:hover { background: rgba(128,128,128,.12); }
  .lib-scope.active { background: var(--accent); color: #fff; }
  .lib-scope.active .muted { color: #fff; opacity: .85; }
  .lib-scope .muted { font-size: .74rem; white-space: nowrap; }
  .lib-bc { font-size: .88rem; margin-top: 10px; }
  .lib-bc a { cursor: pointer; text-decoration: none; }
  .lib-zone { border-radius: 10px; min-height: 90px; }
  .lib-zone.drop { outline: 2px dashed var(--accent2); outline-offset: 2px; }
  .lib-name { cursor: pointer; }
  .lib-name:hover { color: var(--accent2); }
  .lib-path { font-size: .72rem; opacity: .55; font-family: ui-monospace, monospace; }
  .lib-acts { white-space: nowrap; }
  .lib-acts button { margin: 1px 2px; }
  .fwrap { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 4px; }
  /* ===== Contacts: hồ sơ, nhãn, chỉ dẫn cho AI (0029) ===== */
  .ct-dialog { width: 940px; max-width: 96vw; padding: 18px 20px; }
  .ct-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .ct-tabs { display: flex; gap: 2px; flex-wrap: wrap; border-bottom: 1px solid var(--border); margin: 12px 0 14px; }
  .ct-tabs button { background: transparent; color: inherit; border: 0; border-bottom: 2px solid transparent; border-radius: 0; padding: 8px 12px; font-weight: 500; opacity: .7; }
  .ct-tabs button.on { border-bottom-color: var(--accent); opacity: 1; }
  .ct-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; }
  @media (max-width: 760px) { .ct-grid { grid-template-columns: 1fr; } }
  .ct-row { cursor: pointer; }
  .ct-row:hover td { background: rgba(128,128,128,.07); }
  .tagpill { display: inline-flex; align-items: center; gap: 5px; margin: 1px 0; }
  .tagpill i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
  .ct-check { display: flex; align-items: center; gap: 7px; opacity: 1; font-size: .86rem; margin: 10px 0 4px; }
  .tagchk { display: inline-flex; align-items: center; gap: 5px; margin: 0 14px 6px 0; opacity: 1; font-size: .86rem; }
  .cf-row { display: flex; gap: 6px; margin-bottom: 6px; }
  .cf-row input { flex: 1; min-width: 0; }
  .ct-count { font-size: .74rem; opacity: .6; text-align: right; margin-top: 2px; }
  .ct-help { font-size: .8rem; opacity: .7; margin: 2px 0 6px; line-height: 1.45; }
  .ct-pre { white-space: pre-wrap; word-break: break-word; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .78rem; line-height: 1.45; max-height: 460px; overflow: auto; background: rgba(128,128,128,.08); padding: 10px 12px; border-radius: 8px; margin: 8px 0 0; }
  .ct-msgs { max-height: 360px; overflow: auto; display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
  .ct-msgs div { padding: 6px 10px; border-radius: 8px; font-size: .85rem; white-space: pre-wrap; word-break: break-word; }
  .ct-msgs .u { background: rgba(128,128,128,.14); }
  .ct-msgs .b { border: 1px solid var(--border); }
  .ct-sec { margin: 18px 0 6px; font-size: .92rem; }
  /* ===== Đăng nhập (0024) ===== */
  body:not(.authed) header, body:not(.authed) .layout { display: none; }
  #loginView { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; padding: 20px;
    background: radial-gradient(1200px 600px at 10% -10%, var(--login-glow) 0%, transparent 60%),
                radial-gradient(900px 500px at 110% 110%, var(--login-glow2) 0%, transparent 60%),
                linear-gradient(160deg, var(--login-bg1) 0%, var(--login-bg2) 45%, var(--login-bg3) 100%); }
  #loginView[hidden] { display: none; }
  .login-card { width: 100%; max-width: 400px; background: rgba(255,255,255,.96); color: #0f172a; border-radius: 18px; padding: 34px 32px 26px;
    box-shadow: 0 30px 80px -20px #000a, 0 0 0 1px #ffffff22; backdrop-filter: blur(10px); animation: loginIn .35s ease-out; }
  @media (prefers-color-scheme: dark) { .login-card { background: rgba(15,23,42,.94); color: #e5ecf6; } }
  @keyframes loginIn { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
  .login-logo { display: flex; align-items: center; gap: 10px; font-weight: 800; letter-spacing: .01em; color: var(--accent2); font-size: 1.3rem; }
  .login-logo img { width: 36px; height: 36px; border-radius: 9px; }
  .login-card h1 { font-size: 1.5rem; margin: 18px 0 4px; }
  .login-sub { opacity: .6; font-size: .88rem; margin: 0 0 22px; }
  .login-card label { margin: 12px 0 5px; font-size: .8rem; letter-spacing: .02em; }
  .login-card input { width: 100%; padding: 12px 13px; font-size: .95rem; border-radius: 10px; background: rgba(128,128,128,.09); }
  .pw-wrap { position: relative; }
  .pw-wrap input { padding-right: 44px; }
  .pw-toggle { position: absolute; right: 6px; top: 50%; transform: translateY(-50%); background: transparent; border: 0; color: inherit; opacity: .55; padding: 6px 8px; font-size: .95rem; }
  .pw-toggle:hover { opacity: 1; }
  .login-err { margin-top: 12px; padding: 9px 12px; border-radius: 9px; background: #ef444418; color: #dc2626; font-size: .85rem; border: 1px solid #ef444433; }
  .login-err[hidden] { display: none; }
  #loginBtn { width: 100%; margin-top: 18px; padding: 12px; font-size: .98rem; border-radius: 10px; font-weight: 600; letter-spacing: .01em; box-shadow: 0 8px 20px -8px var(--accent); }
  .login-foot { margin-top: 18px; text-align: center; opacity: .5; font-size: .76rem; }
  .user-badge { display: inline-flex; align-items: center; gap: 8px; font-size: .84rem; }
  .user-badge .avatar { width: 28px; height: 28px; border-radius: 50%; background: var(--accent); color: #fff; display: inline-flex; align-items: center; justify-content: center; font-weight: 700; font-size: .8rem; }
  .user-badge .nm { font-weight: 600; }
  .role-pill { font-size: .68rem; padding: 1px 7px; border-radius: 999px; background: rgba(128,128,128,.15); }
  .member-hint { opacity: .65; font-size: .85rem; margin-bottom: 10px; }
  .agent-checks { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 6px; margin-top: 6px; max-height: 220px; overflow: auto; padding: 8px; border: 1px solid var(--border); border-radius: 8px; }
  .agent-checks label { display: flex; align-items: center; gap: 6px; margin: 0; font-size: .85rem; opacity: 1; cursor: pointer; }
  .agent-checks input { width: auto; padding: 0; }
  /* Inbox Zalo */
  .ibx { display: flex; flex: 1; min-height: 0; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; background: var(--card); }
  .ibx-top { margin-bottom: 10px; }
  .ibx-back { display: none; background: transparent; border: 0; color: inherit; font-size: 1.5rem; line-height: 1; padding: 0 8px 0 0; }
  .ibx-list { width: 330px; border-right: 1px solid var(--border); display: flex; flex-direction: column; flex-shrink: 0; }
  .ibx-threads { flex: 1; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
  .ibx-item { display: flex; gap: 10px; padding: 9px 10px; cursor: pointer; border-bottom: 1px solid var(--border); }
  .ibx-item:hover { background: rgba(128,128,128,.08); }
  .ibx-item.active { background: rgba(128,128,128,.16); }
  .ibx-av { width: 38px; height: 38px; border-radius: 50%; background: var(--accent); color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 600; flex-shrink: 0; overflow: hidden; }
  .ibx-av.grp { border-radius: 10px; }
  .ibx-av img { width: 100%; height: 100%; object-fit: cover; }
  .ibx-mid { flex: 1; min-width: 0; }
  .ibx-nm { font-weight: 600; font-size: .9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ibx-last { font-size: .8rem; opacity: .65; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ibx-meta { font-size: .72rem; opacity: .8; text-align: right; flex-shrink: 0; }
  .ibx-badge { display: inline-block; background: #ef4444; color: #fff; border-radius: 999px; padding: 0 7px; font-size: .72rem; margin-top: 3px; }
  .ibx-chat { flex: 1; display: flex; flex-direction: column; min-width: 0; }
  .ibx-head { padding: 10px 14px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
  .ibx-msgs { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; }
  .ibx-msg { max-width: 72%; display: flex; flex-direction: column; }
  .ibx-msg.in { align-self: flex-start; }
  .ibx-msg.out { align-self: flex-end; align-items: flex-end; }
  .ibx-bubble { padding: 7px 11px; border-radius: 12px; background: rgba(128,128,128,.14); font-size: .9rem; line-height: 1.4; word-wrap: break-word; overflow-wrap: anywhere; }
  .ibx-msg.out .ibx-bubble { background: var(--accent); color: #fff; }
  .ibx-msg.out .ibx-bubble a { color: #fff; }
  .ibx-who { font-size: .7rem; opacity: .7; margin: 0 4px 1px; }
  .ibx-time { font-size: .66rem; opacity: .5; margin: 1px 4px 0; }
  .ibx-quote { font-size: .78rem; opacity: .75; border-left: 3px solid rgba(128,128,128,.5); padding-left: 6px; margin-bottom: 4px; }
  .ibx-photo { max-width: 260px; max-height: 260px; border-radius: 8px; display: block; }
  .ibx-sticker { width: 90px; height: 90px; object-fit: contain; }
  .ibx-compose { border-top: 1px solid var(--border); padding: 8px 10px; padding-bottom: max(8px, env(safe-area-inset-bottom)); }
  .ibx-box { display: flex; align-items: flex-end; gap: 6px; border: 1px solid var(--border); border-radius: 18px; padding: 4px 4px 4px 6px; background: rgba(128,128,128,.06); }
  .ibx-box:focus-within { border-color: var(--accent2); }
  .ibx-box textarea { flex: 1; border: 0; background: transparent; resize: none; outline: none; min-height: 38px; max-height: 160px; padding: 8px 4px; line-height: 1.4; }
  .ibx-box textarea:focus { outline: none; }
  .ibx-box .ib { background: transparent; border: 0; color: inherit; padding: 7px; font-size: 1.15rem; opacity: .7; }
  .ibx-box .snd { width: 38px; height: 38px; border-radius: 50%; padding: 0; flex-shrink: 0; }
  .ibx-msg { position: relative; }
  .ibx-react { display: none; position: absolute; top: -14px; right: -6px; background: var(--card); border: 1px solid var(--border); border-radius: 999px; padding: 1px 4px; box-shadow: 0 2px 8px rgba(0,0,0,.12); z-index: 2; white-space: nowrap; }
  .ibx-msg.in .ibx-react { right: auto; left: 30px; }
  .ibx-msg:hover .ibx-react { display: block; }
  .ibx-react button { background: transparent; border: 0; padding: 2px 3px; font-size: 1rem; line-height: 1; color: inherit; border-radius: 6px; }
  .ibx-react button:hover { background: rgba(128,128,128,.18); }
  .ibx-react button.mine { background: rgba(37,99,235,.18); }
  .ibx-rx { display: flex; gap: 3px; flex-wrap: wrap; margin: 2px 4px 0; }
  .ibx-rx span { font-size: .78rem; background: rgba(128,128,128,.14); border-radius: 999px; padding: 0 6px; cursor: default; }
  .ibx-msg.rx-open .ibx-react { display: block; }
  @media (max-width: 860px) { .ibx-list { width: 280px; } }
  @media (max-width: 760px) {
    .ibx { border-radius: 10px; }
    .ibx-list { width: 100%; border-right: 0; }
    .ibx-chat { display: none; }
    .ibx.open .ibx-list { display: none; }
    .ibx.open .ibx-chat { display: flex; }
    .ibx-back { display: inline-block; }
    .ibx-head { padding: 6px 8px; flex-wrap: nowrap; }
    .ibx-head .muted { font-size: .72rem; }
    .ibx-head .row { flex-wrap: nowrap; }
    .ibx-head .row .muted { display: none; }
    .ibx-head select { max-width: 120px; font-size: .8rem !important; }
    .ibx-msgs { padding: 10px 8px; }
    .ibx-msg { max-width: 86%; }
    .ibx-photo { max-width: 220px; }
    .ibx-item { padding: 11px 10px; }
    main.fill.pad > h2.page { display: none; }
    main.fill.pad > .sub { display: none; }
    .ibx-top { gap: 6px; margin-bottom: 8px; }
    .ibx-top #ibxCh { flex: 1; max-width: none !important; }
    .ibx-top #ibxSt { order: 9; width: 100%; font-size: .74rem; }
    .ibx-top .sp { display: none; }
    .ibx-top button { padding: 6px 9px; }
    .ibx-top button .tx { display: none; }
    .ibx-react { top: -34px; }
  }
</style>
</head>
<body>
<div id="loginView" hidden>
  <div class="login-card">
    <div class="login-logo"><img src="%%BRAND_LOGO%%" alt=""><span>%%BRAND_NAME%%</span></div>
    <h1>Đăng nhập</h1>
    <p class="login-sub">%%BRAND_TAGLINE%%</p>
    <form id="loginForm" autocomplete="on">
      <label for="loginEmail">Email</label>
      <input id="loginEmail" type="email" autocomplete="username" placeholder="ban@congty.vn" required>
      <label for="loginPass">Mật khẩu</label>
      <div class="pw-wrap">
        <input id="loginPass" type="password" autocomplete="current-password" placeholder="••••••••" required>
        <button type="button" class="pw-toggle" id="loginEye" title="Hiện/ẩn mật khẩu">👁</button>
      </div>
      <div id="loginErr" class="login-err" hidden></div>
      <button type="submit" id="loginBtn">Đăng nhập</button>
    </form>
    <div class="login-foot">Chưa có tài khoản? Liên hệ quản trị viên workspace.</div>
  </div>
</div>
<header>
  <button id="navToggle" class="nav-toggle" type="button" aria-label="Menu" title="Menu">☰</button>
  <h1><img class="brand-logo" src="%%BRAND_LOGO%%" alt=""><span style="color:var(--accent2)">%%BRAND_NAME%%</span></h1>
  <span id="wsinfo" class="muted"></span>
  <span class="grow"></span>
  <span id="who" class="muted"></span>
  <span id="userBadge" class="user-badge"></span>
  <button id="btnPass" class="ghost sm" title="Đổi mật khẩu">Đổi mật khẩu</button>
  <button id="btnLogout" class="ghost sm">Đăng xuất</button>
</header>
<div class="layout">
  <nav class="side" id="nav"></nav>
  <div class="nav-back" id="navBack"></div>
  <main id="main"><div class="muted">Đang tải…</div></main>
</div>

<script>
(function () {
  "use strict";
  // Tên/khẩu hiệu thương hiệu do máy chủ chèn từ config (branding).
  var BRAND = %%BRAND_JSON%%;
  var $ = function (s, r) { return (r||document).querySelector(s); };
  var el = function (tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s==null?"":s).replace(/[&<>"]/g, function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); };
  // Ô nhập mật khẩu che ký tự + nút 👁 hiện/ẩn (style như trang đăng nhập). autocomplete="new-password"
  // để trình duyệt không tự điền mật khẩu của chính người đang đăng nhập vào ô của người khác.
  function pwField(id) {
    return '<div class="pw-wrap"><input id="' + id + '" type="password" style="width:100%" autocomplete="new-password" placeholder="••••••••">' +
      '<button type="button" class="pw-toggle" data-for="' + id + '" title="Hiện/ẩn mật khẩu">👁</button></div>';
  }
  function bindPwToggles(root) {
    Array.prototype.forEach.call(root.querySelectorAll(".pw-toggle[data-for]"), function (b) {
      b.onclick = function () {
        var input = root.querySelector("#" + b.getAttribute("data-for"));
        if (input) input.type = input.type === "password" ? "text" : "password";
      };
    });
  }
  // Đăng nhập bằng cookie httpOnly (phiên web) — không còn giữ token trong localStorage.
  var state = { me: null, agents: [], sessionId: null };

  // ===== Nút × cho MỌI popup: gắn khi popup mở; đóng giống nút Hủy / Đóng sẵn có =====
  // Popup không cho đóng (vd bắt buộc đổi mật khẩu) đặt dlg.dataset.noX = "1".
  function closeDialogByX(d, x) {
    var ev = new Event("cancel", { cancelable: true });
    if (!d.dispatchEvent(ev)) return; // popup tự xử lý (modal() đóng ngay, hoặc không cho đóng)
    var btns = Array.prototype.filter.call(d.querySelectorAll("button"), function (b) {
      return b !== x && !b.disabled && /^(Hủy|Đóng|Close|Cancel)$/i.test((b.textContent || "").trim());
    });
    if (btns.length) { btns[btns.length - 1].click(); if (!d.open) return; }
    if (d.open) d.close();
    if (d.parentNode === document.body) d.remove();
  }
  (function () {
    if (!window.HTMLDialogElement || HTMLDialogElement.prototype.__penaiX) return;
    var orig = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.__penaiX = true;
    function addX(d) {
      if (d.dataset.noX === "1" || d.querySelector(":scope > .dlg-x")) return;
      var x = document.createElement("button");
      x.type = "button"; x.className = "dlg-x"; x.title = "Đóng (Esc)"; x.setAttribute("aria-label", "Đóng"); x.textContent = "×";
      x.onclick = function (e) { e.preventDefault(); closeDialogByX(d, x); };
      d.insertBefore(x, d.firstChild);
    }
    HTMLDialogElement.prototype.showModal = function () {
      var d = this;
      addX(d);
      // Popup vẽ lại nội dung (innerHTML) sau khi mở → gắn lại nút ×
      if (!d.__penaiXObs && window.MutationObserver) {
        d.__penaiXObs = new MutationObserver(function () { if (d.open) addX(d); });
        d.__penaiXObs.observe(d, { childList: true });
      }
      return orig.apply(d, arguments);
    };
  })();
  try { localStorage.removeItem("penai_key"); } catch (e) {}

  function api(path, opts) {
    opts = opts || {};
    var headers = {};
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    return fetch(path, {
      method: opts.method || "GET",
      headers: headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = {};
        if (t) {
          try { j = JSON.parse(t); }
          catch (e) {
            if (r.status === 413) throw new Error("File tải lên quá lớn so với giới hạn máy chủ (HTTP 413).");
            throw new Error("Máy chủ trả về nội dung không hợp lệ (HTTP " + r.status + ").");
          }
        }
        if (r.status === 401 && state.me && path.indexOf("/auth/") !== 0) { showLogin("Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại."); }
        if (!r.ok) throw new Error(j.error || ("HTTP " + r.status));
        return j;
      });
    });
  }
  window.__api = api;
  function isMember() { return !!(state.me && state.me.role === "member"); }
  function isAdmin() { return !!(state.me && state.me.role === "ws_admin"); }
  // Vai trò Vận hành chỉ phụ trách vài agent (Người dùng → Phạm vi agent)
  function isScoped() { return !!(state.me && state.me.role === "operator" && state.me.agentScope === "selected"); }
  function canOperate() { return !!(state.me && (state.me.role === "ws_admin" || state.me.role === "operator")); }
  function canEditAgents() { return isAdmin() || !!(state.me && state.me.role === "operator" && state.me.canEditAgents); }
  function agentLabel(id) { var l = state.agents || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].name; return String(id).slice(0, 6); }
  function agentPills(ids, none) {
    return (ids || []).length ? ids.map(function (id) { return '<span class="pill">🤖 ' + esc(agentLabel(id)) + "</span>"; }).join(" ") : (none || "");
  }
  // Hộp tick chọn agent. o = { title, note, selected, min, okLabel, onOk(ids, close, fail) }
  function pickAgents(o) {
    var d = modal("wf-dlg"); d.style.width = "520px"; d.style.maxWidth = "96vw"; d.style.padding = "18px";
    d.innerHTML = "<h3 style='margin:0 0 6px'>" + esc(o.title) + "</h3>" + (o.note ? "<div class='muted' style='font-size:.82rem;line-height:1.5;margin-bottom:8px'>" + esc(o.note) + "</div>" : "") +
      "<div class='agent-checks' id='pkL'></div><div id='pkE' style='margin-top:6px'></div><div class='dialog-actions'><button class='ghost' id='pkX'>Hủy</button><button id='pkOk'>" + esc(o.okLabel || "Lưu") + "</button></div>";
    var sel = o.selected || [];
    (state.agents || []).forEach(function (a) {
      var lb = el("label"); var cb = el("input", { type: "checkbox", value: a.id }); cb.checked = sel.indexOf(a.id) >= 0;
      lb.appendChild(cb); lb.appendChild(document.createTextNode(a.name)); $("#pkL", d).appendChild(lb);
    });
    $("#pkX", d).onclick = d.closeNow;
    $("#pkOk", d).onclick = function () {
      var ids = Array.prototype.map.call(d.querySelectorAll("#pkL input:checked"), function (x) { return x.value; });
      if (o.min && ids.length < o.min) { $("#pkE", d).innerHTML = '<span class="err">Chọn ít nhất ' + o.min + " agent</span>"; return; }
      $("#pkOk", d).disabled = true;
      o.onOk(ids, d.closeNow, function (e) { $("#pkOk", d).disabled = false; $("#pkE", d).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
    d.showModal();
  }
  // Người bị giới hạn tạo thứ gì cũng phải gắn vào agent của mình; một agent thì tự chọn
  function newItemAgents(what, cb) {
    if (!isScoped()) return cb(undefined);
    var l = state.agents || [];
    if (l.length === 1) return cb([l[0].id]);
    pickAgents({ title: what + " dùng cho agent nào?", okLabel: "Tiếp tục", min: 1, onOk: function (ids, close) { close(); cb(ids); } });
  }

  // ===== Sidebar =====
  var NAV = [
    { grp: "Tổng quan" },
    { id: "overview", icon: "📊", label: "Tổng quan" },
    { id: "chat", icon: "💬", label: "Chat" },
    { id: "inbox", icon: "📥", label: "Inbox" },
    { grp: "Cấu hình" },
    { id: "agents", icon: "🤖", label: "Agents" },
    { id: "providers", icon: "🔌", label: "Providers", full: true },
    { id: "channels", icon: "📡", label: "Channels" },
    { id: "cron", icon: "⏰", label: "Cron & lịch hẹn" },
    { id: "workflows", icon: "⚙️", label: "Quy trình" },
    { id: "database", icon: "🗃️", label: "Dữ liệu" },
    { id: "users", icon: "👤", label: "Người dùng", admin: true },
    { id: "apikeys", icon: "🔑", label: "Khóa API (tích hợp)", admin: true },
    { grp: "Năng lực" },
    { id: "memory", icon: "🧠", label: "Memory" },
    { id: "skills", icon: "📚", label: "Skills" },
    { id: "tools", icon: "🛠️", label: "Custom Tools", full: true },
    { id: "mcp", icon: "🧩", label: "MCP", full: true },
    { id: "mcpserver", icon: "🔗", label: "Kết nối AI bên ngoài" },
    { id: "browser", icon: "🌐", label: "Trình duyệt", admin: true },
    { id: "vault", icon: "🗄️", label: "Kho tri thức (Vault)", full: true },
    { id: "library", icon: "📁", label: "Thư viện file" },
    { id: "kg", icon: "🕸️", label: "Knowledge Graph", full: true },
    { grp: "Vận hành" },
    { id: "sessions", icon: "🗂️", label: "Sessions" },
    { id: "hooks", icon: "🪝", label: "Hooks", full: true },
    { id: "webhooks", icon: "🔗", label: "Webhooks", full: true },
    { id: "contacts", icon: "📇", label: "Contacts" },
    { id: "traces", icon: "📈", label: "Traces", full: true },
    { id: "audit", icon: "📋", label: "Audit log", full: true },
    { id: "usage", icon: "💳", label: "Usage" },
    { id: "upgrade", icon: "⬆️", label: "Nâng cấp", admin: true },
  ];
  // Điện thoại: thanh trên ẩn nút tài khoản → đưa vào cuối ngăn kéo menu
  function navAccount(nav) {
    nav.appendChild(el("div", { "class": "grp mob" }, "Tài khoản"));
    if (state.me && state.me.authKind === "web") { var p = el("a", { href: "javascript:void 0", "class": "mob" }, "🔒 <span>Đổi mật khẩu</span>"); p.onclick = function () { setNav(false); $("#btnPass").click(); }; nav.appendChild(p); }
    var o = el("a", { href: "javascript:void 0", "class": "mob" }, "🚪 <span>Đăng xuất</span>"); o.onclick = function () { setNav(false); $("#btnLogout").click(); }; nav.appendChild(o);
  }
  function setNav(open) { document.body.classList.toggle("nav-open", !!open); }
  function renderNav() {
    var nav = $("#nav"); nav.innerHTML = "";
    var cur = (location.hash.replace("#/", "") || (isMember() ? "chat" : "overview")).split("?")[0].split("/")[0];
    if (isMember()) {
      // Thành viên: chỉ có trang Chat
      nav.appendChild(el("div", { "class": "grp" }, "Trợ lý AI"));
      nav.appendChild(el("a", { href: "#/chat", "class": cur === "inbox" ? "" : "active" }, "💬 <span>Chat</span>"));
      if ((state.inboxChannels || []).length) nav.appendChild(el("a", { href: "#/inbox", "class": cur === "inbox" ? "active" : "" }, "📥 <span>Inbox</span>"));
      navAccount(nav);
      return;
    }
    var pendingGrp = null;
    NAV.forEach(function (n) {
      if (n.grp) { pendingGrp = n.grp; return; }
      if ((n.admin && !isAdmin()) || (n.full && isScoped())) return;
      if (n.id === "inbox" && !(state.inboxChannels || []).length) return;
      if (pendingGrp) { nav.appendChild(el("div", { "class": "grp" }, pendingGrp)); pendingGrp = null; }
      var a = el("a", { href: "#/" + n.id, "class": cur === n.id ? "active" : "" }, n.icon + " <span>" + n.label + "</span>");
      nav.appendChild(a);
    });
    navAccount(nav);
  }

  // ===== helpers =====
  function page(title, sub) {
    var m = $("#main"); m.innerHTML = "";
    m.appendChild(el("h2", { "class": "page" }, esc(title)));
    if (sub) m.appendChild(el("div", { "class": "sub" }, esc(sub)));
    return m;
  }
  function card(parent, title) {
    var c = el("div", { "class": "card" });
    if (title) c.appendChild(el("h3", null, esc(title)));
    parent.appendChild(c); return c;
  }
  function table(cols, rows, rowFn) {
    var t = el("table"), thead = el("thead"), tr = el("tr");
    cols.forEach(function (c) { tr.appendChild(el("th", null, esc(c))); });
    thead.appendChild(tr); t.appendChild(thead);
    var tb = el("tbody");
    if (!rows.length) { var e = el("tr"); e.appendChild(el("td", { colspan: cols.length }, '<span class="muted">(trống)</span>')); tb.appendChild(e); }
    rows.forEach(function (r) { tb.appendChild(rowFn(r)); });
    t.appendChild(tb); return t;
  }
  var toastTimer = null;
  function toast(msg, isErr) {
    var b = document.getElementById("toastBox");
    if (!b) { b = el("div", { id: "toastBox", role: "status" }); document.body.appendChild(b); }
    b.textContent = String(msg == null ? "" : msg); b.className = "on" + (isErr ? " err" : "");
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { b.className = isErr ? "err" : ""; }, isErr ? 4500 : 2600);
  }

  // ===== Markdown tối giản cho bong bóng chat =====
  // Escape HTML TRƯỚC rồi mới dựng thẻ → nội dung LLM không chèn được HTML/script.
  function mdInline(t) {
    t = t.replace(/\`([^\`\\n]+)\`/g, function (_, c) { return "<code>" + c + "</code>"; });
    t = t.replace(/!\\[([^\\]]*)\\]\\((https?:\\/\\/[^)\\s]+)\\)/g, '<img alt="$1" src="$2">');
    t = t.replace(/\\[([^\\]]+)\\]\\((https?:\\/\\/[^)\\s]+)\\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    t = t.replace(/(^|[^*])\\*\\*([^*\\n]+?)\\*\\*/g, "$1<strong>$2</strong>");
    t = t.replace(/(^|[^_\\w])__([^_\\n]+?)__/g, "$1<strong>$2</strong>");
    t = t.replace(/(^|[^*\\w])\\*([^*\\n]+?)\\*/g, "$1<em>$2</em>");
    t = t.replace(/(^|[^_\\w])_([^_\\n]+?)_(?!\\w)/g, "$1<em>$2</em>");
    t = t.replace(/~~([^~\\n]+?)~~/g, "<del>$1</del>");
    return t;
  }
  function md(src) {
    var lines = esc(String(src == null ? "" : src)).replace(/\\r\\n?/g, "\\n").split("\\n");
    var out = [], i = 0, para = [];
    function flushPara() { if (para.length) { out.push("<p>" + mdInline(para.join("<br>")) + "</p>"); para = []; } }
    function isTableSep(l) { return /^\\s*\\|?\\s*:?-{2,}:?\\s*(\\|\\s*:?-{2,}:?\\s*)*\\|?\\s*$/.test(l); }
    function splitRow(l) { l = l.trim(); if (l.charAt(0) === "|") l = l.slice(1); if (l.charAt(l.length - 1) === "|") l = l.slice(0, -1); return l.split("|").map(function (c) { return c.trim(); }); }
    while (i < lines.length) {
      var line = lines[i];
      var fence = line.match(/^\\s*\`\`\`\\s*([\\w+-]*)\\s*$/);
      if (fence) {
        flushPara(); var buf = []; i++;
        while (i < lines.length && !/^\\s*\`\`\`\\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
        i++; out.push("<pre><code" + (fence[1] ? ' class="lang-' + fence[1] + '"' : "") + ">" + buf.join("\\n") + "</code></pre>"); continue;
      }
      if (/^\\s*$/.test(line)) { flushPara(); i++; continue; }
      var h = line.match(/^\\s*(#{1,4})\\s+(.+?)\\s*#*\\s*$/);
      if (h) { flushPara(); out.push("<h" + h[1].length + ">" + mdInline(h[2]) + "</h" + h[1].length + ">"); i++; continue; }
      if (/^\\s*([-*_])(\\s*\\1){2,}\\s*$/.test(line)) { flushPara(); out.push("<hr>"); i++; continue; }
      if (/^\\s*&gt;\\s?/.test(line)) {
        flushPara(); var q = [];
        while (i < lines.length && /^\\s*&gt;\\s?/.test(lines[i])) { q.push(lines[i].replace(/^\\s*&gt;\\s?/, "")); i++; }
        out.push("<blockquote>" + md(q.map(function (x) { return x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&"); }).join("\\n")) + "</blockquote>"); continue;
      }
      if (line.indexOf("|") >= 0 && i + 1 < lines.length && isTableSep(lines[i + 1])) {
        flushPara(); var head = splitRow(line); i += 2; var rows = [];
        while (i < lines.length && lines[i].indexOf("|") >= 0 && !/^\\s*$/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
        var t = "<table><thead><tr>" + head.map(function (c) { return "<th>" + mdInline(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
        rows.forEach(function (r) { t += "<tr>" + head.map(function (_, k) { return "<td>" + mdInline(r[k] || "") + "</td>"; }).join("") + "</tr>"; });
        out.push(t + "</tbody></table>"); continue;
      }
      var li = line.match(/^(\\s*)([-*+]|\\d+[.)])\\s+(.*)$/);
      if (li) {
        flushPara();
        var items = [], baseIndent = li[1].length, ordered = /\\d/.test(li[2]);
        while (i < lines.length) {
          var m = lines[i].match(/^(\\s*)([-*+]|\\d+[.)])\\s+(.*)$/);
          if (m && m[1].length <= baseIndent) { if (/\\d/.test(m[2]) !== ordered) break; items.push({ text: m[3], sub: [] }); i++; continue; }
          if (m && m[1].length > baseIndent && items.length) { items[items.length - 1].sub.push(lines[i].slice(baseIndent + 2)); i++; continue; }
          if (/^\\s{2,}\\S/.test(lines[i]) && !m && items.length) { items[items.length - 1].text += "<br>" + lines[i].trim(); i++; continue; }
          break;
        }
        if (!items.length) { para.push(line); i++; continue; }
        out.push("<" + (ordered ? "ol" : "ul") + ">" + items.map(function (it) {
          var sub = it.sub.length ? md(it.sub.map(function (x) { return x.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&"); }).join("\\n")) : "";
          return "<li>" + mdInline(it.text) + sub + "</li>";
        }).join("") + "</" + (ordered ? "ol" : "ul") + ">");
        continue;
      }
      para.push(line); i++;
    }
    flushPara();
    return out.join("");
  }
  window.__md = md;
  function fileUrl(pp, dl) { return "/v1/chat/files?p=" + encodeURIComponent(pp) + (dl ? "&dl=1" : ""); }
  function fmtSize(n) { n = Number(n) || 0; return n < 1024 ? n + " B" : n < 1048576 ? (n / 1024).toFixed(0) + " KB" : (n / 1048576).toFixed(1) + " MB"; }
  function fileIcon(name) { var e = (name.split(".").pop() || "").toLowerCase(); return { xlsx: "📊", xls: "📊", csv: "📊", docx: "📝", doc: "📝", pptx: "📽️", ppt: "📽️", pdf: "📕", zip: "🗜️", txt: "📄", md: "📄", json: "🧾", mp4: "🎬", mp3: "🎵" }[e] || "📎"; }
  /** Thẻ file agent gửi (ảnh hiện inline, file khác là thẻ tải). */
  function fileCard(f) {
    var inner = fileCardInner(f);
    if (!state.me || isMember()) return inner;
    return '<span class="fwrap">' + inner + '<button type="button" class="ghost sm lib-save" data-p="' + esc(f.p) + '" data-name="' + esc(f.name) + '" title="Lưu file này vào Thư viện file của agent (vd làm file mẫu)">📁 Lưu vào thư viện</button></span>';
  }
  function fileCardInner(f) {
    if (f.isImage) { return '<a class="fimg" href="' + fileUrl(f.p) + '" target="_blank" rel="noopener"><img src="' + fileUrl(f.p) + '" alt="' + esc(f.name) + '" loading="lazy"></a>'; }
    return '<a class="fcard" href="' + fileUrl(f.p, 1) + '" download="' + esc(f.name) + '"><span class="ic">' + fileIcon(f.name) + '</span><span><div>' + esc(f.name) + '</div><div class="meta">' + fmtSize(f.size) + ' · tải xuống</div></span></a>';
  }
  /** Chip file người dùng đã gửi (đã lưu trong thư mục chat của họ). */
  function fileChip(name, isImage) {
    if (isImage) return '<a href="' + fileUrl(name) + '" target="_blank" rel="noopener"><img class="thumb" src="' + fileUrl(name) + '" alt="' + esc(name) + '" loading="lazy"></a>';
    return '<span class="chip"><a href="' + fileUrl(name, 1) + '" download>' + fileIcon(name) + ' <span class="nm">' + esc(name) + '</span></a></span>';
  }
  var IMG_RE = /\\.(png|jpe?g|webp|gif|avif)$/i;
  /** Tách marker [[files:…]] / [[media:…]] khỏi text bot → {text, files[]} */
  function splitBotText(t) {
    var files = [];
    t = String(t == null ? "" : t).replace(/\\[\\[files:(\\[[\\s\\S]*?\\])\\]\\]/g, function (_, j) { try { files = files.concat(JSON.parse(j)); } catch (e) {} return ""; });
    t = t.replace(/\\[\\[media:[^\\]]+\\]\\]/g, "");
    return { text: t.trim(), files: files };
  }
  /** Text người dùng trong lịch sử: rút ghi chú file "[… đã lưu tại: X]" thành chip. */
  function splitUserText(t) {
    var names = [];
    t = String(t == null ? "" : t);
    t = t.replace(/\\[Nội dung file "[^"]*" — đã lưu tại: ([^\\]\\n]+?)\\]:\\n[\\s\\S]*?(?=\\n\\[|$)/g, function (_, n) { names.push(n.trim()); return ""; });
    t = t.replace(/\\[Người dùng gửi (?:kèm ảnh|file), đã lưu tại: ([^\\]\\n—]+?)(?: —[^\\]]*)?\\]/g, function (_, n) { names.push(n.trim()); return ""; });
    t = t.replace(/\\[Đã gửi \\d+ file: ([^\\]]+)\\]/g, function (_, list) { list.split(",").forEach(function (n) { n = n.trim(); if (n) names.push(n); }); return ""; });
    return { text: t.replace(/\\n{3,}/g, "\\n\\n").trim(), names: names };
  }

  // ===== Pages =====
  var PAGES = {};

  PAGES.overview = function () {
    var m = page("Tổng quan", "Trạng thái hệ thống " + BRAND.name);
    var quick = el("div", { "class": "quick" });
    [["chat", "💬", "Chat với trợ lý"], ["inbox", "📥", "Inbox"], ["workflows", "⚙️", "Quy trình"], ["database", "🗃️", "Dữ liệu"], ["agents", "🤖", "Agents"], ["channels", "📡", "Channels"]].forEach(function (q) {
      if (q[0] === "inbox" && !(state.inboxChannels || []).length) return;
      quick.appendChild(el("a", { href: "#/" + q[0] }, "<span>" + q[1] + "</span>" + esc(q[2])));
    });
    m.appendChild(quick);
    if (isScoped()) {
      var sc = card(m, "Agent bạn phụ trách");
      sc.style.marginBottom = "14px";
      sc.appendChild(el("div", null, agentPills((state.agents || []).map(function (a) { return a.id; }), '<span class="err">Chưa được giao agent nào — báo người Quản trị.</span>')));
      sc.appendChild(el("div", { "class": "muted", style: "font-size:.82rem;margin-top:6px" }, "Bạn quản lý cấu hình, skill, thư viện file, lịch, trí nhớ, quy trình, dữ liệu và contact của các agent này. Phần dùng chung với agent khác chỉ xem."));
    }
    var grid = el("div", { "class": "stats" }); m.appendChild(grid);
    var items = [
      ["agents", "Agents", "/v1/agents", "agents", "agents"],
      ["sessions", "Sessions", "/v1/sessions", "sessions", "sessions"],
      ["channels", "Channels", "/v1/channels", "channels", "channels"],
      ["skills", "Skills", "/v1/skills", "skills", "skills"],
      ["cron", "Cron jobs", "/v1/cron", "jobs", "cron"],
      ["hooks", "Hooks", "/v1/hooks", "hooks", "hooks"],
      ["traces", "Traces", "/v1/traces", "traces", "traces"],
    ];
    if (isScoped()) items = items.filter(function (it) { return it[0] !== "hooks" && it[0] !== "traces"; });
    items.forEach(function (it) {
      var s = el("div", { "class": "stat link" }); s.appendChild(el("div", { "class": "n", id: "stat-" + it[0] }, "…"));
      s.appendChild(el("div", { "class": "l" }, it[1])); grid.appendChild(s);
      s.onclick = function () { location.hash = "#/" + it[4]; };
      api(it[2]).then(function (j) { $("#stat-" + it[0]).textContent = (j[it[3]] || []).length; }).catch(function () { $("#stat-" + it[0]).textContent = "–"; });
    });
    var u = card(m, "Sử dụng token tháng này");
    u.style.marginTop = "14px";
    api("/v1/usage").then(function (j) {
      u.appendChild(el("div", null, "Đã dùng: <b>" + Number(j.monthTokens || 0).toLocaleString("vi-VN") + "</b> token" + (j.cap ? " / hạn mức " + Number(j.cap).toLocaleString("vi-VN") : " (không giới hạn)")));
    });
  };

  // Bộ chọn model dùng chung: select provider + select model (nạp từ API) +
  // ô gõ tay. Chọn trong danh sách → tự điền vào ô; ô gõ tay là giá trị cuối.
  function wireModelPicker(root, provSel, modelSel, freeInput, initial) {
    function loadModels(keepValue) {
      var n = $(provSel, root).value;
      $(modelSel, root).innerHTML = '<option value="">(đang tải model...)</option>';
      api("/v1/providers/" + n + "/models").then(function (j) {
        $(modelSel, root).innerHTML = '<option value="">' + (j.models.length ? '— chọn model —' : '(không tìm thấy model — gõ tay)') + '</option>' +
          j.models.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.displayName || x.slug) + "</option>"; }).join("");
        if (keepValue && $(freeInput, root).value) {
          $(modelSel, root).value = $(freeInput, root).value;
        } else if (j.defaultModel) {
          $(freeInput, root).value = j.defaultModel;
          $(modelSel, root).value = j.defaultModel;
        }
      }).catch(function () {
        $(modelSel, root).innerHTML = '<option value="">(provider không liệt kê model — gõ tay)</option>';
      });
    }
    // Chỉ liệt kê provider dùng được: ChatGPT/Claude/Antigravity đã đăng nhập (Claude/Antigravity
    // còn phải có CLI), provider API key đã thêm. Agent đang dùng provider chưa kích hoạt thì vẫn
    // giữ provider đó trong danh sách (ghi chú) để mở Cấu hình không làm mất lựa chọn cũ.
    function providerReady(p) {
      if (p.kind === "codex") return !!p.loggedIn;
      if (p.kind === "claude-code" || p.kind === "antigravity") return p.cliInstalled !== false && !!p.loggedIn;
      return true;
    }
    var PROV_LABEL = { codex: "ChatGPT", "claude-code": "Claude", antigravity: "Antigravity" };
    api("/v1/providers").then(function (j) {
      var cur = initial && initial.provider;
      var list = j.providers.filter(function (p) { return providerReady(p) || p.name === cur; });
      var sel = $(provSel, root);
      if (!list.length) {
        sel.innerHTML = '<option value="">— chưa kết nối AI nào —</option>';
        $(modelSel, root).innerHTML = '<option value="">(vào Providers để kết nối)</option>';
        var row = sel.parentNode;
        if (row && row.parentNode && !root.querySelector(".pv-none-hint")) {
          var hint = el("div", { "class": "pv-none-hint err", style: "font-size:.82rem;margin-top:4px" },
            'Chưa kết nối AI nào. Vào <a href="#/providers">Providers</a> đăng nhập ChatGPT / Claude hoặc thêm provider API key, rồi tạo agent.');
          row.parentNode.insertBefore(hint, row.nextSibling);
        }
        return;
      }
      sel.innerHTML = list.map(function (p) {
        var lb = PROV_LABEL[p.kind] && PROV_LABEL[p.kind].toLowerCase() !== p.name ? " — " + PROV_LABEL[p.kind] : "";
        return '<option value="' + esc(p.name) + '">' + esc(p.name) + esc(lb) + (providerReady(p) ? "" : " (chưa kích hoạt)") + "</option>";
      }).join("");
      if (cur) sel.value = cur;
      if (initial && initial.model) $(freeInput, root).value = initial.model;
      loadModels(true);
    });
    $(provSel, root).onchange = function () { $(freeInput, root).value = ""; loadModels(false); };
    $(modelSel, root).onchange = function () { if ($(modelSel, root).value) $(freeInput, root).value = $(modelSel, root).value; };
  }

  // Chuyển tên → key: bỏ dấu tiếng Việt, chữ thường, gạch ngang
  function slugifyKey(s) {
    return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  }

  function openAgentCreate(onDone) {
    var dlg = el("dialog", { style: "width:680px;max-width:95vw;padding:20px" });
    dlg.innerHTML =
      '<h3 style="margin:0 0 4px">Tạo agent mới</h3>' +
      '<div class="muted" style="margin-bottom:12px">Agent là một trợ lý AI có tên, model và system prompt riêng. Tạo xong có thể gắn vào kênh chat (Telegram...) hoặc chat thử ngay trong mục Chat.</div>' +
      '<div class="row"><div style="flex:1"><label>Tên hiển thị *</label><input id="nName" placeholder="vd: Trợ lý Kinh doanh" style="width:100%"></div>' +
      '<div style="flex:1"><label>Key (định danh) *</label><input id="nKey" placeholder="tự sinh từ tên" style="width:100%"><div class="muted" style="font-size:.75rem">Chữ thường không dấu, số, gạch ngang. Dùng trong API/kênh chat.</div></div></div>' +
      '<label style="margin-top:10px">Model *</label>' +
      '<div class="row"><select id="nProv" style="flex:1"></select><select id="nModel" style="flex:2"></select><input id="nModelFree" placeholder="hoặc gõ model id" style="flex:1"></div>' +
      '<div class="muted" style="font-size:.75rem">Chọn provider rồi chọn model trong danh sách; provider không liệt kê model thì gõ tay.</div>' +
      '<div class="row" style="margin-top:10px"><div><label>Thinking (suy luận)</label><select id="nThink"><option value="off">off — nhanh nhất</option><option value="minimal">minimal</option><option value="low">low</option><option value="medium">medium — cân bằng</option><option value="high">high — kỹ nhất</option></select></div>' +
      '<div><label>Max vòng lặp tool</label><input id="nIter" type="number" value="50" min="1" max="100" style="width:90px"></div></div>' +
      '<label style="display:flex;align-items:center;gap:7px;margin-top:10px"><input id="nWsMem" type="checkbox" checked style="flex:0"> Dùng Workspace Semantic <span class="muted">— kiến thức chung của workspace</span></label>' +
      '<label style="margin-top:10px">System prompt (tính cách, nhiệm vụ, quy tắc trả lời)</label>' +
      '<textarea id="nPrompt" rows="10" style="width:100%;font-size:.85rem" placeholder="Ví dụ:&#10;Bạn là trợ lý kinh doanh của công ty ABC.&#10;- Trả lời tiếng Việt, ngắn gọn, thân thiện.&#10;- Khi khách hỏi giá: tra tài liệu trong Vault trước.&#10;- Không hứa hẹn điều chưa chắc chắn."></textarea>' +
      '<div class="muted" style="font-size:.75rem">Có thể để trống và bổ sung sau (nút Cấu hình). Hệ thống tự thêm hướng dẫn về thư mục làm việc, ghi nhớ, skills.</div>' +
      '<div class="row" style="margin-top:14px"><button id="nCreate">Tạo agent</button><button class="ghost" id="nCancel">Hủy</button><span id="nMsg" class="muted"></span></div>';
    document.body.appendChild(dlg);
    dlg.showModal();
    wireModelPicker(dlg, "#nProv", "#nModel", "#nModelFree", null);
    var keyDirty = false;
    $("#nKey", dlg).oninput = function () { keyDirty = true; };
    $("#nName", dlg).oninput = function () { if (!keyDirty) $("#nKey", dlg).value = slugifyKey($("#nName", dlg).value); };
    $("#nCancel", dlg).onclick = function () { dlg.close(); dlg.remove(); };
    $("#nCreate", dlg).onclick = function () {
      var key = $("#nKey", dlg).value.trim();
      var name = $("#nName", dlg).value.trim();
      var model = $("#nModelFree", dlg).value.trim() || $("#nModel", dlg).value;
      var errs = [];
      if (!name) errs.push("nhập Tên hiển thị");
      if (!key) errs.push("nhập Key");
      else if (!/^[a-z0-9-]+$/.test(key)) errs.push("key chỉ gồm chữ thường không dấu, số, gạch ngang");
      if (!model) errs.push("chọn hoặc gõ model");
      if (errs.length) { $("#nMsg", dlg).innerHTML = '<span class="err">' + esc(errs.join(" · ")) + "</span>"; return; }
      $("#nMsg", dlg).textContent = "Đang tạo...";
      api("/v1/agents", { method: "POST", body: { key: key, name: name, provider: $("#nProv", dlg).value, model: model, systemPrompt: $("#nPrompt", dlg).value, maxIterations: parseInt($("#nIter", dlg).value, 10) || 50, workspaceMemoryEnabled: $("#nWsMem", dlg).checked } })
        .then(function (r) {
          var think = $("#nThink", dlg).value;
          var after = think !== "off" ? api("/v1/agents/" + r.agent.id, { method: "PATCH", body: { thinkingLevel: think } }) : Promise.resolve();
          return after.then(function () { toast("Đã tạo agent " + name); dlg.close(); dlg.remove(); onDone(); });
        })
        .catch(function (e) { $("#nMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  PAGES.agents = function () {
    var m = page("Agents", "Trợ lý AI trong workspace — mỗi agent có model, system prompt và quyền riêng");
    var top = card(m);
    top.innerHTML = '<div class="row" style="justify-content:space-between;align-items:center"><span class="muted">Tạo agent mới rồi gắn vào kênh chat, hoặc bấm "Cấu hình" để sửa agent có sẵn.</span><button id="aOpen">＋ Tạo agent</button></div>';
    if (!isAdmin()) top.innerHTML = '<span class="muted">' + (canEditAgents() ? "Bấm «Cấu hình» để sửa tên, model, prompt, skill của agent. Tạo / xóa agent, bật tắt tool và cấp MCP do người Quản trị làm." : "Bạn đang có quyền xem. Muốn sửa cấu hình agent, nhờ người Quản trị bật «Được sửa cấu hình agent» cho tài khoản.") + "</span>";
    if ($("#aOpen")) $("#aOpen").onclick = function () { openAgentCreate(function () { load(); refreshAgents(); }); };
    var listC = card(m, "Danh sách");

    // Dialog cấu hình chi tiết agent: thinking, vòng lặp, tools, skills, fallback
    function openConfig(a, reload) {
      var dlg = el("dialog", { style: "width:680px;max-width:95vw;padding:18px" });
      dlg.innerHTML =
        '<h3 style="margin:0 0 10px">Cấu hình: ' + esc(a.name) + ' <code>' + esc(a.key) + '</code></h3>' +
        '<label>Tên hiển thị</label><input id="dName" style="width:100%">' +
        '<label style="margin-top:8px">Model</label>' +
        '<div class="row"><select id="dProv" style="flex:1"></select><select id="dModel" style="flex:2"></select><input id="dModelFree" placeholder="hoặc gõ model id" style="flex:1"></div>' +
        '<div class="row" style="margin-top:8px"><span class="muted">Thinking:</span><select id="dThink"><option>off</option><option>minimal</option><option>low</option><option>medium</option><option>high</option></select>' +
        '<span class="muted">Max vòng lặp:</span><input id="dIter" type="number" min="1" max="100" style="width:80px;flex:0"></div>' +
        '<label style="display:flex;align-items:center;gap:7px;margin-top:9px"><input id="dWsMem" type="checkbox" style="flex:0"> Dùng Workspace Semantic <span class="muted">— tắt nếu agent không được dùng kiến thức chung</span></label>' +
        '<label style="display:flex;align-items:center;gap:7px;margin-top:6px"><input id="dLibW" type="checkbox" style="flex:0"> Cho agent ghi vào Thư viện file của mình <span class="muted">— mặc định chỉ đọc · <a href="#/library?agent=' + esc(a.id) + '" id="dLibLink">mở thư viện của agent</a></span></label>' +
        '<div id="dBrWrap" hidden><label>Hồ sơ trình duyệt <span class="muted">— cookie đăng nhập sẵn cho tool browser (quản lý ở <a href="#/browser" id="dBrLink">Trình duyệt</a>)</span></label><select id="dBr" style="width:100%"><option value="">(trình duyệt trống — không đăng nhập sẵn)</option></select></div>' +
        '<label>System prompt</label><textarea id="dPrompt" rows="8" style="width:100%;font-size:.85rem"></textarea>' +
        '<label>Model dự phòng <span class="muted">— model chính lỗi, hết hạn mức hoặc quá tải thì thử lần lượt từ trên xuống</span></label>' +
        '<div id="dFbList"></div><div><button class="ghost" id="dFbAdd" type="button">＋ Thêm model dự phòng</button></div>' +
        '<label>Skills được cấp (grant riêng cho agent — skill phạm vi "granted" chỉ agent được cấp mới thấy)</label><div id="dSkills" style="max-height:170px;overflow:auto"></div>' +
        '<div id="dAdm"><label>Tools (bỏ tick = tắt cho agent này)</label><div id="dTools" class="row" style="max-height:150px;overflow:auto"></div>' +
        '<label>MCP servers được cấp (server phạm vi "granted" chỉ agent được cấp mới dùng tool)</label><div id="dMcp" style="max-height:170px;overflow:auto"></div></div>' +
        '<div class="row" style="margin-top:12px"><button id="dSave">Lưu</button><button class="ghost" id="dClose">Đóng</button><span id="dMsg" class="muted"></span></div>';
      document.body.appendChild(dlg);
      dlg.showModal();
      wireModelPicker(dlg, "#dProv", "#dModel", "#dModelFree", { provider: a.provider, model: a.model });
      $("#dName", dlg).value = a.name || "";
      $("#dThink", dlg).value = a.thinkingLevel || "off";
      $("#dIter", dlg).value = a.maxIterations || 50;
      $("#dWsMem", dlg).checked = a.workspaceMemoryEnabled !== false;
      $("#dLibW", dlg).checked = a.libraryWritable === true;
      $("#dLibLink", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      $("#dBrLink", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      var brLoaded = false;
      if (isAdmin()) api("/v1/browser").then(function (j) {
        var sel = $("#dBr", dlg);
        j.profiles.forEach(function (p) { sel.appendChild(el("option", { value: p.id }, esc(p.name) + " (" + p.cookieCount + " cookie)")); });
        sel.value = a.browserProfileId || "";
        $("#dBrWrap", dlg).hidden = false; brLoaded = true;
      }).catch(function () {});
      $("#dPrompt", dlg).value = a.systemPrompt || "";
      // Mỗi dòng dự phòng = chọn provider + model (như ô Model phía trên), ✕ để bỏ.
      function addFallbackRow(init) {
        var row = el("div", { "class": "row fbrow", style: "margin:4px 0" },
          '<select class="fbP" style="flex:1"></select><select class="fbM" style="flex:2"></select>' +
          '<input class="fbF" placeholder="hoặc gõ model id" style="flex:1">' +
          '<button class="ghost fbX" type="button" title="Bỏ dòng này" style="flex:0">✕</button>');
        $("#dFbList", dlg).appendChild(row);
        wireModelPicker(row, ".fbP", ".fbM", ".fbF", init);
        $(".fbX", row).onclick = function () { row.remove(); };
      }
      (Array.isArray(a.providerFallback) ? a.providerFallback : []).forEach(function (f) {
        if (f && f.provider && f.model) addFallbackRow({ provider: f.provider, model: f.model });
      });
      $("#dFbAdd", dlg).onclick = function () { addFallbackRow(null); };
      var disabled = a.disabledTools || [];
      if (!isAdmin()) $("#dAdm", dlg).innerHTML = '<div class="muted" style="margin-top:10px;font-size:.82rem">Tool, MCP và hồ sơ trình duyệt của agent do người Quản trị cấp.</div>';
      else api("/v1/tools").then(function (j) {
        $("#dTools", dlg).innerHTML = j.tools.map(function (t) {
          var off = disabled.indexOf(t.name) >= 0;
          return '<label style="display:inline-flex;align-items:center;gap:4px;margin:2px 8px 2px 0"><input type="checkbox" class="tk" value="' + esc(t.name) + '"' + (off ? "" : " checked") + '> <code>' + esc(t.name) + '</code></label>';
        }).join("");
      });
      var grantsInit = {};
      api("/v1/agents/" + a.id + "/skills").then(function (j) {
        $("#dSkills", dlg).innerHTML = j.skills.length ? j.skills.map(function (s) {
          grantsInit[s.id] = s.granted;
          return '<label style="display:flex;align-items:center;gap:6px;margin:3px 0"><input type="checkbox" class="sk" value="' + esc(s.id) + '"' + (s.granted ? " checked" : "") + '> <code>' + esc(s.slug) + '</code> <span class="muted">' + esc(s.name) + '</span> <span class="pill">' + esc(s.visibility) + (s.enabled ? "" : " · tắt") + '</span></label>';
        }).join("") : '<span class="muted">chưa có skill nào trong workspace</span>';
      });
      var mcpInit = {};
      if (isAdmin()) api("/v1/agents/" + a.id + "/mcp").then(function (j) {
        $("#dMcp", dlg).innerHTML = j.servers.length ? j.servers.map(function (s) {
          mcpInit[s.id] = s.granted;
          return '<label style="display:flex;align-items:center;gap:6px;margin:3px 0"><input type="checkbox" class="mc" value="' + esc(s.id) + '"' + (s.granted ? " checked" : "") + '> <code>' + esc(s.name) + '</code> <span class="muted">' + esc(s.transport) + (s.tools && s.tools.length ? " · " + s.tools.length + " tool" : "") + '</span> <span class="pill">' + esc(s.visibility) + (s.enabled ? "" : " · tắt") + '</span></label>';
        }).join("") : '<span class="muted">chưa có MCP server nào trong workspace</span>';
      });
      $("#dClose", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      $("#dSave", dlg).onclick = function () {
        var fb = [], fbMissing = false;
        dlg.querySelectorAll(".fbrow").forEach(function (row) {
          var fp = $(".fbP", row).value, fm = $(".fbF", row).value.trim() || $(".fbM", row).value;
          if (!fp || !fm) { fbMissing = true; return; }
          fb.push({ provider: fp, model: fm });
        });
        if (fbMissing) { $("#dMsg", dlg).innerHTML = '<span class="err">Model dự phòng: chọn đủ provider và model, hoặc bấm ✕ để bỏ dòng</span>'; return; }
        var disabledNow = [];
        dlg.querySelectorAll(".tk").forEach(function (cb) { if (!cb.checked) disabledNow.push(cb.value); });
        var model = $("#dModelFree", dlg).value.trim() || $("#dModel", dlg).value;
        if (!model) { $("#dMsg", dlg).innerHTML = '<span class="err">Chưa chọn model</span>'; return; }
        var patch = {
          name: $("#dName", dlg).value.trim() || a.name,
          provider: $("#dProv", dlg).value,
          model: model,
          thinkingLevel: $("#dThink", dlg).value,
          maxIterations: parseInt($("#dIter", dlg).value, 10) || 50,
          systemPrompt: $("#dPrompt", dlg).value,
          providerFallback: fb,
          workspaceMemoryEnabled: $("#dWsMem", dlg).checked,
          libraryWritable: $("#dLibW", dlg).checked
        };
        if (isAdmin()) patch.disabledTools = disabledNow;
        if (brLoaded) patch.browserProfileId = $("#dBr", dlg).value || null;
        var ops = [api("/v1/agents/" + a.id, { method: "PATCH", body: patch })];
        dlg.querySelectorAll(".sk").forEach(function (cb) {
          var was = grantsInit[cb.value];
          if (cb.checked && !was) ops.push(api("/v1/skills/" + cb.value + "/grants/agent", { method: "POST", body: { agentId: a.id } }));
          if (!cb.checked && was) ops.push(api("/v1/skills/" + cb.value + "/grants/agent/" + a.id, { method: "DELETE" }));
        });
        dlg.querySelectorAll(".mc").forEach(function (cb) {
          var was = mcpInit[cb.value];
          if (cb.checked && !was) ops.push(api("/v1/mcp/" + cb.value + "/grants/agent", { method: "POST", body: { agentId: a.id } }));
          if (!cb.checked && was) ops.push(api("/v1/mcp/" + cb.value + "/grants/agent/" + a.id, { method: "DELETE" }));
        });
        Promise.all(ops).then(function () { toast("Đã lưu cấu hình"); dlg.close(); dlg.remove(); reload(); })
          .catch(function (e) { $("#dMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
    }

    function load() {
      api("/v1/agents").then(function (j) {
        listC.innerHTML = "<h3>Danh sách</h3>";
        state.agents = j.agents; // Chat thấy ngay model vừa chọn
        if (!j.agents.length) {
          listC.innerHTML += '<div class="muted">Chưa có agent nào — bấm "＋ Tạo agent" ở trên.</div>';
          return;
        }
        listC.appendChild(table(["Key", "Tên", "Model", "Thinking", "Workspace Memory", "Prompt", ""], j.agents, function (a) {
          var tr = el("tr");
          var promptPreview = (a.systemPrompt || "").replace(/\\s+/g, " ").slice(0, 60);
          tr.innerHTML =
            "<td><code>" + esc(a.key) + "</code></td><td>" + esc(a.name) + "</td>" +
            (a.model ? "<td><span class='pill'>" + esc(a.provider) + "</span> <code>" + esc(a.model) + "</code></td>" : "<td><span class='err'>Chưa chọn model</span></td>") +
            "<td><span class='pill'>" + esc(a.thinkingLevel || "off") + "</span></td>" +
            "<td><span class='pill " + (a.workspaceMemoryEnabled === false ? "" : "ok") + "'>" + (a.workspaceMemoryEnabled === false ? "Tắt" : "Bật") + "</span></td>" +
            "<td class='muted' style='max-width:220px'>" + (promptPreview ? esc(promptPreview) + "…" : "<i>(trống)</i>") + "</td>";
          var td = el("td");
          var cfg = el("button", { "class": "ghost sm" }, "Cấu hình"); cfg.onclick = function () { openConfig(a, load); };
          var del = el("button", { "class": "ghost sm" }, "Xóa"); del.onclick = function () { if (confirm('Xóa agent "' + a.name + '"?')) api("/v1/agents/" + a.id, { method: "DELETE" }).then(load).catch(function (e) { toast(e.message, 1); }); };
          if (canEditAgents()) td.appendChild(cfg);
          if (isAdmin()) { td.appendChild(document.createTextNode(" ")); td.appendChild(del); }
          tr.appendChild(td); return tr;
        }));
      });
    }
    load();
  };

  // ---- Providers: danh sách gộp (subscription CLI + API key DB) kiểu card gọn.
  // Chi tiết (đăng nhập, tài khoản, token) ẩn trong phần mở rộng từng dòng;
  // thêm provider API key qua dialog thay vì form luôn mở.
  PAGES.providers = function () {
    var m = page("Providers", "Nhà cung cấp LLM — gói subscription (ChatGPT, Claude, Antigravity) và API key");
    var c = card(m);
    c.innerHTML =
      '<div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Danh sách</h3>' +
      '<span class="row" style="gap:6px"><button id="pvHoiai" class="sm">＋ Kết nối HoiAI</button><button id="pvAdd" class="ghost sm">＋ Thêm provider API key</button></span></div>' +
      '<div id="pvList" style="margin-top:6px"><span class="muted">đang tải...</span></div>';
    $("#pvAdd").onclick = function () { openProviderCreate(); };
    $("#pvHoiai").onclick = function () { openHoiaiConnect(); };

    function fmtVnd(n) { return Number(n).toLocaleString("vi-VN") + " đ"; }

    // Kết nối HoiAI bằng mã kích hoạt: PenAI xin mã → người dùng mở trang HoiAI,
    // đăng nhập, bấm Đồng ý → PenAI hỏi lại định kỳ, nhận API key và tự lưu provider.
    // Không cần tên miền/HTTPS cho PenAI (HoiAI không chuyển hướng về đây).
    function openHoiaiConnect(pName) {
      var dlg = el("dialog", { style: "width:560px;max-width:95vw;padding:20px" });
      dlg.innerHTML =
        '<h3 style="margin:0 0 4px">Kết nối HoiAI</h3>' +
        '<div class="muted" style="margin-bottom:12px">Một tài khoản HoiAI (chat.hoiai.vn) dùng cho chat (chữ, ảnh, tin nhắn thoại), embedding và tạo ảnh — không cần tự tạo API key.</div>' +
        '<div id="hcBody"><span class="muted">Đang lấy mã kích hoạt...</span></div>' +
        '<div class="row" style="margin-top:14px;justify-content:space-between;align-items:center"><a href="#" id="hcPaste" style="font-size:.85rem">Đã có API key HoiAI? Dán khóa</a><button id="hcClose" class="ghost">Đóng</button></div>';
      document.body.appendChild(dlg); dlg.showModal();
      var timer = null, tick = null, closed = false;
      function stop() { if (timer) clearTimeout(timer); if (tick) clearInterval(tick); timer = null; tick = null; }
      dlg.onclose = function () { closed = true; stop(); dlg.remove(); };
      $("#hcClose", dlg).onclick = function () { dlg.close(); };
      $("#hcPaste", dlg).onclick = function (ev) { ev.preventDefault(); dlg.close(); openProviderCreate("hoiai"); };
      var box = $("#hcBody", dlg);
      function failView(msg) {
        stop();
        box.innerHTML = '<div class="err" style="margin-bottom:8px">' + esc(msg) + '</div><button id="hcRetry">Lấy mã mới</button>';
        $("#hcRetry", dlg).onclick = start;
      }
      function start() {
        stop();
        box.innerHTML = '<span class="muted">Đang lấy mã kích hoạt...</span>';
        api("/v1/providers/hoiai/device/start", { method: "POST", body: pName ? { name: pName } : {} }).then(function (r) {
          if (closed) return;
          var left = r.expiresIn || 600, wait = (r.interval || 5) * 1000;
          box.innerHTML =
            '<div style="margin-bottom:8px">1) Mở trang kích hoạt của HoiAI — đăng nhập (hoặc đăng ký nếu chưa có tài khoản).</div>' +
            '<div style="margin-bottom:12px"><button id="hcOpen">Mở trang kích hoạt</button> <span class="muted" style="font-size:.8rem">' + esc(r.verificationUri) + '</span></div>' +
            '<div style="margin-bottom:6px">2) Kiểm tra mã trên trang trùng với mã dưới đây rồi bấm <b>Đồng ý</b>:</div>' +
            '<div style="font-size:2rem;font-weight:700;letter-spacing:4px;text-align:center;padding:10px;border:1px dashed var(--border);border-radius:8px;margin-bottom:8px">' + esc(r.userCode) + '</div>' +
            '<div class="muted" style="font-size:.8rem">Trang này tự cập nhật khi bạn bấm Đồng ý · mã hết hạn sau <b id="hcLeft"></b></div>' +
            '<div id="hcStatus" class="muted" style="margin-top:8px;font-size:.85rem"></div>';
          $("#hcOpen", dlg).onclick = function () { window.open(r.verificationUriComplete, "_blank", "noopener"); };
          function showLeft() {
            var lb = $("#hcLeft", dlg);
            if (lb) lb.textContent = Math.floor(left / 60) + ":" + ("0" + (left % 60)).slice(-2);
          }
          showLeft();
          tick = setInterval(function () { left = Math.max(0, left - 1); showLeft(); if (!left) failView("Mã kích hoạt đã hết hạn."); }, 1000);
          function poll() {
            if (closed) return;
            api("/v1/providers/hoiai/device/poll", { method: "POST", body: { flowId: r.flowId } }).then(function (pr) {
              if (closed) return;
              if (pr.status === "ok") {
                stop();
                var acc = pr.account || {};
                box.innerHTML =
                  '<div class="ok" style="font-size:1.05rem">✓ Đã kết nối HoiAI' + (acc.email ? " — " + esc(acc.email) : "") + "</div>" +
                  '<div class="muted" style="margin-top:6px">Provider <b>' + esc(pr.provider.name) + "</b>" +
                  (pr.provider.defaultModel ? " · model mặc định <b>" + esc(pr.provider.defaultModel) + "</b>" : "") +
                  (typeof acc.credit_vnd === "number" ? " · credit " + fmtVnd(acc.credit_vnd) : "") +
                  ". Vào <b>Agents</b> → chọn provider này cho agent để dùng.</div>";
                toast("Đã kết nối HoiAI");
                PAGES.providers();
                return;
              }
              if (pr.status === "denied") { failView("Bạn đã bấm Từ chối trên trang HoiAI."); return; }
              if (pr.status === "expired") { failView("Mã kích hoạt đã hết hạn."); return; }
              if (pr.status === "slow_down") wait += 5000;
              timer = setTimeout(poll, wait);
            }).catch(function (e) {
              if (closed) return;
              if (/không tồn tại/.test(e.message)) { failView(e.message); return; }
              var st = $("#hcStatus", dlg);
              if (st) st.innerHTML = '<span class="err">' + esc(e.message) + "</span> — đang thử lại...";
              timer = setTimeout(poll, wait * 2);
            });
          }
          timer = setTimeout(poll, wait);
        }).catch(function (e) { if (!closed) failView(e.message); });
      }
      start();
    }

    function accStatusHtml(a) {
      if (a.status === "needs_reauth") return '<span class="pill err">cần đăng nhập lại</span>';
      if (a.status === "cooldown") return '<span class="pill">nghẽn — nghỉ ' + (a.cooldownSeconds || 0) + "s</span>";
      return '<span class="pill ok">sẵn sàng</span>' + (a.inFlight ? ' <span class="pill">' + a.inFlight + " đang chạy</span>" : "");
    }

    // Đăng nhập codex (OAuth). PenAI chạy trên server nên trang callback
    // localhost:1455 mở ở MÁY NGƯỜI DÙNG, server không nhận được → hiện ô dán
    // link callback để hoàn tất. Vẫn poll phòng khi chạy local (tự hoàn tất).
    // reauthAlias: đăng nhập lại MỘT tài khoản đã có trong pool — xong khi tài khoản đó hết
    // trạng thái "cần đăng nhập lại" (provider vốn đã loggedIn nhờ tài khoản khác).
    function codexLogin(container, pName, btn, expectCount, reauthAlias) {
      btn.disabled = true; btn.textContent = "Đang lấy link...";
      api("/v1/providers/" + pName + "/login", { method: "POST" }).then(function (r) {
        window.open(r.authorizeUrl, "_blank");
        btn.textContent = "Đang chờ đăng nhập...";
        var f = el("div", { style: "margin-top:8px" });
        f.className = "pv-login-flow";
        f.innerHTML =
          '<div style="margin-bottom:6px">1) <a href="' + esc(r.authorizeUrl) + '" target="_blank" rel="noopener">Mở link đăng nhập ChatGPT</a> (tab mới đã tự mở)</div>' +
          '<div class="muted" style="font-size:.78rem;margin-bottom:6px">2) Đăng nhập xong trình duyệt dừng ở trang lỗi <code>localhost:1455</code> — copy TOÀN BỘ link trên thanh địa chỉ rồi dán vào đây (hạn 10 phút, link chỉ dùng được một lần).</div>' +
          '<div class="row"><input class="pv-cb" placeholder="http://localhost:1455/auth/callback?code=..." style="flex:1"><button class="sm pv-cb-btn">Hoàn tất</button><span class="muted pv-cb-msg"></span></div>';
        var old = container.querySelector(".pv-login-flow");
        if (old) old.remove();
        container.appendChild(f);
        container.style.display = "";
        var poll = setInterval(function () {
          api("/v1/providers").then(function (jj) {
            var pv = jj.providers.find(function (x) { return x.name === pName; });
            var n = (pv && pv.accounts) ? pv.accounts.length : 0;
            var finished = reauthAlias
              ? !!pv && (pv.accounts || []).some(function (a) { return a.alias === reauthAlias && a.status !== "needs_reauth"; })
              : !!pv && pv.loggedIn && (expectCount === undefined || n > expectCount);
            if (finished) { clearInterval(poll); PAGES.providers(); }
          }).catch(function () {});
        }, 2500);
        setTimeout(function () { clearInterval(poll); }, 600000);
        var input = f.querySelector(".pv-cb"), submit = f.querySelector(".pv-cb-btn"), msg = f.querySelector(".pv-cb-msg");
        submit.onclick = function () {
          var v = input.value.trim();
          if (!v) { msg.innerHTML = '<span class="err">Hãy dán link callback</span>'; return; }
          submit.disabled = true; msg.textContent = "Đang xác thực...";
          api("/v1/providers/" + pName + "/login/callback", { method: "POST", body: { url: v } })
            .then(function (res) { clearInterval(poll); toast("ChatGPT: đã thêm " + (res.email || "tài khoản")); PAGES.providers(); })
            .catch(function (e) { submit.disabled = false; msg.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
        };
        input.onkeydown = function (ev) { if (ev.key === "Enter") submit.onclick(); };
      }).catch(function (e) { btn.disabled = false; btn.textContent = "Lỗi: " + e.message; });
    }

    // Đăng nhập CLI subscription (claude-code / antigravity): link + dán code
    function cliLoginFlow(container, p, label, btn) {
      btn.disabled = true; var oldText = btn.textContent; btn.textContent = "Đang lấy link...";
      api("/v1/providers/" + p.name + "/login", { method: "POST" }).then(function (r) {
        btn.textContent = "Đang chờ đăng nhập...";
        var f = el("div", { style: "margin-top:8px" });
        f.innerHTML =
          '<div style="margin-bottom:6px">1) <a href="' + esc(r.authorizeUrl) + '" target="_blank" rel="noopener">Mở link đăng nhập ' + esc(label) + "</a></div>" +
          '<div class="muted" style="font-size:.78rem;margin-bottom:6px">2) Đăng nhập xong copy authorization code dán vào đây (một số luồng tự hoàn tất — trang này tự cập nhật).</div>' +
          '<div class="row"><input class="pv-code" placeholder="dán authorization code" style="flex:1"><button class="sm pv-code-btn">Xác nhận</button><span class="muted pv-code-msg"></span></div>';
        var old = container.querySelector(".pv-login-flow");
        if (old) old.remove();
        f.className = "pv-login-flow";
        container.appendChild(f);
        var input = f.querySelector(".pv-code"), submit = f.querySelector(".pv-code-btn"), msg = f.querySelector(".pv-code-msg");
        var busy = false, done = false;
        // Mỗi link chỉ đi với đúng phiên đang chờ trên server: hiện rõ hạn của link,
        // hết hạn thì mở lại nút để lấy link mới (mã lấy từ link cũ sẽ bị từ chối).
        // Provider không báo hạn (Claude): giữ cách cũ — ngừng tự kiểm tra sau 4 phút, ô dán vẫn dùng được
        var hasTtl = Number(r.expiresInSec) > 0, deadline = Date.now() + (hasTtl ? Number(r.expiresInSec) : 240) * 1000;
        var left = el("div", { "class": "muted", style: "font-size:.78rem;margin-top:6px" });
        f.appendChild(left);
        function stop() { done = true; clearInterval(poll); clearInterval(tick); }
        function reopen(text) { btn.disabled = false; btn.textContent = text || oldText; }
        var tick = setInterval(function () {
          if (!f.isConnected) { stop(); return; }
          var s = Math.round((deadline - Date.now()) / 1000);
          if (!hasTtl) { if (s <= 0) clearInterval(poll); return; }
          if (s > 0) { left.textContent = "Link này còn dùng được " + Math.floor(s / 60) + " phút " + (s % 60) + " giây. Chỉ dán mã lấy từ đúng link này."; return; }
          if (busy) return;
          stop(); submit.disabled = true; input.disabled = true;
          left.innerHTML = '<span class="err">Link đã hết hạn — bấm «Lấy link mới», đóng tab Google cũ rồi đăng nhập lại bằng link mới.</span>';
          reopen("Lấy link mới");
        }, 1000);
        var poll = setInterval(function () {
          api("/v1/providers").then(function (jj) {
            var cur = jj.providers.find(function (x) { return x.name === p.name; });
            if (cur && cur.loggedIn && !done) { stop(); toast(label + ": đăng nhập thành công"); PAGES.providers(); }
          }).catch(function () {});
        }, 3000);
        submit.onclick = function () {
          var codeVal = input.value.trim();
          if (busy || done) return;
          if (!codeVal) { msg.innerHTML = '<span class="err">Hãy dán code</span>'; return; }
          busy = true; submit.disabled = true; msg.textContent = "Đang xác thực...";
          api("/v1/providers/" + p.name + "/login/code", { method: "POST", body: { code: codeVal } })
            .then(function () { stop(); toast(label + ": đăng nhập thành công"); PAGES.providers(); })
            .catch(function (e) {
              busy = false; submit.disabled = false;
              msg.innerHTML = '<span class="err">' + esc(e.message) + "</span>";
              // Luôn cho lấy link mới ngay, không phải tải lại trang
              reopen("Lấy link mới");
            });
        };
        input.onkeydown = function (ev) { if (ev.key === "Enter") submit.onclick(); };
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = oldText;
        toast(e.message, 1);
        if (/đã đăng nhập sẵn/.test(e.message)) PAGES.providers();
      });
    }

    function kindLabel(p, dbRow) {
      if (p.kind === "codex") return "ChatGPT subscription";
      if (p.kind === "claude-code") return "Claude Max";
      if (p.kind === "antigravity") return "Google Antigravity";
      if (dbRow) {
        if (dbRow.kind === "openai") return "OpenAI API";
        if (dbRow.kind === "gemini") return "Gemini API";
        if (dbRow.kind === "qwen" || dbRow.kind === "dashscope") return "Qwen API";
        if (dbRow.kind === "hoiai") return "HoiAI";
        if (dbRow.kind === "anthropic") return "Anthropic API";
        if (dbRow.kind === "openai-compat") return "OpenAI-compatible";
        return dbRow.kind;
      }
      return "LLM";
    }

    function openProviderEdit(row) {
      var dlg = el("dialog", { style: "width:620px;max-width:95vw;padding:20px" });
      dlg.innerHTML =
        '<h3 style="margin:0 0 4px">Cấu hình provider ' + esc(row.name) + "</h3>" +
        '<div class="muted" style="margin-bottom:10px">Để trống API key nếu chỉ đổi model. Khi lưu, PenAI kiểm tra thật chat và embedding trước khi cập nhật.</div>' +
        '<label>API key mới (không bắt buộc)</label><input id="peKey" type="password" autocomplete="off" placeholder="Chỉ dán khi cần xoay khóa" style="width:100%">' +
        '<label>Model chat mặc định</label><input id="peChat" style="width:100%" value="' + esc(row.defaultModel || "") + '">' +
        '<label>Model embedding</label><input id="peEmbed" style="width:100%" value="' + esc(row.defaultEmbeddingModel || "") + '">' +
        '<div class="row"><div><label>Số chiều</label><input id="peDim" type="number" min="64" max="4096" value="' + esc(row.embeddingDimensions || 768) + '" style="width:110px"></div>' +
        '<label style="display:flex;align-items:center;gap:6px;margin-top:22px"><input id="peDefault" type="checkbox" style="flex:0"' + (row.isDefaultEmbedding ? " checked" : "") + '> Embedding mặc định của workspace</label>' +
        '<label style="display:flex;align-items:center;gap:6px;margin-top:22px"><input id="peEnabled" type="checkbox" style="flex:0"' + (row.enabled ? " checked" : "") + "> Bật provider</label></div>" +
        '<div class="row" style="margin-top:14px"><button id="peSave">Kiểm tra & lưu</button><button id="peCancel" class="ghost">Hủy</button><span id="peMsg" class="muted"></span></div>';
      document.body.appendChild(dlg); dlg.showModal();
      $("#peCancel", dlg).onclick = function () { dlg.close(); };
      dlg.onclose = function () { dlg.remove(); };
      $("#peSave", dlg).onclick = function () {
        var body = {
          defaultModel: $("#peChat", dlg).value.trim() || null,
          defaultEmbeddingModel: $("#peEmbed", dlg).value.trim() || null,
          embeddingDimensions: parseInt($("#peDim", dlg).value, 10) || null,
          isDefaultEmbedding: $("#peDefault", dlg).checked,
          enabled: $("#peEnabled", dlg).checked
        };
        var key = $("#peKey", dlg).value.trim(); if (key) body.apiKey = key;
        $("#peSave", dlg).disabled = true; $("#peMsg", dlg).textContent = "Đang kiểm tra...";
        api("/v1/providers-db/" + row.id, { method: "PATCH", body: body })
          .then(function () { toast("Đã cập nhật provider"); dlg.close(); PAGES.providers(); })
          .catch(function (e) { $("#peSave", dlg).disabled = false; $("#peMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
    }

    Promise.all([api("/v1/providers"), api("/v1/providers-db").catch(function () { return { providers: [] }; })]).then(function (rs) {
      var live = rs[0].providers || [];
      var dbRows = rs[1].providers || [];
      var dbByName = {};
      dbRows.forEach(function (d) { dbByName[d.name] = d; });
      var listEl = $("#pvList");
      listEl.innerHTML = "";

      // Cài / cập nhật CLI (claude | agy) từ Dashboard: máy chủ (dịch vụ root) tự chọn cách chạy hợp
      // CPU — chạy thẳng, qua giả lập CPU (CPU đời cũ thiếu tập lệnh), Claude còn bản 2.1.112.
      function cliInstallFlow(cli, label, box, btn, fallbackHtml) {
        var startedAt = Date.now(), seenBusy = false;
        if (btn) btn.disabled = true;
        box.style.display = "";
        box.innerHTML = '<div class="muted">Đang gửi yêu cầu…</div>';
        api("/v1/system/cli/" + cli + "/install", { method: "POST" }).then(function () {
          poll();
        }).catch(function (e) {
          if (btn) btn.disabled = false;
          box.innerHTML = '<div class="err" style="font-size:.85rem">' + esc(e.message) + "</div>" + (fallbackHtml || "");
        });
        function poll() {
          if (location.hash.indexOf("#/providers") !== 0) return;
          api("/v1/system/cli/" + cli).then(function (j) {
            var busy = j.pending || j.installing;
            if (busy) seenBusy = true;
            var st = j.status || {};
            if (busy || (!seenBusy && Date.now() - startedAt < 15000)) {
              box.innerHTML = '<div style="font-size:.88rem">⏳ <b>Đang cài ' + esc(label) + ' cho máy chủ này…</b> Thường 1–3 phút (máy CPU đời cũ phải tải thêm bộ giả lập CPU). Có thể rời trang, việc cài vẫn chạy.</div>';
              setTimeout(poll, 3000); return;
            }
            if (btn) btn.disabled = false;
            if (st.state === "ok") { toast(label + ": " + (st.message || "đã cài xong")); PAGES.providers(); return; }
            box.innerHTML = '<div class="err" style="font-size:.85rem">' + esc(st.message || "Cài không thành công") + "</div>" + (fallbackHtml || "");
          }).catch(function () { setTimeout(poll, 4000); });
        }
      }
      function addRow(p, dbRow, offline) {
        var box = el("div", { style: "border-bottom:1px solid var(--border);padding:10px 0" });
        var head = el("div", { "class": "row", style: "justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap" });
        var pills = '<span class="pill">' + esc(kindLabel(p, dbRow)) + "</span> ";
        if (offline) {
          pills += '<span class="pill">đã tắt</span>';
        } else if (p.kind === "codex") {
          var accs = p.accounts || [];
          pills += accs.length ? '<span class="pill ok">' + accs.length + " tài khoản</span>" : '<span class="pill err">chưa đăng nhập</span>';
          if (accs.some(function (a) { return a.status === "needs_reauth"; })) pills += ' <span class="pill err">có tài khoản cần đăng nhập lại</span>';
        } else if (p.kind === "claude-code" || p.kind === "antigravity") {
          if (p.cliInstalled === false) pills += '<span class="pill err">chưa cài CLI</span>';
          else pills += p.loggedIn ? '<span class="pill ok">đã đăng nhập</span>' : '<span class="pill err">chưa đăng nhập</span>';
          if (p.cliInstalled !== false && p.cliMode === "emu") pills += ' <span class="pill" title="CPU máy chủ thiếu tập lệnh nên CLI chạy qua bộ giả lập CPU — khởi động chậm hơn vài giây">chạy qua giả lập CPU</span>';
          if (p.cliInstalled !== false && p.cliMode === "legacy") pills += ' <span class="pill" title="CPU máy chủ thiếu AVX2 — đang dùng bản cũ 2.1.112. Bấm Chi tiết → Cập nhật Claude để thử lên bản mới qua giả lập CPU">bản cũ</span>';
        } else if (dbRow) {
          pills += dbRow.hasKey ? '<span class="pill ok">API key</span>' : '<span class="pill err">thiếu key</span>';
        }
        var modelInfo = "";
        if (dbRow && dbRow.defaultModel) modelInfo += ' <span class="muted" style="font-size:.78rem">chat: ' + esc(dbRow.defaultModel) + "</span>";
        if (dbRow && dbRow.defaultEmbeddingModel) modelInfo += ' <span class="muted" style="font-size:.78rem">embedding: ' + esc(dbRow.defaultEmbeddingModel) + " (" + esc(dbRow.embeddingDimensions || "auto") + "D)</span>";
        if (dbRow && dbRow.isDefaultEmbedding) modelInfo += ' <span class="pill ok">embedding mặc định</span>';
        head.innerHTML = "<span><b>" + esc(p.name) + "</b> " + pills + modelInfo + "</span>";
        var btns = el("span", { "class": "row", style: "gap:6px;align-items:center" });
        head.appendChild(btns);
        box.appendChild(head);
        var detail = el("div", { style: "margin:8px 0 0 14px;display:none" });
        box.appendChild(detail);
        var detailBuilt = false;

        function toggleDetail(build) {
          if (!detailBuilt) { build(); detailBuilt = true; }
          detail.style.display = detail.style.display === "none" ? "" : "none";
        }

        if (!offline && (p.kind === "claude-code" || p.kind === "antigravity")) {
          var label = kindLabel(p, dbRow);
          var buildCli = function () {
            var loginBtn = el("button", { "class": "ghost sm" }, p.loggedIn ? "Đăng nhập lại" : "Lấy link đăng nhập");
            loginBtn.onclick = function () { cliLoginFlow(detail, p, label, loginBtn); };
            var lr = el("div", { "class": "row", style: "align-items:center;gap:8px" });
            lr.appendChild(loginBtn);
            if (p.kind === "claude-code") {
              lr.appendChild(el("span", { "class": "muted", style: "font-size:.78rem" }, "Token có hạn 1 năm — hết hạn thì đăng nhập lại tại đây."));
            }
            detail.appendChild(lr);
            if (isAdmin()) {
              var cliN = p.kind === "claude-code" ? "claude" : "agy";
              var upRow = el("div", { "class": "row", style: "margin-top:8px;align-items:center;gap:8px" });
              var upB = el("button", { "class": "ghost sm" }, "⬆️ Cập nhật " + esc(label));
              var upBox = el("div", { style: "margin-top:6px;display:none" });
              upB.onclick = function () { cliInstallFlow(cliN, label, upBox, upB); };
              upRow.appendChild(upB);
              upRow.appendChild(el("span", { "class": "muted", style: "font-size:.78rem" }, "Phiên bản: " + esc(p.cliVersion || "?") + (p.cliMode === "emu" ? " — chạy qua giả lập CPU, không tự cập nhật" : "")));
              detail.appendChild(upRow); detail.appendChild(upBox);
            }
            if (p.kind === "claude-code") {
              var tokRow = el("div", { "class": "row", style: "margin-top:8px" });
              tokRow.innerHTML =
                '<input class="pv-tok" type="password" autocomplete="off" placeholder="hoặc dán token sk-ant-… (lấy bằng lệnh: claude setup-token)" style="flex:1">' +
                '<button class="ghost sm pv-tok-btn">Lưu token</button><span class="muted pv-tok-msg"></span>';
              detail.appendChild(tokRow);
              var tokIn = tokRow.querySelector(".pv-tok"), tokBtn = tokRow.querySelector(".pv-tok-btn"), tokMsg = tokRow.querySelector(".pv-tok-msg");
              tokBtn.onclick = function () {
                var t = tokIn.value.trim();
                if (!t) { tokMsg.innerHTML = '<span class="err">Hãy dán token</span>'; return; }
                tokBtn.disabled = true; tokMsg.textContent = "Đang kiểm tra token...";
                api("/v1/providers/" + p.name + "/login/token", { method: "POST", body: { token: t } })
                  .then(function (r) { toast("Claude: " + (r.message || "token hợp lệ")); PAGES.providers(); })
                  .catch(function (e) { tokBtn.disabled = false; tokMsg.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
              };
            }
          };
          if (p.cliInstalled === false) {
            // Máy chủ chưa có file chạy của CLI: hướng dẫn cài thay vì để bấm đăng nhập rồi lỗi.
            var cliName = p.kind === "claude-code" ? "claude" : "agy";
            var howHtml = '<div class="muted" style="font-size:.85rem;line-height:1.6;margin-top:6px">Máy chủ chưa có công cụ dòng lệnh <code>' + cliName + "</code> của " + esc(label) + ". " +
              "Đăng nhập SSH vào máy chủ rồi chạy:<br><code>sudo penai install-cli " + cliName + "</code><br>" +
              "(máy cài nhiều bản PenAI thì thêm <code>--instance &lt;tên&gt;</code> sau chữ penai). Cài xong tải lại trang này rồi bấm <b>Đăng nhập</b>.</div>";
            if (isAdmin()) {
              var instB = el("button", { "class": "sm" }, "⚙️ Cài " + esc(label));
              instB.onclick = function () { cliInstallFlow(cliName, label, detail, instB, howHtml); };
              btns.appendChild(instB);
            } else {
              var howB = el("button", { "class": "sm" }, "Cách cài");
              howB.onclick = function () { toggleDetail(function () { detail.innerHTML = howHtml; }); };
              btns.appendChild(howB);
            }
          } else if (p.loggedIn) {
            var moreB = el("button", { "class": "ghost sm" }, "Chi tiết");
            moreB.onclick = function () { toggleDetail(buildCli); };
            btns.appendChild(moreB);
          } else {
            var loginNow = el("button", { "class": "sm" }, "Đăng nhập");
            loginNow.onclick = function () {
              if (!detailBuilt) { buildCli(); detailBuilt = true; }
              detail.style.display = "";
              var inner = detail.querySelector("button");
              if (inner) inner.click();
              loginNow.style.display = "none";
            };
            btns.appendChild(loginNow);
          }
        } else if (!offline && p.kind === "codex") {
          var accs2 = p.accounts || [];
          var addB = el("button", { "class": "sm" }, accs2.length ? "＋ Tài khoản" : "Đăng nhập ChatGPT");
          addB.onclick = function () { codexLogin(detail, p.name, addB, accs2.length); };
          btns.appendChild(addB);
          if (accs2.length) {
            var accB = el("button", { "class": "ghost sm" }, "Chi tiết");
            accB.onclick = function () {
              toggleDetail(function () {
                accs2.forEach(function (a) {
                  var ar = el("div", { "class": "row", style: "justify-content:space-between;align-items:center;margin:4px 0" });
                  ar.innerHTML = "<span>👤 " + esc(a.email || a.alias) + " " + accStatusHtml(a) + "</span>";
                  var abtns = el("span");
                  if (a.status === "needs_reauth") {
                    var re = el("button", { "class": "ghost sm" }, "Đăng nhập lại");
                    re.onclick = function () { codexLogin(detail, p.name, re, undefined, a.alias); };
                    abtns.appendChild(re); abtns.appendChild(document.createTextNode(" "));
                  }
                  var delA = el("button", { "class": "ghost sm" }, "Gỡ");
                  delA.onclick = function () {
                    if (!confirm("Gỡ tài khoản " + (a.email || a.alias) + " khỏi pool?")) return;
                    api("/v1/providers/" + p.name + "/accounts/" + encodeURIComponent(a.alias), { method: "DELETE" })
                      .then(function () { toast("Đã gỡ"); PAGES.providers(); })
                      .catch(function (e) { toast(e.message, 1); });
                  };
                  abtns.appendChild(delA);
                  ar.appendChild(abtns);
                  detail.appendChild(ar);
                });
                var hint = el("div", { "class": "muted", style: "font-size:.78rem;margin-top:4px" });
                hint.textContent = "Thêm tài khoản thứ 2, 3... để nhiều người chat cùng lúc — hệ thống tự chia việc, tài khoản hết quota tự chuyển.";
                detail.appendChild(hint);
              });
            };
            btns.appendChild(accB);
          }
        } else if (dbRow && dbRow.kind === "hoiai") {
          var hAccB = el("button", { "class": "ghost sm" }, "Tài khoản");
          hAccB.onclick = function () {
            toggleDetail(function () {
              detail.innerHTML = '<span class="muted">Đang đọc tài khoản HoiAI...</span>';
              api("/v1/providers-db/" + dbRow.id + "/hoiai-account").then(function (a) {
                detail.innerHTML =
                  "<div>👤 " + esc(a.email || a.keyName || "(HoiAI không trả email)") +
                  (a.creditVnd !== null && a.creditVnd !== undefined ? " · credit còn <b>" + fmtVnd(a.creditVnd) + "</b>" : "") +
                  (a.topupUrl ? ' · <a href="' + esc(a.topupUrl) + '" target="_blank" rel="noopener">Nạp credit</a>' : "") + "</div>" +
                  (a.allowedModels && a.allowedModels.length ? '<div class="muted" style="font-size:.78rem;margin-top:4px">Model được dùng: ' + a.allowedModels.map(function (x) { return esc(x); }).join(", ") + "</div>" : "");
              }).catch(function (e) { detail.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
            });
          };
          btns.appendChild(hAccB);
          var hReB = el("button", { "class": "ghost sm" }, "Đăng nhập lại");
          hReB.onclick = function () { openHoiaiConnect(p.name); };
          btns.appendChild(hReB);
          var hEditB = el("button", { "class": "ghost sm" }, "Cấu hình");
          hEditB.onclick = function () { openProviderEdit(dbRow); };
          btns.appendChild(hEditB);
          var hDelB = el("button", { "class": "ghost sm" }, "Ngắt kết nối");
          hDelB.onclick = function () {
            if (!confirm("Ngắt kết nối HoiAI " + p.name + "? Khóa sẽ bị thu hồi phía HoiAI và xóa khỏi PenAI.")) return;
            api("/v1/providers-db/" + dbRow.id, { method: "DELETE" })
              .then(function () { toast("Đã ngắt kết nối HoiAI"); PAGES.providers(); })
              .catch(function (e) { toast(e.message, 1); });
          };
          btns.appendChild(hDelB);
        } else if (dbRow) {
          var editB = el("button", { "class": "ghost sm" }, "Cấu hình");
          editB.onclick = function () { openProviderEdit(dbRow); };
          btns.appendChild(editB);
          var delB = el("button", { "class": "ghost sm" }, "Xóa");
          delB.onclick = function () {
            if (!confirm("Xóa provider " + p.name + "?")) return;
            api("/v1/providers-db/" + dbRow.id, { method: "DELETE" })
              .then(function () { toast("Đã xóa"); PAGES.providers(); })
              .catch(function (e) { toast(e.message, 1); });
          };
          btns.appendChild(delB);
        }
        listEl.appendChild(box);
      }

      live.forEach(function (p) { addRow(p, dbByName[p.name] || null, false); });
      // Provider DB đang tắt (không nạp runtime) vẫn hiện để quản lý
      dbRows.forEach(function (d) {
        if (!live.some(function (p) { return p.name === d.name; })) addRow({ name: d.name, kind: "llm" }, d, true);
      });
      if (!listEl.childNodes.length) listEl.innerHTML = '<span class="muted">(chưa có provider nào)</span>';
    }).catch(function (e) { $("#pvList").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });

    // Dialog thêm provider bằng API key: một credential phục vụ cả chat và embedding.
    function openProviderCreate(presetKind) {
      var dlg = el("dialog", { style: "width:720px;max-width:95vw;padding:20px" });
      dlg.innerHTML =
        '<h3 style="margin:0 0 4px">Thêm provider bằng API key</h3>' +
        '<div class="muted" style="margin-bottom:12px">Provider gói subscription (ChatGPT, Claude Max, Antigravity) đã được hệ thống cấu hình sẵn ở danh sách — mục này chỉ dành cho provider dùng API key.</div>' +
        '<div class="row"><div style="flex:1"><label>Tên provider</label><input id="pName" placeholder="vd: openai" style="width:100%"><div id="pNameHint" class="muted" style="font-size:.75rem"></div></div>' +
        '<div style="flex:1"><label>Loại provider</label><select id="pKind" style="width:100%"><option value="openai">OpenAI API</option><option value="gemini">Gemini API</option><option value="qwen">Qwen API</option><option value="hoiai">HoiAI (chat.hoiai.vn)</option><option value="anthropic">Anthropic (chỉ chat)</option><option value="openai-compat">OpenAI-compatible khác</option></select></div></div>' +
        '<div id="pBaseWrap"><label>Base URL</label><input id="pBase" style="width:100%"></div>' +
        '<label>API key</label><input id="pKey" type="password" autocomplete="off" placeholder="Dán API key của provider" style="width:100%">' +
        '<div class="row" style="margin-top:8px"><button id="pPreview" class="ghost">Kiểm tra key & tải model</button><span id="pCheck" class="muted"></span></div>' +
        '<div id="pModelWrap" style="margin-top:8px"><label>Model chat mặc định</label><div class="row"><select id="pModelSelect" style="flex:1"><option value="">— kiểm tra key để tải model —</option></select><input id="pModelFree" placeholder="hoặc nhập model chat ID" style="flex:1"></div></div>' +
        '<div id="pEmbedWrap" style="margin-top:8px"><label>Model embedding</label><div class="row"><select id="pEmbedSelect" style="flex:1"><option value="">— kiểm tra key để tải model —</option></select><input id="pEmbedFree" placeholder="hoặc nhập model embedding ID" style="flex:1"><input id="pEmbedDim" type="number" min="64" max="4096" value="768" title="Số chiều vector" style="width:90px"></div>' +
        '<label style="display:flex;align-items:center;gap:6px;margin-top:6px"><input id="pEmbedDefault" type="checkbox" style="flex:0"> Dùng làm embedding mặc định của workspace</label></div>' +
        '<div class="row" style="margin-top:14px"><button id="pCreate">Thêm provider</button><button id="pCancel" class="ghost">Hủy</button><span id="pMsg" class="muted"></span></div>';
      document.body.appendChild(dlg);
      dlg.showModal();
      $("#pCancel", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      dlg.onclose = function () { dlg.remove(); };

      var providerNameTouched = false;
      var providerModelsLoaded = false;
      function apiProviderKind() { return $("#pKind", dlg).value; }
      function normalizedProviderName() { return slugifyKey($("#pName", dlg).value).slice(0, 60); }
      function showProviderName() {
        var normalized = normalizedProviderName();
        $("#pNameHint", dlg).textContent = normalized && normalized !== $("#pName", dlg).value ? "Sẽ lưu thành: " + normalized : "Chỉ dùng chữ thường, số và gạch ngang.";
      }
      function resetProviderModels() {
        providerModelsLoaded = false;
        $("#pModelSelect", dlg).innerHTML = '<option value="">— kiểm tra key để tải model —</option>';
        $("#pEmbedSelect", dlg).innerHTML = '<option value="">— kiểm tra key để tải model —</option>';
      }
      function applyProviderKind() {
        var kind = $("#pKind", dlg).value;
        var defaults = { openai: "openai-api", gemini: "gemini-api", qwen: "qwen-api", hoiai: "hoiai", anthropic: "anthropic", "openai-compat": "llm-custom" };
        if (!providerNameTouched || !$("#pName", dlg).value.trim()) $("#pName", dlg).value = defaults[kind];
        var base = $("#pBase", dlg);
        base.disabled = kind === "openai" || kind === "gemini";
        if (kind === "openai") { base.value = ""; base.placeholder = "Tự động: https://api.openai.com/v1"; }
        else if (kind === "gemini") { base.value = ""; base.placeholder = "Tự động: Gemini API chính thức"; }
        else if (kind === "qwen") base.placeholder = "Endpoint workspace ...aliyuncs.com/compatible-mode/v1 (hoặc để trống)";
        else if (kind === "anthropic") base.placeholder = "Để trống = Anthropic mặc định";
        else if (kind === "hoiai") base.placeholder = "Để trống = https://chat.hoiai.vn/api/v1";
        else base.placeholder = "Bắt buộc, vd: https://openrouter.ai/api/v1";
        $("#pEmbedWrap", dlg).style.display = kind === "anthropic" ? "none" : "";
        $("#pEmbedDim", dlg).value = 768;
        showProviderName(); resetProviderModels();
      }
      function previewProviderModels() {
        var key = $("#pKey", dlg).value.trim();
        var baseUrl = $("#pBase", dlg).value.trim();
        if (!key) { $("#pCheck", dlg).innerHTML = '<span class="err">Hãy dán API key trước</span>'; return Promise.reject(new Error("thiếu key")); }
        if ($("#pKind", dlg).value === "openai-compat" && !baseUrl) { $("#pCheck", dlg).innerHTML = '<span class="err">Provider tùy chỉnh cần Base URL</span>'; return Promise.reject(new Error("thiếu base URL")); }
        var body = { kind: apiProviderKind(), apiKey: key };
        if (baseUrl) body.baseUrl = baseUrl;
        $("#pPreview", dlg).disabled = true; $("#pCheck", dlg).textContent = "Đang kiểm tra...";
        return api("/v1/providers/preview-models", { method: "POST", body: body }).then(function (j) {
          providerModelsLoaded = true;
          var models = j.models || [];
          var embeddingModels = j.embeddingModels || [];
          $("#pModelSelect", dlg).innerHTML = '<option value="">— chọn model —</option>' + models.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.displayName || x.slug) + "</option>"; }).join("");
          $("#pEmbedSelect", dlg).innerHTML = '<option value="">— chọn model embedding —</option>' + embeddingModels.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.displayName || x.slug) + "</option>"; }).join("");
          var kind = $("#pKind", dlg).value;
          var preferred = $("#pModelFree", dlg).value.trim() || (kind === "openai" ? "gpt-4.1-mini" : kind === "gemini" ? "gemini-3.7-flash" : kind === "qwen" ? "qwen-plus" : kind === "hoiai" ? "flash" : "");
          if (preferred && models.some(function (x) { return x.slug === preferred; })) { $("#pModelSelect", dlg).value = preferred; $("#pModelFree", dlg).value = preferred; }
          if (!$("#pModelFree", dlg).value && models[0]) { $("#pModelSelect", dlg).value = models[0].slug; $("#pModelFree", dlg).value = models[0].slug; }
          var preferredEmbed = $("#pEmbedFree", dlg).value.trim() || (kind === "openai" ? "text-embedding-3-small" : kind === "gemini" ? "gemini-embedding-2" : kind === "qwen" ? "text-embedding-v4" : kind === "hoiai" ? "text-embedding" : "");
          if (preferredEmbed && embeddingModels.some(function (x) { return x.slug === preferredEmbed; })) { $("#pEmbedSelect", dlg).value = preferredEmbed; $("#pEmbedFree", dlg).value = preferredEmbed; }
          if (!$("#pEmbedFree", dlg).value && embeddingModels[0]) { $("#pEmbedSelect", dlg).value = embeddingModels[0].slug; $("#pEmbedFree", dlg).value = embeddingModels[0].slug; }
          $("#pCheck", dlg).innerHTML = '<span class="ok">✓ key hợp lệ · ' + models.length + " model chat · " + embeddingModels.length + " model embedding</span>";
          return j;
        }).catch(function (e) {
          providerModelsLoaded = false;
          $("#pCheck", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>";
          throw e;
        }).finally(function () { $("#pPreview", dlg).disabled = false; });
      }
      $("#pName", dlg).oninput = function () { providerNameTouched = true; showProviderName(); };
      $("#pName", dlg).onblur = function () { var normalized = normalizedProviderName(); if (normalized) $("#pName", dlg).value = normalized; showProviderName(); };
      $("#pKind", dlg).onchange = applyProviderKind;
      $("#pBase", dlg).oninput = resetProviderModels;
      $("#pKey", dlg).oninput = function () { if (providerModelsLoaded) resetProviderModels(); $("#pCheck", dlg).textContent = ""; };
      $("#pModelSelect", dlg).onchange = function () { if ($("#pModelSelect", dlg).value) $("#pModelFree", dlg).value = $("#pModelSelect", dlg).value; };
      $("#pEmbedSelect", dlg).onchange = function () { if ($("#pEmbedSelect", dlg).value) $("#pEmbedFree", dlg).value = $("#pEmbedSelect", dlg).value; };
      $("#pPreview", dlg).onclick = function () { previewProviderModels().catch(function () {}); };
      if (presetKind) $("#pKind", dlg).value = presetKind;
      applyProviderKind();
      $("#pCreate", dlg).onclick = function () {
        var name = normalizedProviderName();
        var key = $("#pKey", dlg).value.trim();
        var baseUrl = $("#pBase", dlg).value.trim();
        var model = $("#pModelFree", dlg).value.trim() || $("#pModelSelect", dlg).value;
        var embeddingModel = $("#pEmbedFree", dlg).value.trim() || $("#pEmbedSelect", dlg).value;
        var dimensions = parseInt($("#pEmbedDim", dlg).value, 10) || 768;
        if (!name || !key) { $("#pMsg", dlg).innerHTML = '<span class="err">Hãy nhập tên và API key</span>'; return; }
        if ($("#pKind", dlg).value === "openai-compat" && !baseUrl) { $("#pMsg", dlg).innerHTML = '<span class="err">Provider tùy chỉnh cần Base URL</span>'; return; }
        if (!model) { $("#pMsg", dlg).innerHTML = '<span class="err">Hãy tải/chọn model hoặc nhập model ID</span>'; return; }
        if (["openai", "gemini", "qwen"].includes($("#pKind", dlg).value) && !embeddingModel) { $("#pMsg", dlg).innerHTML = '<span class="err">Hãy chọn model embedding</span>'; return; }
        var body = { name: name, kind: apiProviderKind(), apiKey: key, defaultModel: model };
        if (embeddingModel) { body.defaultEmbeddingModel = embeddingModel; body.embeddingDimensions = dimensions; body.isDefaultEmbedding = $("#pEmbedDefault", dlg).checked; }
        if (baseUrl) body.baseUrl = baseUrl;
        $("#pCreate", dlg).disabled = true; $("#pMsg", dlg).textContent = "Đang kiểm tra và lưu...";
        api("/v1/providers-db", { method: "POST", body: body })
          .then(function () { toast("Đã thêm provider — dùng được ngay"); dlg.close(); PAGES.providers(); })
          .catch(function (e) { $("#pMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; $("#pCreate", dlg).disabled = false; });
      };
    }
  };

  // Generic CRUD resource page
  function crudPage(cfg) {
    return function () {
      var m = page(cfg.title, cfg.sub);
      var c = card(m, "Tạo mới");
      if (cfg.canCreate && !cfg.canCreate()) c.style.display = "none";
      var form = el("div"); form.innerHTML = cfg.formHtml; c.appendChild(form);
      var btn = el("button", null, cfg.btnLabel || "Tạo"); var msg = el("span", { "class": "muted", style: "margin-left:8px" });
      var brow = el("div", { "class": "row", style: "margin-top:8px" }); brow.appendChild(btn); brow.appendChild(msg); c.appendChild(brow);
      if (cfg.betweenHtml) { var midC = card(m); midC.innerHTML = cfg.betweenHtml; }
      var listC = card(m, "Danh sách");
      function load() {
        api(cfg.list).then(function (j) {
          listC.innerHTML = "<h3>Danh sách</h3>";
          listC.appendChild(table(cfg.cols, j[cfg.key] || [], function (r) {
            var tr = el("tr"); tr.innerHTML = cfg.rowHtml(r);
            if (cfg.del && cfg.canDel && !cfg.canDel(r)) tr.appendChild(el("td"));
            else if (cfg.del) { var td = el("td"); var del = el("button", { "class": "ghost sm" }, "Xóa"); del.onclick = function () { if (confirm("Xóa?")) api(cfg.del(r), { method: "DELETE" }).then(load).catch(function (e) { toast(e.message, 1); }); }; td.appendChild(del); tr.appendChild(td); }
            if (cfg.extraCell) cfg.extraCell(tr, r, load);
            return tr;
          }));
        }).catch(function (e) { listC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      }
      btn.onclick = function () {
        var body = cfg.collect(); if (!body) { msg.innerHTML = '<span class="err">thiếu thông tin</span>'; return; }
        if (cfg.beforeCreate) return cfg.beforeCreate(body, send);
        send(body);
      };
      function send(body) {
        // create mặc định = chính endpoint danh sách (POST cùng collection);
        // trước đây cfg.create luôn undefined → nút Tạo gọi vào "/undefined".
        api(cfg.create || cfg.list, { method: "POST", body: body }).then(function (r) { toast(cfg.btnLabel ? "Đã lưu" : "Đã tạo"); msg.innerHTML = cfg.afterCreate ? cfg.afterCreate(r) : ""; load(); }).catch(function (e) { msg.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      if (cfg.onReady) cfg.onReady(load);
      load();
    };
  }

  // ---- Channels: kênh nhắn tin gắn với 1 agent ----
  var CHANNEL_HINTS = {
    telegram: 'Bot token từ <b>@BotFather</b> (dạng <code>123456:ABC-DEF...</code>). Tạo bot: nhắn /newbot cho @BotFather.',
    discord: "Bot token từ Discord Developer Portal → Bot → Reset Token. Nhớ bật MESSAGE CONTENT INTENT.",
    slack: "Bot token (xoxb-...) từ Slack App → OAuth & Permissions.",
    whatsapp: "Access token WhatsApp Cloud API (Meta for Developers).",
    zalo: "",
    zalo_personal: "Zalo cá nhân qua zca-js (unofficial). Không cần token; tạo kênh xong bấm Kết nối QR. Mọi tin nhắn được lưu vào Inbox để nhân viên cùng xem/trả lời (tắt được trong Inbox → Cài đặt). AI chỉ tự trả lời trong thread được chỉ định demo (hoặc mọi tin riêng nếu tắt pairing).",
    whatsapp_personal: "WhatsApp cá nhân (kết nối không chính thức, kiểu thiết bị đã liên kết). Không cần token; tạo kênh xong bấm Kết nối QR. Điện thoại vẫn dùng WhatsApp bình thường. Mọi tin nhắn được lưu vào Inbox để nhân viên cùng xem/trả lời. AI chỉ tự trả lời trong hội thoại được chỉ định (hoặc mọi tin riêng nếu tắt pairing). Nên dùng số dành riêng — WhatsApp có thể khóa số gửi dồn cho người lạ.",
    feishu: "App credentials Feishu/Lark (app_id:app_secret).",
    facebook: "Fanpage Facebook (Messenger + bình luận). Mỗi Trang một kênh, gắn agent riêng. Mọi tin vào Inbox; người trả lời trên Meta Business Suite cũng hiện trong Inbox và AI tự tạm im.",
    instagram: "Instagram Business (Direct + bình luận) — tài khoản Instagram phải liên kết với một Fanpage. Mỗi tài khoản một kênh, gắn agent riêng. Mọi tin vào Inbox.",
    msteams: "Bot Microsoft Teams qua Azure Bot. Token = <b>client secret</b> của App Registration; điền thêm App ID + Tenant ID bên dưới. Azure Bot → Configuration → Messaging endpoint phải trỏ: <code>" + location.origin + "/webhooks/teams</code>."
  };

  // Tên hiển thị của loại kênh: mã "zalo" là Zalo Official Account — ghi rõ để khỏi nhầm với zalo_personal
  function channelKindLabel(k) { return k === "zalo" ? "Zalo OA" : k === "facebook" ? "Facebook Fanpage" : k === "instagram" ? "Instagram" : k; }
  // Kênh Trang Meta: nối qua hub (mặc định chat.hoiai.vn) bằng mã kết nối, có Inbox
  var META_KINDS = { facebook: "Facebook", instagram: "Instagram" };
  function isMetaKind(k) { return !!META_KINDS[k]; }
  function metaState() {
    var a = new Uint8Array(16);
    try { window.crypto.getRandomValues(a); } catch (e) { for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); }
    return Array.prototype.map.call(a, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }
  // Mở cửa sổ cấp quyền của hub; hub gửi mã kết nối về bằng postMessage (không qua URL)
  function metaPopup(kind, onCode) {
    var w = window.open("about:blank", "penai_meta_connect", "width=680,height=780");
    if (!w) { toast("Trình duyệt chặn cửa sổ bật lên — cho phép popup cho trang này rồi bấm lại", true); return; }
    api("/v1/channels/meta/hub").then(function (h) {
      if (!h.ready) { w.close(); toast("Máy chủ thiếu PENAI_PUBLIC_URL trong penai.env — hub không gửi tin về được", true); return; }
      var state = metaState(), origin = new URL(h.hubUrl).origin;
      function onMsg(ev) {
        if (ev.origin !== origin) return;
        var d = ev.data || {};
        if (d.type !== "HOIAI_PENAI_CONNECTED" || !d.connect_code) return;
        if (d.state && d.state !== state) return;
        window.removeEventListener("message", onMsg);
        try { w.close(); } catch (e) {}
        onCode(d);
      }
      window.addEventListener("message", onMsg);
      w.location.href = h.connectUrl + "?platform=" + encodeURIComponent(kind || "all") + "&state=" + state + "&origin=" + encodeURIComponent(location.origin) + "&app_name=" + encodeURIComponent(BRAND.name || "PenAI");
    }).catch(function (e) { try { w.close(); } catch (x) {} toast(e.message, true); });
  }
  // Kênh "tài khoản cá nhân": đăng nhập bằng mã QR, có Inbox trực chat và chế độ an toàn
  var PERSONAL_KINDS = { zalo_personal: "Zalo", whatsapp_personal: "WhatsApp" };
  function isPersonalKind(k) { return !!PERSONAL_KINDS[k]; }
  function platformName(k) { return PERSONAL_KINDS[k] || "Zalo"; }
  // Loại kênh chưa hoàn thiện: không cho tạo mới từ Dashboard (kênh đã tạo vẫn chạy và sửa được)
  var HIDDEN_CHANNEL_KINDS = { whatsapp: true };

  function agentSelectHtml(id) {
    return '<select id="' + id + '" style="flex:1"></select>';
  }
  function fillAgentSelect(root, selId, selectedKey, cb) {
    api("/v1/agents").then(function (j) {
      $(selId, root).innerHTML = j.agents.map(function (a) {
        return '<option value="' + esc(a.key) + '"' + (a.key === selectedKey ? " selected" : "") + ">" + esc(a.name) + " (" + esc(a.key) + ")</option>";
      }).join("");
      if (cb) cb(j.agents);
    });
  }

  // ----- Zalo Official Account -----
  function zaloOaGuideHtml(webhook, guide) {
    return '<div style="font-size:.85rem;line-height:1.65;padding:10px 12px;border:1px solid var(--border);border-radius:10px">' +
      '<div style="margin-bottom:8px;padding:6px 10px;border-left:3px solid #f59e0b;background:rgba(245,158,11,.12);border-radius:6px"><b>Cần gói OA trả phí từ Tăng trưởng trở lên</b> (OA đã xác thực). Gói Cơ bản và Tiêu chuẩn không có OpenAPI: PenAI chỉ nhận được tin, không trả lời được. <a href="https://zalo.solutions/oa/pricing" target="_blank" rel="noopener">Bảng giá Zalo</a></div>' +
      '<div class="row" style="justify-content:space-between;align-items:center"><b>Cách nối Zalo OA</b><a href="' + esc(guide) + '" target="_blank" rel="noopener">📖 Hướng dẫn chi tiết từng bước</a></div>' +
      '<ol style="margin:6px 0 8px;padding-left:20px">' +
      '<li>Vào <a href="https://developers.zalo.me/apps" target="_blank" rel="noopener">developers.zalo.me</a>, tạo ứng dụng, bật <b>Đang hoạt động</b> và liên kết với OA.</li>' +
      '<li>Ở mục <b>Xác thực domain</b>, thêm <code>' + esc(webhook.split("/")[2] || "") + '</code>, chọn <b>Tải tệp HTML lên trang web của bạn</b>, tải tệp về rồi <button type="button" class="ghost sm" data-zvbtn>⬆ Tải tệp lên PenAI</button><input type="file" accept=".html,.htm,text/html" data-zvfile hidden> <span data-zvmsg></span></li>' +
      '<li>Ở mục <b>Webhook</b> của ứng dụng, dán địa chỉ bên dưới và chép <b>OA Secret Key</b>.</li>' +
      '<li>Bật các sự kiện <b>người dùng gửi tin nhắn</b> và <b>OA gửi tin nhắn</b>; tắt <b>Lọc cú pháp</b>.</li>' +
      '<li>Vào <b>Công cụ → API Explorer</b>, chọn <b>OA Access Token</b>, bấm Cho phép rồi chép <b>Refresh Token</b>.</li></ol>' +
      '<label style="margin:0">Địa chỉ webhook của bản PenAI này</label><div class="row" style="gap:6px"><input readonly data-zurl value="' + esc(webhook) + '" style="flex:1;font-family:monospace;font-size:.8rem"><button type="button" class="ghost sm" data-zcopy>Sao chép</button></div></div>';
  }
  function zaloOaFieldsHtml(keep) {
    var ph = keep ? "để trống = giữ nguyên" : "", star = keep ? "" : " *";
    return '<div class="row" style="gap:8px;margin-top:10px"><div style="flex:1"><label>App ID' + star + '</label><input data-z="appId" inputmode="numeric" autocomplete="off" placeholder="' + (ph || "dãy số của ứng dụng") + '" style="width:100%"></div>' +
      '<div style="flex:1"><label>Khóa bí mật của ứng dụng' + star + '</label><input data-z="secretKey" type="password" autocomplete="new-password" placeholder="' + ph + '" style="width:100%"></div></div>' +
      '<label style="margin-top:8px">OA Secret Key' + star + ' <span class="muted">(ở mục Webhook — để chặn tin giả)</span></label><input data-z="oaSecretKey" type="password" autocomplete="new-password" placeholder="' + ph + '" style="width:100%">' +
      '<label style="margin-top:8px">Refresh Token' + star + ' <span class="muted">(ở API Explorer — dùng một lần, PenAI tự gia hạn về sau)</span></label><input data-z="refreshToken" type="password" autocomplete="new-password" placeholder="' + ph + '" style="width:100%">';
  }
  function zaloOaValues(root) {
    var out = {};
    Array.prototype.forEach.call(root.querySelectorAll("[data-z]"), function (i) { var v = i.value.trim(); if (v) out[i.getAttribute("data-z")] = v; });
    return out;
  }
  // Điền phần hướng dẫn kèm link webhook của chính máy chủ này
  function fillZaloOaGuide(box) {
    function show(url, guide) {
      box.innerHTML = zaloOaGuideHtml(url, guide);
      box.querySelector("[data-zurl]").onclick = function () { this.select(); };
      var vf = box.querySelector("[data-zvfile]"), vm = box.querySelector("[data-zvmsg]");
      box.querySelector("[data-zvbtn]").onclick = function () { vf.click(); };
      vf.onchange = function () {
        var f = vf.files[0]; vf.value = "";
        if (!f) return;
        if (f.size > 20000) { vm.innerHTML = '<span class="err">Tệp này không phải tệp xác thực của Zalo</span>'; return; }
        vm.textContent = "Đang tải lên...";
        f.text().then(function (t) { return api("/v1/channels/zalo-oa/verify-domain", { method: "POST", body: { fileName: f.name, content: t } }); })
          .then(function (j) { vm.innerHTML = '<span class="ok">✓ Đã tải lên</span> (<a href="' + esc(j.url || j.path) + '" target="_blank" rel="noopener">xem tệp</a>) — quay lại Zalo bấm <b>Xác thực</b>.'; })
          .catch(function (e) { vm.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      box.querySelector("[data-zcopy]").onclick = function () {
        var i = box.querySelector("[data-zurl]"); i.select();
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(i.value).then(function () { toast("Đã sao chép địa chỉ webhook"); }, function () { toast("Bấm Ctrl+C để chép", true); });
        else toast("Bấm Ctrl+C để chép", true);
      };
    }
    var own = location.origin + "/webhooks/zalo", help = "https://help.penai.vn/zalo-oa/";
    show(own, help);
    api("/v1/channels/zalo-oa/info").then(function (j) { if (box.isConnected && (j.webhookUrl || own) !== own) show(j.webhookUrl, j.guideUrl || help); }).catch(function () {});
  }
  function openZaloOa(ch, onDone) {
    var dlg = el("dialog", { style: "width:640px;max-width:95vw;padding:18px" });
    dlg.innerHTML = '<h3 style="margin:0 0 8px">Kết nối Zalo OA — ' + esc(ch.name) + '</h3><div id="zoBody" class="muted">Đang tải...</div>' +
      '<div id="zoGuide" style="margin-top:12px"></div>' +
      '<div style="margin-top:12px"><b>Đổi khóa / kết nối lại</b> <span class="muted" style="font-size:.8rem">— chỉ điền ô cần đổi</span></div>' + zaloOaFieldsHtml(true) +
      '<div class="dialog-actions"><button class="ghost" id="zoClose">Đóng</button><button class="ghost" id="zoReload">Kiểm tra lại với Zalo</button><button id="zoSave">Lưu khóa</button></div><div id="zoMsg" style="margin-top:6px"></div>';
    document.body.appendChild(dlg); dlg.showModal();
    fillZaloOaGuide($("#zoGuide", dlg));
    $("#zoClose", dlg).onclick = function () { dlg.close(); dlg.remove(); if (onDone) onDone(); };
    function when(v) { return v ? esc(new Date(v).toLocaleString("vi-VN")) : ""; }
    function load(check) {
      var btn = $("#zoReload", dlg); btn.disabled = true;
      (check ? api("/v1/channels/" + ch.id + "/zalo-oa/check", { method: "POST", body: {} }) : api("/v1/channels/" + ch.id + "/zalo-oa")).then(function (j) {
        var st = j.status, oa = j.oa || {};
        var bad = function (t) { return ' <span class="err">' + esc(t) + "</span>"; };
        $("#zoBody", dlg).className = "";
        $("#zoBody", dlg).innerHTML = '<div style="line-height:1.8"><b>' + esc(oa.name || "Chưa đọc được tên OA") + "</b>" + (oa.id ? ' <span class="muted">· OA ' + esc(oa.id) + (oa.packageName ? " · gói " + esc(oa.packageName) : "") + "</span>" : "") + "<br>" +
          "Trạng thái: " + (!st ? '<span class="pill">kênh đang tạm dừng</span>' : (st.connected ? (st.planWarning ? '<span class="pill err">chỉ nhận được tin</span>' + bad(st.planWarning) : '<span class="pill ok">đang hoạt động</span>') : '<span class="pill err">chưa sẵn sàng</span>') + (st.authError ? bad(st.authError) : "")) + "<br>" +
          (st ? "Token: " + (st.tokenExpiresAt ? '<span class="muted">hạn tới ' + when(st.tokenExpiresAt) + ", PenAI tự gia hạn</span>" : '<span class="muted">chưa rõ hạn</span>') + (st.refreshError && st.refreshError !== st.authError ? bad("Lần gia hạn gần nhất lỗi: " + st.refreshError) : "") + "<br>" +
          "Tin gần nhất từ Zalo: " + (st.lastWebhookAt ? '<span class="pill ok">' + when(st.lastWebhookAt) + "</span>" : '<span class="muted">chưa có (từ lúc máy chủ khởi động) — khai webhook rồi nhắn thử vào OA</span>') + (st.webhookError ? bad(st.webhookError) : "") +
          (st.lastSendError ? "<br>Lỗi gửi gần nhất:" + bad(st.lastSendError) : "") : "") + "</div>";
      }).catch(function (e) { $("#zoBody", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; }).then(function () { btn.disabled = false; });
    }
    $("#zoReload", dlg).onclick = function () { load(true); };
    $("#zoSave", dlg).onclick = function () {
      var body = zaloOaValues(dlg), btn = this;
      if (!Object.keys(body).length) { $("#zoMsg", dlg).innerHTML = '<span class="err">Điền ít nhất một ô cần đổi</span>'; return; }
      body.channelId = ch.id; btn.disabled = true; $("#zoMsg", dlg).textContent = "Đang kiểm tra với Zalo...";
      api("/v1/channels/zalo-oa/connect", { method: "POST", body: body }).then(function (r) {
        Array.prototype.forEach.call(dlg.querySelectorAll("[data-z]"), function (i) { i.value = ""; });
        $("#zoMsg", dlg).innerHTML = '<span class="ok">Đã lưu</span>' + (r.warnings && r.warnings.length ? ' · <span class="err">' + esc(r.warnings.join(" ")) + "</span>" : ""); load();
      }).catch(function (e) { $("#zoMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; }).then(function () { btn.disabled = false; });
    };
    load();
  }

  function openChannelDialog(existing, kinds, onDone) {
    var isEdit = !!existing;
    var dlg = el("dialog", { style: "width:620px;max-width:95vw;padding:20px" });
    dlg.innerHTML =
      '<h3 style="margin:0 0 4px">' + (isEdit ? "Sửa channel: " + esc(existing.name) : "Thêm kênh chat") + "</h3>" +
      '<div class="muted" style="margin-bottom:12px">' + (isEdit ? "Đổi agent/token/pairing sẽ áp dụng NGAY sau khi lưu (channel tự khởi động lại)." : "Kênh nhắn tin (Telegram, Discord...) nối người dùng với một agent. Mỗi kênh gắn đúng 1 agent.") + "</div>" +
      '<div class="row"><div style="flex:1"><label>Loại kênh</label><select id="cKind" style="width:100%"' + (isEdit ? " disabled" : "") + ">" +
      kinds.filter(function (k) { return !HIDDEN_CHANNEL_KINDS[k] || (isEdit && existing.kind === k); }).map(function (k) { return '<option value="' + esc(k) + '"' + (isEdit && existing.kind === k ? " selected" : "") + ">" + esc(channelKindLabel(k)) + "</option>"; }).join("") +
      '</select></div><div style="flex:1"><label>Tên kênh</label><input id="cName" placeholder="vd: Bot CSKH" style="width:100%" value="' + (isEdit ? esc(existing.name) : "") + '"></div></div>' +
      '<label style="margin-top:10px">Agent trả lời trên kênh này *</label><div class="row">' + agentSelectHtml("cAgent") + "</div>" +
      '<div id="cTokenWrap"><label style="margin-top:10px">Token / credential' + (isEdit ? ' <span class="muted">(bỏ trống = giữ token cũ)</span>' : " *") + "</label>" +
      '<input id="cToken" placeholder="bot token..." style="width:100%"></div>' +
      '<div id="cTeamsWrap" style="display:none"><div class="row" style="margin-top:8px">' +
      '<div style="flex:1"><label>Microsoft App ID *</label><input id="cAppId" placeholder="00000000-0000-0000-0000-000000000000" style="width:100%" value="' + (isEdit ? esc((existing.config || {}).appId || "") : "") + '"></div>' +
      '<div style="flex:1"><label>Tenant ID <span class="muted">(bot Single Tenant; Multi Tenant để trống)</span></label><input id="cTenant" placeholder="35ee052b-..." style="width:100%" value="' + (isEdit ? esc((existing.config || {}).tenantId || "") : "") + '"></div></div></div>' +
      '<div id="cMetaWrap" style="display:none;margin-top:10px;padding:10px;border:1px solid var(--border);border-radius:10px">' +
      '<label>Kết nối qua</label><div class="row" style="gap:16px">' +
      '<label style="display:flex;gap:6px;align-items:center;opacity:1;font-size:.9rem"><input type="radio" name="cMetaMode" value="app" style="width:auto"> App Facebook riêng</label>' +
      '<label style="display:flex;gap:6px;align-items:center;opacity:1;font-size:.9rem"><input type="radio" name="cMetaMode" value="hub" style="width:auto"> Hub HoiAI (chat.hoiai.vn)</label></div>' +
      '<div id="cAppWrap" style="margin-top:8px"><div class="row" style="gap:8px"><div style="flex:1"><label>App</label><select id="cMetaApp" style="width:100%"></select></div><div style="flex:1"><label>Trang</label><select id="cMetaPage" style="width:100%"></select></div></div>' +
      '<div id="cAppMsg" class="muted" style="font-size:.8rem;margin-top:4px"></div></div>' +
      '<div id="cHubWrap" style="margin-top:8px"><div class="row" style="gap:8px;align-items:center"><button type="button" id="cMetaPop">🔗 Kết nối nhanh với HoiAI</button><span class="muted" style="font-size:.78rem">Mở cửa sổ hub → chọn Trang → Cấp quyền cho PenAI</span></div>' +
      '<label style="margin-top:8px">Hoặc dán mã kết nối <span class="muted">(hfb_… cho Fanpage, hig_… cho Instagram)</span></label><textarea id="cMetaCode" rows="2" style="width:100%;font-family:monospace;font-size:.75rem" placeholder="hfb_eyJ2Ijox..."></textarea>' +
      '<div id="cMetaInfo" class="muted" style="font-size:.8rem;margin-top:4px"></div></div></div>' +
      '<div id="cZaloWrap" style="display:none;margin-top:10px"><div id="cZaloGuide"></div>' + (isEdit ? "" : zaloOaFieldsHtml(false)) + "</div>" +
      '<div class="muted" id="cHint" style="font-size:.78rem;margin-top:4px"></div>' +
      '<div class="row" style="margin-top:10px"><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="cAgentReply"' + (isEdit && (existing.config || {}).agent_reply === false ? "" : " checked") + "> Agent tự trả lời</label>" +
      '<span class="muted" style="font-size:.78rem">Bỏ tick: kênh vẫn kết nối và lưu tin (Inbox), AI không trả lời; lịch hẹn vẫn gửi</span></div>' +
      '<div class="row" style="margin-top:6px"><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="cPair"' + (isEdit ? (existing.requirePairing ? " checked" : "") : " checked") + "> Yêu cầu pairing</label>" +
      '<span class="muted" style="font-size:.78rem">Người lạ nhắn lần đầu phải được admin duyệt mã (an toàn, nên bật)</span></div>' +
      (isEdit ? '<div class="row" style="margin-top:6px"><label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="cEnabled"' + (existing.enabled ? " checked" : "") + "> Đang hoạt động</label><span class='muted' style='font-size:.78rem'>Bỏ tick để tạm dừng kênh</span></div>" : "") +
      '<div class="row" style="margin-top:14px"><button id="cSave">' + (isEdit ? "Lưu & khởi động lại" : "Tạo kênh") + '</button><button class="ghost" id="cCancel">Hủy</button><span id="cMsg" class="muted"></span></div>';
    document.body.appendChild(dlg);
    dlg.showModal();
    fillAgentSelect(dlg, "#cAgent", isEdit ? existing.agentKey : null);
    function showHint() {
      var kind = $("#cKind", dlg).value;
      $("#cHint", dlg).innerHTML = CHANNEL_HINTS[kind] || "";
      $("#cTokenWrap", dlg).style.display = isPersonalKind(kind) || isMetaKind(kind) || kind === "zalo" ? "none" : "block";
      $("#cZaloWrap", dlg).style.display = kind === "zalo" && !isEdit ? "block" : "none";
      if (kind === "zalo" && !isEdit && !$("#cZaloGuide", dlg).firstChild) fillZaloOaGuide($("#cZaloGuide", dlg));
      if (kind === "zalo" && isEdit) $("#cHint", dlg).textContent = "Đổi khóa, xem trạng thái và địa chỉ webhook: đóng hộp này rồi bấm Kết nối OA.";
      $("#cTeamsWrap", dlg).style.display = kind === "msteams" ? "block" : "none";
      $("#cMetaWrap", dlg).style.display = isMetaKind(kind) && !isEdit ? "block" : "none";
      $("#cPair", dlg).disabled = false;
      // Fanpage: khách lạ nhắn tới là chuyện thường → mặc định không bắt duyệt pairing
      if (!isEdit && (isMetaKind(kind) || kind === "zalo") && !pairTouched) $("#cPair", dlg).checked = false;
      if (!isEdit && !isMetaKind(kind) && kind !== "zalo" && !pairTouched) $("#cPair", dlg).checked = true;
    }
    var pairTouched = false;
    $("#cPair", dlg).addEventListener("change", function () { pairTouched = true; });
    function metaInfo(d) {
      var ig = d.platform === "instagram";
      $("#cMetaInfo", dlg).innerHTML = '<span class="pill ok">đã nhận mã</span> ' + (ig ? "Instagram " + esc(d.ig_username ? "@" + d.ig_username : "") + " (Trang " + esc(d.page_name || "") + ")" : "Fanpage " + esc(d.page_name || d.page_id || "")) + " — chọn agent rồi bấm Tạo kênh.";
      if (!$("#cName", dlg).value.trim()) $("#cName", dlg).value = ig ? (d.ig_username ? "@" + d.ig_username : "Instagram") : (d.page_name || "Fanpage");
      if (d.platform && d.platform !== $("#cKind", dlg).value) { $("#cKind", dlg).value = d.platform; showHint(); }
    }
    $("#cMetaPop", dlg).onclick = function () {
      metaPopup($("#cKind", dlg).value, function (d) { $("#cMetaCode", dlg).value = d.connect_code; metaInfo(d); });
    };
    // ----- App Facebook riêng: chọn app → chọn Trang -----
    var metaApps = [], metaPages = [];
    function metaMode() { var r = dlg.querySelector('input[name="cMetaMode"]:checked'); return r ? r.value : "app"; }
    function syncMetaMode() {
      $("#cAppWrap", dlg).style.display = metaMode() === "app" ? "" : "none";
      $("#cHubWrap", dlg).style.display = metaMode() === "hub" ? "" : "none";
      if (metaMode() === "app") fillMetaPages();
    }
    Array.prototype.forEach.call(dlg.querySelectorAll('input[name="cMetaMode"]'), function (r) { r.onchange = syncMetaMode; });
    function fillMetaPages() {
      var kind = $("#cKind", dlg).value, sel = $("#cMetaPage", dlg), msg = $("#cAppMsg", dlg);
      var a = metaApps.filter(function (x) { return x.id === $("#cMetaApp", dlg).value; })[0];
      sel.innerHTML = ""; msg.innerHTML = "";
      if (!a) { msg.innerHTML = 'Chưa có app — đóng hộp này, vào mục <b>Meta Apps</b> → ＋ Thêm app.'; return; }
      if (!a.loggedIn || a.tokenExpired) { msg.innerHTML = 'App chưa đăng nhập Facebook (hoặc đã hết hạn) — mục <b>Meta Apps</b> → Đăng nhập Facebook.'; return; }
      msg.textContent = "Đang tải Trang…";
      api("/v1/meta-apps/" + a.id + "/pages").then(function (j) {
        metaPages = j.pages || [];
        var list = metaPages.filter(function (p) { return kind !== "instagram" || p.instagram; });
        if (!list.length) { msg.innerHTML = kind === "instagram" ? "Không Trang nào có Instagram Business liên kết." : "Tài khoản đã đăng nhập không quản trị Trang nào — Đăng nhập lại và tick Trang."; return; }
        sel.innerHTML = list.map(function (p) {
          var linked = kind === "instagram" ? p.instagram.channelId : p.facebookChannelId;
          var label = kind === "instagram" ? "@" + (p.instagram.username || p.instagram.name) + " (Trang " + p.name + ")" : p.name;
          return '<option value="' + esc(p.id) + '">' + esc(label) + (linked ? " — đã có kênh" : "") + "</option>";
        }).join("");
        msg.textContent = "";
        sel.onchange();
      }).catch(function (e) { msg.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    $("#cMetaPage", dlg).onchange = function () {
      var kind = $("#cKind", dlg).value, p = metaPages.filter(function (x) { return x.id === $("#cMetaPage", dlg).value; })[0];
      if (!p || !isMetaKind(kind)) return;
      if (!$("#cName", dlg).value.trim() || $("#cName", dlg).dataset.auto === "1") {
        $("#cName", dlg).value = kind === "instagram" && p.instagram ? "@" + (p.instagram.username || p.instagram.name) : p.name;
        $("#cName", dlg).dataset.auto = "1";
      }
    };
    $("#cName", dlg).addEventListener("input", function () { $("#cName", dlg).dataset.auto = ""; });
    $("#cMetaApp", dlg).onchange = fillMetaPages;
    if (!isEdit) api("/v1/meta-apps").then(function (j) {
      metaApps = j.apps || [];
      $("#cMetaApp", dlg).innerHTML = metaApps.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + (a.loggedIn ? " — " + esc(a.fbUserName) : " — chưa đăng nhập") + "</option>"; }).join("");
      var ready = metaApps.filter(function (a) { return a.loggedIn && !a.tokenExpired; })[0];
      if (ready) $("#cMetaApp", dlg).value = ready.id;
      var r = dlg.querySelector('input[name="cMetaMode"][value="' + (metaApps.length ? "app" : "hub") + '"]'); if (r) r.checked = true;
      syncMetaMode();
    }).catch(function () { var r = dlg.querySelector('input[name="cMetaMode"][value="hub"]'); if (r) r.checked = true; syncMetaMode(); });
    $("#cKind", dlg).onchange = function () { if (!isMetaKind(this.value) && $("#cName", dlg).dataset.auto === "1") { $("#cName", dlg).value = ""; $("#cName", dlg).dataset.auto = ""; } showHint(); if (isMetaKind($("#cKind", dlg).value) && metaMode() === "app") fillMetaPages(); }; showHint();
    $("#cCancel", dlg).onclick = function () { dlg.close(); dlg.remove(); };
    $("#cSave", dlg).onclick = function () {
      var name = $("#cName", dlg).value.trim();
      var token = $("#cToken", dlg).value.trim();
      var kind = $("#cKind", dlg).value;
      var agentKey = $("#cAgent", dlg).value;
      var errs = [];
      var viaApp = isMetaKind(kind) && !isEdit && metaMode() === "app";
      var metaCode = isMetaKind(kind) && !isEdit && !viaApp ? $("#cMetaCode", dlg).value.trim() : "";
      var metaPage = viaApp ? $("#cMetaPage", dlg).value : "";
      var zNew = kind === "zalo" && !isEdit, zKeys = zNew ? zaloOaValues(dlg) : {};
      if (zNew) [["appId", "App ID"], ["secretKey", "Khóa bí mật"], ["oaSecretKey", "OA Secret Key"], ["refreshToken", "Refresh Token"]].forEach(function (f) { if (!zKeys[f[0]]) errs.push("nhập " + f[1]); });
      if (!name && !((isMetaKind(kind) || kind === "zalo") && !isEdit)) errs.push("nhập Tên kênh");
      if (!agentKey) errs.push("chọn Agent (chưa có thì tạo ở trang Agents trước)");
      if (viaApp && !metaPage) errs.push("chọn App và Trang (app phải đăng nhập Facebook ở mục Meta Apps)");
      if (isMetaKind(kind) && !isEdit && !viaApp && !metaCode) errs.push("bấm Kết nối nhanh hoặc dán mã kết nối");
      if (!isEdit && !token && !isPersonalKind(kind) && !isMetaKind(kind) && kind !== "zalo") errs.push("nhập Token");
      if (kind === "msteams" && !$("#cAppId", dlg).value.trim()) errs.push("nhập Microsoft App ID");
      if (errs.length) { $("#cMsg", dlg).innerHTML = '<span class="err">' + esc(errs.join(" · ")) + "</span>"; return; }
      $("#cMsg", dlg).textContent = "Đang lưu...";
      if (zNew) {
        $("#cMsg", dlg).textContent = "Đang kiểm tra với Zalo..."; $("#cSave", dlg).disabled = true;
        api("/v1/channels/zalo-oa/connect", { method: "POST", body: Object.assign(zKeys, { agentKey: agentKey, name: name, requirePairing: $("#cPair", dlg).checked, agentReply: $("#cAgentReply", dlg).checked }) })
          .then(function (r) {
            toast((r.created ? "Đã tạo kênh " : "Đã cập nhật kênh ") + r.channel.name);
            (r.warnings || []).forEach(function (w) { toast(w, true); });
            dlg.close(); dlg.remove(); onDone(); openZaloOa(r.channel, onDone);
          })
          .catch(function (e) { $("#cSave", dlg).disabled = false; $("#cMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
        return;
      }
      if (viaApp) {
        api("/v1/meta-apps/" + $("#cMetaApp", dlg).value + "/connect", { method: "POST", body: { pageId: metaPage, platform: kind, agentKey: agentKey, name: name, requirePairing: $("#cPair", dlg).checked, agentReply: $("#cAgentReply", dlg).checked } })
          .then(function (r) {
            toast((r.created ? "Đã tạo kênh " : "Đã cập nhật kênh ") + r.channel.name + (r.subscribed ? " — tin nhắn sẽ về Inbox" : ""));
            (r.warnings || []).forEach(function (w) { toast(w, true); });
            dlg.close(); dlg.remove(); onDone();
          })
          .catch(function (e) { $("#cMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
        return;
      }
      if (metaCode) {
        api("/v1/channels/meta/connect", { method: "POST", body: { code: metaCode, agentKey: agentKey, name: name, requirePairing: $("#cPair", dlg).checked, agentReply: $("#cAgentReply", dlg).checked } })
          .then(function (r) {
            toast((r.created ? "Đã tạo kênh " : "Đã kết nối lại ") + r.channel.name + (r.registered ? " — tin nhắn sẽ về Inbox" : ""));
            (r.warnings || []).forEach(function (w) { toast(w, true); });
            dlg.close(); dlg.remove(); onDone();
          })
          .catch(function (e) { $("#cMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
        return;
      }
      var body;
      if (isEdit) {
        body = { name: name, agentKey: agentKey, requirePairing: $("#cPair", dlg).checked, enabled: $("#cEnabled", dlg).checked };
        if (token) body.token = token;
      } else {
        body = { kind: kind, name: name, agentKey: agentKey, token: token, requirePairing: $("#cPair", dlg).checked };
      }
      if (kind === "msteams") {
        body.config = { appId: $("#cAppId", dlg).value.trim(), tenantId: $("#cTenant", dlg).value.trim() };
      }
      body.config = Object.assign(body.config || {}, { agent_reply: $("#cAgentReply", dlg).checked });
      var req = isEdit
        ? api("/v1/channels/" + existing.id, { method: "PATCH", body: body })
        : api("/v1/channels", { method: "POST", body: body });
      req.then(function (r) { toast(r.note || "Đã lưu"); dlg.close(); dlg.remove(); onDone(); })
        .catch(function (e) { $("#cMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  function openPairings(ch, onDone) {
    var dlg = el("dialog", { style: "width:520px;padding:18px" });
    dlg.innerHTML = '<h3 style="margin:0 0 8px">Pairing chờ duyệt — ' + esc(ch.name) + '</h3><div id="pList" class="muted">Đang tải...</div>' +
      '<div class="row" style="margin-top:12px"><button class="ghost" id="pClose">Đóng</button></div>';
    document.body.appendChild(dlg); dlg.showModal();
    $("#pClose", dlg).onclick = function () { dlg.close(); dlg.remove(); if (onDone) onDone(); };
    function loadP() {
      api("/v1/channels/" + ch.id + "/pairings").then(function (j) {
        var box = $("#pList", dlg);
        if (!j.pending.length) { box.innerHTML = '<span class="muted">Không có yêu cầu nào chờ duyệt. Người dùng mới nhắn cho bot sẽ nhận được mã pairing và hiện ở đây.</span>'; return; }
        box.innerHTML = "";
        j.pending.forEach(function (p) {
          var row = el("div", { "class": "row", style: "justify-content:space-between;border-bottom:1px solid var(--border);padding:6px 0" });
          row.innerHTML = "<span><code>" + esc(p.code) + "</code> · " + (p.displayName ? esc(p.displayName) + " " : "người dùng ") + "<code>" + esc(p.externalUserId || "?") + "</code></span>";
          var ok = el("button", { "class": "sm" }, "Duyệt");
          ok.onclick = function () {
            api("/v1/channels/" + ch.id + "/pairings/" + p.code + "/approve", { method: "POST" })
              .then(function () { toast("Đã duyệt " + p.code); loadP(); if (onDone) onDone(); })
              .catch(function (e) { toast(e.message, 1); });
          };
          row.appendChild(ok); box.appendChild(row);
        });
      }).catch(function (e) { $("#pList", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    loadP();
  }

  function openZaloPersonal(ch, onDone) {
    var dlg = el("dialog", { style: "width:640px;max-width:95vw;padding:18px" });
    var pollTimer = null;
    var P = platformName(ch.kind), isWa = ch.kind === "whatsapp_personal";
    dlg.innerHTML = '<h3 style="margin:0 0 8px">Kết nối ' + P + ' cá nhân — ' + esc(ch.name) + '</h3>' +
      '<div class="muted" style="margin-bottom:10px">' + (isWa
        ? "Kết nối không chính thức, PenAI là một «thiết bị đã liên kết» của tài khoản WhatsApp — điện thoại vẫn dùng bình thường. WhatsApp có thể giới hạn hoặc khóa số gửi dồn cho người lạ; nên dùng số dành riêng."
        : "Tích hợp dùng zca-js/API không chính thức; không mở Zalo Web bằng cùng tài khoản trong lúc hệ thống đang lắng nghe.") + '<br><b>Chế độ an toàn luôn bật:</b> sau đăng nhập bot chỉ QUAN SÁT — ghi nhận ai/nhóm nhắn tới (tên, id), không trả lời, không tự gửi tin. Chỉ thread được chỉ định demo bên dưới mới được nhận/gửi — <b>duyệt một lần ở đây là AI trả lời luôn</b>, không cần duyệt pairing thêm. Ngoại lệ: nếu kênh <b>tắt "yêu cầu pairing"</b> thì mọi tin nhắn RIÊNG (DM) được trả lời liền — nhóm vẫn phải chỉ định demo.</div>' +
      '<div id="zpState" class="muted">Đang kiểm tra...</div>' +
      '<div id="zpQr" style="text-align:center;margin:12px 0"></div>' +
      '<div class="row"><button id="zpLogin">Tạo mã QR</button><button class="ghost" id="zpLogout" style="display:none">Ngắt kết nối</button><button class="ghost" id="zpClose">Đóng</button></div>' +
      '<h4 style="margin:14px 0 4px">Thread demo được phép nhận/gửi</h4>' +
      '<div id="zpDemo" class="muted">Đang tải...</div>' +
      '<div class="row" style="margin:8px 0"><input id="zpAddKey" placeholder="group:123456789 hoặc direct:987654" style="flex:1"><button class="ghost sm" id="zpAddBtn">Thêm thủ công</button></div>' +
      '<h4 style="margin:14px 0 4px">Danh sách chờ duyệt (ai/nhóm nào nhắn tới)</h4>' +
      '<div class="muted" style="font-size:.78rem;margin-bottom:6px">Ai/nhóm nhắn tới đều tự hiện ở đây (tên + id, nhóm được ghi rõ là nhóm) — chỉ ghi tên + id + số tin, không lưu nội dung; danh sách lưu trong DB nên không mất khi restart. Bấm «Chỉ định demo» để duyệt cho bot nhận/gửi trong thread đó.</div>' +
      '<div class="row" style="margin-bottom:6px"><button class="ghost sm" id="zpObsReload">Làm mới</button></div>' +
      '<div id="zpObs" class="muted">Đang tải...</div>';
    document.body.appendChild(dlg); dlg.showModal();
    function stopPoll() { if (pollTimer) { clearTimeout(pollTimer); pollTimer = null; } }
    function close() { stopPoll(); dlg.close(); dlg.remove(); if (onDone) onDone(); }
    $("#zpClose", dlg).onclick = close;
    dlg.onclose = stopPoll;
    var demoThreads = [];
    function saveThreads(threads) {
      api("/v1/channels/" + ch.id + "/personal/demo-threads", { method: "PUT", body: { threads: threads } })
        .then(function () { toast("Đã cập nhật thread demo"); loadObserved(); })
        .catch(function (e) { toast(e.message, 1); });
    }
    function loadObserved() {
      api("/v1/channels/" + ch.id + "/personal/observed").then(function (j) {
        demoThreads = j.demoThreads || [];
        var demoBox = $("#zpDemo", dlg);
        var openNote = j.openDirect
          ? '<div style="margin-bottom:6px"><span class="pill ok">DM mở</span> Kênh đã <b>tắt yêu cầu pairing</b> — mọi tin nhắn RIÊNG được trả lời liền; nhóm vẫn phải chỉ định demo bên dưới.</div>'
          : "";
        if (!demoThreads.length) {
          demoBox.innerHTML = openNote + (j.openDirect
            ? '<span class="pill">nhóm: chỉ quan sát</span> Chưa chỉ định nhóm demo nào.'
            : '<span class="pill">chỉ quan sát</span> Chưa chỉ định thread nào — bot không nhắn đi đâu và không trả lời ai.');
        } else {
          demoBox.innerHTML = openNote;
          demoThreads.forEach(function (key) {
            var row = el("div", { "class": "row", style: "justify-content:space-between;border-bottom:1px solid var(--border);padding:4px 0" });
            row.innerHTML = '<span><span class="pill ok">demo</span> <code>' + esc(key) + "</code></span>";
            var rm = el("button", { "class": "ghost sm" }, "Bỏ");
            rm.onclick = function () {
              saveThreads(demoThreads.filter(function (k) { return k !== key; }));
            };
            row.appendChild(rm); demoBox.appendChild(row);
          });
        }
        var obsBox = $("#zpObs", dlg);
        var peers = j.peers || [];
        if (!peers.length) {
          obsBox.innerHTML = '<span class="muted">Chưa ghi nhận ai nhắn tới. Sau khi đăng nhập, nhắn 1 tin vào nhóm cần demo (bằng chính tài khoản này cũng được) rồi bấm Làm mới.</span>';
          return;
        }
        obsBox.innerHTML = "";
        peers.forEach(function (p) {
          var row = el("div", { "class": "row", style: "justify-content:space-between;border-bottom:1px solid var(--border);padding:4px 0;gap:8px" });
          var when = p.lastSeenAt ? new Date(p.lastSeenAt).toLocaleString("vi-VN") : "";
          row.innerHTML = '<span style="flex:1"><span class="pill' + (p.allowed ? " ok" : "") + '">' + (p.type === "group" ? "nhóm" : "cá nhân") + "</span> " +
            esc(p.name) + ' <code style="font-size:.75rem">' + esc(p.threadId) + '</code>' +
            '<span class="muted" style="font-size:.75rem"> · ' + p.messageCount + " tin · " + esc(when) +
            (p.type === "group" ? "" : " · gửi bởi " + esc(p.lastSenderName)) + "</span></span>";
          var btn = el("button", { "class": "ghost sm" }, p.allowed ? "Bỏ demo" : "Chỉ định demo");
          btn.onclick = function () {
            if (p.allowed) {
              saveThreads(demoThreads.filter(function (k) { return k !== p.chatKey; }));
            } else if (confirm('Cho phép bot nhận/gửi tin trong "' + p.name + '" (' + p.chatKey + ')?')) {
              saveThreads(demoThreads.concat([p.chatKey]));
            }
          };
          row.appendChild(btn); obsBox.appendChild(row);
        });
      }).catch(function (e) {
        $("#zpObs", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>";
      });
    }
    $("#zpObsReload", dlg).onclick = loadObserved;
    $("#zpAddBtn", dlg).onclick = function () {
      var key = $("#zpAddKey", dlg).value.trim();
      var keyOk = (key.indexOf("group:") === 0 || key.indexOf("direct:") === 0) && key.split(":")[1] && key.indexOf(" ") < 0;
      if (!keyOk) { toast('Định dạng: "group:<id>" hoặc "direct:<id>"', 1); return; }
      if (demoThreads.indexOf(key) >= 0) { toast("Thread đã có trong danh sách"); return; }
      saveThreads(demoThreads.concat([key]));
      $("#zpAddKey", dlg).value = "";
    };
    function showStatus() {
      api("/v1/channels/" + ch.id + "/personal/status").then(function (j) {
        var s = j.status;
        if (s.connected) {
          $("#zpState", dlg).innerHTML = '<span class="pill ok">đã kết nối</span> ' + esc(s.account ? s.account.name : P) +
            (s.listening ? ' · đang nhận tin' : ' · listener đang nối lại');
          $("#zpLogin", dlg).style.display = "none";
          $("#zpLogout", dlg).style.display = "inline-block";
          $("#zpQr", dlg).innerHTML = "";
        } else {
          $("#zpState", dlg).innerHTML = '<span class="pill">chưa kết nối</span>' + (s.error ? ' · <span class="err">' + esc(s.error) + '</span>' : '');
          $("#zpLogin", dlg).style.display = "inline-block";
          $("#zpLogout", dlg).style.display = "none";
        }
      }).catch(function (e) { $("#zpState", dlg).innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
    }
    function pollLogin(loginId) {
      api("/v1/channels/" + ch.id + "/personal/login/" + loginId).then(function (j) {
        var s = j.login;
        if (s.pairingCode) {
          $("#zpQr", dlg).innerHTML = '<div class="muted">Mã liên kết bằng số điện thoại</div><div style="font-size:2rem;font-weight:700;letter-spacing:5px;margin:6px 0">' + esc(s.pairingCode) + '</div><div class="muted">Trên điện thoại: WhatsApp → Cài đặt → Thiết bị đã liên kết → Liên kết thiết bị → <b>Liên kết bằng số điện thoại</b> → nhập mã này (hoặc bấm thông báo WhatsApp vừa hiện trên điện thoại). Mã dùng được vài phút; hết hạn thì tạo mã mới.</div>';
        } else if (s.qrDataUrl) {
          $("#zpQr", dlg).innerHTML = '<img alt="QR đăng nhập ' + P + '" src="' + s.qrDataUrl + '" style="width:280px;max-width:90%;background:white;padding:8px;border-radius:10px"><div class="muted">' +
            (isWa ? 'Trên điện thoại: WhatsApp → Cài đặt → Thiết bị đã liên kết → Liên kết thiết bị → quét mã này. Mã tự đổi sau mỗi 20–60 giây.<div style="margin-top:6px"><a href="#" id="zpPair">Không quét được? Liên kết bằng số điện thoại</a></div>' : "Mở Zalo trên điện thoại → quét QR → xác nhận đăng nhập") + "</div>";
          var pl = $("#zpPair", dlg);
          if (pl) pl.onclick = function (ev) {
            ev.preventDefault();
            var phone = prompt("Số điện thoại của tài khoản WhatsApp cần liên kết (vd 0901234567 hoặc 84901234567):");
            if (!phone) return;
            $("#zpQr", dlg).innerHTML = '<div class="muted">Đang lấy mã liên kết…</div>';
            api("/v1/channels/" + ch.id + "/personal/pairing-code", { method: "POST", body: { loginId: loginId, phone: phone } }).catch(function (e) { toast(e.message, 1); });
          };
        }
        if (s.status === "scanned") $("#zpState", dlg).textContent = "Đã quét QR" + (s.scannedName ? " bằng " + s.scannedName : "") + " — hãy xác nhận trên điện thoại...";
        if (s.status === "success") { stopPoll(); toast("Đã kết nối " + P + " cá nhân"); showStatus(); return; }
        if (s.status === "failed") { stopPoll(); $("#zpState", dlg).innerHTML = '<span class="err">' + esc(s.error || "Đăng nhập thất bại") + '</span>'; $("#zpLogin", dlg).disabled = false; return; }
        pollTimer = setTimeout(function () { pollLogin(loginId); }, 1500);
      }).catch(function (e) { stopPoll(); $("#zpState", dlg).innerHTML = '<span class="err">' + esc(e.message) + '</span>'; $("#zpLogin", dlg).disabled = false; });
    }
    $("#zpLogin", dlg).onclick = function () {
      $("#zpLogin", dlg).disabled = true;
      $("#zpState", dlg).textContent = "Đang tạo QR...";
      api("/v1/channels/" + ch.id + "/personal/login", { method: "POST" }).then(function (j) {
        pollLogin(j.loginId);
      }).catch(function (e) { $("#zpLogin", dlg).disabled = false; $("#zpState", dlg).innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
    };
    $("#zpLogout", dlg).onclick = function () {
      if (!confirm("Ngắt kết nối " + P + " cá nhân? Lần sau phải quét QR lại.")) return;
      api("/v1/channels/" + ch.id + "/personal/logout", { method: "POST" }).then(function () { toast("Đã ngắt " + P); showStatus(); }).catch(function (e) { toast(e.message, 1); });
    };
    showStatus();
    loadObserved();
  }

  function openMetaChannel(ch, onDone) {
    var dlg = el("dialog", { style: "width:640px;max-width:95vw;padding:18px" });
    var P = META_KINDS[ch.kind] || "Meta";
    dlg.innerHTML = '<h3 style="margin:0 0 8px">Kết nối ' + P + " — " + esc(ch.name) + "</h3>" +
      '<div id="mcBody" class="muted">Đang tải...</div>' +
      '<label style="margin-top:12px">Kết nối lại bằng mã mới <span class="muted">(Trang đổi quyền, hub cấp lại mã, token hết hạn…)</span></label>' +
      '<div class="row" style="gap:8px"><button type="button" class="ghost sm" id="mcPop">🔗 Kết nối nhanh với HoiAI</button></div>' +
      '<textarea id="mcCode" rows="2" style="width:100%;font-family:monospace;font-size:.75rem;margin-top:6px" placeholder="' + (ch.kind === "instagram" ? "hig_…" : "hfb_…") + '"></textarea>' +
      '<div class="dialog-actions"><button class="ghost" id="mcClose">Đóng</button><button class="ghost" id="mcReg">Đăng ký lại với hub</button><button id="mcSave">Kết nối lại</button></div><div id="mcMsg" style="margin-top:6px"></div>';
    document.body.appendChild(dlg); dlg.showModal();
    function close() { dlg.close(); dlg.remove(); if (onDone) onDone(); }
    $("#mcClose", dlg).onclick = close;
    function load() {
      api("/v1/channels/" + ch.id + "/meta").then(function (j) {
        var st = j.status || {}, pg = j.page || {};
        if (j.mode === "app") {
          $("#mcPop", dlg).parentNode.style.display = "none"; $("#mcCode", dlg).style.display = "none"; $("#mcSave", dlg).style.display = "none";
          $("#mcReg", dlg).textContent = "Đăng ký lại Trang với app";
          var lbl = dlg.querySelectorAll("label"); if (lbl.length) lbl[lbl.length - 1].style.display = "none";
          $("#mcBody", dlg).innerHTML = '<div style="line-height:1.8"><b>' + esc(ch.kind === "instagram" ? "@" + (pg.igUsername || pg.igAccountId) : pg.name) + '</b> <span class="pill">app Facebook riêng</span><br>' +
            "Trạng thái: " + (st.connected ? '<span class="pill ok">đang hoạt động</span>' : '<span class="pill err">chưa sẵn sàng</span>') + (st.authError ? ' <span class="err">' + esc(st.authError) + "</span>" : "") + "<br>" +
            "Đăng ký nhận tin của Trang: " + (j.registeredAt && !j.registerError ? '<span class="pill ok">đã đăng ký</span>' : '<span class="pill err">chưa</span>' + (j.registerError ? ' <span class="err">' + esc(j.registerError) + "</span>" : "")) + "<br>" +
            'Tin gần nhất từ Meta: <span class="muted">' + (st.lastWebhookAt ? esc(new Date(st.lastWebhookAt).toLocaleString("vi-VN")) : "chưa có (từ lúc máy chủ khởi động)") + "</span></div>" +
            '<div class="muted" style="font-size:.78rem;margin-top:6px">Đổi token / đăng nhập lại: mục Meta Apps → Đăng nhập lại (token các kênh tự cập nhật).</div>';
          return;
        }
        var who = ch.kind === "instagram" ? "@" + esc(pg.igUsername || pg.igAccountId) + ' <span class="muted">(Trang ' + esc(pg.name) + ")</span>" : esc(pg.name) + ' <span class="muted">· Page ID ' + esc(pg.id) + "</span>";
        $("#mcBody", dlg).innerHTML =
          '<div style="line-height:1.8">' + (pg.avatar ? '<img src="' + esc(pg.avatar) + '" referrerpolicy="no-referrer" style="width:28px;height:28px;border-radius:50%;vertical-align:middle;margin-right:6px">' : "") + "<b>" + who + "</b><br>" +
          "Trạng thái: " + (st.connected ? '<span class="pill ok">đang hoạt động</span>' : '<span class="pill err">chưa sẵn sàng</span>') + (st.authError ? ' <span class="err">' + esc(st.authError) + "</span>" : "") + "<br>" +
          "Đăng ký với hub: " + (j.registeredAt && !j.registerError ? '<span class="pill ok">đã đăng ký</span> <span class="muted">' + esc(new Date(j.registeredAt).toLocaleString("vi-VN")) + "</span>" : '<span class="pill err">chưa</span>' + (j.registerError ? ' <span class="err">' + esc(j.registerError) + "</span>" : "")) + "<br>" +
          (j.hub ? "Phía hub: " + (j.hub.error ? '<span class="err">' + esc(j.hub.error) + "</span>" : (j.hub.isActive === false ? '<span class="pill err">Trang đang TẮT trên hub — hub không chuyển tin</span>' : '<span class="pill ok">Trang đang bật</span>') + (j.hub.webhookUrl && j.hub.webhookUrl !== j.webhookUrl ? ' <span class="err">hub đang gửi tin về địa chỉ khác: ' + esc(j.hub.webhookUrl) + "</span>" : "")) + "<br>" : "") +
          (j.subscribeError ? 'Đăng ký Trang với app của hub: <span class="err">' + esc(j.subscribeError) + "</span><br>" : "") +
          'Tin gần nhất từ hub: <span class="muted">' + (st.lastWebhookAt ? esc(new Date(st.lastWebhookAt).toLocaleString("vi-VN")) : "chưa có (từ lúc máy chủ khởi động)") + "</span><br>" +
          'Địa chỉ nhận tin: <code style="font-size:.75rem">' + esc(j.webhookUrl) + "</code><br>" +
          'Hub: <a href="' + esc(j.hubUrl) + '/facebook" target="_blank" rel="noopener">' + esc(j.hubUrl) + "</a></div>" +
          '<div class="muted" style="font-size:.78rem;margin-top:6px">Nhắn thử vào Trang từ một tài khoản khác → tin hiện ở 📥 Inbox. Người trả lời trên Meta Business Suite cũng hiện trong Inbox (ghi rõ nguồn) và AI tự tạm im theo cài đặt Inbox.</div>';
      }).catch(function (e) { $("#mcBody", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    $("#mcReg", dlg).onclick = function () {
      $("#mcMsg", dlg).textContent = "Đang đăng ký...";
      api("/v1/channels/" + ch.id + "/meta/register", { method: "POST", body: {} })
        .then(function (r) { $("#mcMsg", dlg).innerHTML = '<span class="ok">Đã đăng ký</span>' + (r.warning ? ' · <span class="err">' + esc(r.warning) + "</span>" : ""); load(); })
        .catch(function (e) { $("#mcMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
    $("#mcPop", dlg).onclick = function () { metaPopup(ch.kind, function (d) { $("#mcCode", dlg).value = d.connect_code; $("#mcMsg", dlg).innerHTML = '<span class="pill ok">đã nhận mã</span> bấm Kết nối lại'; }); };
    $("#mcSave", dlg).onclick = function () {
      var code = $("#mcCode", dlg).value.trim();
      if (!code) { $("#mcMsg", dlg).innerHTML = '<span class="err">Bấm Kết nối nhanh hoặc dán mã kết nối</span>'; return; }
      $("#mcMsg", dlg).textContent = "Đang kết nối...";
      api("/v1/channels/meta/connect", { method: "POST", body: { code: code, channelId: ch.id } })
        .then(function (r) { $("#mcCode", dlg).value = ""; $("#mcMsg", dlg).innerHTML = '<span class="ok">Đã kết nối lại</span>' + (r.warnings && r.warnings.length ? ' · <span class="err">' + esc(r.warnings.join(" ")) + "</span>" : ""); load(); })
        .catch(function (e) { $("#mcMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
    load();
  }

  PAGES.channels = function () {
    var m = page("Channels", "Kênh nhắn tin (Telegram, Discord...) — mỗi kênh gắn 1 agent trả lời");
    var top = card(m);
    top.innerHTML = '<div class="row" style="justify-content:space-between;align-items:center"><span class="muted">Thêm/sửa kênh áp dụng ngay, không cần restart server. Yêu cầu pairing mới xuất hiện trong mục chờ duyệt ngay bên dưới.</span><button id="chAdd">＋ Thêm kênh</button></div>';
    // Danh sách kênh đứng đầu (hay dùng nhất), rồi mới tới các mục chờ duyệt
    var listC = card(m, "Danh sách kênh");
    // App Facebook riêng ngay dưới danh sách kênh (hay dùng khi thêm Fanpage/Instagram)
    var metaC = card(m, "Meta Apps — app Facebook riêng");
    var pendingC = card(m, "Yêu cầu chờ duyệt");
    var zaloC = card(m, "Zalo — nhóm/thread chờ duyệt");
    var kinds = ["telegram", "facebook", "instagram", "discord", "slack", "whatsapp", "whatsapp_personal", "zalo", "zalo_personal", "feishu", "msteams"];
    function loadPending() {
      pendingC.innerHTML = '<h3>Yêu cầu chờ duyệt</h3><div class="muted">Đang tải...</div>';
      api("/v1/channel-pairings/pending").then(function (j) {
        pendingC.innerHTML = '<h3>Yêu cầu chờ duyệt <span class="pill" style="margin-left:6px">' + j.pending.length + '</span></h3>';
        if (!j.pending.length) {
          pendingC.innerHTML += '<div class="muted">Không có yêu cầu nào. Khi người mới nhắn cho bot, mã ghép nối sẽ tự xuất hiện tại đây.</div>';
          return;
        }
        pendingC.appendChild(table(["Kênh", "Mã ghép nối", "Người dùng", "Thời điểm", ""], j.pending, function (p) {
          var tr = el("tr");
          var created = p.createdAt ? new Date(p.createdAt).toLocaleString("vi-VN") : "";
          tr.innerHTML =
            "<td>" + esc(p.channelName) + " <code>" + esc(p.channelKind) + "</code></td>" +
            "<td><code>" + esc(p.code) + "</code></td>" +
            "<td>" + (p.displayName ? esc(p.displayName) + " " : "") + '<code style="font-size:.75rem">' + esc(p.externalUserId || "?") + "</code></td>" +
            '<td class="muted">' + esc(created) + "</td>";
          var td = el("td");
          var approve = el("button", { "class": "sm" }, "Duyệt");
          approve.onclick = function () {
            approve.disabled = true;
            approve.textContent = "Đang duyệt...";
            api("/v1/channels/" + p.channelId + "/pairings/" + p.code + "/approve", { method: "POST" })
              .then(function () { toast("Đã duyệt " + p.code); loadPending(); })
              .catch(function (e) { approve.disabled = false; approve.textContent = "Duyệt"; toast(e.message, 1); });
          };
          td.appendChild(approve); tr.appendChild(td); return tr;
        }));
      }).catch(function (e) { pendingC.innerHTML = '<h3>Yêu cầu chờ duyệt</h3><span class="err">' + esc(e.message) + "</span>"; });
    }
    // Zalo Personal: thread (nhóm/cá nhân) đã nhắn tới nhưng CHƯA được duyệt
    // nhận/gửi — duyệt ở đây = thêm vào demo threads của kênh.
    function loadZaloPending() {
      zaloC.style.display = "none";
      api("/v1/channels").then(function (j) {
        var zaloChannels = (j.channels || []).filter(function (c) { return isPersonalKind(c.kind) && c.enabled; });
        if (!zaloChannels.length) return;
        Promise.all(zaloChannels.map(function (c) {
          return api("/v1/channels/" + c.id + "/personal/observed")
            .then(function (o) { return { ch: c, peers: o.peers || [], demoThreads: o.demoThreads || [] }; })
            .catch(function () { return null; }); // kênh chưa kết nối thì bỏ qua
        })).then(function (results) {
          var rows = [];
          results.forEach(function (r) {
            if (!r) return;
            r.peers.forEach(function (p) {
              if (!p.allowed) rows.push({ ch: r.ch, demoThreads: r.demoThreads, p: p });
            });
          });
          if (!rows.length) return;
          zaloC.style.display = "";
          zaloC.innerHTML = '<h3>Zalo — nhóm/thread chờ duyệt <span class="pill" style="margin-left:6px">' + rows.length + '</span></h3>' +
            '<div class="muted" style="font-size:.78rem;margin-bottom:6px">Ai/nhóm nhắn tới tài khoản Zalo / WhatsApp mà chưa được duyệt sẽ hiện ở đây. «Duyệt» = cho bot nhận/gửi trong thread đó (thêm vào demo threads). Nhóm được ghi rõ là nhóm.</div>';
          zaloC.appendChild(table(["Kênh", "Loại", "Tên", "Id", "Tin nhắn", "Lần cuối", ""], rows, function (r) {
            var p = r.p;
            var tr = el("tr");
            var when = p.lastSeenAt ? new Date(p.lastSeenAt).toLocaleString("vi-VN") : "";
            tr.innerHTML =
              "<td>" + esc(r.ch.name) + "</td>" +
              "<td>" + (p.type === "group" ? '<span class="pill">nhóm</span>' : '<span class="pill ok">cá nhân</span>') + "</td>" +
              "<td>" + esc(p.name) + (p.type === "group" ? ' <span class="muted" style="font-size:.75rem">· gửi bởi ' + esc(p.lastSenderName) + "</span>" : "") + "</td>" +
              '<td><code style="font-size:.75rem">' + esc(p.threadId) + "</code></td>" +
              "<td>" + p.messageCount + '</td><td class="muted">' + esc(when) + "</td>";
            var td = el("td");
            var ok = el("button", { "class": "sm" }, "Duyệt");
            ok.onclick = function () {
              if (!confirm('Cho bot nhận/gửi tin trong "' + p.name + '" (' + p.chatKey + ')?')) return;
              ok.disabled = true;
              ok.textContent = "Đang duyệt...";
              api("/v1/channels/" + r.ch.id + "/personal/demo-threads", { method: "PUT", body: { threads: r.demoThreads.concat([p.chatKey]) } })
                .then(function () { toast("Đã duyệt " + p.name); loadZaloPending(); })
                .catch(function (e) { ok.disabled = false; ok.textContent = "Duyệt"; toast(e.message, 1); });
            };
            td.appendChild(ok); tr.appendChild(td); return tr;
          }));
        });
      }).catch(function () {});
    }
    function load() {
      api("/v1/channels").then(function (j) {
        if (j.supportedKinds && j.supportedKinds.length) kinds = j.supportedKinds;
        listC.innerHTML = "<h3>Danh sách kênh</h3>";
        if (isScoped()) listC.innerHTML += '<div class="muted" style="margin-bottom:8px">Các kênh đang gắn agent của bạn. Thêm, sửa, kết nối lại kênh do người Quản trị làm.</div>';
        if (!j.channels.length) {
          listC.innerHTML += '<div class="muted">Chưa có kênh nào. Bấm "＋ Thêm kênh", chọn agent và dán bot token là xong.</div>';
          return;
        }
        listC.appendChild(table(["Kênh", "Tên", "Agent trả lời", "Pairing", "Trạng thái", ""], j.channels, function (r) {
          var tr = el("tr");
          tr.innerHTML =
            "<td><code>" + esc(channelKindLabel(r.kind)) + "</code></td><td>" + esc(r.name) + "</td>" +
            "<td>" + (r.agentName ? esc(r.agentName) + " <code>" + esc(r.agentKey) + "</code>" : "<span class='err'>chưa gắn</span>") + "</td>" +
            "<td>" + (r.requirePairing ? '<span class="pill">duyệt tay</span>' : '<span class="pill ok">mở</span>') + "</td>" +
            "<td>" + (r.enabled ? (r.warning ? '<span class="pill err">⚠ cần xử lý</span><div class="err" style="font-size:.78rem;max-width:320px;margin-top:3px">' + esc(r.warning) + "</div>" : '<span class="pill ok">đang chạy</span>') : '<span class="pill">tạm dừng</span>') + "</td>";
          var td = el("td");
          if (isScoped()) { tr.appendChild(td); return tr; }
          var edit = el("button", { "class": "ghost sm" }, "Sửa");
          edit.onclick = function () { openChannelDialog(r, kinds, load); };
          var pair = el("button", { "class": "ghost sm" }, "Xem pairing");
          pair.onclick = function () { openPairings(r, loadPending); };
          var connect = null;
          if (isPersonalKind(r.kind)) {
            connect = el("button", { "class": "ghost sm" }, "Kết nối QR");
            connect.onclick = function () { openZaloPersonal(r, function () { load(); loadZaloPending(); }); };
          } else if (isMetaKind(r.kind)) {
            connect = el("button", { "class": "ghost sm" }, "Kết nối Trang");
            connect.onclick = function () { openMetaChannel(r, load); };
          } else if (r.kind === "zalo") {
            connect = el("button", { "class": "ghost sm" }, "Kết nối OA");
            connect.onclick = function () { openZaloOa(r, load); };
          }
          var tog = el("button", { "class": "ghost sm" }, r.enabled ? "Tạm dừng" : "Bật");
          tog.onclick = function () {
            api("/v1/channels/" + r.id, { method: "PATCH", body: { enabled: !r.enabled } })
              .then(function (x) { toast(x.note || "Đã cập nhật"); load(); })
              .catch(function (e) { toast(e.message, 1); });
          };
          var del = el("button", { "class": "ghost sm" }, "Xóa");
          del.onclick = function () { if (confirm('Xóa kênh "' + r.name + '"?')) api("/v1/channels/" + r.id, { method: "DELETE" }).then(load).catch(function (e) { toast(e.message, 1); }); };
          td.appendChild(edit); td.appendChild(document.createTextNode(" "));
          td.appendChild(pair); td.appendChild(document.createTextNode(" "));
          if (connect) { td.appendChild(connect); td.appendChild(document.createTextNode(" ")); }
          td.appendChild(tog); td.appendChild(document.createTextNode(" "));
          td.appendChild(del);
          tr.appendChild(td); return tr;
        }));
      }).catch(function (e) { listC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    $("#chAdd").onclick = function () { openChannelDialog(null, kinds, load); };
    function loadMetaApps() {
      api("/v1/meta-apps").then(function (j) {
        metaC.innerHTML = '<div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Meta Apps — app Facebook riêng</h3><button class="ghost sm" id="maAdd">＋ Thêm app</button></div>' +
          '<div class="muted" style="font-size:.8rem;margin:6px 0">Tự tạo app ở developers.facebook.com rồi nối Fanpage / Instagram mà bạn quản trị — không qua hub, tự cấp quyền (chế độ phát triển dùng được ngay cho Trang của chính bạn). Nhắn tin, Inbox, bình luận, đăng bài qua MCP như kênh qua hub. Hướng dẫn: docs/facebook-instagram.md mục 7.</div>';
        $("#maAdd").onclick = function () { openMetaAppDialog(null, function () { loadMetaApps(); }); };
        if (!j.apps.length) { metaC.appendChild(el("div", { "class": "muted" }, "Chưa có app nào.")); return; }
        metaC.appendChild(table(["App", "Đăng nhập Facebook", "Kênh", ""], j.apps, function (a) {
          var tr = el("tr");
          tr.innerHTML = "<td>" + esc(a.name) + ' <code style="font-size:.75rem">' + esc(a.appId) + "</code></td><td>" +
            (a.loggedIn ? (a.tokenExpired ? '<span class="pill err">hết hạn</span> ' : '<span class="pill ok">' + esc(a.fbUserName || "đã đăng nhập") + "</span> ") + (a.tokenExpiresAt ? '<span class="muted" style="font-size:.75rem">tới ' + esc(new Date(a.tokenExpiresAt).toLocaleDateString("vi-VN")) + "</span>" : "") : '<span class="pill">chưa</span>') +
            "</td><td>" + a.channels + "</td>";
          var td = el("td");
          var cfgB = el("button", { "class": "ghost sm" }, "Cài đặt Meta");
          cfgB.onclick = function () { openMetaAppDialog(a, loadMetaApps); };
          var lg = el("button", { "class": "sm" }, a.loggedIn ? "Đăng nhập lại" : "Đăng nhập Facebook");
          lg.onclick = function () { metaAppLogin(a); };
          var pg = el("button", { "class": "ghost sm" }, "Chọn Trang");
          pg.disabled = !a.loggedIn;
          pg.onclick = function () { openMetaPages(a, function () { load(); loadMetaApps(); }); };
          var del = el("button", { "class": "ghost sm" }, "Xóa");
          del.onclick = function () { if (confirm('Xóa app "' + a.name + '"?')) api("/v1/meta-apps/" + a.id, { method: "DELETE" }).then(loadMetaApps).catch(function (e) { toast(e.message, 1); }); };
          [cfgB, lg, pg, del].forEach(function (b) { td.appendChild(b); td.appendChild(document.createTextNode(" ")); });
          tr.appendChild(td); return tr;
        }));
        // Facebook vừa chuyển về sau khi cấp quyền
        var q = new URLSearchParams(state.routeQuery || "");
        if (q.get("login")) {
          var app = j.apps.filter(function (x) { return x.id === q.get("metaApp"); })[0];
          toast(q.get("msg") || "", q.get("login") !== "ok");
          try { history.replaceState(null, "", "#/channels"); } catch (e) {}
          state.routeQuery = "";
          if (app && q.get("login") === "ok") openMetaPages(app, function () { load(); loadMetaApps(); });
        }
      }).catch(function (e) { metaC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    if (isScoped()) { top.style.display = metaC.style.display = pendingC.style.display = zaloC.style.display = "none"; load(); return; }
    loadPending();
    loadZaloPending();
    loadMetaApps();
    load();
  };

  // Chọn nhóm quyền trước khi sang Facebook: mặc định chỉ Messenger (app ít quyền → không lỗi "Invalid Scopes", dễ được Meta duyệt)
  var META_SCOPE_GROUPS = [
    ["comments", "Bình luận bài viết", "đọc, trả lời, ẩn bình luận — app cần quyền pages_read_engagement, pages_read_user_content, pages_manage_engagement"],
    ["posts", "Đăng bài", "đăng / xóa bài qua MCP — app cần pages_read_engagement, pages_manage_posts"],
    ["insights", "Số liệu Trang", "app cần read_insights"],
    ["instagram", "Instagram", "tin nhắn Instagram (cộng bình luận / đăng bài / số liệu Instagram nếu tick các mục trên) — app cần sản phẩm Instagram, instagram_basic, instagram_manage_messages…"]
  ];
  function metaAppLogin(a) {
    var key = "penai_meta_scopes_" + a.id, saved = [];
    try { saved = JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { saved = []; }
    var dlg = el("dialog", { style: "width:560px;max-width:95vw;padding:20px" });
    dlg.innerHTML = "<h3 style='margin:0 0 6px'>Đăng nhập Facebook — " + esc(a.name) + "</h3>" +
      '<div class="muted" style="font-size:.82rem;margin-bottom:8px">Chọn tính năng cần dùng. Chỉ tick mục mà app trên Meta đã được thêm quyền tương ứng — thiếu quyền thì Facebook báo <b>Invalid Scopes</b>. Chỉ Messenger là đơn giản nhất và dễ được Meta duyệt nhất; cần thêm thì thêm quyền trong app rồi đăng nhập lại.</div>' +
      (a.loginConfigId ? '<div class="pill" style="margin-bottom:8px">App dùng Login Configuration ' + esc(a.loginConfigId) + " — quyền lấy theo cấu hình đó, các ô dưới không có tác dụng</div>" : "") +
      '<label style="display:flex;gap:8px;align-items:flex-start;opacity:1;font-size:.9rem"><input type="checkbox" checked disabled style="width:auto;margin-top:3px"> <span><b>Messenger</b> (bắt buộc) <span class="muted">— nhắn tin, Inbox, nhận ra người trả lời trên Meta Business Suite: pages_show_list, pages_manage_metadata, pages_messaging</span></span></label>' +
      META_SCOPE_GROUPS.map(function (g) { return '<label style="display:flex;gap:8px;align-items:flex-start;opacity:1;font-size:.9rem;margin-top:6px"><input type="checkbox" class="msg" value="' + g[0] + '"' + (saved.indexOf(g[0]) >= 0 ? " checked" : "") + ' style="width:auto;margin-top:3px"> <span><b>' + esc(g[1]) + '</b> <span class="muted">— ' + esc(g[2]) + "</span></span></label>"; }).join("") +
      '<div id="mlMsg" style="margin-top:8px"></div><div class="dialog-actions"><button class="ghost" id="mlX">Hủy</button><button id="mlGo">Tiếp tục sang Facebook</button></div>';
    document.body.appendChild(dlg); dlg.showModal();
    $("#mlX", dlg).onclick = function () { dlg.close(); dlg.remove(); };
    $("#mlGo", dlg).onclick = function () {
      var groups = Array.prototype.map.call(dlg.querySelectorAll(".msg:checked"), function (x) { return x.value; });
      try { localStorage.setItem(key, JSON.stringify(groups)); } catch (e) {}
      $("#mlGo", dlg).disabled = true;
      api("/v1/meta-apps/" + a.id + "/login", { method: "POST", body: { groups: groups } })
        .then(function (j) { location.href = j.url; })
        .catch(function (e) { $("#mlGo", dlg).disabled = false; $("#mlMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  function copyRow(label, value) {
    return '<label style="margin-top:8px">' + label + '</label><div class="row" style="gap:6px"><input readonly value="' + esc(value) + '" style="flex:1;font-family:monospace;font-size:.78rem"><button type="button" class="ghost sm" data-copy="' + esc(value) + '">Sao chép</button></div>';
  }

  function openMetaAppDialog(a, onDone) {
    var dlg = el("dialog", { style: "width:680px;max-width:95vw;padding:20px" });
    dlg.innerHTML = "<h3 style='margin:0 0 8px'>" + (a ? "Cài đặt app " + esc(a.name) : "Thêm app Facebook riêng") + "</h3>" +
      '<ol class="muted" style="font-size:.82rem;line-height:1.6;padding-left:18px;margin:0 0 8px">' +
      '<li>developers.facebook.com → <b>Create App</b> → loại <b>Business</b> (hoặc mục đích "Quản lý Trang / Messenger").</li>' +
      "<li>Thêm sản phẩm <b>Facebook Login for Business</b>, <b>Webhooks</b>, <b>Messenger</b> (và <b>Instagram</b> nếu dùng Instagram).</li>" +
      "<li>App settings → Basic: sao chép <b>App ID</b> và <b>App Secret</b> dán vào dưới đây → Lưu.</li>" +
      "<li>Facebook Login → Settings → <b>Valid OAuth Redirect URIs</b>: dán địa chỉ chuyển về (hiện sau khi lưu).</li>" +
      "<li>Webhooks → chọn <b>Page</b> → Subscribe với Callback URL + Verify Token bên dưới, tick <code>messages, messaging_postbacks, message_echoes</code> (thêm <code>feed</code> nếu dùng bình luận). Instagram: chọn <b>Instagram</b> → tick <code>messages</code> (thêm <code>comments</code> nếu dùng bình luận).</li>" +
      "<li>Chỉ cần Messenger: trong app chỉ thêm quyền <code>pages_messaging</code>, <code>pages_manage_metadata</code>, <code>pages_show_list</code>. Bình luận / đăng bài / số liệu / Instagram cần thêm quyền tương ứng — lúc bấm Đăng nhập Facebook bạn chọn tính năng muốn dùng.</li>" +
      "<li>Quay lại đây bấm <b>Đăng nhập Facebook</b> → chọn Trang → <b>Chọn Trang</b> để tạo kênh.</li></ol>" +
      '<div class="row"><div style="flex:1"><label>Tên gợi nhớ</label><input id="maName" style="width:100%" value="' + (a ? esc(a.name) : "") + '"></div><div style="flex:1"><label>App ID *</label><input id="maId" style="width:100%" value="' + (a ? esc(a.appId) : "") + '"' + (a ? " disabled" : "") + "></div></div>" +
      '<label>App Secret ' + (a ? '<span class="muted">(bỏ trống = giữ nguyên)</span>' : "*") + '</label><input id="maSecret" type="password" style="width:100%" autocomplete="off">' +
      '<label>Login Configuration ID <span class="muted">(chỉ khi app dùng Facebook Login for Business có Configuration — bỏ trống nếu không biết)</span></label><input id="maCfg" style="width:100%" value="' + (a ? esc(a.loginConfigId || "") : "") + '">' +
      (a ? copyRow("Valid OAuth Redirect URI", a.redirectUri) + copyRow("Webhook Callback URL", a.webhookUrl) + copyRow("Verify Token", a.verifyToken) +
        (a.grantedScopes && a.grantedScopes.length ? '<div class="muted" style="font-size:.75rem;margin-top:8px">Quyền đã cấp: ' + esc(a.grantedScopes.join(", ")) + "</div>" : "") : "") +
      '<div id="maMsg" style="margin-top:8px"></div><div class="dialog-actions"><button class="ghost" id="maX">Đóng</button><button id="maOk">' + (a ? "Lưu" : "Lưu và xem địa chỉ") + "</button></div>";
    document.body.appendChild(dlg); dlg.showModal();
    Array.prototype.forEach.call(dlg.querySelectorAll("[data-copy]"), function (b) { b.onclick = function () { try { navigator.clipboard.writeText(b.getAttribute("data-copy")); toast("Đã sao chép"); } catch (e) {} }; });
    $("#maX", dlg).onclick = function () { dlg.close(); dlg.remove(); if (onDone) onDone(); };
    $("#maOk", dlg).onclick = function () {
      var body = { name: $("#maName", dlg).value.trim(), loginConfigId: $("#maCfg", dlg).value.trim() };
      if ($("#maSecret", dlg).value.trim()) body.appSecret = $("#maSecret", dlg).value.trim();
      if (!a) body.appId = $("#maId", dlg).value.trim();
      var req = a ? api("/v1/meta-apps/" + a.id, { method: "PATCH", body: body }) : api("/v1/meta-apps", { method: "POST", body: body });
      req.then(function (r) { dlg.close(); dlg.remove(); toast("Đã lưu"); if (!a) openMetaAppDialog(r.app, onDone); else if (onDone) onDone(); })
        .catch(function (e) { $("#maMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  function openMetaPages(a, onDone) {
    var dlg = el("dialog", { style: "width:680px;max-width:95vw;padding:20px" });
    dlg.innerHTML = "<h3 style='margin:0 0 8px'>Chọn Trang — " + esc(a.name) + "</h3>" +
      '<div class="muted" style="font-size:.82rem;margin-bottom:6px">Đăng nhập Facebook xong — bước cuối: chọn agent rồi bấm <b>＋ Kênh Facebook</b> ở Trang cần dùng để tạo kênh (kênh hiện trong Danh sách kênh). Sau này cũng tạo được từ ＋ Thêm kênh → Facebook Fanpage → App Facebook riêng.</div>' +
      '<label>Agent trả lời cho kênh tạo mới *</label><div class="row">' + agentSelectHtml("mpAgent") + "</div>" +
      '<div id="mpList" class="muted" style="margin-top:10px">Đang tải danh sách Trang…</div><div class="dialog-actions"><button class="ghost" id="mpX">Đóng</button></div>';
    document.body.appendChild(dlg); dlg.showModal();
    fillAgentSelect(dlg, "#mpAgent", null);
    $("#mpX", dlg).onclick = function () { dlg.close(); dlg.remove(); if (onDone) onDone(); };
    function connect(pageId, platform, btn) {
      var agentKey = $("#mpAgent", dlg).value;
      if (!agentKey) { toast("Chọn agent trước", 1); return; }
      btn.disabled = true; btn.textContent = "Đang nối…";
      api("/v1/meta-apps/" + a.id + "/connect", { method: "POST", body: { pageId: pageId, platform: platform, agentKey: agentKey } })
        .then(function (r) { toast((r.created ? "Đã tạo kênh " : "Đã cập nhật kênh ") + r.channel.name + " — xem ở Danh sách kênh"); (r.warnings || []).forEach(function (w) { toast(w, 1); }); dlg.close(); dlg.remove(); if (onDone) onDone(); })
        .catch(function (e) { toast(e.message, 1); btn.disabled = false; btn.textContent = "Thử lại"; });
    }
    function load() {
      api("/v1/meta-apps/" + a.id + "/pages").then(function (j) {
        var box = $("#mpList", dlg);
        if (!j.pages.length) { box.innerHTML = "Tài khoản Facebook đã đăng nhập không quản trị Trang nào (hoặc chưa tick Trang khi cấp quyền) — bấm Đăng nhập lại và chọn Trang."; return; }
        box.innerHTML = "";
        j.pages.forEach(function (p) {
          var row = el("div", { "class": "row", style: "justify-content:space-between;border-bottom:1px solid var(--border);padding:8px 0;gap:8px;flex-wrap:wrap" });
          row.innerHTML = '<span style="flex:1;min-width:200px">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" referrerpolicy="no-referrer" style="width:24px;height:24px;border-radius:50%;vertical-align:middle;margin-right:6px">' : "") + "<b>" + esc(p.name) + '</b> <span class="muted" style="font-size:.75rem">' + esc(p.id) + "</span>" +
            (p.instagram ? '<br><span class="muted" style="font-size:.8rem">Instagram: @' + esc(p.instagram.username || p.instagram.name) + "</span>" : "") + "</span>";
          var bf = el("button", { "class": p.facebookChannelId ? "ghost sm" : "sm" }, p.facebookChannelId ? "Nối lại Facebook" : "＋ Kênh Facebook");
          bf.onclick = function () { connect(p.id, "facebook", bf); };
          row.appendChild(bf);
          if (p.instagram) {
            var bi = el("button", { "class": p.instagram.channelId ? "ghost sm" : "sm" }, p.instagram.channelId ? "Nối lại Instagram" : "＋ Kênh Instagram");
            bi.onclick = function () { connect(p.id, "instagram", bi); };
            row.appendChild(bi);
          }
          box.appendChild(row);
        });
      }).catch(function (e) { $("#mpList", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    load();
  }

  // ---- Cron: lịch chạy agent — quản trị viên tạo ở đây, hoặc agent tự tạo khi chat (tool cron_*) ----
  var CRON_PRESETS = '<option value="">— Chọn nhanh —</option><option value="0 8 * * *">8:00 hằng ngày</option><option value="0 8 * * 1-5">8:00 thứ Hai–thứ Sáu</option><option value="30 17 * * 1-5">17:30 thứ Hai–thứ Sáu</option><option value="0 9 * * 1">9:00 sáng thứ Hai hằng tuần</option><option value="0 8 1 * *">8:00 ngày 1 hằng tháng</option><option value="every 2h">Mỗi 2 giờ</option><option value="every 30m">Mỗi 30 phút</option><option value="in 2m">Một lần, sau 2 phút (để thử)</option>';
  // Sửa lịch: tên, agent, lịch, nội dung việc (prompt) — lưu bằng PATCH /v1/cron/:id
  function openCronEdit(r, onDone) {
    var d = el("dialog", { style: "width:720px;max-width:95vw;padding:20px" });
    d.innerHTML = "<h3 style='margin:0 0 10px'>Sửa lịch</h3>" +
      '<label>Tên lịch</label><input id="ceName" style="width:100%">' +
      '<div class="row" style="margin-top:8px"><div style="flex:1"><label>Agent chạy</label><select id="ceAgent" style="width:100%"></select></div>' +
      '<div style="flex:1"><label>Lịch</label><input id="ceSched" style="width:100%"></div>' +
      '<div style="flex:1"><label>Mẫu có sẵn</label><select id="cePreset" style="width:100%">' + CRON_PRESETS + "</select></div></div>" +
      '<div class="muted" style="font-size:.78rem;margin-top:4px">Đang chạy: <b>' + esc(r.scheduleText || r.schedule) + "</b>. Cú pháp: <code>0 8 * * *</code> = 8:00 hằng ngày (phút giờ ngày tháng thứ) · <code>every 2h</code> · <code>in 30m</code> · <code>at 2026-12-31 08:00</code>. Đổi lịch sẽ tự bật lại lịch.</div>" +
      '<label style="margin-top:10px">Việc agent làm mỗi lần chạy (câu lệnh / prompt)</label><textarea id="cePrompt" rows="10" style="width:100%;resize:vertical;font-family:inherit"></textarea>' +
      '<div class="muted" style="font-size:.78rem">Viết như nhắn cho agent: cần làm gì, lấy dữ liệu ở đâu, trả kết quả dạng nào. Kết quả gửi về: ' + esc(r.deliverText || "chỉ lưu ở nút Lịch sử") + ".</div>" +
      '<div class="row" style="margin-top:12px"><button id="ceSave">Lưu</button><button id="ceClose" class="ghost">Đóng</button><span id="ceMsg" class="muted"></span></div>';
    document.body.appendChild(d); d.showModal();
    $("#ceName", d).value = r.name || "";
    $("#ceSched", d).value = r.schedule || "";
    $("#cePrompt", d).value = r.prompt || "";
    fillAgentSelect(d, "#ceAgent", r.agentKey || null);
    $("#cePreset", d).onchange = function () { if (this.value) $("#ceSched", d).value = this.value; };
    function close() { d.close(); d.remove(); }
    $("#ceClose", d).onclick = close;
    $("#ceSave", d).onclick = function () {
      var body = {};
      var name = $("#ceName", d).value.trim(), sched = $("#ceSched", d).value.trim(), prompt = $("#cePrompt", d).value.trim(), ag = $("#ceAgent", d).value;
      if (!name || !sched || !prompt) { $("#ceMsg", d).innerHTML = '<span class="err">Nhập đủ tên, lịch và việc cần làm</span>'; return; }
      if (name !== r.name) body.name = name;
      if (sched !== r.schedule) body.schedule = sched;
      if (prompt !== (r.prompt || "")) body.prompt = prompt;
      if (ag && ag !== r.agentKey) body.agentKey = ag;
      if (!Object.keys(body).length) { close(); return; }
      $("#ceSave", d).disabled = true;
      api("/v1/cron/" + r.id, { method: "PATCH", body: body })
        .then(function () { toast("Đã lưu lịch"); close(); onDone(); })
        .catch(function (e) { $("#ceSave", d).disabled = false; $("#ceMsg", d).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  PAGES.cron = function () {
    var m = page("Cron & lịch hẹn", "Agent chạy theo lịch: báo cáo định kỳ, nhắc việc. Người dùng cũng có thể nhờ agent đặt lịch ngay trong lúc chat.");
    var info = card(m);
    info.innerHTML =
      '<div style="font-size:.86rem;line-height:1.55">💡 <b>Agent tự đặt lịch khi chat</b>: người dùng nhắn kiểu <i>"nhắc tôi 8h sáng mai gọi anh Nam"</i>, <i>"30 phút nữa báo tôi"</i>, <i>"sáng thứ Hai hằng tuần gửi tôi tóm tắt tin tức"</i> — agent tạo lịch bằng tool <code>cron_create</code>, tới giờ tự chạy và <b>gửi kết quả về đúng cuộc trò chuyện</b> đó (Telegram, Zalo… hoặc trang Chat). Lịch agent tạo hiện ở bảng dưới với cột "Tạo bởi" / "Gửi về". ' +
      'Giới hạn: lịch lặp tối thiểu 5 phút một lần, mỗi người tối đa 20 lịch đang bật. Tắt tính năng cho một agent: Agents → Sửa → bỏ tick <code>cron_create</code>.</div>';
    var c = card(m, "Tạo lịch");
    c.innerHTML += '<div class="row"><input id="jName" placeholder="Tên lịch, vd Báo cáo sáng" style="flex:1"><select id="jAgent" style="flex:1"></select><input id="jSched" placeholder="0 8 * * 1-5" style="flex:1"><select id="jPreset" style="flex:1" title="Chọn mẫu lịch có sẵn, sau đó có thể sửa lại ô lịch">' + CRON_PRESETS + '</select></div>' +
      '<div class="muted" id="jHint" style="font-size:.78rem;margin-top:4px">Lịch: <code>in 30m</code> (sau 30 phút) · <code>at 2026-10-01 08:00</code> (một lần) · <code>every 2h</code> (mỗi 2 giờ) · cron <code>0 8 * * *</code> (8:00 hằng ngày), <code>30 17 * * 1-5</code> (17:30 thứ Hai–thứ Sáu).</div>' +
      '<label>Việc agent làm mỗi lần chạy (kết quả xem ở nút "Lịch sử")</label><textarea id="jPrompt" rows="4" style="width:100%"></textarea>' +
      '<div class="row" style="margin-top:8px"><button id="jCreate">Tạo</button><span id="jMsg" class="muted"></span></div>';
    fillAgentSelect(c, "#jAgent", null);
    if (!canEditAgents()) c.style.display = "none";
    var listC = card(m, "Danh sách");

    function openRuns(r) {
      api("/v1/cron/" + r.id + "/runs").then(function (j) {
        var d = el("dialog", { style: "width:760px;max-width:95vw;padding:18px" });
        d.innerHTML = "<h3 style='margin:0 0 4px'>Lịch sử chạy: " + esc(r.name) + "</h3><div class='muted' style='font-size:.8rem;margin-bottom:8px'>20 lần gần nhất</div><div id='rList' style='max-height:60vh;overflow:auto'></div><div class='row' style='margin-top:10px'><button class='ghost' id='rClose'>Đóng</button></div>";
        document.body.appendChild(d); d.showModal();
        $("#rClose", d).onclick = function () { d.close(); d.remove(); };
        var box = $("#rList", d);
        if (!j.runs.length) { box.innerHTML = '<span class="muted">Chưa chạy lần nào.</span>'; return; }
        j.runs.forEach(function (run) {
          var item = el("div", { style: "border-bottom:1px solid var(--border);padding:6px 0" });
          item.innerHTML = (run.status === "ok" ? '<span class="pill ok">ok</span>' : '<span class="pill" style="color:#dc2626">lỗi</span>') +
            ' <span class="muted">' + esc(new Date(run.runAt).toLocaleString("vi-VN")) + "</span>";
          var pre = el("div", { style: "white-space:pre-wrap;font-size:.82rem;margin-top:4px" });
          pre.textContent = run.output || "";
          item.appendChild(pre); box.appendChild(item);
        });
      }).catch(function (e) { toast(e.message, 1); });
    }

    function load() {
      api("/v1/cron").then(function (j) {
        $("#jHint").innerHTML = $("#jHint").innerHTML.replace(/ \\(múi giờ[^)]*\\)$/, "") + " (múi giờ " + esc(j.timezone || "") + ")";
        listC.innerHTML = "<h3>Danh sách</h3>";
        listC.appendChild(table(["Tên", "Agent", "Lịch", "Lần chạy kế tiếp", "Tạo bởi", "Gửi về", "Trạng thái", ""], j.jobs, function (r) {
          var tr = el("tr");
          var once = /^at\\s/i.test(r.schedule);
          var state = r.enabled ? '<span class="pill ok">đang bật</span>' : (once && r.lastRun ? '<span class="pill">đã chạy xong</span>' : '<span class="pill">tạm dừng</span>');
          tr.innerHTML =
            "<td>" + esc(r.name) + (r.prompt ? '<div class="muted" style="font-size:.74rem;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(r.prompt) + '">📝 ' + esc(r.prompt) + "</div>" : "") + "</td>" +
            "<td><code>" + esc(r.agentKey || "") + "</code></td>" +
            "<td>" + esc(r.scheduleText || r.schedule) + '<div class="muted" style="font-size:.72rem"><code>' + esc(r.schedule) + "</code>" + (r.timezone ? " · " + esc(r.timezone) : " · giờ máy chủ") + "</div></td>" +
            "<td class='muted'>" + (r.enabled ? esc(r.nextRunText || "") : (r.lastRunText ? "lần cuối " + esc(r.lastRunText) : "")) + "</td>" +
            "<td>" + (r.createdVia === "agent" ? "🤖 " + esc(r.creatorText || "agent") : '<span class="muted">quản trị viên</span>') + "</td>" +
            "<td>" + (r.deliverText ? esc(r.deliverText) : '<span class="muted">—</span>') + "</td>" +
            "<td>" + state + "</td>";
          var td = el("td");
          var runs = el("button", { "class": "ghost sm" }, "Lịch sử");
          runs.onclick = function () { openRuns(r); };
          td.appendChild(runs);
          if (canEditAgents()) {
            var edt = el("button", { "class": "ghost sm" }, "Sửa");
            edt.onclick = function () { openCronEdit(r, load); };
            td.appendChild(document.createTextNode(" ")); td.appendChild(edt);
            if (!once) {
              var rn = el("button", { "class": "ghost sm", title: "Chạy một lần ngay bây giờ (trong vòng ~20 giây), rồi tiếp tục theo lịch" }, "▶ Chạy ngay");
              rn.onclick = function () {
                rn.disabled = true;
                api("/v1/cron/" + r.id, { method: "PATCH", body: { runNow: true } })
                  .then(function () { toast("Đã xếp chạy ngay — xem kết quả ở nút Lịch sử sau ít phút"); load(); })
                  .catch(function (e) { rn.disabled = false; toast(e.message, 1); });
              };
              td.appendChild(document.createTextNode(" ")); td.appendChild(rn);
            }
            var tog = el("button", { "class": "ghost sm" }, r.enabled ? "Tạm dừng" : "Bật");
            tog.onclick = function () {
              api("/v1/cron/" + r.id, { method: "PATCH", body: { enabled: !r.enabled } })
                .then(function () { toast(r.enabled ? "Đã tạm dừng" : "Đã bật lại"); load(); })
                .catch(function (e) { toast(e.message, 1); });
            };
            var del = el("button", { "class": "ghost sm" }, "Xóa");
            del.onclick = function () {
              if (confirm('Xóa lịch "' + r.name + '"?')) api("/v1/cron/" + r.id, { method: "DELETE" }).then(load).catch(function (e) { toast(e.message, 1); });
            };
            td.appendChild(document.createTextNode(" ")); td.appendChild(tog);
            td.appendChild(document.createTextNode(" ")); td.appendChild(del);
          }
          tr.appendChild(td); return tr;
        }));
      }).catch(function (e) { listC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }

    $("#jPreset").onchange = function () { if (this.value) $("#jSched").value = this.value; };
    $("#jCreate").onclick = function () {
      var name = $("#jName").value.trim(), sched = $("#jSched").value.trim(), prompt = $("#jPrompt").value.trim();
      if (!name || !sched || !prompt) { $("#jMsg").innerHTML = '<span class="err">Nhập đủ tên, lịch và việc cần làm</span>'; return; }
      api("/v1/cron", { method: "POST", body: { agentKey: $("#jAgent").value, name: name, schedule: sched, prompt: prompt } })
        .then(function () { $("#jMsg").innerHTML = ""; $("#jName").value = ""; $("#jSched").value = ""; $("#jPrompt").value = ""; toast("Đã tạo lịch"); load(); })
        .catch(function (e) { $("#jMsg").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
    load();
  };

  // ---- Dialog phụ trợ cho trang Skills ----
  function skillDlg(html) {
    var d = el("dialog", { style: "width:720px;padding:18px" });
    d.innerHTML = html;
    document.body.appendChild(d); d.showModal();
    return d;
  }
  function b64ToText(b64) { return decodeURIComponent(escape(atob(b64))); }

  // File kèm skill: xem/sửa file văn bản, xóa, thêm mới (nhị phân thì qua ZIP)
  function openSkillFiles(r, reload) {
    api("/v1/skills/" + r.id + "/files").then(function (j) {
      var d = skillDlg(
        "<h3 style='margin:0 0 8px'>File của " + esc(r.slug) + "</h3><div id='fList'></div>" +
        "<h4 style='margin:12px 0 4px'>Thêm / sửa file văn bản</h4>" +
        '<input id="fPath" placeholder="scripts/tao_bao_cao.py" style="width:100%">' +
        '<textarea id="fContent" rows="8" style="width:100%;font-family:ui-monospace,monospace;font-size:.8rem"></textarea>' +
        '<div class="row" style="margin-top:8px"><button id="fSave">Lưu file</button><button class="ghost" id="fClose">Đóng</button><span id="fMsg" class="muted"></span></div>' +
        '<div class="muted" style="margin-top:6px;font-size:.8rem">File nhị phân (ảnh, template office) nạp qua ZIP. Agent thấy file tại <code>shared/skills/' + esc(r.slug) + '/...</code></div>');
      function renderList(files) {
        var box = $("#fList", d);
        box.innerHTML = files.length ? "" : '<span class="muted">chưa có file kèm theo</span>';
        files.forEach(function (f) {
          var row = el("div", { "class": "row", style: "justify-content:space-between;border-bottom:1px solid var(--border);padding:6px 0" });
          row.innerHTML = "<code>" + esc(f.path) + '</code><span class="muted">' + Math.max(1, Math.round(f.sizeBytes / 1024)) + " KB</span>";
          var btns = el("span");
          var edit2 = el("button", { "class": "ghost sm" }, "Sửa");
          edit2.onclick = function () {
            api("/v1/skills/" + r.id + "/files/content?path=" + encodeURIComponent(f.path)).then(function (fc) {
              $("#fPath", d).value = f.path;
              try { $("#fContent", d).value = b64ToText(fc.contentB64); $("#fMsg", d).textContent = ""; }
              catch (e) { $("#fContent", d).value = ""; $("#fMsg", d).innerHTML = '<span class="err">file nhị phân — không sửa dạng text được</span>'; }
            }).catch(function (e) { toast(e.message, 1); });
          };
          var del = el("button", { "class": "ghost sm" }, "Xóa");
          del.onclick = function () {
            if (!confirm("Xóa " + f.path + "?")) return;
            api("/v1/skills/" + r.id + "/files?path=" + encodeURIComponent(f.path), { method: "DELETE" })
              .then(function () { refresh(); reload(); }).catch(function (e) { toast(e.message, 1); });
          };
          btns.appendChild(edit2); btns.appendChild(document.createTextNode(" ")); btns.appendChild(del);
          row.appendChild(btns); box.appendChild(row);
        });
      }
      function refresh() { api("/v1/skills/" + r.id + "/files").then(function (jj) { renderList(jj.files); }); }
      renderList(j.files);
      $("#fClose", d).onclick = function () { d.close(); d.remove(); };
      $("#fSave", d).onclick = function () {
        var p = $("#fPath", d).value.trim();
        if (!p) { $("#fMsg", d).innerHTML = '<span class="err">thiếu path</span>'; return; }
        api("/v1/skills/" + r.id + "/files", { method: "PUT", body: { path: p, content: $("#fContent", d).value } })
          .then(function () { toast("Đã lưu file"); refresh(); reload(); })
          .catch(function (e) { $("#fMsg", d).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
    }).catch(function (e) { toast(e.message, 1); });
  }

  // Lịch sử phiên bản + khôi phục
  function openSkillVersions(r, reload) {
    api("/v1/skills/" + r.id + "/versions").then(function (j) {
      var d = skillDlg("<h3 style='margin:0 0 8px'>Phiên bản: " + esc(r.slug) + " (hiện tại v" + (r.version || 1) + ")</h3><div id='vList'></div>" +
        '<div class="row" style="margin-top:10px"><button class="ghost" id="vClose">Đóng</button></div>');
      var box = $("#vList", d);
      if (!j.versions.length) box.innerHTML = '<span class="muted">chưa có snapshot — tự tạo mỗi lần sửa / nạp ZIP đè</span>';
      j.versions.forEach(function (v) {
        var row = el("div", { "class": "row", style: "justify-content:space-between;border-bottom:1px solid var(--border);padding:6px 0" });
        row.innerHTML = "<span><b>v" + v.version + '</b> <span class="muted">' + esc(v.note || "") + " · " + v.fileCount + " file · " + esc((v.createdAt || "").slice(0, 16)) + "</span></span>";
        var rs = el("button", { "class": "ghost sm" }, "Khôi phục");
        rs.onclick = function () {
          if (!confirm("Khôi phục về v" + v.version + "? (bản hiện tại sẽ được snapshot trước)")) return;
          api("/v1/skills/versions/" + v.id + "/restore", { method: "POST" })
            .then(function (res) { toast("Đã khôi phục v" + v.version + " → v" + res.newVersion); d.close(); d.remove(); reload(); })
            .catch(function (e) { toast(e.message, 1); });
        };
        row.appendChild(rs); box.appendChild(row);
      });
      $("#vClose", d).onclick = function () { d.close(); d.remove(); };
    }).catch(function (e) { toast(e.message, 1); });
  }

  // Sao skill thành bản riêng cho một agent (sửa thoải mái, không ảnh hưởng agent khác)
  function openSkillClone(r, reload) {
    var l = state.agents || [];
    var d = skillDlg("<h3 style='margin:0 0 6px'>Tạo bản riêng: " + esc(r.slug) + "</h3>" +
      '<div class="muted" style="font-size:.84rem;line-height:1.5">Chép nội dung và file của skill thành một skill mới chỉ agent được chọn dùng. Sửa bản riêng không ảnh hưởng agent khác. Nếu skill gốc đang cấp riêng cho agent này, bản mới thay chỗ bản gốc.</div>' +
      '<label>Agent</label><select id="clA" style="width:100%">' + l.map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + "</option>"; }).join("") + "</select>" +
      '<div class="row" style="margin-top:12px"><button id="clOk">Tạo bản riêng</button><button class="ghost" id="clX">Hủy</button><span id="clM" class="muted"></span></div>');
    d.style.width = "480px";
    $("#clX", d).onclick = function () { d.close(); d.remove(); };
    $("#clOk", d).onclick = function () {
      $("#clOk", d).disabled = true;
      api("/v1/skills/" + r.id + "/clone", { method: "POST", body: { agentId: $("#clA", d).value } })
        .then(function (j) { toast("Đã tạo " + j.skill.slug); d.close(); d.remove(); reload(); })
        .catch(function (e) { $("#clOk", d).disabled = false; $("#clM", d).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  // Phân quyền theo chiều skill: phạm vi + tick agent + quyền quản lý (publish đè)
  function openSkillGrants(r, reload) {
    api("/v1/skills/" + r.id + "/agents").then(function (j) {
      var d = skillDlg("<h3 style='margin:0 0 8px'>Phân quyền: " + esc(r.slug) + "</h3>" +
        '<div class="row"><span class="muted">Phạm vi:</span><select id="gVis"><option value="workspace"' + (r.visibility === "workspace" ? " selected" : "") + '>workspace — mọi agent dùng được</option><option value="granted"' + (r.visibility === "granted" ? " selected" : "") + '>granted — chỉ agent được cấp</option></select></div>' +
        '<div id="gList" style="margin-top:8px;max-height:280px;overflow:auto"></div>' +
        '<div class="muted" style="font-size:.8rem;margin-top:6px">"Quản lý" = agent được ghi đè skill này bằng publish_skill. Tick agent chỉ có tác dụng khi phạm vi là granted.</div>' +
        '<div class="row" style="margin-top:10px"><button id="gSave">Lưu</button><button class="ghost" id="gClose">Đóng</button><span id="gMsg" class="muted"></span></div>');
      var init = {};
      $("#gList", d).innerHTML = j.agents.length ? j.agents.map(function (a) {
        init[a.agentId] = { granted: a.granted, canManage: a.canManage };
        return '<div class="row" style="gap:10px;margin:3px 0"><label style="display:flex;align-items:center;gap:6px;flex:1"><input type="checkbox" class="ga" value="' + esc(a.agentId) + '"' + (a.granted ? " checked" : "") + '> <code>' + esc(a.key) + '</code> <span class="muted">' + esc(a.name) + '</span></label><label style="display:flex;align-items:center;gap:4px"><input type="checkbox" class="gm" data-id="' + esc(a.agentId) + '"' + (a.canManage ? " checked" : "") + '> <span class="muted">quản lý</span></label></div>';
      }).join("") : '<span class="muted">chưa có agent nào trong workspace</span>';
      if (isScoped()) $("#gVis", d).disabled = true;
      $("#gClose", d).onclick = function () { d.close(); d.remove(); };
      $("#gSave", d).onclick = function () {
        var ops = [];
        if ($("#gVis", d).value !== r.visibility) {
          ops.push(api("/v1/skills/" + r.id + "/visibility", { method: "POST", body: { visibility: $("#gVis", d).value } }));
        }
        d.querySelectorAll(".ga").forEach(function (cb) {
          var id = cb.value;
          var mg = d.querySelector('.gm[data-id="' + id + '"]');
          var can = !!(mg && mg.checked);
          var was = init[id] || { granted: false, canManage: false };
          if (cb.checked && (!was.granted || was.canManage !== can)) {
            ops.push(api("/v1/skills/" + r.id + "/grants/agent", { method: "POST", body: { agentId: id, canManage: can } }));
          }
          if (!cb.checked && was.granted) {
            ops.push(api("/v1/skills/" + r.id + "/grants/agent/" + id, { method: "DELETE" }));
          }
        });
        Promise.all(ops)
          .then(function () { toast("Đã lưu phân quyền"); d.close(); d.remove(); reload(); })
          .catch(function (e) { $("#gMsg", d).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
    }).catch(function (e) { toast(e.message, 1); });
  }

  PAGES.skills = crudPage({
    title: "Skills", sub: "Kỹ năng (SKILL.md + scripts/ + references/) — dán nội dung hoặc nạp ZIP; phạm vi workspace (mọi agent) hoặc granted (cấp từng agent qua nút Phân quyền)",
    canCreate: canEditAgents, canDel: function (r) { return r.canManage; },
    beforeCreate: function (body, send) { newItemAgents("Skill mới", function (ids) { if (ids) body.agentIds = ids; send(body); }); },
    list: "/v1/skills", key: "skills", cols: ["Slug", "Tên", "Mô tả", "Phiên bản", "Trạng thái", "Phạm vi", ""],
    formHtml: '<div class="row"><input id="sSlug" placeholder="slug (bỏ trống nếu có frontmatter)"><input id="sName" placeholder="Tên"></div><input id="sDesc" placeholder="Mô tả ngắn" style="width:100%;margin-top:6px"><label>Nội dung SKILL.md (dán cả frontmatter <code>--- name: ... ---</code> thì tự điền các ô trên)</label><textarea id="sContent" rows="5" style="width:100%"></textarea>' +
      '<div class="row" style="margin-top:8px;border-top:1px solid var(--border);padding-top:8px"><input type="file" id="sZip" accept=".zip" style="flex:1"><button id="sZipBtn" class="ghost">Nạp từ ZIP</button><span id="sZipMsg" class="muted"></span></div>' +
      '<div class="muted" style="font-size:.8rem">ZIP chứa SKILL.md (có frontmatter) + scripts/ + references/. Trùng slug sẽ ghi đè (bản cũ được snapshot).</div>',
    collect: function () { var c = $("#sContent").value.trim(); if (!c) return null; return { slug: $("#sSlug").value.trim(), name: $("#sName").value.trim(), description: $("#sDesc").value.trim(), content: c }; },
    rowHtml: function (r) {
      return "<td><code>" + esc(r.slug) + "</code></td><td>" + esc(r.name) + "</td><td class='muted'>" + esc(r.description) + "</td><td>v" + (r.version || 1) + (r.fileCount ? " · " + r.fileCount + " file" : "") + "</td>";
    },
    extraCell: function (tr, r, reload) {
      var tdLast = tr.lastElementChild;
      function addBtn(label, fn) {
        var b = el("button", { "class": "ghost sm" }, label);
        b.onclick = fn;
        tdLast.insertBefore(b, tdLast.firstChild ? tdLast.firstChild : null);
        tdLast.insertBefore(document.createTextNode(" "), b.nextSibling);
      }
      // thứ tự chèn ngược để hiện: Sửa · Files · Phiên bản · Phân quyền · ZIP · Xóa
      addBtn("ZIP", function () {
        fetch("/v1/skills/" + r.id + "/export")
          .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.blob(); })
          .then(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = r.slug + ".zip"; a.click(); URL.revokeObjectURL(a.href); })
          .catch(function (e) { toast(e.message, 1); });
      });
      if (canEditAgents()) addBtn(isAdmin() ? "Bản riêng…" : "Tạo bản riêng", function () { openSkillClone(r, reload); });
      if (r.canManage) {
        addBtn("Phân quyền", function () { openSkillGrants(r, reload); });
        addBtn("Phiên bản", function () { openSkillVersions(r, reload); });
        addBtn("Files", function () { openSkillFiles(r, reload); });
      }
      addBtn(r.canManage ? "Sửa" : "Xem", function () {
        api("/v1/skills/" + r.id).then(function (j) {
          var dlg = skillDlg(
            "<h3 style='margin:0 0 8px'>" + esc(j.skill.slug) + " <span class='muted'>v" + (j.skill.version || 1) + "</span></h3>" +
            '<div class="row"><input id="edName" style="flex:1"><input id="edDesc" style="flex:2"></div>' +
            '<label>Nội dung</label><textarea id="edContent" rows="16" style="width:100%;font-family:ui-monospace,monospace;font-size:.82rem"></textarea>' +
            '<div class="row" style="margin-top:10px"><button id="edSave">Lưu</button><button class="ghost" id="edClose">Đóng</button><span id="edMsg" class="muted"></span></div>');
          $("#edName", dlg).value = j.skill.name;
          $("#edDesc", dlg).value = j.skill.description;
          $("#edContent", dlg).value = j.skill.content;
          if (!r.canManage) { $("#edSave", dlg).style.display = "none"; ["#edName", "#edDesc", "#edContent"].forEach(function (s) { $(s, dlg).readOnly = true; }); $("#edMsg", dlg).textContent = "Chỉ xem — skill dùng chung với agent khác."; }
          $("#edClose", dlg).onclick = function () { dlg.close(); dlg.remove(); };
          $("#edSave", dlg).onclick = function () {
            api("/v1/skills/" + r.id, { method: "PATCH", body: { name: $("#edName", dlg).value, description: $("#edDesc", dlg).value, content: $("#edContent", dlg).value } })
              .then(function () { toast("Đã lưu skill"); dlg.close(); dlg.remove(); reload(); })
              .catch(function (e) { $("#edMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
          };
        }).catch(function (e) { toast(e.message, 1); });
      });

      var tdSt = el("td");
      var tg = el("button", { "class": "ghost sm" }, r.enabled ? "Đang bật" : "Đã tắt");
      if (!r.enabled) tg.style.opacity = ".5";
      tg.disabled = !r.canManage;
      tg.onclick = function () {
        api("/v1/skills/" + r.id + "/toggle", { method: "POST", body: { enabled: !r.enabled } })
          .then(reload).catch(function (e) { toast(e.message, 1); });
      };
      tdSt.appendChild(tg);
      var tdVis = el("td");
      tdVis.innerHTML = '<span class="pill">' + esc(r.visibility) + "</span>" + (r.canManage ? "" : ' <span class="muted" style="font-size:.76rem">chỉ xem – dùng chung</span>') +
        (r.visibility === "granted" ? '<div style="margin-top:3px">' + agentPills(r.agentIds) + "</div>" : "");
      var last = tr.lastElementChild;
      tr.insertBefore(tdSt, last); tr.insertBefore(tdVis, last);
    },
    del: function (r) { return "/v1/skills/" + r.id; },
    onReady: function (reloadList) {
      $("#sZipBtn").onclick = function () {
        var f = $("#sZip").files[0];
        if (!f) { $("#sZipMsg").innerHTML = '<span class="err">chọn file .zip trước</span>'; return; }
        var rd = new FileReader();
        rd.onload = function () {
          var b64 = String(rd.result).split(",")[1] || "";
          newItemAgents("Skill từ ZIP", function (zipAgents) {
          $("#sZipMsg").textContent = "đang nạp...";
          api("/v1/skills/import", { method: "POST", body: zipAgents ? { zipBase64: b64, agentIds: zipAgents } : { zipBase64: b64 } }).then(function (j) {
            $("#sZipMsg").innerHTML = '<span class="ok">' + (j.overwritten ? "đã ghi đè " : "đã tạo ") + esc(j.skill.slug) + " (v" + j.skill.version + ", " + j.fileCount + " file)</span>";
            toast("Đã nạp skill từ ZIP");
            if (reloadList) reloadList();
          }).catch(function (e) { $("#sZipMsg").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
          });
        };
        rd.readAsDataURL(f);
      };
    }
  });

  PAGES.tools = crudPage({
    title: "Custom Tools", sub: "Tool shell động — {{param}} thay bằng tham số (escape an toàn)",
    list: "/v1/custom-tools", key: "tools", cols: ["Tên", "Mô tả", "Lệnh", ""],
    formHtml: '<div class="row"><input id="tName" placeholder="ten_tool (a-z0-9_)"><input id="tDesc" placeholder="Mô tả"></div><label>Command template</label><input id="tCmd" placeholder="curl -s {{url}}" style="width:100%">',
    collect: function () { var n = $("#tName").value.trim(), cmd = $("#tCmd").value.trim(); if (!n || !cmd) return null; return { name: n, description: $("#tDesc").value.trim(), commandTemplate: cmd }; },
    rowHtml: function (r) { return "<td><code>" + esc(r.name) + "</code></td><td class='muted'>" + esc(r.description) + "</td><td><code>" + esc(r.commandTemplate) + "</code></td>"; },
    del: function (r) { return "/v1/custom-tools/" + r.id; }
  });

  // Dialog cấp quyền MCP theo NGƯỜI DÙNG CUỐI (contact kênh chat).
  // userKey = "<kind>-<externalId>". Allow trống = mọi tool; Deny luôn thắng.
  function openMcpUserGrants(r) {
    var dlg = el("dialog", { style: "width:760px;max-width:95vw;padding:18px" });
    dlg.innerHTML =
      '<h3 style="margin:0 0 6px">Người dùng được cấp: ' + esc(r.name) + "</h3>" +
      '<div class="muted" style="margin-bottom:10px;font-size:.82rem">Chính sách <b>granted</b>: chỉ người được tick mới dùng được tool của server này. Chính sách <b>all</b>: mọi người đã pair đều dùng được — tick một người chỉ để thu hẹp (Allow) hoặc chặn tool (Deny) riêng cho họ. Allow/Deny nhập tên tool cách nhau dấu phẩy; Allow trống = mọi tool; Deny luôn thắng.' +
      (r.tools && r.tools.length ? "<br>Tool của server: <code style='font-size:.72rem'>" + esc(r.tools.join(", ")) + "</code>" : "") + "</div>" +
      '<div id="ugList" style="max-height:340px;overflow:auto"><span class="muted">đang tải...</span></div>' +
      '<div class="row" style="margin-top:12px"><button id="ugSave">Lưu</button><button class="ghost" id="ugClose">Đóng</button><span id="ugMsg" class="muted"></span></div>';
    document.body.appendChild(dlg);
    dlg.showModal();
    $("#ugClose", dlg).onclick = function () { dlg.close(); dlg.remove(); };
    var init = {};
    Promise.all([api("/v1/contacts"), api("/v1/mcp/" + r.id + "/grants/users")]).then(function (res) {
      var contacts = res[0].contacts || [], grants = res[1].grants || [];
      var byKey = {};
      grants.forEach(function (g) { byKey[g.userKey] = g; });
      var rows = contacts.map(function (c) {
        return { userKey: c.channelKind + "-" + c.externalId, name: c.displayName || c.externalId };
      });
      // Grant của contact đã bị xóa vẫn hiện để thu hồi được
      grants.forEach(function (g) {
        var dup = rows.some(function (x) { return x.userKey === g.userKey; });
        if (!dup) rows.push({ userKey: g.userKey, name: g.displayName || g.userKey });
      });
      if (!rows.length) {
        $("#ugList", dlg).innerHTML = '<span class="muted">Chưa có contact nào — người dùng nhắn vào kênh chat sẽ xuất hiện ở đây.</span>';
        return;
      }
      $("#ugList", dlg).innerHTML = rows.map(function (x) {
        var g = byKey[x.userKey];
        init[x.userKey] = !!g;
        return '<div class="row" style="align-items:center;gap:6px;margin:4px 0">' +
          '<label style="display:flex;align-items:center;gap:6px;flex:1.2;min-width:0"><input type="checkbox" class="ug" data-k="' + esc(x.userKey) + '"' + (g ? " checked" : "") + '> <b>' + esc(x.name) + '</b> <code style="font-size:.7rem">' + esc(x.userKey) + "</code></label>" +
          '<input class="uga" data-k="' + esc(x.userKey) + '" placeholder="allow (trống = mọi tool)" style="flex:1" value="' + esc(g ? (g.toolAllow || []).join(",") : "") + '">' +
          '<input class="ugd" data-k="' + esc(x.userKey) + '" placeholder="deny" style="flex:1" value="' + esc(g ? (g.toolDeny || []).join(",") : "") + '">' +
          "</div>";
      }).join("");
    }).catch(function (e) { $("#ugList", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    $("#ugSave", dlg).onclick = function () {
      var allowMap = {}, denyMap = {};
      dlg.querySelectorAll(".uga").forEach(function (inp) { allowMap[inp.getAttribute("data-k")] = inp.value; });
      dlg.querySelectorAll(".ugd").forEach(function (inp) { denyMap[inp.getAttribute("data-k")] = inp.value; });
      function parseList(s) { return (s || "").split(",").map(function (x) { return x.trim(); }).filter(function (x) { return !!x; }); }
      var ops = [];
      dlg.querySelectorAll(".ug").forEach(function (cb) {
        var k = cb.getAttribute("data-k");
        if (cb.checked) {
          ops.push(api("/v1/mcp/" + r.id + "/grants/user", { method: "POST", body: { userKey: k, toolAllow: parseList(allowMap[k]), toolDeny: parseList(denyMap[k]) } }));
        } else if (init[k]) {
          ops.push(api("/v1/mcp/" + r.id + "/grants/user?userKey=" + encodeURIComponent(k), { method: "DELETE" }));
        }
      });
      $("#ugMsg", dlg).textContent = "Đang lưu...";
      Promise.all(ops).then(function () { toast("Đã lưu quyền người dùng"); dlg.close(); dlg.remove(); })
        .catch(function (e) { $("#ugMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  // Sửa MCP server: đổi tên, địa chỉ (token mới), lệnh, header — lưu xong kết nối lại ngay
  function openMcpEdit(r, reload) {
    var dlg = el("dialog", { style: "width:640px;max-width:95vw;padding:20px" });
    var stdio = r.transport === "stdio";
    dlg.innerHTML = '<h3 style="margin-top:0">Sửa MCP: ' + esc(r.name) + '</h3>' +
      '<label>Tên</label><input id="meName" style="width:100%">' +
      '<label style="margin-top:8px">Transport</label><select id="meTr"><option value="http">http (streamable)</option><option value="sse">sse</option><option value="stdio">stdio (chạy lệnh)</option></select>' +
      '<div id="meUrlW"><label style="margin-top:8px">URL server</label><input id="meUrl" style="width:100%" placeholder="https://..."><div class="muted" style="font-size:.8rem">Token nằm trong URL (…?token=…) thì dán cả URL mới vào đây. Địa chỉ kết thúc bằng /sse sẽ tự nối kiểu sse.</div></div>' +
      '<div id="meCmdW"><label style="margin-top:8px">Command + args (cách nhau dấu cách)</label><input id="meCmd" style="width:100%"></div>' +
      '<label style="margin-top:8px">Biến môi trường / HTTP header (mỗi dòng KEY=value)</label><textarea id="meEnv" rows="3" style="width:100%" placeholder="' + esc(r.hasEnv ? "Đang có giá trị đã lưu (ẩn) — để trống = giữ nguyên" : "Authorization=Bearer xxx") + '"></textarea>' +
      (r.hasEnv ? '<label style="display:flex;gap:6px;align-items:center;font-size:.85rem"><input id="meEnvClear" type="checkbox" style="width:auto"> Xóa giá trị đã lưu</label>' : "") +
      '<div class="row" style="margin-top:14px"><button id="meSave">Lưu và kết nối lại</button><button id="meClose" class="ghost">Đóng</button><span id="meMsg" class="muted"></span></div>';
    document.body.appendChild(dlg); dlg.showModal();
    $("#meName", dlg).value = r.name || "";
    $("#meTr", dlg).value = stdio ? "stdio" : r.transport;
    $("#meUrl", dlg).value = r.url || "";
    $("#meCmd", dlg).value = stdio ? ((r.command || "") + " " + (r.args || []).join(" ")).trim() : "";
    function sync() { var s = $("#meTr", dlg).value === "stdio"; $("#meUrlW", dlg).style.display = s ? "none" : ""; $("#meCmdW", dlg).style.display = s ? "" : "none"; }
    $("#meTr", dlg).onchange = sync; sync();
    function close() { dlg.close(); dlg.remove(); }
    $("#meClose", dlg).onclick = close;
    $("#meSave", dlg).onclick = function () {
      var tr = $("#meTr", dlg).value;
      var body = { name: $("#meName", dlg).value.trim(), transport: tr };
      if (tr === "stdio") {
        var parts = $("#meCmd", dlg).value.trim().split(" ").filter(function (x) { return x; });
        if (!parts.length) { $("#meMsg", dlg).innerHTML = '<span class="err">Thiếu command</span>'; return; }
        body.command = parts[0]; body.args = parts.slice(1);
      } else {
        body.url = $("#meUrl", dlg).value.trim();
        if (!body.url) { $("#meMsg", dlg).innerHTML = '<span class="err">Thiếu URL</span>'; return; }
      }
      var envV = $("#meEnv", dlg).value.trim();
      if (envV) body.env = envV;
      else if ($("#meEnvClear", dlg) && $("#meEnvClear", dlg).checked) body.env = "";
      $("#meSave", dlg).disabled = true; $("#meMsg", dlg).textContent = "Đang lưu và kết nối...";
      api("/v1/mcp/" + r.id, { method: "PATCH", body: body }).then(function (j) {
        var st = j.status || {};
        if (st.connected) { toast("Đã lưu — kết nối OK, " + st.toolCount + " tool"); close(); reload(); return; }
        $("#meSave", dlg).disabled = false;
        $("#meMsg", dlg).innerHTML = st.needsAuth ? '<span class="ok">Đã lưu — máy chủ cần đăng nhập OAuth: đóng hộp này rồi bấm «Đăng nhập» ở dòng MCP.</span>' : '<span class="err">Đã lưu nhưng chưa kết nối được: ' + esc(st.error || "?") + "</span>";
        reload();
      }).catch(function (e) { $("#meSave", dlg).disabled = false; $("#meMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  // Mô tả MCP (agent đọc để chọn đúng MCP) + tool ghim
  function openMcpHints(r, reload) {
    var dlg = el("dialog", { style: "width:640px;max-width:95vw;padding:20px" });
    var pinned = r.pinnedTools || [];
    dlg.innerHTML = '<h3 style="margin-top:0">Mô tả & ghim tool: ' + esc(r.name) + '</h3>' +
      '<label>MCP này dùng để làm gì?</label><textarea id="mhDesc" rows="3" maxlength="500" style="width:100%" placeholder="Vd: tra đơn hàng, tồn kho và khách hàng trên KiotViet"></textarea>' +
      '<div class="muted" style="font-size:.8rem">Agent có nhiều MCP sẽ đọc câu này để chọn đúng MCP trước, rồi mới mở danh sách tool. Để trống = lấy mô tả MCP tự gửi về.</div>' +
      '<label style="margin-top:10px">Tool ghim <span class="muted">— hay dùng, luôn nạp sẵn (chỉ cần khi agent có nhiều tool)</span></label>' +
      '<div id="mhTools" style="max-height:260px;overflow:auto;border:1px solid var(--border,#3333);border-radius:8px;padding:8px"></div>' +
      '<div class="row" style="margin-top:14px"><button id="mhSave">Lưu</button><button id="mhClose" class="ghost">Đóng</button><span id="mhMsg" class="muted"></span></div>';
    document.body.appendChild(dlg); dlg.showModal();
    $("#mhDesc", dlg).value = r.description || "";
    var box = $("#mhTools", dlg);
    if (!(r.tools || []).length) box.innerHTML = '<span class="muted">Chưa kết nối nên chưa có danh sách tool.</span>';
    (r.tools || []).forEach(function (t) {
      var lb = el("label", { style: "display:flex;gap:6px;align-items:center;margin:2px 0" });
      var cb = el("input", { type: "checkbox", value: t, style: "width:auto" }); cb.checked = pinned.indexOf(t) >= 0;
      lb.appendChild(cb); lb.appendChild(document.createTextNode(t)); box.appendChild(lb);
    });
    function close() { dlg.close(); dlg.remove(); }
    $("#mhClose", dlg).onclick = close;
    $("#mhSave", dlg).onclick = function () {
      var body = { description: $("#mhDesc", dlg).value };
      if ((r.tools || []).length) body.pinnedTools = Array.prototype.map.call(box.querySelectorAll("input:checked"), function (x) { return x.value; });
      api("/v1/mcp/" + r.id + "/hints", { method: "PUT", body: body }).then(function () { toast("Đã lưu"); close(); reload(); })
        .catch(function (e) { $("#mhMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  PAGES.mcp = crudPage({
    title: "MCP Servers", sub: "Kết nối MCP server (stdio / sse / http, hoặc «PenAI Kênh» nội bộ để agent nhắn tin, đăng bài, trả lời bình luận trên các kênh của chính PenAI) — kết nối ngay, tự kết nối lại khi rớt (ping 30s), hỗ trợ OAuth cho server http/sse. Cột «Phạm vi»: Mọi agent, hoặc Chỉ agent được cấp (tick ở trang Agents → Sửa). Cột «Người dùng»: Mọi người, hoặc Chỉ người được cấp (nút Người dùng). Token hết hạn / đổi địa chỉ: bấm «Sửa».",
    list: "/v1/mcp", key: "servers", cols: ["Tên", "Transport", "Nguồn", "Trạng thái", "Phạm vi", "Người dùng", ""],
    formHtml:
      '<div class="row"><input id="mName" placeholder="Tên"><select id="mTr"><option value="stdio">stdio (chạy lệnh)</option><option value="http">http (streamable)</option><option value="sse">sse</option><option value="internal">PenAI Kênh (nội bộ)</option></select></div>' +
      '<div id="mIntWrap" style="display:none;margin-top:8px"><div class="muted" style="font-size:.8rem;margin-bottom:6px">Bộ công cụ chung cho mọi kênh của PenAI (Zalo, WhatsApp, Facebook, Instagram…): đọc hội thoại, gửi tin, đăng bài lên Trang, trả lời / ẩn bình luận, nhắn riêng người bình luận, xem số liệu. Chạy ngay trong PenAI, không cần OAuth. Gán cho agent ở trang Agents như MCP khác (phạm vi granted = chỉ agent được cấp).</div>' +
      '<label>Quyền</label><div id="mIntScopes"></div><label style="margin-top:6px">Giới hạn kênh <span class="muted">(không tick = mọi kênh có Inbox)</span></label><div id="mIntCh" class="muted">Đang tải...</div></div>' +
      '<label id="mCmdLbl">Command + args (cách nhau dấu cách)</label><input id="mCmd" placeholder="npx -y @modelcontextprotocol/server-filesystem /tmp" style="width:100%">' +
      '<label id="mUrlLbl" style="display:none">URL server</label><input id="mUrl" placeholder="https://..." style="width:100%;display:none">' +
      '<label id="mEnvLbl">Biến môi trường (mỗi dòng KEY=value; với http/sse dùng làm HTTP header)</label><textarea id="mEnv" rows="2" style="width:100%" placeholder="API_KEY=xxx"></textarea>' +
      '<label>MCP này dùng để làm gì? <span class="muted">(agent đọc để chọn đúng MCP — để trống cũng được)</span></label><input id="mDesc" maxlength="500" placeholder="Vd: tra đơn hàng, tồn kho trên KiotViet" style="width:100%">' +
      '<div class="row" style="margin-top:6px"><button id="mTest" class="ghost">Kiểm tra kết nối</button><span id="mTestMsg" class="muted"></span></div>',
    collect: function () {
      var tr = $("#mTr").value;
      var body = { name: $("#mName").value.trim(), transport: tr };
      if ($("#mDesc").value.trim()) body.description = $("#mDesc").value.trim();
      if (tr === "internal") {
        body.args = Array.prototype.map.call(document.querySelectorAll("#mIntScopes input:checked"), function (x) { return x.value; })
          .concat(Array.prototype.map.call(document.querySelectorAll("#mIntCh input:checked"), function (x) { return "channel:" + x.value; }));
        if (!body.name) body.name = "penai-kenh";
        return body;
      }
      if ($("#mEnv").value.trim()) body.env = $("#mEnv").value.trim();
      if (tr === "stdio") {
        var parts = $("#mCmd").value.trim().split(/\\s+/);
        if (!parts[0]) return null;
        body.command = parts[0]; body.args = parts.slice(1);
      } else {
        if (!$("#mUrl").value.trim()) return null;
        body.url = $("#mUrl").value.trim();
      }
      return body;
    },
    afterCreate: function (r) {
      if (r.status && r.status.connected) return '<span class="ok">đã kết nối, ' + r.status.toolCount + " tool</span>";
      if (r.status && r.status.error) return '<span class="err">lỗi: ' + esc(r.status.error) + "</span>";
      return "";
    },
    rowHtml: function (r) {
      var src = r.transport === "stdio" ? (r.command || "") + " " + ((r.args || []).join(" ")) : r.transport === "internal" ? "PenAI Kênh: " + ((r.args || []).filter(function (a) { return a.indexOf("channel:") !== 0; }).join(", ") || "mọi quyền") + ((r.args || []).some(function (a) { return a.indexOf("channel:") === 0; }) ? " · giới hạn kênh" : "") : (r.url || "");
      var st;
      if (r.connected) st = '<span class="pill ok">đã kết nối · ' + r.toolCount + " tool</span>";
      else if (r.needsAuth) st = '<span class="pill" style="background:#7a5c00;color:#ffd97a">cần đăng nhập OAuth</span>';
      else st = '<span class="pill err">' + esc(r.error ? "lỗi" : "chưa kết nối") + "</span>";
      return "<td>" + esc(r.name) + (r.description ? '<div class="muted" style="font-size:.8rem;max-width:260px">' + esc(r.description) + "</div>" : "") + "</td><td><code>" + esc(r.transport) + "</code></td><td><code>" + esc(src.trim()) + "</code></td><td>" + st + "</td>";
    },
    extraCell: function (tr, r, reload) {
      var td = tr.lastElementChild; // gắn thêm nút cạnh nút Xóa
      // Phạm vi: workspace (mọi agent) | granted (cấp trong trang Agents)
      var tdVis = el("td");
      var sel = el("select", { "class": "sm", style: "padding:4px" });
      sel.innerHTML = '<option value="workspace"' + (r.visibility === "workspace" ? " selected" : "") + '>Mọi agent</option><option value="granted"' + (r.visibility === "granted" ? " selected" : "") + '>Chỉ agent được cấp</option>';
      sel.title = "Mọi agent: mọi agent trong workspace dùng được tool của MCP này. Chỉ agent được cấp: tick MCP này ở trang Agents → Sửa của từng agent.";
      sel.onchange = function () {
        api("/v1/mcp/" + r.id + "/visibility", { method: "POST", body: { visibility: sel.value } })
          .then(function () { toast("Đã đổi phạm vi"); reload(); }).catch(function (e) { toast(e.message, 1); reload(); });
      };
      tdVis.appendChild(sel);
      tr.insertBefore(tdVis, td);

      // Chính sách người dùng: all (mọi user đã pair) | granted (cấp từng người)
      var tdUser = el("td");
      var selU = el("select", { "class": "sm", style: "padding:4px" });
      selU.innerHTML = '<option value="all"' + (r.userPolicy === "granted" ? "" : " selected") + '>Mọi người</option><option value="granted"' + (r.userPolicy === "granted" ? " selected" : "") + '>Chỉ người được cấp</option>';
      selU.title = "Mọi người: ai chat với agent cũng dùng được tool. Chỉ người được cấp: chọn từng người ở nút Người dùng.";
      selU.onchange = function () {
        api("/v1/mcp/" + r.id + "/user-policy", { method: "POST", body: { userPolicy: selU.value } })
          .then(function () { toast("Đã đổi chính sách người dùng"); reload(); }).catch(function (e) { toast(e.message, 1); reload(); });
      };
      tdUser.appendChild(selU);
      tdUser.appendChild(document.createTextNode(" "));
      var ug = el("button", { "class": "ghost sm" }, "Người dùng");
      ug.onclick = function () { openMcpUserGrants(r); };
      tdUser.appendChild(ug);
      tr.insertBefore(tdUser, td);

      if (r.transport !== "internal") {
        var ed = el("button", { "class": "ghost sm" }, "Sửa");
        ed.onclick = function () { openMcpEdit(r, reload); };
        td.insertBefore(ed, td.firstChild);
        td.insertBefore(document.createTextNode(" "), ed.nextSibling);
      }
      var hb = el("button", { "class": "ghost sm", title: "MCP này dùng để làm gì + tool luôn nạp sẵn" }, "Mô tả & ghim");
      hb.onclick = function () { openMcpHints(r, reload); };
      td.insertBefore(hb, td.firstChild); td.insertBefore(document.createTextNode(" "), hb.nextSibling);
      var rc = el("button", { "class": "ghost sm" }, "Kết nối lại");
      rc.onclick = function () {
        rc.disabled = true; rc.textContent = "Đang nối...";
        api("/v1/mcp/" + r.id + "/reconnect", { method: "POST" })
          .then(function (j) { toast(j.status.connected ? "OK, " + j.status.toolCount + " tool" : "Lỗi: " + (j.status.error || "?"), j.status.connected ? 0 : 1); reload(); })
          .catch(function (e) { toast(e.message, 1); rc.disabled = false; rc.textContent = "Kết nối lại"; });
      };
      td.insertBefore(rc, td.firstChild);
      td.insertBefore(document.createTextNode(" "), rc.nextSibling);
      // Server yêu cầu OAuth: mở trang đồng ý, callback quay về server → poll trạng thái
      if (r.needsAuth && r.authUrl) {
        var lg = el("button", { "class": "sm" }, "Đăng nhập");
        lg.onclick = function () {
          window.open(r.authUrl, "_blank");
          lg.textContent = "Hoàn tất ở tab mới...";
          var n = 0, poll = setInterval(function () {
            n++; if (n > 60) { clearInterval(poll); return; }
            api("/v1/mcp").then(function (jj) {
              var sv = (jj.servers || []).find(function (x) { return x.id === r.id; });
              if (sv && sv.connected) { clearInterval(poll); toast("Đã đăng nhập MCP OK"); reload(); }
            });
          }, 2500);
        };
        td.insertBefore(lg, td.firstChild);
        td.insertBefore(document.createTextNode(" "), lg.nextSibling);
      }
      if (r.tools && r.tools.length) {
        var info = el("button", { "class": "ghost sm" }, "Tool");
        info.onclick = function () { alert("Tool của " + r.name + ":\\n\\n" + r.tools.join("\\n")); };
        td.insertBefore(info, td.firstChild);
        td.insertBefore(document.createTextNode(" "), info.nextSibling);
      }
      if (r.error && !r.needsAuth) {
        var errRow = el("tr");
        errRow.innerHTML = '<td colspan="7" class="err" style="font-size:.82rem">⚠ ' + esc(r.error) + "</td>";
        setTimeout(function () { if (tr.parentNode) tr.parentNode.insertBefore(errRow, tr.nextSibling); }, 0);
      }
    },
    del: function (r) { return "/v1/mcp/" + r.id; },
    onReady: function () {
      var MCP_INT_SCOPES = [["channels:read", "Xem danh sách kênh"], ["channels:messages", "Đọc hội thoại + tin nhắn"], ["channels:send", "Gửi tin nhắn, trả lời"], ["pages:publish", "Đăng / xóa bài trên Fanpage, Instagram"], ["pages:comments", "Trả lời, ẩn bình luận, nhắn riêng người bình luận"], ["pages:insights", "Xem số liệu Trang"], ["history:agents", "Đọc lịch sử người dùng chat với MỌI agent — chỉ bật cho agent phân tích nội bộ, đừng gán cho agent trả lời khách"]];
      $("#mIntScopes").innerHTML = MCP_INT_SCOPES.map(function (x) { return '<label style="display:flex;gap:6px;align-items:center;font-size:.85rem;opacity:1"><input type="checkbox" value="' + x[0] + '"' + (x[0] === "history:agents" ? "" : " checked") + ' style="width:auto"> <code>' + x[0] + "</code> " + esc(x[1]) + "</label>"; }).join("");
      api("/v1/channels").then(function (j) {
        var list = (j.channels || []).filter(function (c) { return isPersonalKind(c.kind) || isMetaKind(c.kind) || c.kind === "zalo"; });
        $("#mIntCh").innerHTML = list.length ? list.map(function (c) { return '<label style="display:flex;gap:6px;align-items:center;font-size:.85rem;opacity:1"><input type="checkbox" value="' + esc(c.id) + '" style="width:auto"> ' + esc(c.name) + ' <span class="muted">' + esc(channelKindLabel(c.kind)) + "</span></label>"; }).join("") : "Chưa có kênh có Inbox.";
      }).catch(function () { $("#mIntCh").textContent = ""; });
      function syncFields() {
        var tr = $("#mTr").value, stdio = tr === "stdio", internal = tr === "internal";
        $("#mCmd").style.display = stdio ? "" : "none";
        $("#mCmdLbl").style.display = stdio ? "" : "none";
        $("#mUrl").style.display = stdio || internal ? "none" : "";
        $("#mUrlLbl").style.display = stdio || internal ? "none" : "";
        $("#mEnv").style.display = internal ? "none" : "";
        $("#mEnvLbl").style.display = internal ? "none" : "";
        $("#mTest").style.display = internal ? "none" : "";
        $("#mIntWrap").style.display = internal ? "" : "none";
        if (internal && !$("#mName").value.trim()) $("#mName").value = "penai-kenh";
      }
      $("#mTr").onchange = syncFields; syncFields();
      $("#mTest").onclick = function () {
        var tr = $("#mTr").value;
        var body = { name: $("#mName").value.trim() || "test", transport: tr };
        if ($("#mEnv").value.trim()) body.env = $("#mEnv").value.trim();
        if (tr === "stdio") { var p = $("#mCmd").value.trim().split(/\\s+/); body.command = p[0]; body.args = p.slice(1); }
        else body.url = $("#mUrl").value.trim();
        $("#mTestMsg").textContent = "đang thử...";
        api("/v1/mcp/test", { method: "POST", body: body }).then(function (j) {
          $("#mTestMsg").innerHTML = j.ok
            ? '<span class="ok">OK — ' + j.tools.length + " tool: " + esc(j.tools.slice(0, 6).join(", ")) + "</span>"
            : '<span class="err">' + esc(j.error) + "</span>";
        }).catch(function (e) { $("#mTestMsg").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
    }
  });

  PAGES.hooks = crudPage({
    title: "Hooks", sub: "Gọi HTTP khi có sự kiện lifecycle (SSRF-guarded)",
    list: "/v1/hooks", key: "hooks", cols: ["Event", "Matcher", "URL", ""],
    formHtml: '<div class="row"><select id="hEv"><option>pre_tool_use</option><option>post_tool_use</option><option>stop</option><option>session_start</option></select><input id="hMatch" placeholder="matcher regex" value=".*"></div><input id="hUrl" placeholder="https://..." style="width:100%;margin-top:6px">',
    collect: function () { var u = $("#hUrl").value.trim(); if (!u) return null; return { event: $("#hEv").value, matcher: $("#hMatch").value.trim() || ".*", url: u }; },
    rowHtml: function (r) { return "<td><code>" + esc(r.event) + "</code></td><td><code>" + esc(r.matcher) + "</code></td><td class='muted'>" + esc(r.url) + "</td>"; },
    del: function (r) { return "/v1/hooks/" + r.id; }
  });

  PAGES.vault = function () {
    var m = page("Kho tri thức (Vault)", "Collection + phân quyền agent/người dùng + hybrid RAG (keyword và semantic)");
    var settingsC = card(m, "Cấu hình RAG chung");
    settingsC.innerHTML =
      '<div class="row"><div><label>Chunk (token ước tính)</label><input id="vrChunk" type="number" min="100" max="4000" style="width:120px"></div>' +
      '<div><label>Overlap</label><input id="vrOverlap" type="number" min="0" max="1000" style="width:110px"></div>' +
      '<div><label>Ngân sách context</label><input id="vrContext" type="number" min="500" max="64000" style="width:130px"></div>' +
      '<div><label>Full-doc (token/tài liệu)</label><input id="vrFull" type="number" min="500" max="64000" style="width:140px" title="Tài liệu ≤ ngưỡng này được nạp NGUYÊN VĂN khi tìm trúng"></div>' +
      '<div><label>Số kết quả</label><input id="vrLimit" type="number" min="1" max="30" style="width:100px"></div>' +
      '<label style="display:flex;align-items:center;gap:6px;margin-top:22px"><input id="vrAuto" type="checkbox" style="flex:0"> Tự truy hồi trước khi gọi AI</label></div>' +
      '<div class="row" style="margin-top:8px"><button id="vrSave">Lưu cấu hình</button><button id="vrReindex" class="ghost">Lập chỉ mục lại toàn bộ</button><span id="vrMsg" class="muted">Tài liệu nổi bật được nạp NGUYÊN VĂN (tối đa Full-doc token); đổi chunk cần re-index.</span></div>';

    var collectionsC = card(m, "Collections và quyền truy cập");
    collectionsC.innerHTML =
      '<div class="row"><input id="vcName" placeholder="Tên Collection" style="flex:2"><input id="vcSlug" placeholder="slug" style="flex:1"><input id="vcDesc" placeholder="Mô tả" style="flex:3"><button id="vcAdd">＋ Tạo</button></div>' +
      '<div class="muted" style="margin-top:5px">Mỗi grant là một cặp: agent (tất cả/cụ thể) × đối tượng (tất cả/người/conversation/role).</div><div id="vcList" style="margin-top:10px"></div>';

    var docC = card(m, "Thêm tài liệu");
    docC.innerHTML =
      '<div class="row" style="margin-bottom:8px"><button id="vTabUp" class="sm">📄 Tải file lên</button><button id="vTabMd" class="ghost sm">✍ Soạn trực tiếp</button></div>' +
      '<div id="vPaneUp">' +
      '<div class="row"><select id="vuCollection" style="flex:1"></select>' +
      '<input id="vuFiles" type="file" multiple accept=".pdf,.docx,.xlsx,.xls,.txt,.md,.csv,.json" style="flex:2">' +
      '<button id="vuGo">Tải lên và lập chỉ mục</button></div>' +
      '<div class="muted" style="margin-top:5px">Hỗ trợ PDF, Word (docx), Excel (xlsx/xls), txt, md, csv, json — tối đa 20 file/lần, 100MB/file và 100MB/lần. Hệ thống tự trích text, đặt slug theo tên file; file trùng tên sẽ CẬP NHẬT tài liệu cũ (nội dung y hệt thì bỏ qua, không tốn embedding).</div>' +
      '<div id="vuOut" style="margin-top:8px"></div>' +
      '</div>' +
      '<div id="vPaneMd" style="display:none">' +
      '<div class="row"><select id="vdCollection" style="flex:1"></select><input id="vdSlug" placeholder="slug" style="flex:1"><input id="vdTitle" placeholder="Tiêu đề" style="flex:2"></div>' +
      '<label>Nội dung Markdown</label><textarea id="vdContent" rows="10" style="width:100%;resize:vertical"></textarea>' +
      '<div class="row" style="margin-top:8px"><button id="vdSave">Lưu và lập chỉ mục</button><button id="vdClear" class="ghost">Nhập mới</button><span id="vdMsg" class="muted"></span></div>' +
      '</div>';

    var searchC = card(m, "Preview đúng quyền agent/người dùng");
    searchC.innerHTML =
      '<div class="row"><input id="vsQ" placeholder="Câu hỏi của người dùng" style="flex:3"><select id="vsAgent" style="flex:1"></select><select id="vsPrincipal" style="flex:1"></select><select id="vsConversation" style="flex:1"></select><button id="vsGo" class="ghost">Tìm hybrid</button></div>' +
      '<div id="vsOut" style="margin-top:10px"></div>';
    var docsC = card(m, "Tài liệu và trạng thái index");

    var collections = [], access = { agents: [], principals: [], conversations: [] };
    function option(value, label, selected) { return '<option value="' + esc(value) + '"' + (selected ? " selected" : "") + '>' + esc(label) + '</option>'; }
    function collectionName(id) { var c = collections.find(function (x) { return x.id === id; }); return c ? c.name : id; }
    function fillSelectors() {
      $("#vdCollection").innerHTML = collections.map(function (c) { return option(c.id, c.name + (c.isDefault ? " (mặc định)" : "")); }).join("");
      $("#vuCollection").innerHTML = collections.map(function (c) { return option(c.id, c.name + (c.isDefault ? " (mặc định)" : "")); }).join("");
      $("#vsAgent").innerHTML = access.agents.map(function (a) { return option(a.id, a.name); }).join("");
      $("#vsPrincipal").innerHTML = option("", "Người đang đăng nhập") + access.principals.map(function (p) { return option(p.id, p.displayName); }).join("");
      $("#vsConversation").innerHTML = option("", "Không chọn conversation") + access.conversations.map(function (c) { return option(c.id, c.title || c.externalChatId); }).join("");
    }
    function grantLabel(g) {
      var agent = g.agentId ? (access.agents.find(function (a) { return a.id === g.agentId; }) || {}).name || g.agentId : "Tất cả agent";
      var audience = "Tất cả người dùng";
      if (g.audienceType === "principal") audience = "Người: " + ((access.principals.find(function (p) { return p.id === g.principalId; }) || {}).displayName || g.principalId);
      if (g.audienceType === "conversation") audience = "Conversation: " + ((access.conversations.find(function (c) { return c.id === g.conversationId; }) || {}).title || g.conversationId);
      if (g.audienceType === "role") audience = "Role: " + g.role;
      return agent + " × " + audience;
    }
    function openGrants(c) {
      Promise.all([api("/v1/vault/collections/" + c.id + "/grants"), api("/v1/vault/access-options")]).then(function (res) {
        access = res[1]; var grants = res[0].grants || [];
        var dlg = el("dialog", { style: "width:760px;max-width:95vw;padding:20px" });
        dlg.innerHTML = '<h3 style="margin-top:0">Phân quyền: ' + esc(c.name) + '</h3>' +
          '<div class="muted">Trong một dòng là AND; nhiều dòng là OR. Xóa hết grant sẽ làm Collection không agent nào đọc được.</div>' +
          '<div class="row" style="margin-top:10px"><select id="vgAgent" style="flex:1"></select><select id="vgType" style="flex:1"><option value="all">Tất cả người dùng</option><option value="principal">Người cụ thể</option><option value="conversation">Conversation cụ thể</option><option value="role">Role workspace</option></select><select id="vgTarget" style="flex:1"></select><button id="vgAdd">＋ Thêm</button></div>' +
          '<div id="vgRows" style="margin-top:12px"></div><div class="row" style="margin-top:14px"><button id="vgSave">Lưu quyền</button><button id="vgClose" class="ghost">Đóng</button><span id="vgMsg" class="muted"></span></div>';
        document.body.appendChild(dlg); dlg.showModal();
        $("#vgAgent", dlg).innerHTML = option("", "Tất cả agent") + access.agents.map(function (a) { return option(a.id, a.name); }).join("");
        function targets() {
          var t = $("#vgType", dlg).value;
          if (t === "all") $("#vgTarget", dlg).innerHTML = option("", "Không cần chọn");
          if (t === "principal") $("#vgTarget", dlg).innerHTML = access.principals.map(function (p) { return option(p.id, p.displayName); }).join("");
          if (t === "conversation") $("#vgTarget", dlg).innerHTML = access.conversations.map(function (x) { return option(x.id, x.title || x.externalChatId); }).join("");
          if (t === "role") $("#vgTarget", dlg).innerHTML = option("ws_admin", "ws_admin") + option("operator", "operator") + option("viewer", "viewer");
        }
        function rows() {
          $("#vgRows", dlg).innerHTML = grants.length ? grants.map(function (g, i) { return '<div class="row" style="justify-content:space-between;border-bottom:1px solid var(--border);padding:7px 0"><span>' + esc(grantLabel(g)) + '</span><button class="ghost sm vgDel" data-i="' + i + '">Bỏ</button></div>'; }).join("") : '<span class="muted">(không có grant — Collection đang bị khóa)</span>';
          Array.from(dlg.querySelectorAll(".vgDel")).forEach(function (b) { b.onclick = function () { grants.splice(parseInt(b.getAttribute("data-i"), 10), 1); rows(); }; });
        }
        $("#vgType", dlg).onchange = targets; targets(); rows();
        $("#vgAdd", dlg).onclick = function () {
          var type = $("#vgType", dlg).value, target = $("#vgTarget", dlg).value;
          if (type !== "all" && !target) { $("#vgMsg", dlg).textContent = "Chưa có đối tượng phù hợp để chọn"; return; }
          var g = { audienceType: type };
          if ($("#vgAgent", dlg).value) g.agentId = $("#vgAgent", dlg).value;
          if (type === "principal") g.principalId = target;
          if (type === "conversation") g.conversationId = target;
          if (type === "role") g.role = target;
          grants.push(g); rows();
        };
        $("#vgClose", dlg).onclick = function () { dlg.close(); dlg.remove(); };
        $("#vgSave", dlg).onclick = function () {
          $("#vgMsg", dlg).textContent = "Đang lưu...";
          api("/v1/vault/collections/" + c.id + "/grants", { method: "PUT", body: { grants: grants.map(function (g) { return { agentId: g.agentId || undefined, audienceType: g.audienceType, principalId: g.principalId || undefined, conversationId: g.conversationId || undefined, role: g.role || undefined }; }) } })
            .then(function () { toast("Đã cập nhật quyền Collection"); dlg.close(); dlg.remove(); })
            .catch(function (e) { $("#vgMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
        };
      }).catch(function (e) { toast(e.message, 1); });
    }
    function renderCollections() {
      $("#vcList").innerHTML = "";
      $("#vcList").appendChild(table(["Collection", "Mô tả", "Chế độ nạp", "Trạng thái", ""], collections, function (c) {
        var tr = el("tr");
        tr.innerHTML = '<td><b>' + esc(c.name) + '</b><br><code>' + esc(c.slug) + '</code>' + (c.isDefault ? ' <span class="pill ok">mặc định</span>' : '') + '</td><td class="muted">' + esc(c.description || "") + '</td>';
        // Chế độ nạp context: auto (tìm trúng → toàn văn) | always_full (nạp mọi lượt) | search_only (chỉ chunk)
        var tdMode = el("td");
        var modeSel = el("select", { "class": "sm", style: "padding:4px", title: "auto: tìm trúng thì nạp nguyên văn · luôn nạp toàn bộ: mọi tài liệu vào mọi lượt chat (bảng giá, chính sách) · chỉ tìm chunk: kho lớn chỉ trích đoạn" });
        modeSel.innerHTML = option("auto", "auto", c.retrievalMode !== "always_full" && c.retrievalMode !== "search_only") + option("always_full", "luôn nạp toàn bộ", c.retrievalMode === "always_full") + option("search_only", "chỉ tìm chunk", c.retrievalMode === "search_only");
        modeSel.onchange = function () { api("/v1/vault/collections/" + c.id, { method: "PATCH", body: { retrievalMode: modeSel.value } }).then(function () { toast("Đã đổi chế độ nạp"); loadAll(); }).catch(function (e) { toast(e.message, 1); loadAll(); }); };
        tdMode.appendChild(modeSel); tr.appendChild(tdMode);
        var tdStatus = el("td"); tdStatus.innerHTML = c.enabled ? '<span class="ok">bật</span>' : '<span class="err">tắt</span>'; tr.appendChild(tdStatus);
        var td = el("td"); var grant = el("button", { "class": "ghost sm" }, "Phân quyền"); grant.onclick = function () { openGrants(c); }; td.appendChild(grant);
        if (!c.isDefault) { var toggle = el("button", { "class": "ghost sm", style: "margin-left:5px" }, c.enabled ? "Tắt" : "Bật"); toggle.onclick = function () { api("/v1/vault/collections/" + c.id, { method: "PATCH", body: { enabled: !c.enabled } }).then(loadAll).catch(function (e) { toast(e.message, 1); }); }; td.appendChild(toggle); var del = el("button", { "class": "ghost sm", style: "margin-left:5px" }, "Xóa"); del.onclick = function () { if (confirm("Xóa Collection rỗng này?")) api("/v1/vault/collections/" + c.id, { method: "DELETE" }).then(loadAll).catch(function (e) { toast(e.message, 1); }); }; td.appendChild(del); }
        tr.appendChild(td); return tr;
      }));
    }
    function loadDocs() {
      api("/v1/vault").then(function (j) {
        docsC.innerHTML = "<h3>Tài liệu và trạng thái index</h3>";
        docsC.appendChild(table(["Collection", "Slug / Tiêu đề", "Index", "Cập nhật", ""], j.docs || [], function (r) {
          var tr = el("tr"); var statusClass = r.indexStatus === "ready" ? "ok" : (r.indexStatus === "error" ? "err" : "muted");
          tr.innerHTML = '<td>' + esc(collectionName(r.collectionId)) + '</td><td><code>' + esc(r.slug) + '</code><br>' + esc(r.title) + '</td><td><span class="' + statusClass + '">' + esc(r.indexStatus) + '</span><br><span class="muted">' + esc(r.chunkCount) + ' chunk' + (r.indexError ? ' · ' + esc(r.indexError) : '') + '</span></td><td class="muted">' + esc((r.updatedAt || "").slice(0, 16)) + '</td>';
          var td = el("td"); var edit = el("button", { "class": "ghost sm" }, "Sửa"); edit.onclick = function () { api("/v1/vault/" + encodeURIComponent(r.slug)).then(function (j2) { showPane(false); $("#vdCollection").value = j2.doc.collectionId; $("#vdSlug").value = j2.doc.slug; $("#vdTitle").value = j2.doc.title; $("#vdContent").value = j2.doc.content; docC.scrollIntoView({ behavior: "smooth" }); }); }; td.appendChild(edit); var del = el("button", { "class": "ghost sm", style: "margin-left:5px" }, "Xóa"); del.onclick = function () { if (confirm("Xóa tài liệu " + r.slug + "?")) api("/v1/vault/" + r.id, { method: "DELETE" }).then(loadDocs).catch(function (e) { toast(e.message, 1); }); }; td.appendChild(del); tr.appendChild(td); return tr;
        }));
      }).catch(function (e) { docsC.innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
    }
    function loadAll() {
      Promise.all([api("/v1/vault/settings"), api("/v1/vault/collections"), api("/v1/vault/access-options")]).then(function (res) {
        var s = res[0].settings; collections = res[1].collections || []; access = res[2];
        $("#vrChunk").value = s.chunkTokens; $("#vrOverlap").value = s.chunkOverlapTokens; $("#vrContext").value = s.contextTokens; $("#vrFull").value = s.fullDocTokens || 16000; $("#vrLimit").value = s.retrievalLimit; $("#vrAuto").checked = s.autoRetrieve;
        fillSelectors(); renderCollections(); loadDocs();
      }).catch(function (e) { toast(e.message, 1); });
    }
    $("#vrSave").onclick = function () {
      var body = { chunkTokens: parseInt($("#vrChunk").value, 10), chunkOverlapTokens: parseInt($("#vrOverlap").value, 10), contextTokens: parseInt($("#vrContext").value, 10), fullDocTokens: parseInt($("#vrFull").value, 10), retrievalLimit: parseInt($("#vrLimit").value, 10), autoRetrieve: $("#vrAuto").checked };
      api("/v1/vault/settings", { method: "PUT", body: body }).then(function () { $("#vrMsg").textContent = "Đã lưu — hãy bấm Lập chỉ mục lại toàn bộ."; toast("Đã lưu cấu hình RAG"); }).catch(function (e) { $("#vrMsg").innerHTML = '<span class="err">' + esc(e.message) + '</span>'; });
    };
    $("#vrReindex").onclick = function () { var b = $("#vrReindex"); b.disabled = true; b.textContent = "Đang re-index..."; api("/v1/vault/reindex", { method: "POST" }).then(function (j) { var failed = j.results.filter(function (x) { return !x.ok; }).length; toast("Re-index xong: " + j.results.length + " tài liệu, lỗi " + failed, failed > 0); loadDocs(); }).catch(function (e) { toast(e.message, 1); }).finally(function () { b.disabled = false; b.textContent = "Lập chỉ mục lại toàn bộ"; }); };
    $("#vcName").oninput = function () { if (!$("#vcSlug").dataset.dirty) $("#vcSlug").value = slugifyKey($("#vcName").value); }; $("#vcSlug").oninput = function () { $("#vcSlug").dataset.dirty = "1"; };
    $("#vcAdd").onclick = function () { var body = { name: $("#vcName").value.trim(), slug: $("#vcSlug").value.trim(), description: $("#vcDesc").value.trim() }; if (!body.name || !body.slug) return toast("Thiếu tên/slug Collection", 1); api("/v1/vault/collections", { method: "POST", body: body }).then(function () { $("#vcName").value = $("#vcSlug").value = $("#vcDesc").value = ""; toast("Đã tạo Collection"); loadAll(); }).catch(function (e) { toast(e.message, 1); }); };
    $("#vdClear").onclick = function () { $("#vdSlug").value = $("#vdTitle").value = $("#vdContent").value = ""; };
    $("#vdSave").onclick = function () { var body = { collectionId: $("#vdCollection").value, slug: $("#vdSlug").value.trim(), title: $("#vdTitle").value.trim(), content: $("#vdContent").value.trim() }; if (!body.slug || !body.title || !body.content) return toast("Thiếu slug, tiêu đề hoặc nội dung", 1); var b = $("#vdSave"); b.disabled = true; $("#vdMsg").textContent = "Đang chunk và tạo embedding..."; api("/v1/vault", { method: "POST", body: body }).then(function (j) { $("#vdMsg").textContent = "Đã index " + j.index.chunks + " chunk" + (j.index.embedded ? " bằng embedding" : " FTS-only"); toast("Đã lưu tài liệu"); loadDocs(); }).catch(function (e) { $("#vdMsg").innerHTML = '<span class="err">' + esc(e.message) + '</span>'; }).finally(function () { b.disabled = false; }); };
    function search() { var q = $("#vsQ").value.trim(); if (!q) return; var url = "/v1/vault-search?q=" + encodeURIComponent(q) + "&agentId=" + encodeURIComponent($("#vsAgent").value); if ($("#vsPrincipal").value) url += "&principalId=" + encodeURIComponent($("#vsPrincipal").value); if ($("#vsConversation").value) url += "&conversationId=" + encodeURIComponent($("#vsConversation").value); $("#vsOut").textContent = "Đang tìm keyword + vector..."; api(url).then(function (j) { $("#vsOut").innerHTML = j.hits.length ? j.hits.map(function (h) { return '<div style="margin-bottom:10px"><span class="pill">' + esc(h.collectionName) + '</span> <code>' + esc(h.slug) + '</code> — <b>' + esc(h.title) + '</b><br><span class="muted">' + esc(h.headingPath || "không tiêu đề") + ' · chunk ' + esc(h.ordinal) + ' · ' + esc((h.sources || []).join("+")) + '</span><br>' + esc(String(h.content || "").replace(/\\s+/g, " ").slice(0, 500)) + '</div>'; }).join("") : '<span class="muted">(không có chunk phù hợp trong phạm vi được cấp)</span>'; }).catch(function (e) { $("#vsOut").innerHTML = '<span class="err">' + esc(e.message) + '</span>'; }); }
    $("#vsGo").onclick = search; $("#vsQ").onkeydown = function (e) { if (e.key === "Enter") search(); };

    // ===== Tab Tải file lên / Soạn trực tiếp =====
    function showPane(up) {
      $("#vPaneUp").style.display = up ? "" : "none";
      $("#vPaneMd").style.display = up ? "none" : "";
      $("#vTabUp").className = up ? "sm" : "ghost sm";
      $("#vTabMd").className = up ? "ghost sm" : "sm";
    }
    $("#vTabUp").onclick = function () { showPane(true); };
    $("#vTabMd").onclick = function () { showPane(false); };

    function fileToB64(file) {
      return new Promise(function (resolvefn, rejectfn) {
        var reader = new FileReader();
        reader.onload = function () { resolvefn(String(reader.result).split(",")[1] || ""); };
        reader.onerror = function () { rejectfn(new Error("Không đọc được file " + file.name)); };
        reader.readAsDataURL(file);
      });
    }
    $("#vuGo").onclick = function () {
      var files = Array.from($("#vuFiles").files || []);
      if (!files.length) return toast("Chưa chọn file nào", 1);
      if (files.length > 20) return toast("Tối đa 20 file mỗi lần", 1);
      var tooBig = files.find(function (f) { return f.size > 100 * 1024 * 1024; });
      if (tooBig) return toast("File " + tooBig.name + " vượt 100MB", 1);
      if (files.reduce(function (n, f) { return n + f.size; }, 0) > 100 * 1024 * 1024) return toast("Tổng file mỗi lần vượt 100MB", 1);
      var b = $("#vuGo"); b.disabled = true;
      $("#vuOut").innerHTML = '<span class="muted">Đang đọc ' + files.length + " file...</span>";
      Promise.all(files.map(function (f) { return fileToB64(f).then(function (b64) { return { name: f.name, contentB64: b64 }; }); }))
        .then(function (payload) {
          $("#vuOut").innerHTML = '<span class="muted">Đang trích text, chunk và tạo embedding (' + files.length + ' file)... File lớn có thể mất 1-2 phút.</span>';
          return api("/v1/vault/upload", { method: "POST", body: { collectionId: $("#vuCollection").value, files: payload } });
        })
        .then(function (j) {
          var ok = 0;
          $("#vuOut").innerHTML = (j.results || []).map(function (r) {
            if (r.ok) ok++;
            if (!r.ok) return '<div><span class="err">✗ ' + esc(r.name) + "</span> — " + esc(r.error || "lỗi") + "</div>";
            var note = r.skipped ? "không đổi, giữ index cũ" : (r.chunks + " chunk, " + (r.embedded ? "có embedding" : "FTS-only"));
            return '<div><span class="ok">✓ ' + esc(r.name) + '</span> → <code>' + esc(r.slug) + "</code> — " + note + (r.warning ? ' <span class="err">(' + esc(r.warning) + ")</span>" : "") + "</div>";
          }).join("");
          toast("Xong: " + ok + "/" + (j.results || []).length + " file", ok < (j.results || []).length);
          $("#vuFiles").value = "";
          loadDocs();
        })
        .catch(function (e) { $("#vuOut").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; })
        .finally(function () { b.disabled = false; });
    };

    loadAll();
  };

  PAGES.memory = function () {
    var WORKSPACE = "__workspace__";
    var m = page("Memory", "Bộ nhớ dài hạn của từng agent và Workspace Semantic dùng chung cho nhiều agent");
    var c = card(m);
    c.innerHTML =
      '<div class="row"><select id="mAgent" title="Nguồn bộ nhớ"></select>' +
      '<select id="mUser"><option value="">(tất cả người dùng)</option></select>' +
      '<input id="mSearch" placeholder="tìm trong bộ nhớ..." style="flex:2">' +
      '<button id="mLoad" class="ghost">Xem</button>' +
      '<button id="mPrune" class="ghost">Dọn cũ</button></div>';
    var addC = card(m, "Thêm ghi nhớ");
    addC.innerHTML +=
      '<div id="memScopeHelp" class="muted" style="margin-bottom:8px"></div>' +
      '<label for="memText">Nội dung dạy AI</label>' +
      '<textarea id="memText" class="memory-textarea" rows="8" placeholder="Nhập thông tin, quy tắc hoặc kiến thức cần AI ghi nhớ..."></textarea>' +
      '<div class="muted" style="margin-top:5px">Có thể kéo góc dưới bên phải để mở rộng ô nhập. Nhấn Ctrl + Enter để thêm nhanh.</div>' +
      '<div class="memory-meta">' +
      '<div><label id="memTierLabel" for="memTier">Loại ghi nhớ</label><select id="memTier"><option value="semantic">semantic</option><option value="episodic">episodic</option></select></div>' +
      '<div><label for="memImp">Mức quan trọng</label><input id="memImp" type="number" step="0.1" min="0" max="1" value="0.8"></div>' +
      '<div><label id="memUserLabel" for="memUser">Phạm vi người dùng</label><input id="memUser" placeholder="user key (để trống = dùng chung)"></div>' +
      '<button id="memAdd">Thêm ghi nhớ</button></div>';
    var docsC = card(m, "File ghi nhớ (MEMORY.md, memory/*.md)");
    var listC = card(m, "Danh sách");

    function isWorkspace() { return $("#mAgent").value === WORKSPACE; }

    function syncMode() {
      var workspace = isWorkspace();
      addC.style.display = workspace && isScoped() ? "none" : "";
      $("#mUser").style.display = workspace ? "none" : "";
      $("#mPrune").style.display = workspace ? "none" : "";
      docsC.style.display = workspace ? "none" : "";
      $("#memTier").disabled = workspace;
      $("#memUser").disabled = workspace;
      if (workspace) {
        $("#memTier").value = "semantic";
        $("#memUser").value = "";
        $("#memTierLabel").textContent = "Loại (cố định)";
        $("#memUserLabel").textContent = "Phạm vi";
        $("#memUser").placeholder = "Tất cả agent đang bật Workspace Semantic";
        $("#memScopeHelp").innerHTML = '<span class="pill ok">Workspace Semantic</span> Dùng chung cho mọi agent đang bật. Chỉ mục được ghim mới luôn nạp; mục khác được tìm khi câu hỏi liên quan.';
        addC.querySelector("h3").textContent = "Thêm kiến thức chung cho workspace";
      } else {
        $("#memTierLabel").textContent = "Loại ghi nhớ";
        $("#memUserLabel").textContent = "Phạm vi người dùng";
        $("#memUser").placeholder = "user key (để trống = dùng chung)";
        $("#memScopeHelp").innerHTML = 'Ghi nhớ chỉ thuộc agent đang chọn. Để trống user key = dùng chung cho mọi người dùng của agent này.';
        addC.querySelector("h3").textContent = "Thêm ghi nhớ cho agent";
      }
    }

    function loadDocs() {
      var k = $("#mAgent").value; if (!k || isWorkspace()) return;
      var qs = $("#mUser").value ? "?userKey=" + encodeURIComponent($("#mUser").value) : "";
      api("/v1/agents/" + k + "/memory-docs" + qs).then(function (j) {
        docsC.innerHTML = "<h3>File ghi nhớ (MEMORY.md, memory/*.md)</h3>" +
          '<div class="muted" style="margin-bottom:6px">Agent tự ghi bằng write_file — tìm lại bằng memory_search, đọc bằng memory_get.</div>';
        if (!j.docs.length) { docsC.innerHTML += '<div class="muted">(chưa có file ghi nhớ nào)</div>'; return; }
        docsC.appendChild(table(["Path", "Phạm vi", "Kích thước", "Cập nhật", ""], j.docs, function (r) {
          var tr = el("tr");
          var scope = r.userKey ? '<span class="pill">' + esc(r.userKey) + "</span>" : '<span class="pill ok">chung</span>';
          tr.innerHTML =
            "<td><code>" + esc(r.path) + "</code></td><td>" + scope + "</td>" +
            "<td>" + Math.max(1, Math.round(r.bytes / 1024)) + " KB</td>" +
            "<td class='muted'>" + esc((r.updatedAt || "").slice(0, 16).replace("T", " ")) + "</td>";
          var td = el("td");
          var view = el("button", { "class": "ghost sm" }, "Xem");
          view.onclick = function () {
            api("/v1/memory-docs/" + r.id).then(function (d) {
              var w = window.open("", "_blank");
              w.document.write("<pre style='white-space:pre-wrap;font-family:ui-monospace,monospace;padding:16px'>" + esc(d.doc.content) + "</pre>");
              w.document.title = d.doc.path;
            }).catch(function (e) { toast(e.message, 1); });
          };
          var del = el("button", { "class": "ghost sm" }, "Xóa");
          del.onclick = function () {
            if (!confirm("Xóa file ghi nhớ " + r.path + "? (bản trên đĩa của agent không bị xóa)")) return;
            api("/v1/memory-docs/" + r.id, { method: "DELETE" }).then(loadDocs).catch(function (e) { toast(e.message, 1); });
          };
          td.appendChild(view); td.appendChild(document.createTextNode(" ")); td.appendChild(del);
          tr.appendChild(td); return tr;
        }));
      }).catch(function (e) { docsC.innerHTML += '<span class="err">' + esc(e.message) + "</span>"; });
    }

    function openMemoryEdit(r, workspace) {
      var dlg = el("dialog", { "class": "memory-edit-dialog" });
      var scope = workspace ? "Workspace — tất cả agent đang bật" : (r.userKey || "chung trong agent");
      dlg.innerHTML =
        '<h3 style="margin:0 0 4px">Sửa ' + (workspace ? "Workspace Semantic" : "ghi nhớ") + '</h3>' +
        '<div class="muted" style="margin-bottom:12px">Loại: <b>' + esc(workspace ? "semantic" : r.tier) + '</b> · Phạm vi: <b>' + esc(scope) + '</b></div>' +
        '<label for="memEditText">Nội dung dạy AI</label>' +
        '<textarea id="memEditText" class="memory-textarea" rows="12"></textarea>' +
        '<div class="muted" style="margin-top:5px">Có thể kéo góc dưới bên phải để mở rộng thêm.</div>' +
        '<label for="memEditImp">Mức quan trọng (0 đến 1)</label>' +
        '<input id="memEditImp" type="number" step="0.1" min="0" max="1" style="width:150px">' +
        '<div class="dialog-actions"><button id="memEditCancel" class="ghost">Hủy</button><button id="memEditSave">Lưu thay đổi</button></div>';
      document.body.appendChild(dlg);
      var editText = $("#memEditText", dlg);
      var editImp = $("#memEditImp", dlg);
      var saveBtn = $("#memEditSave", dlg);
      editText.value = r.content;
      editImp.value = Number(r.importance).toFixed(1);
      function closeEdit() { dlg.close(); dlg.remove(); }
      dlg.addEventListener("cancel", function () { dlg.remove(); });
      $("#memEditCancel", dlg).onclick = closeEdit;
      saveBtn.onclick = function () {
        var content = editText.value.trim();
        var importance = Number(editImp.value);
        if (!content) { toast("Nội dung ghi nhớ không được để trống", 1); editText.focus(); return; }
        if (!Number.isFinite(importance) || importance < 0 || importance > 1) { toast("Mức quan trọng phải từ 0 đến 1", 1); editImp.focus(); return; }
        saveBtn.disabled = true;
        var endpoint = workspace ? "/v1/workspace-memories/" + r.id : "/v1/memories/" + r.id;
        api(endpoint, { method: "PATCH", body: { content: content, importance: importance } })
          .then(function () { toast("Đã lưu thay đổi"); closeEdit(); load(); })
          .catch(function (e) { saveBtn.disabled = false; toast(e.message, 1); });
      };
      editText.addEventListener("keydown", function (e) { if (e.ctrlKey && e.key === "Enter") saveBtn.click(); });
      dlg.showModal();
      editText.focus();
      editText.setSelectionRange(editText.value.length, editText.value.length);
    }

    function renderList(rows, workspace) {
      listC.innerHTML = "<h3>Danh sách " + (workspace ? "Workspace Semantic" : "ghi nhớ của agent") + "</h3>";
      if (workspace) {
        listC.innerHTML += '<div class="muted" style="margin-bottom:8px">📌 Ghim = luôn nạp vào agent đang bật (tối đa 4 mục, ngân sách 4.000 ký tự). Không ghim = chỉ truy hồi khi câu hỏi liên quan.</div>';
      }
      listC.appendChild(table(["Nguồn", "Phạm vi", "Nội dung", "Mức", ""], rows, function (r) {
        var tr = el("tr");
        var source = workspace ? '<span class="pill ok">workspace semantic</span>' : '<span class="pill">' + esc(r.tier) + "</span>";
        var scope = workspace
          ? '<span class="pill ok">tất cả agent đang bật</span>'
          : (r.userKey ? '<span class="pill">' + esc(r.userKey) + "</span>" : '<span class="pill ok">chung trong agent</span>');
        tr.innerHTML =
          "<td>" + source + "</td><td>" + scope + "</td>" +
          '<td><span class="memtxt">' + esc(r.content) + "</span></td>" +
          '<td>' + (r.pinned ? "📌 " : "") + Number(r.importance).toFixed(1) + "</td>";
        var td = el("td");
        if (workspace && isScoped()) { td.innerHTML = '<span class="muted" style="font-size:.78rem">chỉ xem – dùng chung</span>'; tr.appendChild(td); return tr; }
        var endpoint = workspace ? "/v1/workspace-memories/" + r.id : "/v1/memories/" + r.id;
        var pin = el("button", { "class": "ghost sm" }, r.pinned ? "Bỏ ghim" : "Ghim");
        pin.onclick = function () { api(endpoint, { method: "PATCH", body: { pinned: !r.pinned } }).then(load).catch(function (e) { toast(e.message, 1); }); };
        var edit = el("button", { "class": "ghost sm" }, "Sửa");
        edit.onclick = function () { openMemoryEdit(r, workspace); };
        var del = el("button", { "class": "ghost sm" }, "Xóa");
        del.onclick = function () {
          if (!confirm("Xóa " + (workspace ? "kiến thức Workspace Semantic" : "ghi nhớ") + " này?")) return;
          api(endpoint, { method: "DELETE" }).then(function () { toast("Đã xóa"); load(); }).catch(function (e) { toast(e.message, 1); });
        };
        td.appendChild(pin); td.appendChild(document.createTextNode(" "));
        td.appendChild(edit); td.appendChild(document.createTextNode(" "));
        td.appendChild(del); tr.appendChild(td); return tr;
      }));
    }

    function load() {
      var k = $("#mAgent").value; if (!k) return;
      syncMode();
      var search = $("#mSearch").value.trim();
      if (isWorkspace()) {
        var wsQs = search ? "?search=" + encodeURIComponent(search) : "";
        api("/v1/workspace-memories" + wsQs)
          .then(function (j) { renderList(j.memories, true); })
          .catch(function (e) { listC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
        return;
      }
      loadDocs();
      var qs = [];
      if ($("#mUser").value) qs.push("userKey=" + encodeURIComponent($("#mUser").value));
      if (search) qs.push("search=" + encodeURIComponent(search));
      api("/v1/agents/" + k + "/memories" + (qs.length ? "?" + qs.join("&") : "")).then(function (j) {
        var cur = $("#mUser").value;
        $("#mUser").innerHTML = '<option value="">(tất cả người dùng)</option>' +
          (j.userKeys || []).map(function (u) { return '<option value="' + esc(u) + '"' + (u === cur ? " selected" : "") + ">" + esc(u) + "</option>"; }).join("");
        renderList(j.memories, false);
      }).catch(function (e) { listC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }

    api("/v1/agents").then(function (j) {
      $("#mAgent").innerHTML = '<option value="' + WORKSPACE + '">🌐 Workspace Semantic — tất cả agent</option>' +
        j.agents.map(function (a) { return '<option value="' + esc(a.key) + '">🤖 ' + esc(a.name) + "</option>"; }).join("");
      if (j.agents.length) $("#mAgent").value = j.agents[0].key;
      syncMode(); load();
    });
    $("#mLoad").onclick = load;
    $("#mAgent").onchange = function () { $("#mUser").innerHTML = '<option value="">(tất cả người dùng)</option>'; syncMode(); load(); };
    $("#mUser").onchange = load;
    $("#mSearch").addEventListener("keydown", function (e) { if (e.key === "Enter") load(); });
    $("#mPrune").onclick = function () {
      if (isWorkspace()) return;
      if (!confirm("Xóa ghi nhớ episodic cũ hơn 30 ngày, mức quan trọng thấp, chưa ghim?")) return;
      api("/v1/agents/" + $("#mAgent").value + "/memories/prune", { method: "POST", body: { olderThanDays: 30 } })
        .then(function (r) { toast("Đã dọn " + r.removed + " ghi nhớ"); load(); }).catch(function (e) { toast(e.message, 1); });
    };
    $("#memAdd").onclick = function () {
      var content = $("#memText").value.trim();
      var importance = Number($("#memImp").value);
      if (!content) { toast("Hãy nhập nội dung cần AI ghi nhớ", 1); $("#memText").focus(); return; }
      if (!Number.isFinite(importance) || importance < 0 || importance > 1) { toast("Mức quan trọng phải từ 0 đến 1", 1); $("#memImp").focus(); return; }
      var endpoint;
      var body;
      if (isWorkspace()) {
        endpoint = "/v1/workspace-memories";
        body = { content: content, importance: importance, pinned: false };
      } else {
        endpoint = "/v1/agents/" + $("#mAgent").value + "/memories";
        body = { content: content, importance: importance, tier: $("#memTier").value };
        if ($("#memUser").value.trim()) body.userKey = $("#memUser").value.trim();
      }
      api(endpoint, { method: "POST", body: body })
        .then(function () { $("#memText").value = ""; toast(isWorkspace() ? "Đã thêm Workspace Semantic" : "Đã thêm ghi nhớ"); load(); })
        .catch(function (e) { toast(e.message, 1); });
    };
    $("#memText").addEventListener("keydown", function (e) { if (e.ctrlKey && e.key === "Enter") $("#memAdd").click(); });
  };

  PAGES.teams = function () {
    var m = page("Teams", "Nhóm agent + bảng công việc");
    var c = card(m, "Tạo team"); c.innerHTML += '<div class="row"><input id="tmName" placeholder="Tên team"><button id="tmCreate">Tạo</button></div>';
    $("#tmCreate").onclick = function () { api("/v1/teams", { method: "POST", body: { name: $("#tmName").value.trim() } }).then(function () { toast("Đã tạo"); load(); }).catch(function (e) { toast(e.message, 1); }); };
    var listC = card(m, "Danh sách team");
    function load() {
      api("/v1/teams").then(function (j) {
        listC.innerHTML = "<h3>Danh sách team</h3>";
        listC.appendChild(table(["ID", "Tên", "Thành viên", "Task"], j.teams, function (r) {
          var tr = el("tr");
          tr.innerHTML = "<td><code>" + esc(r.id.slice(0, 8)) + "</code></td><td>" + esc(r.name) + "</td>";
          var tdM = el("td"); var addM = el("input", { placeholder: "agent key", style: "width:100px" }); var bM = el("button", { "class": "ghost sm" }, "+"); bM.onclick = function () { api("/v1/teams/" + r.id + "/members", { method: "POST", body: { agentKey: addM.value.trim() } }).then(function () { toast("Đã thêm member"); }).catch(function (e) { toast(e.message, 1); }); }; tdM.appendChild(addM); tdM.appendChild(bM); tr.appendChild(tdM);
          var tdT = el("td"); var addT = el("input", { placeholder: "tiêu đề task", style: "width:120px" }); var bT = el("button", { "class": "ghost sm" }, "+"); bT.onclick = function () { api("/v1/teams/" + r.id + "/tasks", { method: "POST", body: { title: addT.value.trim() } }).then(function () { toast("Đã thêm task"); }).catch(function (e) { toast(e.message, 1); }); }; tdT.appendChild(addT); tdT.appendChild(bT); tr.appendChild(tdT);
          return tr;
        }));
      });
    }
    load();
  };

  PAGES.kg = function () {
    var m = page("Knowledge Graph", "Đồ thị tri thức (entity + quan hệ)");
    var ex = card(m, "Trích xuất từ văn bản (LLM)");
    ex.innerHTML += '<div class="row"><input id="kgAgent" placeholder="agent key" value="tro-ly" style="width:120px"></div><textarea id="kgText" rows="3" style="width:100%;margin-top:6px" placeholder="Dán văn bản để trích entity/quan hệ..."></textarea><div class="row" style="margin-top:6px"><button id="kgExtract">Trích xuất</button><span id="kgMsg" class="muted"></span></div>';
    $("#kgExtract").onclick = function () { $("#kgMsg").textContent = "đang xử lý..."; api("/v1/kg/extract", { method: "POST", body: { agentKey: $("#kgAgent").value.trim(), text: $("#kgText").value } }).then(function (r) { $("#kgMsg").innerHTML = '<span class="ok">+' + r.entities + " entity, +" + r.relations + " quan hệ</span>"; load(); }).catch(function (e) { $("#kgMsg").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; }); };
    var tr = card(m, "Duyệt đồ thị"); tr.innerHTML += '<div class="row"><input id="kgName" placeholder="tên entity"><button id="kgGo" class="ghost">Duyệt</button></div><div id="kgResult" style="margin-top:8px"></div>';
    $("#kgGo").onclick = function () { api("/v1/kg/traverse/" + encodeURIComponent($("#kgName").value.trim())).then(function (j) { $("#kgResult").innerHTML = j.nodes.length ? j.nodes.map(function (n) { return "→ (" + esc(n.relation) + ", sâu " + n.depth + ") <b>" + esc(n.name) + "</b>"; }).join("<br>") : '<span class="muted">(không có quan hệ)</span>'; }); };
    var listC = card(m, "Thực thể");
    function load() { api("/v1/kg/entities").then(function (j) { listC.innerHTML = "<h3>Thực thể</h3>"; listC.appendChild(table(["Tên", "Loại", "Mô tả"], j.entities, function (r) { var t = el("tr"); t.innerHTML = "<td>" + esc(r.name) + "</td><td><span class='pill'>" + esc(r.type) + "</span></td><td class='muted'>" + esc(r.summary) + "</td>"; return t; })); }); }
    load();
  };

  PAGES.webhooks = function () {
    var m = page("Webhooks", "Trigger agent từ hệ thống ngoài (HMAC)");
    var c = card(m, "Tạo webhook cho agent"); c.innerHTML += '<div class="row"><input id="whAgent" placeholder="agent key" value="tro-ly"><button id="whCreate">Tạo</button></div><div id="whMsg" style="margin-top:8px"></div>';
    $("#whCreate").onclick = function () { api("/v1/agents/" + $("#whAgent").value.trim() + "/webhooks", { method: "POST" }).then(function (r) { $("#whMsg").innerHTML = 'URL: <code>' + esc(r.url) + '</code><br>Secret (lưu ngay): <code>' + esc(r.secret) + '</code><br><span class="muted">' + esc(r.note) + '</span>'; }).catch(function (e) { $("#whMsg").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; }); };
  };

  PAGES.apikeys = function () {
    var m = page("Khóa API (tích hợp)", "Khóa psk_… dành cho PHẦN MỀM gọi API PenAI (script, ứng dụng khác tích hợp). Người dùng đăng nhập Dashboard bằng tài khoản ở mục Người dùng.");
    var c = card(m, "Tạo key mới");
    c.innerHTML += '<div class="row"><input id="kName" placeholder="Tên key"><select id="kRole"><option value="operator">Vận hành (operator)</option><option value="viewer">Chỉ xem (viewer)</option><option value="ws_admin">Quản trị (ws_admin)</option><option value="history">Chỉ đọc lịch sử chat</option></select><button id="kAg" class="ghost">Agent: tất cả</button><button id="kCreate">Tạo</button></div><div class="muted" style="font-size:.8rem;margin-top:6px">«Chỉ đọc lịch sử chat»: khóa cho AI / phần mềm phân tích — đọc được lịch sử chat, agent và skill, không gửi tin và không sửa gì. Chọn agent thì khóa chỉ thấy các agent đó cùng kênh gắn với chúng.</div><div id="kMsg" style="margin-top:8px"></div>';
    var kIds = [];
    $("#kAg").onclick = function () {
      pickAgents({ title: "Khóa dùng cho agent nào", note: "Không tick agent nào = tất cả agent.", selected: kIds, okLabel: "Chọn", onOk: function (ids, close) { kIds = ids; $("#kAg").textContent = "Agent: " + (ids.length ? ids.map(agentLabel).join(", ") : "tất cả"); close(); } });
    };
    $("#kCreate").onclick = function () { var hist = $("#kRole").value === "history", body = { name: $("#kName").value.trim(), role: hist ? "operator" : $("#kRole").value, scope: hist ? "history" : "full" }; if (kIds.length) body.agentIds = kIds; api("/v1/api-keys", { method: "POST", body: body }).then(function (r) { $("#kMsg").innerHTML = 'Key (lưu ngay): <code>' + esc(r.apiKey) + "</code>"; load(); }).catch(function (e) { $("#kMsg").innerHTML = '<span class="err">' + esc(e.message) + "</span>"; }); };
    var listC = card(m, "Danh sách");
    function load() { api("/v1/api-keys").then(function (j) { listC.innerHTML = "<h3>Danh sách</h3>"; listC.appendChild(table(["Tên", "Prefix", "Role", "Trạng thái", ""], j.keys, function (r) { var tr = el("tr"); tr.innerHTML = "<td>" + esc(r.name) + "</td><td><code>" + esc(r.keyPrefix) + "…</code></td><td>" + (r.scope === "history" ? "Chỉ đọc lịch sử chat" : esc(r.role)) + (r.agentIds ? "<br>" + agentPills(r.agentIds) : "") + "</td><td>" + (r.revokedAt ? '<span class="err">thu hồi</span>' : '<span class="ok">hoạt động</span>') + "</td>"; var td = el("td"); if (!r.revokedAt) { var b = el("button", { "class": "ghost sm" }, "Thu hồi"); b.onclick = function () { if (confirm("Thu hồi key?")) api("/v1/api-keys/" + r.id, { method: "DELETE" }).then(load); }; td.appendChild(b); } tr.appendChild(td); return tr; })); }).catch(function (e) { listC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; }); }
    load();
  };

  // ---- Trình duyệt của agent (1.7.0): trạng thái Chromium, phiên đang mở, hồ sơ
  // cookie đăng nhập sẵn. Giá trị cookie KHÔNG bao giờ về tới trình duyệt quản trị.
  PAGES.browser = function () {
    var m = page("Trình duyệt", "Agent dùng trình duyệt thật (chạy ngầm trên máy chủ) để xem và thao tác trang web. Hồ sơ = bộ cookie đăng nhập sẵn, lưu mã hóa; gán cho agent ở Agents → Cấu hình.");
    var stC = card(m, "Trạng thái");
    var top = card(m);
    top.innerHTML = '<div class="row" style="justify-content:space-between;align-items:center"><span class="muted">Mỗi hồ sơ giống một trình duyệt đã đăng nhập sẵn (Shopee, Lazada, trang quản trị…). Agent chỉ dùng cookie, không đọc được giá trị.</span><button id="bpNew">＋ Tạo hồ sơ</button></div>';
    var listC = card(m, "Hồ sơ trình duyệt");
    $("#bpNew").onclick = function () { editProfile(null); };

    function fmtExp(sec) {
      if (sec == null || sec === -1) return "phiên";
      var d = new Date(sec * 1000);
      return isNaN(d.getTime()) ? "" : d.toLocaleDateString("vi-VN");
    }
    function closeDlg(dlg) { dlg.close(); dlg.remove(); }
    function niceUrl(u) { try { return decodeURI(u); } catch (e) { return u; } }

    function load() {
      api("/v1/browser").then(function (j) {
        var s = j.status || {};
        var setup = s.setup || {};
        var inst;
        if (s.installed) inst = '<span class="ok">✅ Đã cài Chromium</span>';
        else if (setup.state === "installing") inst = '<span>⏳ Đang tự cài Chromium (vài phút)…</span>';
        else inst = '<span class="err">❌ Chưa cài Chromium</span> <span class="muted">— trên máy chủ chạy <code>sudo penai install-browser</code></span>' +
          (setup.state === "failed" ? '<div class="err" style="margin-top:4px">Lần cài gần nhất lỗi: ' + esc(setup.message || "") + "</div>" : "");
        stC.innerHTML = "<h3>Trạng thái</h3>" +
          '<div class="row" style="gap:18px">' + inst +
          '<span>Phiên đang mở: <b>' + (s.sessions || []).length + "</b> / tối đa " + esc(s.maxSessions) + "</span>" +
          '<span class="muted">Phiên rảnh ' + esc(s.idleMin) + " phút tự đóng và lưu lại cookie</span></div>";
        if ((s.sessions || []).length) {
          stC.appendChild(table(["Agent", "Người dùng", "Trang đang mở", "Rảnh"], s.sessions, function (x) {
            var tr = el("tr");
            tr.innerHTML = "<td>" + esc(x.agent) + "</td><td><code>" + esc(x.user) + "</code></td><td class='muted' style='max-width:420px;word-break:break-all'>" + esc(niceUrl(x.url)) + "</td><td>" + esc(x.idleSec) + " giây</td>";
            return tr;
          }));
          var cb = el("button", { "class": "ghost sm", style: "margin-top:8px" }, "Đóng tất cả phiên");
          cb.onclick = function () { api("/v1/browser/sessions/close", { method: "POST", body: {} }).then(function (r) { toast("Đã đóng " + r.closed + " phiên"); load(); }).catch(function (e) { toast(e.message, 1); }); };
          stC.appendChild(cb);
        }
        listC.innerHTML = "<h3>Hồ sơ trình duyệt</h3>";
        if (!j.profiles.length) {
          listC.innerHTML += '<div class="muted">Chưa có hồ sơ nào. Agent vẫn dùng được trình duyệt (không đăng nhập sẵn). Bấm "＋ Tạo hồ sơ" để thêm cookie cho các trang cần đăng nhập.</div>';
          return;
        }
        listC.appendChild(table(["Hồ sơ", "Cookie theo tên miền", "Agent dùng", ""], j.profiles, function (p) {
          var tr = el("tr");
          var doms = p.domains.length ? p.domains.map(function (d) {
            var warn = d.expired ? ' <span class="err">' + d.expired + " hết hạn</span>" : "";
            var soon = d.soonest ? " · hết hạn sớm nhất " + fmtExp(d.soonest) : "";
            return '<div><span class="pill">' + esc(d.domain) + "</span> " + d.count + " cookie" + warn + '<span class="muted">' + esc(soon) + "</span></div>";
          }).join("") : '<span class="muted">(chưa có cookie)</span>';
          var ags = p.agents.length ? p.agents.map(function (a) { return '<span class="pill">' + esc(a.name) + "</span>"; }).join(" ") : '<span class="muted">chưa gán</span>';
          tr.innerHTML = "<td><b>" + esc(p.name) + "</b>" + (p.description ? '<div class="muted">' + esc(p.description) + "</div>" : "") +
            '<div class="muted">' + (p.autoSave ? "Tự lưu cookie mới" : "Không tự lưu cookie") + (p.cookiesUpdatedAt ? " · cập nhật " + esc(new Date(p.cookiesUpdatedAt).toLocaleString("vi-VN")) : "") + "</div></td>" +
            "<td>" + doms + "</td><td>" + ags + "</td>";
          var td = el("td", { style: "white-space:nowrap" });
          var b1 = el("button", { "class": "sm" }, "🍪 Cookie"); b1.onclick = function () { cookieDialog(p); };
          var b2 = el("button", { "class": "ghost sm" }, "Thử truy cập"); b2.onclick = function () { testDialog(p); };
          var b3 = el("button", { "class": "ghost sm" }, "Sửa"); b3.onclick = function () { editProfile(p); };
          var b4 = el("button", { "class": "ghost sm" }, "Xóa");
          b4.onclick = function () {
            if (!confirm('Xóa hồ sơ "' + p.name + '" và toàn bộ cookie của nó?' + (p.agents.length ? " Agent đang dùng sẽ về trình duyệt trống." : ""))) return;
            api("/v1/browser/profiles/" + p.id, { method: "DELETE" }).then(function () { toast("Đã xóa hồ sơ"); load(); }).catch(function (e) { toast(e.message, 1); });
          };
          [b1, b2, b3, b4].forEach(function (b) { td.appendChild(b); td.appendChild(document.createTextNode(" ")); });
          tr.appendChild(td);
          return tr;
        }));
      }).catch(function (e) { stC.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }

    function editProfile(p) {
      var dlg = el("dialog", { style: "width:560px;max-width:95vw;padding:18px" });
      dlg.innerHTML = '<h3 style="margin:0 0 10px">' + (p ? "Sửa hồ sơ" : "Tạo hồ sơ trình duyệt") + "</h3>" +
        '<label>Tên hồ sơ</label><input id="bpName" style="width:100%" placeholder="vd Shopee người bán – shop A">' +
        '<label>Ghi chú</label><input id="bpDesc" style="width:100%" placeholder="Tài khoản nào, dùng cho việc gì">' +
        '<label>User-Agent <span class="muted">(bỏ trống = Chrome mặc định; muốn giống hệt máy lấy cookie thì dán User-Agent của máy đó)</span></label><input id="bpUa" style="width:100%" placeholder="Mozilla/5.0 (Windows NT 10.0; Win64; x64) …">' +
        '<div class="row"><div style="flex:1"><label>Ngôn ngữ</label><input id="bpLoc" style="width:100%" placeholder="vi-VN"></div><div style="flex:1"><label>Múi giờ</label><input id="bpTz" style="width:100%" placeholder="Asia/Ho_Chi_Minh"></div></div>' +
        '<label style="display:flex;align-items:center;gap:7px;margin-top:10px"><input id="bpAuto" type="checkbox" style="flex:0"> Tự lưu cookie mới khi đóng phiên <span class="muted">— trang web hay tự làm mới cookie, bật để giữ đăng nhập lâu hơn</span></label>' +
        '<div class="dialog-actions"><span id="bpMsg" class="muted" style="margin-right:auto"></span><button class="ghost" id="bpCancel">Hủy</button><button id="bpSave">Lưu</button></div>';
      document.body.appendChild(dlg); dlg.showModal();
      $("#bpName", dlg).value = p ? p.name : "";
      $("#bpDesc", dlg).value = p ? p.description : "";
      $("#bpUa", dlg).value = p ? p.userAgent : "";
      $("#bpLoc", dlg).value = p ? p.locale : "vi-VN";
      $("#bpTz", dlg).value = p ? p.timezone : "Asia/Ho_Chi_Minh";
      $("#bpAuto", dlg).checked = p ? p.autoSave : true;
      $("#bpCancel", dlg).onclick = function () { closeDlg(dlg); };
      $("#bpSave", dlg).onclick = function () {
        var body = {
          name: $("#bpName", dlg).value.trim(),
          description: $("#bpDesc", dlg).value.trim(),
          userAgent: $("#bpUa", dlg).value.trim(),
          locale: $("#bpLoc", dlg).value.trim() || "vi-VN",
          timezone: $("#bpTz", dlg).value.trim() || "Asia/Ho_Chi_Minh",
          autoSave: $("#bpAuto", dlg).checked
        };
        var req = p ? api("/v1/browser/profiles/" + p.id, { method: "PATCH", body: body }) : api("/v1/browser/profiles", { method: "POST", body: body });
        req.then(function (r) {
          closeDlg(dlg); load();
          toast(p ? "Đã lưu hồ sơ" : "Đã tạo hồ sơ — thêm cookie ngay");
          if (!p && r.profile) cookieDialog({ id: r.profile.id, name: r.profile.name });
        }).catch(function (e) { $("#bpMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
    }

    function cookieDialog(p) {
      var dlg = el("dialog", { style: "width:860px;max-width:96vw;padding:18px" });
      dlg.innerHTML = '<h3 style="margin:0 0 6px">🍪 Cookie — ' + esc(p.name) + "</h3>" +
        '<details style="margin-bottom:8px"><summary class="muted" style="cursor:pointer">Cách lấy cookie (bấm để xem)</summary><ol class="muted" style="margin:6px 0 0;padding-left:18px;line-height:1.6">' +
        "<li>Trên Chrome máy tính, cài tiện ích <b>Cookie-Editor</b> (hoặc EditThisCookie).</li>" +
        "<li>Mở trang cần dùng (vd shopee.vn) và <b>đăng nhập</b> như bình thường — nên dùng một cửa sổ riêng cho việc này.</li>" +
        "<li>Bấm biểu tượng Cookie-Editor → <b>Export</b> → <b>JSON</b> (đã chép vào bộ nhớ tạm) → dán vào ô dưới đây, hoặc chọn file .json/.txt.</li>" +
        "<li>Dùng xong trên máy mình thì <b>đừng bấm Đăng xuất</b> ở cửa sổ đó — đăng xuất làm cookie trên máy chủ mất hiệu lực. Khi agent báo bị đăng xuất/bị chặn: lấy cookie mới và nhập lại.</li>" +
        "</ol><div class='muted' style='margin-top:6px'>Cũng nhận file cookies.txt (định dạng Netscape) hoặc chuỗi <code>ten=gia-tri; ten2=gia-tri2</code> chép từ DevTools (khi đó nhập thêm Tên miền).</div></details>" +
        '<textarea id="ckIn" rows="6" style="width:100%;font-family:monospace;font-size:.8rem" placeholder="Dán JSON cookie ở đây…"></textarea>' +
        '<div class="row" style="margin-top:6px"><input type="file" id="ckFile" accept=".json,.txt" style="flex:0 1 240px">' +
        '<input id="ckDom" placeholder="Tên miền (chỉ cần với chuỗi ten=gia-tri), vd shopee.vn" style="flex:1">' +
        '<select id="ckMode" style="flex:0 0 auto"><option value="merge">Gộp với cookie hiện có</option><option value="replace">Thay toàn bộ</option></select>' +
        '<button id="ckImport">Nhập cookie</button></div><div id="ckMsg" class="muted" style="margin-top:6px"></div>' +
        '<h3 style="margin:16px 0 6px">Cookie đang lưu <span class="muted">(chỉ hiện tên, tên miền, hạn — không hiện giá trị)</span></h3>' +
        '<div id="ckList" style="max-height:320px;overflow:auto"><span class="muted">Đang tải…</span></div>' +
        '<div class="row" style="margin-top:8px"><button class="ghost sm" id="ckDelSel">Xóa mục đã chọn</button><select id="ckDomSel" style="flex:0 1 220px"></select><button class="ghost sm" id="ckDelDom">Xóa cả tên miền</button><button class="ghost sm" id="ckDelAll">Xóa hết</button>' +
        '<span style="flex:1"></span><button class="ghost" id="ckClose">Đóng</button></div>';
      document.body.appendChild(dlg); dlg.showModal();
      var rows = [];
      function list() {
        api("/v1/browser/profiles/" + p.id + "/cookies").then(function (j) {
          rows = j.cookies;
          var box = $("#ckList", dlg); box.innerHTML = "";
          var now = Date.now() / 1000;
          box.appendChild(table(["", "Tên", "Tên miền", "Đường dẫn", "Hết hạn", "Cờ", "Độ dài"], rows, function (c, i) {
            var tr = el("tr");
            var exp = c.expires !== -1 && c.expires <= now ? '<span class="err">đã hết hạn</span>' : esc(fmtExp(c.expires));
            tr.innerHTML = '<td><input type="checkbox" class="ckSel"></td><td><code>' + esc(c.name) + "</code></td><td>" + esc(c.domain) + "</td><td>" + esc(c.path) + "</td><td>" + exp + "</td><td class='muted'>" + (c.httpOnly ? "httpOnly " : "") + (c.secure ? "secure" : "") + "</td><td class='muted'>" + esc(c.valueLength) + "</td>";
            return tr;
          }));
          var doms = {};
          rows.forEach(function (c) { doms[c.domain.replace(/^[.]/, "")] = 1; });
          $("#ckDomSel", dlg).innerHTML = Object.keys(doms).map(function (d) { return '<option value="' + esc(d) + '">' + esc(d) + "</option>"; }).join("") || "<option value=''>(trống)</option>";
        }).catch(function (e) { $("#ckList", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      }
      function del(body, what) {
        if (!confirm("Xóa " + what + "? Các phiên trình duyệt đang mở bằng hồ sơ này sẽ được mở lại.")) return;
        api("/v1/browser/profiles/" + p.id + "/cookies/delete", { method: "POST", body: body })
          .then(function (r) { toast("Đã xóa " + r.removed + " cookie"); list(); load(); })
          .catch(function (e) { toast(e.message, 1); });
      }
      $("#ckFile", dlg).onchange = function (ev) {
        var f = ev.target.files && ev.target.files[0]; if (!f) return;
        var rd = new FileReader();
        rd.onload = function () { $("#ckIn", dlg).value = String(rd.result || ""); };
        rd.readAsText(f);
      };
      $("#ckImport", dlg).onclick = function () {
        var content = $("#ckIn", dlg).value;
        if (!content.trim()) { $("#ckMsg", dlg).innerHTML = '<span class="err">Chưa dán nội dung cookie</span>'; return; }
        var mode = $("#ckMode", dlg).value;
        if (mode === "replace" && !confirm("Thay TOÀN BỘ cookie hiện có của hồ sơ bằng nội dung vừa dán?")) return;
        var body = { content: content, mode: mode };
        var d = $("#ckDom", dlg).value.trim(); if (d) body.domain = d;
        $("#ckMsg", dlg).textContent = "Đang nhập…";
        api("/v1/browser/profiles/" + p.id + "/cookies", { method: "POST", body: body }).then(function (r) {
          $("#ckIn", dlg).value = "";
          $("#ckMsg", dlg).innerHTML = '<span class="ok">Đã nhập ' + r.imported + " cookie (" + esc(r.domains.join(", ")) + ") — hồ sơ có " + r.total + " cookie.</span>" +
            (r.expiredSkipped ? ' <span class="err">' + r.expiredSkipped + " cookie đã hết hạn bị bỏ qua.</span>" : "") +
            (r.closedSessions ? ' <span class="muted">Đã đóng ' + r.closedSessions + " phiên dùng cookie cũ.</span>" : "");
          list(); load();
        }).catch(function (e) { $("#ckMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      $("#ckDelSel", dlg).onclick = function () {
        var items = [];
        dlg.querySelectorAll(".ckSel").forEach(function (cb, i) { if (cb.checked && rows[i]) items.push({ name: rows[i].name, domain: rows[i].domain, path: rows[i].path }); });
        if (!items.length) { toast("Chưa chọn cookie nào", 1); return; }
        del({ items: items }, items.length + " cookie đã chọn");
      };
      $("#ckDelDom", dlg).onclick = function () { var d = $("#ckDomSel", dlg).value; if (d) del({ domain: d }, "mọi cookie của " + d); };
      $("#ckDelAll", dlg).onclick = function () { del({ all: true }, "TẤT CẢ cookie của hồ sơ"); };
      $("#ckClose", dlg).onclick = function () { closeDlg(dlg); };
      list();
    }

    function testDialog(p) {
      var dlg = el("dialog", { style: "width:900px;max-width:96vw;padding:18px" });
      var first = p.domains && p.domains.length ? "https://" + p.domains[0].domain + "/" : "https://";
      dlg.innerHTML = '<h3 style="margin:0 0 10px">Thử truy cập — ' + esc(p.name) + "</h3>" +
        '<div class="row"><input id="tsUrl" style="flex:1"><button id="tsGo">Mở trang</button><button class="ghost" id="tsClose">Đóng</button></div>' +
        '<div class="muted" style="margin-top:6px">Mở trang bằng cookie của hồ sơ trên máy chủ rồi chụp màn hình — xem đã đăng nhập chưa, có bị chặn/bắt xác minh không. Phiên thử đóng ngay, không lưu cookie.</div>' +
        '<div id="tsOut" style="margin-top:10px"></div>';
      document.body.appendChild(dlg); dlg.showModal();
      $("#tsUrl", dlg).value = first;
      $("#tsClose", dlg).onclick = function () { closeDlg(dlg); };
      $("#tsGo", dlg).onclick = function () {
        var out = $("#tsOut", dlg);
        out.innerHTML = '<span class="muted">Đang mở trang (5–30 giây)…</span>';
        $("#tsGo", dlg).disabled = true;
        api("/v1/browser/profiles/" + p.id + "/test", { method: "POST", body: { url: $("#tsUrl", dlg).value.trim() } }).then(function (r) {
          out.innerHTML = "<div><b>" + esc(r.title || "(không tiêu đề)") + '</b></div><div class="muted" style="word-break:break-all">' + esc(r.url) + "</div>" +
            (r.notes || []).map(function (n) { return '<div class="err" style="margin-top:4px">' + esc(n) + "</div>"; }).join("") +
            (r.image ? '<img src="' + r.image + '" style="width:100%;margin-top:8px;border:1px solid var(--border);border-radius:8px">' : "");
        }).catch(function (e) { out.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; })
          .then(function () { $("#tsGo", dlg).disabled = false; });
      };
    }

    load();
  };

  var ROLE_LABELS = { ws_admin: "Quản trị", operator: "Vận hành", viewer: "Chỉ xem", member: "Thành viên (chỉ chat)" };
  var ROLE_HELP = {
    ws_admin: "Toàn quyền: cấu hình, tạo người dùng, khóa API.",
    operator: "Vận hành: chat, kênh, lịch hẹn, quy trình, dữ liệu, thư viện. Có thể giới hạn chỉ quản lý những agent được tick bên dưới. Không tạo người dùng.",
    viewer: "Chỉ xem dữ liệu, không chat.",
    member: "Chỉ thấy trang Chat và chỉ chat với các agent được gán bên dưới."
  };
  PAGES.users = function () {
    var m = page("Người dùng", "Tài khoản đăng nhập Dashboard và quyền truy cập agent (chỉ Quản trị)");
    var top = el("div", { "class": "row", style: "margin-bottom:12px" });
    var addB = el("button", null, "＋ Thêm người dùng"); top.appendChild(addB);
    m.appendChild(top);
    var c = card(m);
    var DATA = { users: [], agents: [], zaloChannels: [] };
    function zaloName(id) { var z = DATA.zaloChannels || []; for (var i = 0; i < z.length; i++) if (z[i].id === id) return z[i].name; return id.slice(0, 6); }
    function agentName(id) { for (var i = 0; i < DATA.agents.length; i++) if (DATA.agents[i].id === id) return DATA.agents[i].name; return id.slice(0, 6); }
    function load() {
      api("/v1/users").then(function (j) {
        DATA = j;
        c.innerHTML = "";
        c.appendChild(table(["Tên", "Email", "Vai trò", "Agent", "Đăng nhập gần nhất", "Trạng thái", ""], j.users, function (u) {
          var tr = el("tr");
          var agentsTxt = u.role === "member" ? (u.agentIds.length ? u.agentIds.map(function (id) { return '<span class="pill">' + esc(agentName(id)) + "</span>"; }).join(" ") : '<span class="err">chưa gán</span>') : '<span class="muted">tất cả</span>';
          if (u.role === "operator" && u.agentScope === "selected") agentsTxt = u.agentIds.length ? u.agentIds.map(function (id) { return '<span class="pill">🤖 ' + esc(agentName(id)) + "</span>"; }).join(" ") : '<span class="err">chưa gán</span>';
          if (u.role === "operator") agentsTxt += '<div class="muted" style="font-size:.76rem">' + (u.canEditAgents ? "được sửa cấu hình agent" : "không sửa cấu hình agent") + "</div>";
          if (u.role === "member" && (u.zaloChannelIds || []).length) agentsTxt += '<div style="margin-top:3px">' + u.zaloChannelIds.map(function (id) { return '<span class="pill"' + ((u.inboxAssignedChannelIds || []).indexOf(id) >= 0 ? ' title="Chỉ thấy hội thoại được giao"' : "") + '>📥 ' + esc(zaloName(id)) + ((u.inboxAssignedChannelIds || []).indexOf(id) >= 0 ? " · được giao" : "") + "</span>"; }).join(" ") + "</div>";
          var me = state.me && state.me.user && state.me.user.id === u.id;
          tr.innerHTML = "<td>" + esc(u.name) + (me ? ' <span class="pill">bạn</span>' : "") + "</td><td>" + esc(u.email) + "</td><td><span class='role-pill'>" + esc(ROLE_LABELS[u.role] || u.role) + "</span></td><td>" + agentsTxt + "</td><td class='muted'>" + esc(u.lastLoginAt ? String(u.lastLoginAt).slice(0, 16).replace("T", " ") : "chưa") + "</td><td>" + (u.isActive ? '<span class="ok">hoạt động</span>' : '<span class="err">đã khóa</span>') + (u.mustChangePassword ? ' <span class="pill">phải đổi MK</span>' : "") + "</td>";
          var td = el("td", { style: "white-space:nowrap" });
          var ed = el("button", { "class": "ghost sm" }, "Sửa"); ed.onclick = function () { openForm(u); }; td.appendChild(ed);
          var pw = el("button", { "class": "ghost sm", style: "margin-left:4px" }, "Đặt lại MK"); pw.onclick = function () { openReset(u); }; td.appendChild(pw);
          if (!me) {
            var lk = el("button", { "class": "ghost sm", style: "margin-left:4px" }, u.isActive ? "Khóa" : "Mở khóa");
            lk.onclick = function () { api("/v1/users/" + u.id, { method: "PATCH", body: { isActive: !u.isActive } }).then(function (r) { toast(u.isActive ? "Đã khóa tài khoản" : "Đã mở khóa"); load(); ownedNotice(u, r); }).catch(function (e) { toast(e.message, true); }); };
            td.appendChild(lk);
            var rm = el("button", { "class": "ghost sm", style: "margin-left:4px" }, "Gỡ"); rm.onclick = function () { if (confirm("Gỡ " + u.email + " khỏi workspace?")) api("/v1/users/" + u.id, { method: "DELETE" }).then(function (r) { toast("Đã gỡ"); load(); ownedNotice(u, r); }).catch(function (e) { toast(e.message, true); }); }; td.appendChild(rm);
          }
          tr.appendChild(td); return tr;
        }));
      }).catch(function (e) { c.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    // Quy trình chạy bằng quyền của người sở hữu: khóa / gỡ / đổi quyền người đó → nhắc chuyển chủ
    function ownedNotice(u, r) {
      var l = (r && r.ownedWorkflows) || [];
      if (!l.length) return;
      var to = DATA.users.filter(function (x) { return x.id !== u.id && x.isActive && (x.role === "ws_admin" || x.role === "operator"); });
      var d = modal("wf-dlg"); d.style.width = "560px"; d.style.maxWidth = "96vw"; d.style.padding = "18px";
      d.innerHTML = "<h3 style='margin:0 0 6px'>" + esc(u.name || u.email) + " đang sở hữu " + l.length + " quy trình</h3>" +
        "<div class='muted' style='font-size:.84rem;line-height:1.5'>Quy trình chạy bằng quyền của người sở hữu. Nếu người này bị khóa, bị gỡ hoặc mất quyền với agent liên quan thì các quy trình dưới đây có thể dừng chạy.</div>" +
        "<ul style='margin:8px 0;padding-left:20px;max-height:220px;overflow:auto'>" + l.map(function (w) { return "<li><a href='#/workflows/" + esc(w.id) + "'>" + esc(w.name) + "</a>" + (w.enabled ? "" : " <span class='muted'>(đang tắt)</span>") + "</li>"; }).join("") + "</ul>" +
        "<label>Chuyển tất cả cho</label><select id='owT' style='width:100%'>" + to.map(function (x) { return "<option value='" + esc(x.id) + "'>" + esc(x.name + " — " + (ROLE_LABELS[x.role] || x.role)) + "</option>"; }).join("") + "</select>" +
        "<div id='owE' style='margin-top:6px'></div><div class='dialog-actions'><button class='ghost' id='owX'>Để nguyên</button><button id='owOk'>Chuyển</button></div>";
      if (state.me && state.me.user) $("#owT", d).value = state.me.user.id;
      eachEl(d, "ul a", function (a) { a.addEventListener("click", function () { d.closeNow(); }); });
      $("#owX", d).onclick = d.closeNow;
      $("#owOk", d).onclick = function () {
        var t = $("#owT", d).value; if (!t) return;
        $("#owOk", d).disabled = true;
        Promise.all(l.map(function (w) { return api("/v1/workflows/" + w.id, { method: "PATCH", body: { ownerUserId: t } }); }))
          .then(function () { d.closeNow(); toast("Đã chuyển " + l.length + " quy trình"); })
          .catch(function (e) { $("#owOk", d).disabled = false; $("#owE", d).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      d.showModal();
    }
    function agentChecks(selected) {
      var box = el("div", { "class": "agent-checks", id: "uAgents" });
      if (!DATA.agents.length) { box.innerHTML = '<span class="muted">Chưa có agent nào trong workspace.</span>'; return box; }
      DATA.agents.forEach(function (a) {
        var lb = el("label"); var cb = el("input", { type: "checkbox", value: a.id }); if (selected.indexOf(a.id) >= 0) cb.checked = true;
        lb.appendChild(cb); lb.appendChild(document.createTextNode(a.name)); box.appendChild(lb);
      });
      return box;
    }
    function openForm(u) {
      var isEdit = !!u;
      var dlg = el("dialog", { style: "width:560px;padding:20px" });
      dlg.innerHTML = "<h3 style='margin:0 0 6px'>" + (isEdit ? "Sửa người dùng" : "Thêm người dùng") + "</h3>" +
        '<label>Họ tên</label><input id="uName" style="width:100%" placeholder="Nguyễn Văn A">' +
        '<label>Email (dùng để đăng nhập)</label><input id="uEmail" type="email" style="width:100%" placeholder="a@congty.vn" autocomplete="off"' + (isEdit ? " disabled" : "") + ">" +
        (isEdit ? "" : '<label>Mật khẩu ban đầu (≥ 8 ký tự)</label>' + pwField("uPass") + '<label style="display:flex;align-items:center;gap:6px;margin-top:8px"><input id="uMust" type="checkbox" style="width:auto" checked> Bắt đổi mật khẩu ở lần đăng nhập đầu</label>') +
        '<label>Vai trò</label><select id="uRole" style="width:100%">' + Object.keys(ROLE_LABELS).map(function (r) { return '<option value="' + r + '">' + esc(ROLE_LABELS[r]) + "</option>"; }).join("") + "</select>" +
        '<div id="uRoleHelp" class="muted" style="margin-top:4px"></div>' +
        '<div id="uScopeWrap"><label>Phạm vi agent</label><select id="uScopeSel" style="width:100%"><option value="all">Tất cả agent</option><option value="selected">Chỉ agent được chọn</option></select>' +
        '<label style="display:flex;align-items:center;gap:6px;margin-top:8px"><input id="uEditAg" type="checkbox" style="width:auto;flex:0"> Được sửa cấu hình agent (prompt, model, skill, lịch hẹn)</label>' +
        '<div id="uScopeHelp" class="muted" style="font-size:.78rem;line-height:1.5;margin-top:4px"></div></div>' +
        '<div id="uAgentWrap"><label id="uAgentLb">Agent được phép chat</label></div>' +
        '<div id="uZaloWrap"><label>Kênh được trực trong Inbox (Zalo / WhatsApp / Facebook / Instagram — kênh Zalo, WhatsApp cũng dùng được qua MCP)</label><div class="muted" style="font-size:.78rem;margin-bottom:4px">Mỗi kênh chọn phạm vi: <b>Tất cả hội thoại</b> (như trước nay) hoặc <b>Chỉ hội thoại được giao</b> — nhân viên chỉ thấy và trả lời khách / nhóm được phân công ở Inbox (nút 👥 Phân công), và không dùng kênh đó qua MCP.</div></div>' +
        '<div class="dialog-actions"><button class="ghost" id="uCancel">Hủy</button><button id="uSave">' + (isEdit ? "Lưu" : "Tạo tài khoản") + "</button></div>" +
        '<div id="uMsg" style="margin-top:8px"></div>';
      document.body.appendChild(dlg);
      bindPwToggles(dlg);
      $("#uAgentWrap", dlg).appendChild(agentChecks(isEdit ? u.agentIds : []));
      var zbox = el("div", { "class": "agent-checks", id: "uZalo", style: "grid-template-columns:1fr" });
      if (!(DATA.zaloChannels || []).length) zbox.innerHTML = '<span class="muted">Chưa có kênh Zalo cá nhân / WhatsApp cá nhân nào.</span>';
      (DATA.zaloChannels || []).forEach(function (z) {
        var lb = el("label"); var cb = el("input", { type: "checkbox", value: z.id }); if (isEdit && (u.zaloChannelIds || []).indexOf(z.id) >= 0) cb.checked = true;
        lb.appendChild(cb); lb.appendChild(document.createTextNode(z.name + (z.kind === "whatsapp_personal" ? " (WhatsApp)" : z.kind === "facebook" ? " (Facebook)" : z.kind === "instagram" ? " (Instagram)" : z.kind === "zalo" ? " (Zalo OA)" : "")));
        var sc = el("select", { "class": "uScope", "data-ch": z.id, style: "width:auto;padding:2px 4px;margin-left:8px;font-size:.8rem" });
        sc.innerHTML = '<option value="all">Tất cả hội thoại</option><option value="assigned">Chỉ hội thoại được giao</option>';
        sc.value = isEdit && (u.inboxAssignedChannelIds || []).indexOf(z.id) >= 0 ? "assigned" : "all";
        lb.appendChild(sc); zbox.appendChild(lb);
      });
      $("#uZaloWrap", dlg).appendChild(zbox);
      if (isEdit) { $("#uName", dlg).value = u.name; $("#uEmail", dlg).value = u.email; $("#uRole", dlg).value = u.role; $("#uScopeSel", dlg).value = u.agentScope === "selected" ? "selected" : "all"; $("#uEditAg", dlg).checked = !!u.canEditAgents; }
      else { $("#uRole", dlg).value = "member"; }
      function syncRole() {
        var r = $("#uRole", dlg).value, picked = $("#uScopeSel", dlg).value === "selected";
        $("#uRoleHelp", dlg).textContent = ROLE_HELP[r] || "";
        $("#uScopeWrap", dlg).style.display = r === "operator" ? "block" : "none";
        $("#uAgentWrap", dlg).style.display = r === "member" || (r === "operator" && picked) ? "block" : "none";
        $("#uAgentLb", dlg).textContent = r === "member" ? "Agent được phép chat" : "Agent được quản lý";
        $("#uScopeHelp", dlg).textContent = picked
          ? "Chỉ thấy và quản lý các agent được tick: cấu hình, skill, thư viện file, lịch, trí nhớ, quy trình, bảng dữ liệu, contact và Inbox của kênh gắn agent đó. Thứ dùng chung với agent khác chỉ xem. Không thấy Providers, MCP, Vault, Hooks, Traces, Audit."
          : "Làm việc với mọi agent trong workspace.";
        $("#uZaloWrap", dlg).style.display = r === "member" ? "block" : "none";
      }
      $("#uRole", dlg).onchange = syncRole; syncRole();
      $("#uScopeSel", dlg).onchange = function () { if (this.value === "selected") $("#uEditAg", dlg).checked = true; syncRole(); };
      $("#uCancel", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      $("#uSave", dlg).onclick = function () {
        var body = { name: $("#uName", dlg).value.trim(), role: $("#uRole", dlg).value };
        body.agentIds = Array.prototype.map.call(dlg.querySelectorAll("#uAgents input:checked"), function (x) { return x.value; });
        body.zaloChannelIds = Array.prototype.map.call(dlg.querySelectorAll("#uZalo input:checked"), function (x) { return x.value; });
        if (body.role === "operator") {
          body.agentScope = $("#uScopeSel", dlg).value; body.canEditAgents = $("#uEditAg", dlg).checked;
          if (body.agentScope === "selected" && !body.agentIds.length) { $("#uMsg", dlg).innerHTML = '<span class="err">Tick ít nhất một agent, hoặc chọn «Tất cả agent»</span>'; return; }
        }
        body.inboxScopes = {};
        Array.prototype.forEach.call(dlg.querySelectorAll("#uZalo select.uScope"), function (x) { body.inboxScopes[x.getAttribute("data-ch")] = x.value; });
        var req;
        if (isEdit) req = api("/v1/users/" + u.id, { method: "PATCH", body: body });
        else {
          body.email = $("#uEmail", dlg).value.trim(); body.password = $("#uPass", dlg).value; body.mustChangePassword = $("#uMust", dlg).checked;
          if (!body.email) { $("#uMsg", dlg).innerHTML = '<span class="err">Nhập email</span>'; return; }
          if (body.password.length < 8) { $("#uMsg", dlg).innerHTML = '<span class="err">Mật khẩu tối thiểu 8 ký tự</span>'; return; }
          req = api("/v1/users", { method: "POST", body: body });
        }
        $("#uSave", dlg).disabled = true;
        req.then(function (r) { dlg.close(); dlg.remove(); toast(isEdit ? "Đã lưu" : "Đã tạo tài khoản"); load(); if (isEdit) ownedNotice(u, r); })
          .catch(function (e) { $("#uSave", dlg).disabled = false; $("#uMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      dlg.showModal();
    }
    function openReset(u) {
      var dlg = el("dialog", { style: "width:440px;padding:20px" });
      dlg.innerHTML = "<h3 style='margin:0 0 6px'>Đặt lại mật khẩu — " + esc(u.email) + "</h3>" +
        '<label>Mật khẩu mới (≥ 8 ký tự)</label>' + pwField("rPass") +
        '<label style="display:flex;align-items:center;gap:6px;margin-top:8px"><input id="rMust" type="checkbox" style="width:auto" checked> Bắt đổi mật khẩu ở lần đăng nhập kế</label>' +
        '<div class="muted" style="margin-top:6px">Mọi phiên đăng nhập hiện tại của người này sẽ bị thu hồi.</div>' +
        '<div class="dialog-actions"><button class="ghost" id="rCancel">Hủy</button><button id="rSave">Đặt lại</button></div><div id="rMsg" style="margin-top:8px"></div>';
      document.body.appendChild(dlg);
      bindPwToggles(dlg);
      $("#rCancel", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      $("#rSave", dlg).onclick = function () {
        var pw = $("#rPass", dlg).value; if (pw.length < 8) { $("#rMsg", dlg).innerHTML = '<span class="err">Mật khẩu tối thiểu 8 ký tự</span>'; return; }
        api("/v1/users/" + u.id + "/password", { method: "POST", body: { password: pw, mustChange: $("#rMust", dlg).checked } })
          .then(function () { dlg.close(); dlg.remove(); toast("Đã đặt lại mật khẩu"); load(); })
          .catch(function (e) { $("#rMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      dlg.showModal();
    }
    addB.onclick = function () { openForm(null); };
    load();
  };

  PAGES.sessions = function () {
    var m = page("Sessions", "Các phiên hội thoại");
    var c = card(m);
    function load() { api("/v1/sessions").then(function (j) { c.innerHTML = ""; c.appendChild(table(["ID", "Tiêu đề", "Cập nhật", ""], j.sessions, function (r) { var tr = el("tr"); tr.innerHTML = "<td><code>" + esc(r.id.slice(0, 8)) + "</code></td><td>" + esc(r.title || "(không tên)") + "</td><td class='muted'>" + esc((r.updatedAt || "").slice(0, 16)) + "</td>"; var td = el("td"); var del = el("button", { "class": "ghost sm" }, "Xóa"); del.onclick = function () { if (confirm("Xóa session + lịch sử?")) api("/v1/sessions/" + r.id, { method: "DELETE" }).then(load); }; td.appendChild(del); tr.appendChild(td); return tr; })); }); }
    load();
  };

  PAGES.audit = function () {
    var m = page("Audit log", "Nhật ký hành động quản trị");
    var c = card(m);
    api("/v1/audit").then(function (j) { c.appendChild(table(["Thời gian", "Actor", "Hành động", "Chi tiết"], j.entries, function (r) { var tr = el("tr"); tr.innerHTML = "<td class='muted'>" + esc((r.createdAt || "").slice(0, 19).replace("T", " ")) + "</td><td><code>" + esc(String(r.actor).slice(0, 8)) + "</code></td><td>" + esc(r.action) + "</td><td class='muted'>" + esc(JSON.stringify(r.detail)) + "</td>"; return tr; })); }).catch(function (e) { c.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
  };

  // ===== Contacts: hồ sơ, nhãn và chỉ dẫn cho AI theo từng người (0029) =====
  var CH_LABELS = { telegram: "Telegram", facebook: "Facebook Fanpage", instagram: "Instagram", zalo_personal: "Zalo cá nhân", whatsapp_personal: "WhatsApp cá nhân", zalo: "Zalo OA", zalo_oa: "Zalo OA", msteams: "Microsoft Teams", discord: "Discord", slack: "Slack", whatsapp: "WhatsApp", feishu: "Feishu/Lark", web: "Web" };
  var PAIR_LABELS = { da_duyet: ["Đã duyệt", "ok"], cho_duyet: ["Chờ duyệt", ""], chua_duyet: ["Chưa duyệt", "err"], khong_can: ["Không cần duyệt", ""], khong_ro: ["—", ""] };
  function chLabel(k) { return CH_LABELS[k] || k; }
  function fmtTime(s) { if (!s) return ""; var d = new Date(s); return isNaN(d.getTime()) ? "" : d.toLocaleString("vi-VN"); }
  function tagPill(t) { return '<span class="pill tagpill"><i style="background:' + esc(t.color || "#94a3b8") + '"></i>' + esc(t.name) + "</span>"; }
  function contactName(c) { return c.profileName || c.displayName || c.externalId; }
  function eachEl(root, sel, fn) { Array.prototype.forEach.call(root.querySelectorAll(sel), fn); }
  function charCounter(input, out, max) {
    var upd = function () { out.textContent = input.value.length + " / " + max + " ký tự"; };
    input.addEventListener("input", upd); upd();
  }

  PAGES.contacts = function () {
    var m = page("Contacts", "Người nhắn tới các kênh chat — bấm vào một người để xem hồ sơ, nhãn và đặt chỉ dẫn riêng cho AI");
    var c = card(m);
    c.innerHTML =
      '<div class="row">' +
      '<input id="ctQ" placeholder="🔍 Tìm theo tên, UID/ID hoặc SĐT">' +
      '<select id="ctCh"><option value="">Mọi kênh</option></select>' +
      '<select id="ctTag"><option value="">Mọi nhãn</option></select>' +
      (isAdmin() ? '<button id="ctTags" class="ghost">🏷️ Quản lý nhãn</button>' : "") +
      (canOperate() ? '<button id="ctExport" class="ghost" title="Tải file Excel toàn bộ thông tin contact của kênh đang chọn (kênh Zalo cá nhân kèm danh bạ Zalo đầy đủ)">⬇ Xuất Excel</button>' : "") +
      "</div>" +
      '<div id="ctList" style="margin-top:12px"><span class="muted">Đang tải…</span></div>';
    var all = [];
    function render() {
      var box = $("#ctList"); if (!box) return;
      var q = $("#ctQ").value.trim().toLowerCase(), ch = $("#ctCh").value, tg = $("#ctTag").value;
      var rows = all.filter(function (r) {
        if (ch && r.channelId !== ch) return false;
        if (tg && !r.tags.some(function (t) { return t.id === tg; })) return false;
        if (!q) return true;
        return [r.profileName, r.displayName, r.externalId, r.zaloPhone].some(function (v) { return !!v && String(v).toLowerCase().indexOf(q) >= 0; });
      });
      box.innerHTML = "";
      box.appendChild(table(["Tên", "Kênh", "Loại", "UID / ID", "Duyệt", "Nhắn gần nhất"], rows, function (r) {
        var tr = el("tr", { "class": "ct-row", title: "Bấm để mở hồ sơ" });
        var p = PAIR_LABELS[r.pairing] || [r.pairing, ""];
        tr.innerHTML =
          "<td><b>" + esc(contactName(r)) + "</b>" +
          (r.hasInstructions ? ' <span title="Có chỉ dẫn riêng cho AI">📝</span>' : "") +
          (r.profileName && r.displayName && r.profileName !== r.displayName ? "<div class='muted'>" + esc(r.displayName) + "</div>" : "") +
          (r.tags.length ? "<div style='margin-top:3px'>" + r.tags.map(tagPill).join(" ") + "</div>" : "") + "</td>" +
          "<td>" + esc(r.channelName || chLabel(r.channelKind)) + "<div class='muted'>" + esc(chLabel(r.channelKind)) + "</div></td>" +
          "<td>" + (r.peerKind === "group" ? "👥 Nhóm" : r.peerKind === "direct" ? "👤 Cá nhân" : '<span class="muted">—</span>') + "</td>" +
          "<td><code>" + esc(r.externalId) + '</code> <button type="button" class="ghost sm ct-copy" title="Sao chép UID/ID để gửi tin lại">📋</button>' +
          (r.zaloPhone ? "<div class='muted'>" + esc(r.zaloPhone) + "</div>" : "") + "</td>" +
          "<td>" + (r.peerKind === "group" ? '<span class="muted">—</span>' : "<span class='pill " + p[1] + "'>" + esc(p[0]) + "</span>") + "</td>" +
          "<td class='muted'>" + esc(fmtTime(r.lastSeen)) + "</td>";
        tr.onclick = function () { openContact(r.id, load); };
        var cp = tr.querySelector(".ct-copy");
        if (cp) cp.onclick = function (e) {
          e.stopPropagation();
          try { navigator.clipboard.writeText(r.externalId).then(function () { toast("Đã sao chép " + r.externalId); }); } catch (x) { toast(r.externalId); }
        };
        return tr;
      }));
      box.appendChild(el("div", { "class": "muted", style: "margin-top:8px" }, rows.length + " / " + all.length + " người"));
    }
    function load() {
      Promise.all([api("/v1/contacts"), api("/v1/contact-tags"), api("/v1/channels").then(function (j) { return j.channels || []; }).catch(function () { return []; })]).then(function (res) {
        if (!$("#ctList")) return;
        all = res[0].contacts || [];
        var tags = res[1].tags || [];
        var chans = {};
        (res[2] || []).forEach(function (c) { chans[c.id] = { name: c.name, kind: c.kind }; });
        all.forEach(function (r) { if (r.channelId && !chans[r.channelId]) chans[r.channelId] = { name: r.channelName || r.channelId, kind: r.channelKind }; });
        var chSel = $("#ctCh"), curC = chSel.value;
        chSel.innerHTML = '<option value="">Mọi kênh</option>' + Object.keys(chans).map(function (id) {
          var c = chans[id];
          return '<option value="' + esc(id) + '"' + (id === curC ? " selected" : "") + ">" + esc(c.name + " (" + chLabel(c.kind) + ")") + "</option>";
        }).join("");
        var tgSel = $("#ctTag"), curT = tgSel.value;
        tgSel.innerHTML = '<option value="">Mọi nhãn</option>' + tags.map(function (t) {
          return '<option value="' + esc(t.id) + '"' + (t.id === curT ? " selected" : "") + ">" + esc(t.name) + " (" + t.memberCount + ")</option>";
        }).join("");
        render();
      }).catch(function (e) { var b = $("#ctList"); if (b) b.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    $("#ctQ").addEventListener("input", render);
    $("#ctCh").onchange = render;
    $("#ctTag").onchange = render;
    if ($("#ctTags")) $("#ctTags").onclick = function () { openTagManager(load); };
    if ($("#ctExport")) $("#ctExport").onclick = function () {
      var ch = $("#ctCh").value;
      toast("Đang tạo file Excel…");
      window.location.href = "/v1/contacts/export.xlsx" + (ch ? "?channelId=" + encodeURIComponent(ch) : "");
    };
    load();
  };

  // Hộp thoại tự gỡ khỏi trang ngay khi đóng (✕ hoặc Esc) — không dựa vào sự kiện
  // "close" (có trình duyệt nhúng không phát sự kiện này, hộp cũ nằm lại trong trang).
  function modal(cls, onClose) {
    eachEl(document, "dialog." + cls, function (x) { if (x.open) x.close(); x.remove(); });
    var dlg = el("dialog", { "class": cls });
    var closed = false;
    dlg.closeNow = function () {
      if (closed) return;
      closed = true;
      if (dlg.open) dlg.close();
      dlg.remove();
      if (onClose) onClose();
    };
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); dlg.closeNow(); });
    document.body.appendChild(dlg);
    return dlg;
  }

  function openContact(id, onChange) {
    var dlg = modal("ct-dialog");
    dlg.innerHTML = '<span class="muted">Đang tải hồ sơ…</span>';
    dlg.showModal();
    Promise.all([api("/v1/contacts/" + id), api("/v1/contact-tags"), api("/v1/agents")]).then(function (res) {
      renderContact(dlg, res[0], res[1].tags || [], res[2].agents || [], onChange);
    }).catch(function (e) {
      dlg.innerHTML = '<p class="err">' + esc(e.message) + '</p><div class="dialog-actions"><button class="ghost" data-x="1">Đóng</button></div>';
      $("[data-x]", dlg).onclick = dlg.closeNow;
    });
  }

  function renderContact(dlg, d, allTags, agents, onChange) {
    var c = d.contact;
    var p = PAIR_LABELS[c.pairing] || [c.pairing, ""];
    var TABS = [["ho-so", "Hồ sơ & chỉ dẫn"], ["ghi-nho", "AI ghi nhớ"], ["hoi-thoai", "Hội thoại & file"], ["quyen", "Quyền & tài liệu"], ["ngu-canh", "Xem ngữ cảnh AI"]];
    dlg.innerHTML =
      '<div class="ct-head"><div><h3 style="margin:0" id="ctTitle">' + esc(contactName(c)) + "</h3>" +
      '<div class="muted" style="margin-top:3px">' + esc(chLabel(c.channelKind)) + (d.channel ? " · " + esc(d.channel.name) : "") +
      " · <code>" + esc(c.externalId) + "</code> · <span class='pill " + p[1] + "'>" + esc(p[0]) + "</span>" +
      (d.channel && d.channel.agentName ? " · agent " + esc(d.channel.agentName) : "") +
      " · nhắn lần đầu " + esc(fmtTime(c.firstSeen)) + "</div></div>" +
      '<button class="ghost sm" data-x="1" title="Đóng">✕</button></div>' +
      '<div class="ct-tabs">' + TABS.map(function (t, i) {
        return '<button type="button" data-tab="' + t[0] + '"' + (i === 0 ? ' class="on"' : "") + ">" + esc(t[1]) + "</button>";
      }).join("") + "</div>" +
      TABS.map(function (t, i) { return '<div data-pane="' + t[0] + '"' + (i === 0 ? "" : ' style="display:none"') + "></div>"; }).join("");
    $("[data-x]", dlg).onclick = dlg.closeNow;
    eachEl(dlg, "[data-tab]", function (b) {
      b.onclick = function () {
        var k = b.getAttribute("data-tab");
        eachEl(dlg, "[data-tab]", function (x) { x.className = x === b ? "on" : ""; });
        eachEl(dlg, "[data-pane]", function (pn) { pn.style.display = pn.getAttribute("data-pane") === k ? "" : "none"; });
      };
    });
    var pane = function (k) { return dlg.querySelector('[data-pane="' + k + '"]'); };
    renderProfilePane(pane("ho-so"), d, allTags, onChange);
    renderMemoryPane(pane("ghi-nho"), d);
    renderChatsPane(pane("hoi-thoai"), d);
    renderAccessPane(pane("quyen"), d);
    renderPreviewPane(pane("ngu-canh"), d, agents);
  }

  function renderProfilePane(box, d, allTags, onChange) {
    var c = d.contact, pf = d.profile || {}, L = d.limits || {};
    var mine = {};
    (d.tags || []).forEach(function (t) { mine[t.id] = 1; });
    var input = function (id, label, val, max, ph) {
      return '<div><label for="' + id + '">' + esc(label) + '</label><input id="' + id + '" style="width:100%" maxlength="' + (max || 200) +
        '" value="' + esc(val || "") + '" placeholder="' + esc(ph || "") + '"></div>';
    };
    box.innerHTML =
      '<div class="ct-help">Hồ sơ và chỉ dẫn được đưa vào ngữ cảnh mỗi khi người này nhắn (mọi agent trong workspace). Trong nhóm chat chỉ đưa tên và cách xưng hô, trừ khi bật "Dùng cả trong nhóm chat".</div>' +
      '<div class="ct-grid">' +
      input("pfName", "Tên hiển thị (quản trị viên đặt)", pf.displayName, L.displayName, c.displayName || "") +
      input("pfRole", "Vai trò / chức danh / công ty", pf.roleTitle, L.roleTitle, "vd Giám đốc Công ty ABC") +
      input("pfAddr", "AI gọi người này là", pf.addressAs, L.addressAs, "vd anh Đức, chị Lan") +
      input("pfSelf", "AI tự xưng là", pf.selfAddress, L.selfAddress, "vd em") +
      input("pfLang", "Ngôn ngữ trả lời", pf.language, L.language, "để trống = theo người dùng") +
      input("pfPhone", "Điện thoại", pf.phone, L.phone, "") +
      input("pfEmail", "Email", pf.email, L.email, "") +
      "</div>" +
      '<label class="ct-check"><input type="checkbox" id="pfShare"' + (pf.shareContactInfo ? " checked" : "") + "> Cho AI biết điện thoại và email</label>" +
      '<label>Trường tùy chỉnh (AI thấy được)</label><div id="pfFields"></div>' +
      '<button type="button" class="ghost sm" id="pfAddField">＋ Thêm trường</button>' +
      '<label style="margin-top:14px">Nhãn</label><div id="pfTags"></div>' +
      '<label for="pfAi" style="margin-top:12px">Chỉ dẫn cho AI khi trả lời người này</label>' +
      '<textarea id="pfAi" class="memory-textarea" style="min-height:130px" maxlength="' + (L.personInstructions || 2000) +
      '" placeholder="vd Khách VIP — trả lời ngắn gọn, báo giá theo bảng đại lý cấp 1, không bàn công nợ (chuyển kế toán)."></textarea>' +
      '<div class="ct-count" id="pfAiCount"></div>' +
      '<label class="ct-check"><input type="checkbox" id="pfGroups"' + (pf.useInGroups ? " checked" : "") + "> Dùng cả trong nhóm chat (hồ sơ đầy đủ + chỉ dẫn riêng)</label>" +
      '<div class="dialog-actions"><span class="muted" id="pfInfo" style="margin-right:auto"></span><button id="pfSave">Lưu hồ sơ</button></div>';
    var fbox = $("#pfFields", box);
    function addField(k, v) {
      var row = el("div", { "class": "cf-row" });
      row.innerHTML = '<input class="cfk" placeholder="Tên trường, vd Mã khách" maxlength="' + (L.customFieldKey || 60) + '" value="' + esc(k || "") + '">' +
        '<input class="cfv" placeholder="Giá trị" maxlength="' + (L.customFieldValue || 300) + '" value="' + esc(v || "") + '">';
      var x = el("button", { type: "button", "class": "ghost sm", title: "Xóa trường" }, "✕");
      x.onclick = function () { row.remove(); };
      row.appendChild(x);
      fbox.appendChild(row);
    }
    Object.keys(pf.customFields || {}).forEach(function (k) { addField(k, pf.customFields[k]); });
    $("#pfAddField", box).onclick = function () {
      if (fbox.children.length >= (L.customFieldCount || 20)) { $("#pfInfo", box).textContent = "Tối đa " + (L.customFieldCount || 20) + " trường"; return; }
      addField("", "");
    };
    var tbox = $("#pfTags", box);
    if (!allTags.length) tbox.innerHTML = '<span class="muted">Chưa có nhãn nào' + (isAdmin() ? " — tạo bằng nút 🏷️ Quản lý nhãn ở trang Contacts" : "") + ".</span>";
    allTags.forEach(function (t) {
      var lb = el("label", { "class": "tagchk" });
      lb.innerHTML = '<input type="checkbox" value="' + esc(t.id) + '"' + (mine[t.id] ? " checked" : "") + "> " + tagPill(t);
      tbox.appendChild(lb);
    });
    var ai = $("#pfAi", box);
    ai.value = pf.aiInstructions || "";
    charCounter(ai, $("#pfAiCount", box), L.personInstructions || 2000);
    $("#pfSave", box).onclick = function () {
      var fields = {};
      eachEl(fbox, ".cf-row", function (row) {
        var k = row.querySelector(".cfk").value.trim(), v = row.querySelector(".cfv").value.trim();
        if (k && v) fields[k] = v;
      });
      var tagIds = [];
      eachEl(tbox, "input[type=checkbox]", function (cb) { if (cb.checked) tagIds.push(cb.value); });
      var body = {
        displayName: $("#pfName", box).value, roleTitle: $("#pfRole", box).value,
        addressAs: $("#pfAddr", box).value, selfAddress: $("#pfSelf", box).value,
        language: $("#pfLang", box).value, phone: $("#pfPhone", box).value, email: $("#pfEmail", box).value,
        shareContactInfo: $("#pfShare", box).checked, customFields: fields,
        aiInstructions: ai.value, useInGroups: $("#pfGroups", box).checked
      };
      var btn = $("#pfSave", box), info = $("#pfInfo", box);
      btn.disabled = true; info.textContent = "Đang lưu…";
      api("/v1/contacts/" + c.id + "/profile", { method: "PUT", body: body })
        .then(function () { return api("/v1/contacts/" + c.id + "/tags", { method: "PUT", body: { tagIds: tagIds } }); })
        .then(function () {
          btn.disabled = false;
          info.textContent = "✓ Đã lưu lúc " + new Date().toLocaleTimeString("vi-VN");
          var dl = box.closest("dialog"), h = dl && dl.querySelector("#ctTitle");
          if (h) h.textContent = body.displayName.trim() || c.displayName || c.externalId;
          if (onChange) onChange();
        })
        .catch(function (e) { btn.disabled = false; info.textContent = "✗ " + e.message; });
    };
  }

  function renderMemoryPane(box, d) {
    var c = d.contact;
    box.innerHTML =
      '<div class="ct-help">AI tự ghi file USER.md khi biết thêm về người này (tên gọi, sở thích, việc đang làm…); file được nạp vào mọi lượt chat của họ. Sửa khi AI ghi sai — lời dặn cho AI nên đặt ở tab "Hồ sơ & chỉ dẫn".</div>' +
      '<textarea id="umText" class="memory-textarea" maxlength="8000"></textarea>' +
      '<div class="row" style="justify-content:space-between;margin-top:6px"><span class="muted" id="umInfo"></span><button id="umSave" class="sm">Lưu USER.md</button></div>' +
      '<h4 class="ct-sec">Ghi nhớ gắn với người này</h4><div id="umMem"></div>' +
      '<h4 class="ct-sec">File ghi nhớ riêng (MEMORY.md, memory/*.md)</h4><div id="umDocs"></div><div id="umDocView"></div>';
    var ta = $("#umText", box);
    ta.value = d.userMd.content || "";
    $("#umInfo", box).textContent = d.userMd.exists ? "" : "Chưa có — AI tạo khi người này nhắn lượt đầu (hoặc lưu ngay tại đây).";
    $("#umSave", box).onclick = function () {
      var btn = this;
      btn.disabled = true;
      api("/v1/contacts/" + c.id + "/user-md", { method: "PUT", body: { content: ta.value } })
        .then(function () { btn.disabled = false; $("#umInfo", box).textContent = "✓ Đã lưu lúc " + new Date().toLocaleTimeString("vi-VN"); })
        .catch(function (e) { btn.disabled = false; $("#umInfo", box).textContent = "✗ " + e.message; });
    };
    $("#umMem", box).appendChild(table(["Agent", "Nội dung", "Mức", ""], d.memories || [], function (r) {
      var tr = el("tr");
      tr.innerHTML = "<td>" + esc(r.agentName) + "</td><td class='umc'>" + esc(r.content) + "</td><td>" + (r.pinned ? "📌 " : "") + Number(r.importance).toFixed(1) + "</td>";
      var td = el("td", { style: "white-space:nowrap" });
      var ed = el("button", { "class": "ghost sm" }, "Sửa");
      ed.onclick = function () {
        var cell = tr.querySelector(".umc");
        if (cell.querySelector("textarea")) return;
        cell.innerHTML = '<textarea class="memory-textarea" style="min-height:80px"></textarea><div class="row" style="margin-top:4px"><button class="sm" data-ok="1">Lưu</button><button class="ghost sm" data-no="1">Hủy</button></div>';
        var t = cell.querySelector("textarea");
        t.value = r.content;
        t.focus();
        cell.querySelector("[data-no]").onclick = function () { cell.textContent = r.content; };
        cell.querySelector("[data-ok]").onclick = function () {
          var v = t.value.trim();
          if (!v) return;
          api("/v1/memories/" + r.id, { method: "PATCH", body: { content: v } })
            .then(function () { r.content = v; cell.textContent = v; })
            .catch(function (e) { alert(e.message); });
        };
      };
      var del = el("button", { "class": "ghost sm" }, "Xóa");
      del.onclick = function () {
        if (!confirm("Xóa ghi nhớ này?")) return;
        api("/v1/memories/" + r.id, { method: "DELETE" }).then(function () { tr.remove(); }).catch(function (e) { alert(e.message); });
      };
      td.appendChild(ed); td.appendChild(document.createTextNode(" ")); td.appendChild(del);
      tr.appendChild(td);
      return tr;
    }));
    var docs = (d.related && d.related.memoryDocs) || [];
    $("#umDocs", box).appendChild(table(["Agent", "File", "Kích thước", "Cập nhật", ""], docs, function (r) {
      var tr = el("tr");
      tr.innerHTML = "<td>" + esc(r.agentName) + "</td><td><code>" + esc(r.path) + "</code></td><td>" + fmtSize(r.bytes) + "</td><td class='muted'>" + esc(fmtTime(r.updatedAt)) + "</td>";
      var td = el("td");
      var v = el("button", { "class": "ghost sm" }, "Xem");
      v.onclick = function () {
        api("/v1/memory-docs/" + r.id).then(function (j) {
          var out = $("#umDocView", box);
          out.innerHTML = "";
          var pre = el("div", { "class": "ct-pre" });
          pre.textContent = j.doc.content;
          out.appendChild(pre);
        }).catch(function (e) { alert(e.message); });
      };
      td.appendChild(v);
      tr.appendChild(td);
      return tr;
    }));
  }

  function renderChatsPane(box, d) {
    var rel = d.related || {};
    box.innerHTML =
      '<h4 class="ct-sec" style="margin-top:0">Hội thoại hiện tại trên kênh</h4><div id="hsList"></div><div id="hsView"></div>' +
      '<h4 class="ct-sec">File trong thư mục riêng</h4><div class="ct-help">Ảnh, tài liệu người này gửi và file AI tạo cho họ.</div><div id="hsFiles"></div>';
    $("#hsList", box).appendChild(table(["Agent", "Số tin", "Hoạt động gần nhất", ""], rel.sessions || [], function (s) {
      var tr = el("tr");
      tr.innerHTML = "<td>" + esc(s.agentName || "") + "</td><td>" + s.messageCount + "</td><td class='muted'>" + esc(fmtTime(s.lastActive)) + "</td>";
      var td = el("td");
      var b = el("button", { "class": "ghost sm" }, "Xem tin nhắn");
      b.onclick = function () {
        var out = $("#hsView", box);
        out.innerHTML = '<span class="muted">Đang tải…</span>';
        api("/v1/sessions/" + s.id + "/messages").then(function (j) {
          var list = (j.messages || []).filter(function (msg) {
            var ct = msg.content || {};
            return (msg.role === "user" && ct.kind === "text") || (msg.role === "assistant" && ct.text);
          }).slice(-40);
          out.innerHTML = "";
          var wrap = el("div", { "class": "ct-msgs" });
          if (!list.length) wrap.appendChild(el("span", { "class": "muted" }, "(chưa có tin nhắn)"));
          list.forEach(function (msg) {
            var div = el("div", { "class": msg.role === "user" ? "u" : "b" });
            div.textContent = (msg.role === "user" ? "👤 " : "🤖 ") + String(msg.content.text || "");
            wrap.appendChild(div);
          });
          out.appendChild(wrap);
          wrap.scrollTop = wrap.scrollHeight;
        }).catch(function (e) { out.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      td.appendChild(b);
      tr.appendChild(td);
      return tr;
    }));
    $("#hsFiles", box).appendChild(table(["File", "Kích thước", "Sửa lúc"], d.files || [], function (f) {
      var tr = el("tr");
      tr.innerHTML = "<td><code>" + esc(f.path) + "</code></td><td>" + fmtSize(f.bytes) + "</td><td class='muted'>" + esc(fmtTime(f.modifiedAt)) + "</td>";
      return tr;
    }));
  }

  function renderAccessPane(box, d) {
    var rel = d.related || {};
    box.innerHTML =
      '<h4 class="ct-sec" style="margin-top:0">Tài liệu riêng trong Kho tri thức</h4>' +
      '<div class="ct-help">Bộ sưu tập cấp cho riêng người này — AI chỉ tìm được tài liệu trong đó khi người này hỏi. Cấp thêm ở trang <a href="#/vault">Kho tri thức (Vault)</a>, phân quyền "Người cụ thể".</div><div id="acVault"></div>' +
      '<h4 class="ct-sec">Quyền dùng tool MCP riêng</h4>' +
      '<div class="ct-help">Chỉnh ở trang <a href="#/mcp">MCP</a>, phần quyền theo người dùng (mã <code>' + esc(d.contact.userKey) + "</code>).</div><div id='acMcp'></div>";
    $("#acVault", box).appendChild(table(["Bộ sưu tập", "Agent được dùng"], rel.vaultCollections || [], function (v) {
      var tr = el("tr");
      tr.innerHTML = "<td>" + esc(v.name) + " <code>" + esc(v.slug) + "</code></td><td>" + esc(v.agentKey || "mọi agent") + "</td>";
      return tr;
    }));
    $("#acMcp", box).appendChild(table(["MCP server", "Trạng thái", "Cho phép", "Chặn"], rel.mcpGrants || [], function (g) {
      var tr = el("tr");
      tr.innerHTML = "<td>" + esc(g.serverName) + "</td><td>" + (g.enabled ? "<span class='pill ok'>được dùng</span>" : "<span class='pill err'>bị chặn</span>") +
        "</td><td>" + esc(g.toolAllow.join(", ") || "mọi tool") + "</td><td>" + esc(g.toolDeny.join(", ") || "—") + "</td>";
      return tr;
    }));
    eachEl(box, "a[href]", function (a) {
      a.addEventListener("click", function () { var dl = box.closest("dialog"); if (dl && dl.closeNow) dl.closeNow(); });
    });
  }

  function renderPreviewPane(box, d, agents) {
    var c = d.contact, def = d.channel && d.channel.agentKey;
    box.innerHTML =
      '<div class="ct-help">Xem đúng lời dặn hệ thống (system prompt) agent nhận khi người này nhắn: prompt của agent, hướng dẫn, ghi nhớ, tài liệu liên quan, rồi tới khối "Người đang chat" và "Chỉ dẫn của quản trị viên" ở cuối. Danh sách tool không kèm theo.</div>' +
      '<div class="row"><select id="pvAgent"></select><input id="pvMsg" placeholder="Câu hỏi mẫu (để thử phần ghi nhớ/tài liệu liên quan)" value="Xin chào">' +
      '<label class="ct-check" style="margin:0"><input type="checkbox" id="pvGroup"> Giả lập nhóm chat</label><button id="pvRun">Xem</button></div>' +
      '<div id="pvOut"></div>';
    $("#pvAgent", box).innerHTML = agents.map(function (a) {
      return '<option value="' + esc(a.key) + '"' + (a.key === def ? " selected" : "") + ">" + esc(a.name) + "</option>";
    }).join("");
    $("#pvRun", box).onclick = function () {
      var out = $("#pvOut", box), btn = this;
      out.innerHTML = '<span class="muted">Đang dựng ngữ cảnh…</span>';
      btn.disabled = true;
      var qs = "?agent=" + encodeURIComponent($("#pvAgent", box).value) + "&message=" + encodeURIComponent($("#pvMsg", box).value) + ($("#pvGroup", box).checked ? "&group=1" : "");
      api("/v1/contacts/" + c.id + "/context-preview" + qs).then(function (j) {
        btn.disabled = false;
        var ch = j.chars || {};
        out.innerHTML = '<div class="muted" style="margin-top:10px">Tổng ' + ch.total + " ký tự — prompt agent " + ch.agentPrompt + " · hướng dẫn + ghi nhớ " + ch.context + " · tài liệu " + ch.knowledge + " · người đang chat + chỉ dẫn " + ch.person + "</div>";
        var pre = el("div", { "class": "ct-pre" });
        pre.textContent = j.systemPrompt;
        out.appendChild(pre);
      }).catch(function (e) { btn.disabled = false; out.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }

  function openTagManager(onChange) {
    var dlg = modal("ct-dialog", onChange);
    dlg.innerHTML =
      '<div class="ct-head"><div><h3 style="margin:0">🏷️ Nhãn</h3><div class="muted" style="margin-top:3px">Phân nhóm người (VIP, Đại lý cấp 1, Học viên…). Chỉ dẫn của nhãn áp cho mọi người mang nhãn, đứng trước chỉ dẫn riêng của từng người.</div></div><button class="ghost sm" data-x="1">✕</button></div>' +
      '<div id="tgList" style="margin-top:12px"></div>' +
      '<h4 class="ct-sec" id="tgFormTitle">Thêm nhãn</h4>' +
      '<div class="row"><input id="tgName" maxlength="40" placeholder="Tên nhãn, vd VIP"><input id="tgColor" type="color" value="#3b82f6" title="Màu nhãn" style="flex:0 0 52px;min-width:52px;padding:2px"></div>' +
      '<label for="tgAi">Chỉ dẫn cho AI với mọi người mang nhãn này (không bắt buộc)</label>' +
      '<textarea id="tgAi" class="memory-textarea" style="min-height:100px" maxlength="1000" placeholder="vd Đại lý cấp 1: báo giá theo bảng đại lý, ưu tiên xử lý đơn gấp."></textarea><div class="ct-count" id="tgAiCount"></div>' +
      '<label class="ct-check"><input type="checkbox" id="tgGroups"> Dùng chỉ dẫn này cả trong nhóm chat</label>' +
      '<div class="dialog-actions"><span class="muted" id="tgInfo" style="margin-right:auto"></span><button class="ghost" id="tgCancel" style="display:none">Hủy sửa</button><button id="tgSave">Thêm nhãn</button></div>';
    var editing = null;
    var ai = $("#tgAi", dlg);
    charCounter(ai, $("#tgAiCount", dlg), 1000);
    $("[data-x]", dlg).onclick = dlg.closeNow;
    function resetForm() {
      editing = null;
      $("#tgName", dlg).value = "";
      $("#tgColor", dlg).value = "#3b82f6";
      ai.value = "";
      ai.dispatchEvent(new Event("input"));
      $("#tgGroups", dlg).checked = false;
      $("#tgFormTitle", dlg).textContent = "Thêm nhãn";
      $("#tgSave", dlg).textContent = "Thêm nhãn";
      $("#tgCancel", dlg).style.display = "none";
    }
    function load() {
      api("/v1/contact-tags").then(function (j) {
        var box = $("#tgList", dlg);
        box.innerHTML = "";
        box.appendChild(table(["Nhãn", "Số người", "Chỉ dẫn cho AI", "Trong nhóm", ""], j.tags || [], function (t) {
          var tr = el("tr");
          var note = t.aiInstructions ? (t.aiInstructions.length > 140 ? t.aiInstructions.slice(0, 140) + "…" : t.aiInstructions) : "—";
          tr.innerHTML = "<td>" + tagPill(t) + "</td><td>" + t.memberCount + "</td><td class='muted' style='max-width:380px'>" + esc(note) + "</td><td>" + (t.useInGroups ? "có" : "không") + "</td>";
          var td = el("td", { style: "white-space:nowrap" });
          var ed = el("button", { "class": "ghost sm" }, "Sửa");
          ed.onclick = function () {
            editing = t;
            $("#tgName", dlg).value = t.name;
            $("#tgColor", dlg).value = t.color || "#3b82f6";
            ai.value = t.aiInstructions || "";
            ai.dispatchEvent(new Event("input"));
            $("#tgGroups", dlg).checked = !!t.useInGroups;
            $("#tgFormTitle", dlg).textContent = "Sửa nhãn " + t.name;
            $("#tgSave", dlg).textContent = "Lưu nhãn";
            $("#tgCancel", dlg).style.display = "";
            $("#tgName", dlg).focus();
          };
          var del = el("button", { "class": "ghost sm" }, "Xóa");
          del.onclick = function () {
            if (!confirm("Xóa nhãn " + t.name + "? Nhãn sẽ bị gỡ khỏi " + t.memberCount + " người.")) return;
            api("/v1/contact-tags/" + t.id, { method: "DELETE" }).then(function () {
              if (editing && editing.id === t.id) resetForm();
              load();
            }).catch(function (e) { $("#tgInfo", dlg).textContent = "✗ " + e.message; });
          };
          td.appendChild(ed); td.appendChild(document.createTextNode(" ")); td.appendChild(del);
          tr.appendChild(td);
          return tr;
        }));
      }).catch(function (e) { $("#tgList", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    $("#tgCancel", dlg).onclick = resetForm;
    $("#tgSave", dlg).onclick = function () {
      var body = { name: $("#tgName", dlg).value.trim(), color: $("#tgColor", dlg).value, aiInstructions: ai.value, useInGroups: $("#tgGroups", dlg).checked };
      if (!body.name) { $("#tgInfo", dlg).textContent = "✗ Nhập tên nhãn"; return; }
      var req = editing
        ? api("/v1/contact-tags/" + editing.id, { method: "PATCH", body: body })
        : api("/v1/contact-tags", { method: "POST", body: body });
      req.then(function () { $("#tgInfo", dlg).textContent = "✓ Đã lưu nhãn " + body.name; resetForm(); load(); })
        .catch(function (e) { $("#tgInfo", dlg).textContent = "✗ " + e.message; });
    };
    dlg.showModal();
    load();
  }

  PAGES.traces = function () {
    var m = page("Traces", "Nhật ký gọi LLM");
    var c = card(m);
    api("/v1/traces").then(function (j) { c.appendChild(table(["Thời gian", "Kind", "In/Out tokens", "Vòng", "ms", "Lỗi"], j.traces, function (r) { var t = el("tr"); t.innerHTML = "<td class='muted'>" + esc((r.createdAt || "").slice(0, 19).replace("T", " ")) + "</td><td>" + esc(r.kind) + "</td><td>" + r.inputTokens + "/" + r.outputTokens + "</td><td>" + r.iterations + "</td><td>" + r.durationMs + "</td><td class='err'>" + esc(r.error || "") + "</td>"; return t; })); });
  };

  PAGES.usage = function () {
    var m = page("Usage & Cap", "Token đã dùng và hạn mức tháng");
    var c = card(m);
    api("/v1/usage").then(function (j) {
      c.innerHTML = '<div class="stats"><div class="stat"><div class="n">' + j.monthTokens + '</div><div class="l">Token tháng này</div></div><div class="stat"><div class="n">' + (j.cap || "∞") + '</div><div class="l">Hạn mức</div></div></div>';
      var f = el("div", { "class": "row", style: "margin-top:12px" }); f.innerHTML = '<input id="capVal" type="number" placeholder="hạn mức token/tháng" style="width:200px"><button id="capSet">Đặt hạn mức</button>'; c.appendChild(f);
      $("#capSet").onclick = function () { api("/v1/usage/cap", { method: "PUT", body: { monthlyTokenLimit: Number($("#capVal").value) } }).then(function () { toast("Đã đặt hạn mức"); PAGES.usage(); }).catch(function (e) { toast(e.message, 1); }); };
    });
  };

  // ===== Nâng cấp: phiên bản đang chạy, bản mới trên kho mã, nút cập nhật =====
  // Ứng dụng không tự chạy lệnh cập nhật: nó tạo yêu cầu, dịch vụ root trên máy chủ
  // (penai dashboard-request) làm và ghi kết quả — xem apps/server/src/system-update.ts.
  PAGES.upgrade = function () {
    var m = page("Nâng cấp", "Phiên bản đang chạy và bản cập nhật mới của PenAI");
    var curCard = card(m), upCard = card(m);
    var alive = true, timer = null, waitCheck = null, waitSince = 0, clicked = false;
    state.pageCleanup = function () { alive = false; clearTimeout(timer); };
    function again(ms) { clearTimeout(timer); if (alive) timer = setTimeout(load, ms); }
    function when(s) { if (!s) return ""; var d = new Date(s); return isNaN(d.getTime()) ? String(s) : d.toLocaleString("vi-VN"); }
    function relText(r) {
      if (!r || !r.version) return "?";
      var s = "<b>v" + esc(r.version) + "</b>";
      var extra = [];
      if (r.ref && r.ref !== "v" + r.version) extra.push(esc(r.ref));
      if (r.commit) extra.push("<code>" + esc(String(r.commit).slice(0, 8)) + "</code>");
      return s + (extra.length ? ' <span class="muted">(' + extra.join(" @ ") + ")</span>" : "");
    }
    function latestName(c) { var l = (c && c.latest) || {}; return c && c.channel === "main" ? "mã mới nhất trên main" : (l.name || (l.version ? "v" + l.version : "bản mới")); }
    function pre(lines) { return '<pre style="max-height:260px;overflow:auto;font-size:.78rem;white-space:pre-wrap;margin:8px 0 0">' + esc((lines || []).join(String.fromCharCode(10))) + "</pre>"; }

    function renderCurrent(j) {
      if (!state.bootCommit) state.bootCommit = j.current && j.current.commit;
      var c = j.check || {};
      var rows = [["Phiên bản", relText(j.current)], ["Cài lúc", esc(when(j.current && j.current.installedAt) || "?")]];
      if (c.channel) rows.push(["Kênh cập nhật", c.channel === "main" ? "main (mã mới nhất, chưa phát hành — máy thử)" : "stable (bản phát hành chính thức)"]);
      if (c.checkedAt) rows.push(["Kiểm tra lần cuối", esc(when(c.checkedAt))]);
      curCard.innerHTML = "<h3>Phiên bản đang chạy</h3>" + rows.map(function (r) { return '<div style="margin:3px 0"><span class="muted" style="display:inline-block;min-width:150px">' + r[0] + "</span>" + r[1] + "</div>"; }).join("") +
        (c.autoUpdate ? '<div class="muted" style="margin-top:8px">🔁 Máy chủ đang bật tự cập nhật: bản mới tự lên trong vài phút, không cần bấm.</div>' : "");
      if (state.bootCommit && j.current && j.current.commit && j.current.commit !== state.bootCommit) {
        var b = el("div", { "class": "card", style: "border-color:#22c55e;margin:12px 0 0" }, "✅ Hệ thống đã chạy bản mới. Tải lại trang để dùng giao diện mới. ");
        var rl = el("button", null, "Tải lại trang"); rl.onclick = function () { location.reload(); }; b.appendChild(rl); curCard.appendChild(b);
      }
    }

    function askCheck(j) {
      waitCheck = (j.check && j.check.checkedAt) || "none"; waitSince = Date.now();
      api("/v1/system/update/check", { method: "POST" }).then(function (r) { if (!r.queued) waitCheck = null; again(r.queued ? 1500 : 0); })
        .catch(function (e) { waitCheck = null; toast(e.message, 1); again(0); });
    }

    function runUpdate(j) {
      var c = j.check || {}, name = latestName(c);
      var d = modal("upg-dlg"); d.style.width = "520px"; d.style.maxWidth = "96vw"; d.style.padding = "18px";
      d.innerHTML = "<h3 style='margin:0 0 8px'>Cập nhật lên " + esc(name) + "?</h3>" +
        "<ul style='margin:0 0 6px 18px;padding:0;line-height:1.6'><li>Máy chủ tự <b>sao lưu dữ liệu</b> trước khi cập nhật.</li>" +
        "<li>Mất khoảng <b>2–5 phút</b>. Lúc khởi động lại, người đang chat và các kênh bị gián đoạn vài giây.</li>" +
        "<li>Bản mới không chạy được thì máy chủ <b>tự quay về bản đang dùng</b>.</li></ul>" +
        "<div class='dialog-actions'><button class='ghost' id='upX'>Hủy</button><button id='upOk'>⬆️ Cập nhật</button></div><div id='upE'></div>";
      $("#upX", d).onclick = d.closeNow;
      $("#upOk", d).onclick = function () {
        $("#upOk", d).disabled = true;
        api("/v1/system/update/run", { method: "POST" }).then(function () { d.closeNow(); clicked = true; toast("Đã gửi yêu cầu cập nhật"); again(800); })
          .catch(function (e) { $("#upOk", d).disabled = false; $("#upE", d).innerHTML = '<div class="err" style="margin-top:8px">' + esc(e.message) + "</div>"; });
      };
      d.showModal();
    }

    function render(j) {
      renderCurrent(j);
      if (!j.supported) {
        upCard.innerHTML = "<h3>Bản cập nhật</h3><div class='muted'>Bản cài này không cập nhật được từ Dashboard (chưa cài bằng script của PenAI). Cập nhật trên máy chủ: <code>sudo penai update</code></div>";
        return;
      }
      if (!j.ready) {
        upCard.innerHTML = "<h3>Bản cập nhật</h3><div class='muted'>⏳ Máy chủ đang chuẩn bị phần cập nhật từ Dashboard (tự làm khi dịch vụ khởi động). Sau một phút vẫn thấy dòng này thì chạy trên máy chủ: <code>sudo penai update</code></div>";
        again(5000); return;
      }
      var run = j.run || {}, c = j.check, h = "<h3>Bản cập nhật</h3>";
      if (j.running || (j.pending && j.pending.run)) {
        clicked = true;
        upCard.innerHTML = h + "<div>⏳ <b>Đang cập nhật…</b> Thường mất 2–5 phút, trang tự báo khi xong. Có thể rời trang, việc cập nhật vẫn chạy trên máy chủ.</div>" + (j.progress && j.progress.length ? pre(j.progress) : "");
        again(3000); return;
      }
      var parts = [];
      var recent = run.finishedAt && Date.now() - new Date(run.finishedAt).getTime() < 24 * 3600 * 1000;
      if (recent && run.state === "ok" && (clicked || (state.bootCommit && j.current && j.current.commit !== state.bootCommit))) {
        parts.push('<div class="card" style="border-color:#22c55e">✅ Đã cập nhật xong lúc ' + esc(when(run.finishedAt)) + ".</div>");
      } else if (recent && run.state === "failed") {
        parts.push('<div class="card" style="border-color:#ef4444"><b class="err">Lần cập nhật lúc ' + esc(when(run.startedAt)) + " không thành công.</b> " + esc(run.message || "") +
          (run.tail && run.tail.length ? pre(run.tail) : "") + '<div class="muted" style="margin-top:6px">Gửi đoạn trên cho người hỗ trợ, hoặc xem thêm trên máy chủ: <code>sudo penai logs</code></div></div>');
      } else if (run.state === "stale") {
        parts.push('<div class="card muted">Lượt cập nhật lúc ' + esc(when(run.startedAt)) + " không báo kết quả (máy chủ tắt giữa chừng?). Kiểm tra trên máy chủ: <code>sudo penai status</code></div>");
      }
      var waiting = (j.pending && j.pending.check) || (waitCheck && (!c || (c.checkedAt || "none") === waitCheck));
      if (waiting && Date.now() - waitSince < 90000) {
        parts.push("<div>🔎 Đang kiểm tra bản mới trên kho mã…</div>");
        upCard.innerHTML = h + parts.join("");
        again(2000); return;
      }
      waitCheck = null;
      if (!c) {
        parts.push("<div class='muted'>Chưa kiểm tra bản mới.</div>");
      } else {
        if (!c.ok) parts.push('<div class="err" style="margin-bottom:8px">⚠️ ' + esc(c.error || "Không kiểm tra được bản mới") + "</div>");
        if (c.updateAvailable) {
          var info = "";
          if (c.channel === "main") info = "Nhánh <b>main</b> có <b>" + (c.commitCount || "?") + "</b> thay đổi mới chưa có trên máy này.";
          else if ((c.newer || []).length > 1) info = "Có <b>" + c.newer.length + " bản mới</b>: " + c.newer.map(function (t) { return '<span class="pill">' + esc(t.tag) + "</span>"; }).join(" ") + " — mới nhất <b>" + esc(latestName(c)) + "</b>.";
          else info = "Có bản mới <b>" + esc(latestName(c)) + "</b>.";
          parts.push("<div style='font-size:1.02rem'>🆕 " + info + "</div>");
          var act = el("div", { "class": "row", style: "margin:12px 0" });
          parts.push("<div id='upAct'></div>");
          if (c.changelog) parts.push("<div class='muted' style='margin-top:10px'>Có gì mới:</div><div class='upg-cl' style='border:1px solid var(--border);border-radius:10px;padding:4px 14px;margin-top:6px;max-height:480px;overflow:auto'>" + md(c.changelog) + "</div>");
          if ((c.commits || []).length) parts.push("<div class='muted' style='margin-top:10px'>Thay đổi trên main:</div><ul style='margin:6px 0 0 18px;padding:0'>" + c.commits.map(function (x) { return "<li><code>" + esc(x.hash) + "</code> " + esc(x.subject) + "</li>"; }).join("") + "</ul>");
          upCard.innerHTML = h + parts.join("");
          var slot = $("#upAct", upCard);
          if (j.canRun) {
            var go = el("button", null, "⬆️ Cập nhật lên " + esc(latestName(c))); go.onclick = function () { runUpdate(j); }; act.appendChild(go);
          } else {
            act.appendChild(el("span", { "class": "muted" }, j.allowed === false ? "Người quản lý máy chủ đã tắt cập nhật từ Dashboard — nhờ họ cập nhật, hoặc chạy trên máy chủ: <code>sudo penai update</code>" : "Đăng nhập Dashboard bằng tài khoản Quản trị để cập nhật."));
          }
          var re1 = el("button", { "class": "ghost" }, "🔎 Kiểm tra lại"); re1.onclick = function () { askCheck(j); }; act.appendChild(re1);
          slot.appendChild(act);
          return;
        }
        parts.push("<div style='font-size:1.02rem'>✅ Bạn đang dùng bản mới nhất" + (c.latest && c.latest.version ? " (" + esc(latestName(c)) + ")" : "") + ".</div>");
      }
      upCard.innerHTML = h + parts.join("");
      var row = el("div", { "class": "row", style: "margin-top:12px" });
      var re2 = el("button", { "class": "ghost" }, "🔎 Kiểm tra lại"); re2.onclick = function () { askCheck(j); }; row.appendChild(re2);
      upCard.appendChild(row);
    }

    function load() {
      api("/v1/system/update").then(function (j) {
        if (!alive) return;
        // Mở trang là tự kiểm tra bản mới (một lần) — đặt cờ chờ trước khi vẽ để hiện "Đang kiểm tra…"
        if (!state.upgradeAsked && j.supported && j.ready && !j.running && !(j.pending && (j.pending.run || j.pending.check))) { state.upgradeAsked = true; askCheck(j); }
        render(j);
      }).catch(function (e) {
        if (!alive) return;
        if (clicked) { upCard.innerHTML = "<h3>Bản cập nhật</h3><div>⏳ Hệ thống đang khởi động lại với bản mới…</div>"; again(3000); return; }
        upCard.innerHTML = '<h3>Bản cập nhật</h3><div class="err">' + esc(e.message) + "</div>";
      });
    }
    state.upgradeAsked = false;
    upCard.innerHTML = "<h3>Bản cập nhật</h3><div class='muted'>Đang tải…</div>";
    load();
  };

  // ===== Thư viện file của agent (26/09/2026) =====
  // Agent thấy thư viện riêng qua "thu-vien/", thư mục chung qua "shared/".
  function libApi(scope, sub) { return "/v1/library/" + encodeURIComponent(scope) + sub; }
  function libFileUrl(scope, rel, dl) { return libApi(scope, "/file?path=" + encodeURIComponent(rel) + (dl ? "&dl=1" : "")); }
  function extOf(name) { var i = name.lastIndexOf("."); return i > 0 ? name.slice(i + 1).toLowerCase() : ""; }
  var LIB_IMG = ["png", "jpg", "jpeg", "webp", "gif"];
  var LIB_TEXT = ["txt", "md", "csv", "tsv", "json", "xml", "yaml", "yml", "html", "htm", "css", "js", "py", "sql", "log"];
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast("Đã chép: " + t); }, function () { prompt("Chép đường dẫn:", t); });
    } else prompt("Chép đường dẫn:", t);
  }

  /** Lưu 1 file trong khung chat vào Thư viện file (nút dưới thẻ file). */
  function openLibSave(p, name) {
    var dlg = el("dialog", { style: "width:460px;padding:18px" });
    dlg.innerHTML = '<h3 style="margin:0 0 8px">📁 Lưu vào Thư viện file</h3>' +
      '<div class="muted" style="font-size:.85rem;margin-bottom:6px">File: <b>' + esc(name) + "</b></div>" +
      '<label>Thư viện</label><select id="lsScope" style="width:100%"></select>' +
      '<label style="margin-top:8px">Thư mục con (bỏ trống = thư mục gốc)</label><input id="lsDir" style="width:100%" placeholder="vd: mau-bao-gia">' +
      '<div class="row" style="margin-top:12px"><button id="lsOk">Lưu</button><button class="ghost" id="lsCancel">Hủy</button><span id="lsMsg" class="muted"></span></div>';
    document.body.appendChild(dlg); dlg.showModal();
    var sel = $("#lsScope", dlg);
    sel.appendChild(el("option", { value: "shared" }, "🏢 Chung cả bộ phận (mọi agent đọc được)"));
    var chatSel = $("#chatAgent"); var curKey = chatSel ? chatSel.value : "";
    state.agents.forEach(function (a) { var o = el("option", { value: a.id }, "🤖 " + esc(a.name)); if (a.key === curKey) o.selected = true; sel.appendChild(o); });
    $("#lsCancel", dlg).onclick = function () { dlg.close(); dlg.remove(); };
    $("#lsOk", dlg).onclick = function () {
      $("#lsOk", dlg).disabled = true;
      api("/v1/library/import-chat", { method: "POST", body: { p: p, toScope: sel.value, toDir: $("#lsDir", dlg).value.trim() } })
        .then(function (j) { dlg.close(); dlg.remove(); toast("Đã lưu vào thư viện: " + j.path); })
        .catch(function (e) { $("#lsOk", dlg).disabled = false; $("#lsMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest(".lib-save") : null;
    if (!b) return;
    e.preventDefault();
    openLibSave(b.getAttribute("data-p"), b.getAttribute("data-name"));
  });

${LIBRARY_EDITOR_UI}
  PAGES.library = function () {
    var m = page("Thư viện file", "File mẫu, tài liệu tham khảo cho agent. Agent thấy thư viện của mình qua đường dẫn thu-vien/ (mặc định chỉ đọc), thư mục chung qua shared/. System prompt của agent tự hướng dẫn khi nào tra cứu.");
    var q = {};
    (state.routeQuery || "").split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
    var grid = el("div", { "class": "lib-grid" }); m.appendChild(grid);
    var left = el("div", { "class": "card lib-side" }); grid.appendChild(left);
    var right = el("div", { "class": "card lib-main" }); grid.appendChild(right);
    var info = null;
    var cur = { scope: q.agent || "shared", path: "", view: "files" };
    var filterText = "";

    function scopeInfo(id) { if (!info) return null; for (var i = 0; i < info.scopes.length; i++) if (info.scopes[i].id === id) return info.scopes[i]; return null; }
    function loadScopes() {
      return api("/v1/library").then(function (j) { info = j; renderSide(); })
        .catch(function (e) { left.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; throw e; });
    }
    function renderSide() {
      left.innerHTML = '<div class="muted" style="font-size:.78rem;margin-bottom:6px">Đã dùng <b>' + fmtSize(info.usedBytes) + "</b> / " + fmtSize(info.quotaBytes) + " · tối đa " + fmtSize(info.maxFileBytes) + "/file</div>" +
        '<input id="libFind" placeholder="Tìm agent…" style="width:100%;margin-bottom:6px"><div id="libScopes"></div>';
      var inp = $("#libFind", left); inp.value = filterText;
      inp.oninput = function () { filterText = inp.value.trim().toLowerCase(); drawScopes(); };
      drawScopes();
    }
    function drawScopes() {
      var box = $("#libScopes", left); if (!box || !info) return; box.innerHTML = "";
      info.scopes.forEach(function (s) {
        if (filterText && (s.name + " " + (s.key || "")).toLowerCase().indexOf(filterText) < 0 && s.id !== cur.scope) return;
        var d = el("div", { "class": "lib-scope" + (s.id === cur.scope ? " active" : ""), title: s.kind === "shared" ? (s.note || "") : (s.key || "") });
        d.innerHTML = "<span>" + (s.kind === "shared" ? "🏢 " : "🤖 ") + esc(s.name) + "</span><span class='muted'>" + (s.files ? s.files + " file" : "trống") + (s.libraryWritable ? " · ✏️" : "") + "</span>";
        d.onclick = function () { cur.scope = s.id; cur.path = ""; cur.view = "files"; drawScopes(); loadDir(); };
        box.appendChild(d);
      });
    }
    function msg(t) { var e = $("#libMsg", right); if (e) e.textContent = t; }
    function loadDir() {
      if (cur.view === "trash") return loadTrash();
      right.innerHTML = '<span class="muted">đang tải…</span>';
      api(libApi(cur.scope, "/list?path=" + encodeURIComponent(cur.path)))
        .then(renderDir)
        .catch(function (e) { right.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    function header(s) {
      var h = el("div", { "class": "row", style: "justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap" });
      var t = el("div");
      t.innerHTML = '<h3 style="margin:0">' + (s.kind === "shared" ? "🏢 " : "🤖 ") + esc(s.name) + (s.key ? " <code>" + esc(s.key) + "</code>" : "") + "</h3>" +
        '<div class="muted" style="font-size:.8rem;margin-top:3px">' + (s.kind === "shared"
          ? "Mọi agent trong bộ phận đọc được qua <code>shared/</code> — chỉ để thứ thật sự dùng chung. Thư mục <code>skills/</code> do trang Skills quản lý."
          : "Agent thấy qua <code>thu-vien/</code> · trong lệnh exec: <code>" + esc(s.absRoot) + "/</code>") + "</div>";
      h.appendChild(t);
      if (s.kind === "agent") {
        var can = !!(info && info.canToggleWrite);
        var w = el("label", { style: "display:flex;align-items:center;gap:6px;font-size:.85rem;white-space:nowrap" });
        w.innerHTML = '<input type="checkbox" id="libW" style="flex:0"' + (s.libraryWritable ? " checked" : "") + (can ? "" : " disabled") + "> Cho agent ghi vào thư viện" + (can ? "" : ' <span class="muted">(chỉ quản trị bộ phận đổi được)</span>');
        h.appendChild(w);
        var cb = $("#libW", w);
        cb.onchange = function () {
          var v = cb.checked;
          if (v && !confirm("Cho agent ghi vào thư viện này? Agent sẽ tạo, sửa, ghi đè được file trong thư viện (kể cả khi người chat yêu cầu). File agent xóa vẫn vào thùng rác 30 ngày.")) { cb.checked = false; return; }
          api("/v1/agents/" + s.id, { method: "PATCH", body: { libraryWritable: v } })
            .then(function () { toast(v ? "Agent được ghi vào thư viện" : "Thư viện chỉ đọc với agent"); loadScopes().then(loadDir, function () {}); })
            .catch(function (e) { cb.checked = !v; toast(e.message, 1); });
        };
      }
      return h;
    }
    function renderDir(j) {
      var s = j.scope; cur.path = j.path;
      right.innerHTML = "";
      right.appendChild(header(s));
      var bc = el("div", { "class": "lib-bc" });
      var parts = j.path ? j.path.split("/") : [];
      var html = '<a data-p="">' + (s.kind === "shared" ? "shared" : "thu-vien") + "</a>", acc = "";
      parts.forEach(function (p) { acc = acc ? acc + "/" + p : p; html += ' / <a data-p="' + esc(acc) + '">' + esc(p) + "</a>"; });
      bc.innerHTML = "📂 " + html;
      bc.querySelectorAll("a").forEach(function (a) { a.onclick = function () { cur.path = a.getAttribute("data-p"); loadDir(); }; });
      right.appendChild(bc);
      var ro = j.readonly;
      var tb = el("div", { "class": "row", style: "margin:10px 0 8px;gap:6px;flex-wrap:wrap;align-items:center" });
      tb.innerHTML = (ro ? '<span class="pill">' + (j.sharedReadOnly || j.viewOnly ? "Chỉ xem — thư mục dùng chung của mọi agent" : "Chỉ xem — do hệ thống Skill quản lý") + '</span>'
        : '<button id="libUp" class="sm">⬆ Tải file lên</button><button id="libUpDir" class="ghost sm" title="Tải lên cả thư mục (giữ thư mục con)">⬆ Tải thư mục lên</button><button id="libMk" class="ghost sm">＋ Thư mục</button><button id="libMd" class="ghost sm">＋ File Markdown</button>') +
        '<button id="libZip" class="ghost sm" title="Đóng gói thư mục đang mở (gồm thư mục con) thành .zip">⬇ Tải thư mục (.zip)</button>' +
        '<button id="libTrash" class="ghost sm">🗑 Thùng rác</button><span id="libMsg" class="muted" style="font-size:.82rem"></span>';
      var fin = el("input", { type: "file", multiple: "multiple", style: "display:none" });
      tb.appendChild(fin);
      var din = el("input", { type: "file", multiple: "multiple", style: "display:none" });
      din.setAttribute("webkitdirectory", ""); din.setAttribute("directory", "");
      tb.appendChild(din);
      right.appendChild(tb);
      if (!ro) {
        $("#libUp", tb).onclick = function () { fin.click(); };
        fin.onchange = function () { uploadFiles(fin.files); fin.value = ""; };
        $("#libUpDir", tb).onclick = function () { din.click(); };
        din.onchange = function () { uploadFiles(Array.prototype.map.call(din.files, function (f) { return { file: f, rel: f.webkitRelativePath || f.name }; })); din.value = ""; };
        $("#libMd", tb).onclick = function () { libNewMarkdown(cur.scope, cur.path, function () { loadDir(); loadScopes(); }); };
        $("#libMk", tb).onclick = function () {
          var n = prompt("Tên thư mục mới (tự chuyển thành không dấu):"); if (!n || !n.trim()) return;
          api(libApi(cur.scope, "/mkdir"), { method: "POST", body: { path: cur.path, name: n.trim() } })
            .then(function () { loadDir(); }).catch(function (e) { toast(e.message, 1); });
        };
      }
      $("#libTrash", tb).onclick = function () { cur.view = "trash"; loadTrash(); };
      $("#libZip", tb).onclick = function () { window.location.href = libApi(cur.scope, "/zip?path=" + encodeURIComponent(cur.path)); };
      var zone = el("div", { "class": "lib-zone" });
      if (!j.entries.length) {
        zone.innerHTML = '<div class="muted" style="padding:26px;text-align:center">' + (ro ? "(trống)" : "Thư mục trống — bấm «Tải file lên» hoặc kéo-thả file vào đây") + "</div>";
      } else {
        zone.appendChild(table(["Tên", "Kích thước", "Cập nhật", ""], j.entries, function (e) { return entryRow(j, e); }));
      }
      if (!ro) {
        zone.addEventListener("dragover", function (ev) { ev.preventDefault(); zone.classList.add("drop"); });
        zone.addEventListener("dragleave", function () { zone.classList.remove("drop"); });
        zone.addEventListener("drop", function (ev) { ev.preventDefault(); zone.classList.remove("drop"); libCollectDrop(ev.dataTransfer).then(uploadFiles); });
      }
      right.appendChild(zone);
      right.appendChild(el("div", { "class": "muted", style: "font-size:.76rem;margin-top:8px" },
        "Tên file/thư mục được chuyển thành dạng không dấu để agent gõ đường dẫn chính xác. Kéo-thả được cả thư mục. Bấm tên file Markdown/văn bản để xem và sửa (trình soạn tách đôi), PDF/Word/Excel để xem trước. Xóa, ghi đè hay sửa thì bản cũ vào thùng rác 30 ngày (🕘 Lịch sử). Bấm 📋 để chép đường dẫn dán vào system prompt."));
    }
    function entryRow(j, e) {
      var rel = j.path ? j.path + "/" + e.name : e.name;
      var agentPath = (j.scope.kind === "shared" ? "shared/" : "thu-vien/") + rel;
      var tr = el("tr");
      var icon = e.type === "dir" ? "📁" : fileIcon(e.name);
      tr.innerHTML = '<td><div class="lib-name">' + icon + " " + esc(e.name) + (e.type === "dir" ? '<span class="muted"> (' + (e.items || 0) + " mục)</span>" : "") + '</div><div class="lib-path">' + esc(agentPath) + "</div></td>" +
        "<td>" + (e.type === "dir" ? "" : fmtSize(e.size)) + "</td>" +
        '<td class="muted" style="font-size:.8rem">' + esc(String(e.mtime || "").slice(0, 16).replace("T", " ")) + "</td>";
      var td = el("td", { "class": "lib-acts" });
      function btn(label, title, fn) { var b = el("button", { "class": "ghost sm", title: title }, label); b.onclick = fn; td.appendChild(b); }
      var ro2 = !!(e.readonly || j.readonly);
      tr.querySelector(".lib-name").onclick = function () { if (e.type === "dir") { cur.path = rel; loadDir(); } else preview(j.scope, rel, e, ro2); };
      if (e.type === "file") btn("⬇", "Tải về", function () { window.open(libFileUrl(j.scope.id, rel, true), "_blank"); });
      if (e.type === "dir") btn("⬇", "Tải thư mục (.zip)", function () { window.location.href = libApi(j.scope.id, "/zip?path=" + encodeURIComponent(rel)); });
      if (e.type === "file" && libIsEditable(e.name) && e.size <= 2 * 1024 * 1024) btn(ro2 ? "👁" : "✏️", ro2 ? "Xem" : "Sửa (trình soạn)", function () { libOpenText(j.scope.id, rel, e.name, ro2, function () { loadDir(); }); });
      if (e.type === "file") btn("🕘", "Lịch sử (bản cũ khi sửa / ghi đè)", function () { libHistory(j.scope.id, rel, e.name, ro2, function () { loadDir(); }); });
      if (e.type === "file" && !ro2 && libExt(e.name) === "zip") btn("🗜", "Giải nén vào thư mục cùng tên", function () {
        if (!confirm("Giải nén «" + e.name + "» vào thư mục cùng tên bên cạnh?")) return;
        api(libApi(j.scope.id, "/extract"), { method: "POST", body: { path: rel } })
          .then(function (r) { toast("Đã giải nén " + r.files + " file vào " + r.into + (r.skipped.length ? " (bỏ qua " + r.skipped.length + " mục ẩn/không hợp lệ)" : "")); loadDir(); loadScopes(); })
          .catch(function (er) { toast(er.message, 1); });
      });
      btn("📋", "Chép đường dẫn cho agent", function () { copyText(agentPath); });
      if (!e.readonly && !j.readonly) {
        btn("✎", "Đổi tên / di chuyển", function () { renameEntry(rel, e); });
        btn("⧉", "Sao chép sang thư viện khác", function () { copyEntry(rel, e); });
        btn("🗑", "Xóa (vào thùng rác)", function () {
          if (!confirm("Xóa «" + e.name + "»" + (e.type === "dir" ? " cùng mọi file bên trong" : "") + "? Có thể khôi phục trong thùng rác 30 ngày.")) return;
          api(libApi(j.scope.id, "/entry?path=" + encodeURIComponent(rel)), { method: "DELETE" })
            .then(function () { toast("Đã chuyển vào thùng rác"); loadDir(); loadScopes(); }).catch(function (er) { toast(er.message, 1); });
        });
      }
      tr.appendChild(td); return tr;
    }
    function renameEntry(rel, e) {
      var n = prompt("Tên mới cho «" + e.name + "». Muốn chuyển sang thư mục khác thì gõ cả đường dẫn tính từ gốc thư viện, vd mau/ten-moi.docx", e.name);
      if (!n || !n.trim() || n.trim() === e.name) return;
      n = n.trim();
      var parent = rel.indexOf("/") >= 0 ? rel.slice(0, rel.lastIndexOf("/")) : "";
      var to = n.indexOf("/") >= 0 ? n : (parent ? parent + "/" + n : n);
      api(libApi(cur.scope, "/move"), { method: "POST", body: { from: rel, to: to } })
        .then(function () { loadDir(); }).catch(function (er) { toast(er.message, 1); });
    }
    function copyEntry(rel, e) {
      var dlg = el("dialog", { style: "width:440px;padding:18px" });
      dlg.innerHTML = '<h3 style="margin:0 0 8px">Sao chép «' + esc(e.name) + '»</h3><label>Tới thư viện</label><select id="lcTo" style="width:100%"></select>' +
        '<label style="margin-top:8px">Thư mục con (bỏ trống = gốc)</label><input id="lcDir" style="width:100%">' +
        '<div class="row" style="margin-top:12px"><button id="lcOk">Sao chép</button><button class="ghost" id="lcX">Hủy</button><span id="lcMsg" class="muted"></span></div>';
      document.body.appendChild(dlg); dlg.showModal();
      var sel = $("#lcTo", dlg);
      info.scopes.forEach(function (s) { if (s.id === cur.scope) return; sel.appendChild(el("option", { value: s.id }, (s.kind === "shared" ? "🏢 " : "🤖 ") + esc(s.name))); });
      $("#lcX", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      $("#lcOk", dlg).onclick = function () {
        $("#lcOk", dlg).disabled = true;
        api("/v1/library/copy", { method: "POST", body: { fromScope: cur.scope, path: rel, toScope: sel.value, toDir: $("#lcDir", dlg).value.trim() } })
          .then(function (r) { dlg.close(); dlg.remove(); toast("Đã sao chép tới " + r.path); loadScopes(); })
          .catch(function (er) { $("#lcOk", dlg).disabled = false; $("#lcMsg", dlg).innerHTML = '<span class="err">' + esc(er.message) + "</span>"; });
      };
    }
    function preview(scope, rel, e, ro) {
      var ext = extOf(e.name), url = libFileUrl(scope.id, rel, false);
      if (libIsEditable(e.name) && e.size <= 2 * 1024 * 1024) { libOpenText(scope.id, rel, e.name, !!ro, function () { loadDir(); }); return; }
      if (LIB_DOC_PREVIEW.indexOf(ext) >= 0) { libDocPreview(scope.id, rel, libFileUrl(scope.id, rel, true)); return; }
      if (LIB_IMG.indexOf(ext) >= 0) {
        var d = el("dialog", { style: "padding:12px;max-width:92vw" });
        d.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>' + esc(e.name) + '</b><button class="ghost sm" id="pvX">Đóng</button></div><img src="' + url + '" alt="" style="max-width:86vw;max-height:78vh;display:block;border-radius:8px">';
        document.body.appendChild(d); d.showModal(); $("#pvX", d).onclick = function () { d.close(); d.remove(); };
        return;
      }
      if (ext === "pdf") { window.open(url, "_blank"); return; }
      if (LIB_TEXT.indexOf(ext) >= 0 && e.size <= 300 * 1024) {
        fetch(libFileUrl(scope.id, rel, true)).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }).then(function (t) {
          var d2 = el("dialog", { style: "padding:12px;width:820px;max-width:92vw" });
          d2.innerHTML = '<div class="row" style="justify-content:space-between;margin-bottom:8px"><b>' + esc(e.name) + '</b><button class="ghost sm" id="pvX">Đóng</button></div><pre style="max-height:70vh;overflow:auto;white-space:pre-wrap;font-size:.8rem;margin:0"></pre>';
          d2.querySelector("pre").textContent = t;
          document.body.appendChild(d2); d2.showModal(); $("#pvX", d2).onclick = function () { d2.close(); d2.remove(); };
        }).catch(function (er) { toast(er.message, 1); });
        return;
      }
      window.open(libFileUrl(scope.id, rel, true), "_blank");
    }
    function uploadFiles(files) {
      var list = Array.prototype.slice.call(files || []).map(function (x) { return x && x.file ? x : { file: x, rel: x.name }; }); if (!list.length) return;
      var i = 0, ok = 0, scopeAtStart = cur.scope, pathAtStart = cur.path;
      function next(overwrite) {
        if (i >= list.length) {
          msg("Đã tải lên " + ok + "/" + list.length + " file");
          loadScopes().then(function () { if (cur.scope === scopeAtStart && cur.view === "files") loadDir(); }, function () {});
          return;
        }
        var f = list[i].file;
        if (info && f.size > info.maxFileBytes) { toast(f.name + ": vượt " + fmtSize(info.maxFileBytes) + "/file", 1); i++; return next(false); }
        msg("Đang tải " + (i + 1) + "/" + list.length + ": " + list[i].rel + "…");
        var path = (pathAtStart ? pathAtStart + "/" : "") + list[i].rel;
        fetch(libApi(scopeAtStart, "/file?path=" + encodeURIComponent(path) + (overwrite ? "&overwrite=1" : "")), { method: "PUT", headers: { "content-type": "application/octet-stream" }, body: f })
          .then(function (r) { return r.text().then(function (t) { var jj = {}; try { jj = JSON.parse(t); } catch (e2) {} return { r: r, j: jj }; }); })
          .then(function (x) {
            if (x.r.status === 409 && x.j.exists && !overwrite) {
              if (confirm("«" + x.j.name + "» đã có trong thư mục này. Ghi đè bằng bản mới? (bản cũ vào thùng rác)")) return next(true);
              i++; return next(false);
            }
            if (!x.r.ok) toast(f.name + ": " + (x.j.error || ("HTTP " + x.r.status)), 1); else ok++;
            i++; next(false);
          })
          .catch(function (er) { toast(f.name + ": " + er.message, 1); i++; next(false); });
      }
      next(false);
    }
    function loadTrash() {
      var s = scopeInfo(cur.scope) || { id: cur.scope, name: "" };
      right.innerHTML = '<span class="muted">đang tải…</span>';
      api(libApi(cur.scope, "/trash")).then(function (j) {
        right.innerHTML = "";
        var h = el("div", { "class": "row", style: "justify-content:space-between;align-items:center" });
        h.innerHTML = '<h3 style="margin:0">🗑 Thùng rác — ' + esc(s.name) + '</h3><button class="ghost sm" id="trBack">← Về thư viện</button>';
        right.appendChild(h);
        $("#trBack", h).onclick = function () { cur.view = "files"; loadDir(); };
        right.appendChild(el("div", { "class": "muted", style: "font-size:.8rem;margin:6px 0 10px" }, "Mục đã xóa hoặc bị ghi đè được giữ " + j.keepDays + " ngày rồi tự xóa hẳn."));
        if (!j.items.length) { right.appendChild(el("div", { "class": "muted", style: "padding:20px;text-align:center" }, "(thùng rác trống)")); return; }
        right.appendChild(table(["Mục", "Kích thước", "Xóa lúc", "Lý do", ""], j.items, function (it) {
          var tr = el("tr");
          tr.innerHTML = "<td>" + (it.type === "dir" ? "📁 " : fileIcon(it.name) + " ") + esc(it.path) + "</td><td>" + fmtSize(it.size) + '</td><td class="muted" style="font-size:.8rem">' + esc(String(it.deletedAt).slice(0, 16).replace("T", " ")) + '</td><td class="muted" style="font-size:.8rem">' + esc(it.reason || "") + "</td>";
          var td = el("td", { "class": "lib-acts" });
          var rb = el("button", { "class": "ghost sm" }, "↩ Khôi phục");
          rb.onclick = function () { api(libApi(cur.scope, "/trash/" + it.id + "/restore"), { method: "POST" }).then(function (r) { toast("Đã khôi phục: " + r.path); loadTrash(); loadScopes(); }).catch(function (er) { toast(er.message, 1); }); };
          var xb = el("button", { "class": "ghost sm" }, "Xóa hẳn");
          xb.onclick = function () { if (!confirm("Xóa vĩnh viễn «" + it.path + "»? Không khôi phục được nữa.")) return; api(libApi(cur.scope, "/trash/" + it.id), { method: "DELETE" }).then(function () { loadTrash(); }).catch(function (er) { toast(er.message, 1); }); };
          td.appendChild(rb); td.appendChild(xb); tr.appendChild(td); return tr;
        }));
      }).catch(function (e) { right.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    loadScopes().then(function () { if (!scopeInfo(cur.scope)) cur.scope = "shared"; drawScopes(); loadDir(); }, function () {});
  };

  // ===== Inbox Zalo cá nhân (0031): nhiều người cùng trực, realtime qua SSE =====
  function ibxTime(iso) {
    if (!iso) return "";
    var d = new Date(iso), now = new Date();
    var hm = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
    return d.toDateString() === now.toDateString() ? hm : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }) + " " + hm;
  }
  function ibxNl(s) { return esc(s).split(String.fromCharCode(10)).join("<br>"); }
  function ibxInitial(name) { var n = String(name || "?").trim(); return esc((n.split(" ").pop() || "?").charAt(0).toUpperCase() || "?"); }
  var IBX_PLATFORM_ICON = { zalo_personal: "🟦 Zalo", whatsapp_personal: "🟩 WhatsApp", facebook: "🔵 Facebook", instagram: "🟣 Instagram", zalo: "🔷 Zalo OA" };
  var IBX_SRC = { agent: "🤖 AI", web: "👤 Nhân viên", app: "📱 Điện thoại", mcp: "🔌 Ứng dụng AI", api: "🔌 API" };
  var IBX_RX = [["heart", "/-heart", "❤️"], ["like", "/-strong", "👍"], ["haha", ":>", "😆"], ["wow", ":o", "😮"], ["cry", ":-((", "😢"], ["angry", ":-h", "😡"]];
  function ibxRxEmoji(icon) { for (var i = 0; i < IBX_RX.length; i++) if (IBX_RX[i][1] === icon) return IBX_RX[i][2]; return icon && icon.charCodeAt(0) > 127 ? icon : "💬"; }
  var IBX_RX_SRC = { web: "nhân viên", auto: "tự thả", mcp: "ứng dụng AI", app: "điện thoại", zalo: "", peer: "" };

  PAGES.inbox = function () {
    var m = page("Inbox", "Nhiều người cùng xem và trả lời khách trên Zalo cá nhân, WhatsApp cá nhân, Zalo OA, Fanpage Facebook, Instagram. Nhân viên trả lời (ở đây hoặc trên điện thoại / trang Chat của Zalo OA / Meta Business Suite) thì AI tự tạm im trong hội thoại đó.");
    m.className = "fill pad";
    var touch = (function () { try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } })();
    var mobile = function () { return window.matchMedia("(max-width: 760px)").matches; };
    var S = { channels: [], canManage: false, ch: null, threads: [], cur: null, msgs: [], filter: "", kind: "", img: null, es: null, bulk: false, sel: {} };
    var top = el("div", { "class": "row ibx-top" });
    top.innerHTML = '<select id="ibxCh" style="max-width:260px"></select><span id="ibxSt" class="muted"></span><span class="sp" style="flex:1"></span>' +
      '<button class="ghost sm" id="ibxBulk" style="display:none" title="Chọn nhiều hội thoại để giao cho nhân viên">👥<span class="tx"> Phân công</span></button><button class="ghost sm" id="ibxNew" title="Nhắn tin mới">＋<span class="tx"> Nhắn tin mới</span></button><button class="ghost sm" id="ibxSync" style="display:none" title="Đồng bộ danh bạ">🔄<span class="tx"> Đồng bộ danh bạ</span></button><button class="ghost sm" id="ibxSet" style="display:none" title="Cài đặt">⚙️<span class="tx"> Cài đặt</span></button>';
    m.appendChild(top);
    var wrap = el("div", { "class": "ibx" });
    wrap.innerHTML = '<div class="ibx-list"><div class="row" style="padding:8px"><input id="ibxQ" placeholder="Tìm tên, uid, SĐT…"><select id="ibxKind" style="flex:0 0 auto;min-width:0"><option value="">Tất cả</option><option value="direct">Cá nhân</option><option value="group">Nhóm</option><option value="unread">Chưa đọc</option><option value="unassigned" hidden>Chưa phân công</option><option value="mine" hidden>Giao cho tôi</option></select></div><div id="ibxBulkBar" class="row" style="display:none;padding:0 8px 8px;gap:6px"></div><div id="ibxThreads" class="ibx-threads"></div></div>' +
      '<div class="ibx-chat"><div id="ibxHead" class="ibx-head muted">Chọn một hội thoại bên trái.</div><div id="ibxMsgs" class="ibx-msgs"></div>' +
      '<div class="ibx-compose" id="ibxCompose" style="display:none"><div id="ibxImg"></div><div class="ibx-box"><button class="ib" type="button" id="ibxAttach" title="Gửi ảnh / tệp">🖼️</button><input type="file" id="ibxFile" accept="image/png,image/jpeg,image/gif,image/webp" hidden><textarea id="ibxText" rows="1" enterkeyhint="send" placeholder="Nhập tin nhắn…"></textarea><button class="snd" id="ibxSend" title="Gửi" aria-label="Gửi">➤</button></div></div></div>';
    $("#ibxText", wrap).placeholder = touch ? "Nhập tin nhắn…" : "Nhập tin nhắn… (Enter gửi, Shift+Enter xuống dòng, dán ảnh trực tiếp)";
    m.appendChild(wrap);

    function stopEs() { if (S.es) { try { S.es.close(); } catch (e) {} S.es = null; } }
    state.pageCleanup = function () { stopEs(); window.removeEventListener("popstate", onPop); if (window.visualViewport) window.visualViewport.removeEventListener("resize", keepBottom); };
    // Bàn phím ảo bật/tắt: giữ tin cuối trong tầm mắt nếu đang ở đáy
    var keepBottom = function () { var b = $("#ibxMsgs"); if (b && b.scrollHeight - b.scrollTop - b.clientHeight < 160) b.scrollTop = b.scrollHeight; };
    if (window.visualViewport) window.visualViewport.addEventListener("resize", keepBottom);

    function chInfo() { for (var i = 0; i < S.channels.length; i++) if (S.channels[i].id === S.ch) return S.channels[i]; return null; }
    // Tính năng của kênh (Fanpage/Instagram: không nhóm, không nhắn mới, không đồng bộ danh bạ)
    function caps() { var c = chInfo(); return (c && c.capabilities) || { groups: true, phoneLookup: true, syncContacts: true, reactions: true, newConversation: true, mcp: true }; }
    function isMetaCh() { var c = chInfo(); return !!(c && isMetaKind(c.kind)); }
    function isPostThread() { return !!(S.cur && String(S.cur.threadId).indexOf("post:") === 0); }
    // Phân công hội thoại: scope "assigned" = nhân viên chỉ thấy hội thoại được giao
    function chScope() { var c = chInfo(); return (c && c.scope) || "all"; }
    function asgNames(t) { return (t.assignees || []).map(function (a) { return a.name; }).join(", "); }
    function asgBadge(t) { return S.canManage && (t.assignees || []).length ? ' <span class="pill" style="font-size:.7rem" title="Người phụ trách">👤 ' + esc(asgNames(t)) + "</span>" : ""; }
    function renderStatus() {
      var c = chInfo(), st = $("#ibxSt");
      if (!c) { st.innerHTML = ""; return; }
      st.innerHTML = (c.connected ? (c.warning ? '<span class="pill err">⚠ chỉ nhận được tin</span> <span class="err">' + esc(c.warning) + "</span> " : '<span class="pill ok">đã kết nối</span> ') + esc(c.account ? c.account.name : "") : '<span class="pill err">chưa kết nối</span> <span class="muted">— quản trị vào Channels → ' + (isMetaKind(c.kind) ? "Kết nối Trang" : c.kind === "zalo" ? "Kết nối OA" : "Kết nối QR") + "</span>") +
        (c.inbox ? "" : ' · <span class="err">đang TẮT lưu nội dung</span>') +
        (c.mcpReadMessages ? ' · <span class="pill" title="Ứng dụng AI bên ngoài (MCP) được đọc hội thoại của kênh này">🔓 AI ngoài đọc được tin</span>' : "") +
        (c.agentReply === false ? ' · <span class="pill" title="Channels → Sửa → Agent tự trả lời">🤖 AI đang tắt</span>' : "") +
        (c.autoReaction ? ' · <span class="pill" title="Tự thả cảm xúc khi khách nhắn">' + (c.autoReaction === "like" ? "👍" : "❤️") + " tự thả</span>" : "") +
        (c.autoAssign && S.canManage ? ' · <span class="pill" title="Khách mới nhắn riêng được chia lần lượt cho nhân viên (Cài đặt Inbox)">🔁 tự chia khách mới</span>' : "") +
        (c.scope === "assigned" ? ' · <span class="pill" title="Bạn chỉ thấy các hội thoại quản trị giao cho bạn">👤 chỉ hội thoại được giao</span>' : "");
      var cp = caps();
      $("#ibxSync").style.display = S.canManage && cp.syncContacts !== false ? "" : "none";
      $("#ibxNew").style.display = cp.newConversation !== false && chScope() !== "assigned" ? "" : "none";
      $("#ibxBulk").style.display = S.canManage ? "" : "none";
      $("#ibxSet").style.display = isAdmin() ? "" : "none";
      var kSel = $("#ibxKind"), gOpt = kSel.querySelector('option[value="group"]'), dOpt = kSel.querySelector('option[value="direct"]');
      if (gOpt) { gOpt.hidden = cp.groups === false && !cp.comments; gOpt.textContent = cp.comments ? "Bình luận" : "Nhóm"; }
      if (dOpt) { dOpt.hidden = cp.groups === false && !cp.comments; dOpt.textContent = cp.comments ? "Tin nhắn" : "Cá nhân"; }
      $("#ibxQ").placeholder = isMetaKind(c.kind) || c.kind === "zalo" ? "Tìm tên khách…" : "Tìm tên, uid, SĐT…";
      var uOpt = kSel.querySelector('option[value="unassigned"]'), mOpt = kSel.querySelector('option[value="mine"]');
      if (uOpt) uOpt.hidden = !S.canManage;
      if (mOpt) mOpt.hidden = S.canManage || chScope() !== "all";
    }
    function aiBadge(t) {
      if (t.aiMode === "off") return '<span title="Đã tắt AI cho hội thoại này">🚫</span>';
      if (t.pausedUntil && new Date(t.pausedUntil).getTime() > Date.now()) return '<span title="AI đang tạm dừng vì nhân viên vừa trả lời">⏸️</span>';
      return "";
    }
    function threadItem(t) {
      var a = el("div", { "class": "ibx-item" + (S.cur && S.cur.threadId === t.threadId ? " active" : "") });
      a.innerHTML = '<div class="ibx-av' + (t.kind === "group" ? " grp" : "") + '">' + (t.avatar ? '<img src="' + esc(t.avatar) + '" referrerpolicy="no-referrer" alt="">' : ibxInitial(t.contactAlias || t.name)) + '</div>' +
        '<div class="ibx-mid"><div class="ibx-nm">' + (t.kind === "group" ? "👥 " : "") + esc(t.contactAlias || t.name || t.threadId) + " " + aiBadge(t) + asgBadge(t) + '</div>' + (t.contactAlias && t.name && t.contactAlias !== t.name ? '<div class="ibx-last">Zalo: ' + esc(t.name) + '</div>' : '') + '<div class="ibx-last">' + esc(t.lastMessage || (t.isContact ? "(chưa có tin nhắn)" : "")) + "</div></div>" +
        '<div class="ibx-meta"><div>' + esc(ibxTime(t.lastMessageAt)) + "</div>" + (t.unreadCount ? '<span class="ibx-badge">' + t.unreadCount + "</span>" : "") + "</div>";
      a.onclick = function () { openThread(t); };
      if (S.bulk) {
        // Chế độ chọn nhiều để phân công: bấm vào dòng = tick / bỏ tick
        var cb = el("input", { type: "checkbox", tabindex: "-1", style: "width:auto;margin-right:8px;pointer-events:none" });
        cb.checked = !!S.sel[t.threadId];
        a.insertBefore(cb, a.firstChild);
        a.onclick = function () { if (S.sel[t.threadId]) delete S.sel[t.threadId]; else S.sel[t.threadId] = 1; renderBulk(); renderThreads(); };
      }
      return a;
    }
    function renderBulk() {
      var bar = $("#ibxBulkBar"); if (!bar) return;
      bar.style.display = S.bulk ? "" : "none";
      if (!S.bulk) { bar.innerHTML = ""; return; }
      var n = Object.keys(S.sel).length;
      bar.innerHTML = '<span class="muted" style="flex:1;font-size:.85rem">Đã chọn ' + n + ' hội thoại</span><button class="sm" id="ibxBulkGo">Giao cho…</button><button class="ghost sm" id="ibxBulkX">Xong</button>';
      $("#ibxBulkGo").disabled = !n;
      $("#ibxBulkGo").onclick = function () { openAssign(Object.keys(S.sel), null); };
      $("#ibxBulkX").onclick = function () { S.bulk = false; S.sel = {}; renderBulk(); renderThreads(); };
    }
    // Hộp phân công: cur = người đang phụ trách (1 hội thoại) hoặc null (giao nhiều hội thoại)
    function openAssign(ids, cur) {
      api("/v1/inbox/" + S.ch + "/staff").then(function (j) {
        var staff = j.staff || [], multi = !cur;
        var curIds = (cur || []).map(function (a) { return a.userId; });
        var dlg = el("dialog", { style: "width:480px;padding:20px" });
        dlg.innerHTML = "<h3 style='margin:0 0 8px'>Phân công " + (ids.length > 1 ? ids.length + " hội thoại" : "hội thoại") + "</h3>" +
          (staff.length
            ? '<div class="muted" style="margin-bottom:8px">Tick nhân viên phụ trách. Nhân viên ở chế độ “Chỉ hội thoại được giao” chỉ thấy và trả lời được hội thoại giao cho mình; quản trị và vận hành luôn thấy tất cả.</div><div id="asList" class="agent-checks"></div>' +
              (multi
                ? '<label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem;margin-top:10px"><input type="radio" name="asMode" value="add" checked style="width:auto"> Giao thêm (giữ người đang phụ trách)</label><label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem"><input type="radio" name="asMode" value="set" style="width:auto"> Thay toàn bộ người phụ trách (không tick ai = bỏ phân công)</label>'
                : '<div class="muted" style="margin-top:8px">Không tick ai = bỏ phân công.</div>')
            : '<div class="muted">Kênh này chưa có nhân viên nào để giao. Vào <a href="#/users">Người dùng</a> → Sửa nhân viên (vai trò ' + esc(ROLE_LABELS.member || "member") + ') → tick kênh này và chọn “Chỉ hội thoại được giao”.</div>') +
          '<div id="asMsg" style="margin-top:8px"></div><div class="dialog-actions"><button class="ghost" id="asX">' + (staff.length ? "Hủy" : "Đóng") + "</button>" + (staff.length ? '<button id="asOk">Lưu</button>' : "") + "</div>";
        document.body.appendChild(dlg);
        staff.forEach(function (u) {
          var lb = el("label"), cb = el("input", { type: "checkbox", value: u.userId });
          if (curIds.indexOf(u.userId) >= 0) cb.checked = true;
          lb.appendChild(cb);
          lb.appendChild(document.createTextNode(u.name + (u.scope === "assigned" ? "" : " (thấy mọi hội thoại)") + (u.isActive ? "" : " (đã khóa)") + " · đang giữ " + u.assignedCount));
          $("#asList", dlg).appendChild(lb);
        });
        $("#asX", dlg).onclick = function () { dlg.close(); dlg.remove(); };
        if ($("#asOk", dlg)) $("#asOk", dlg).onclick = function () {
          var userIds = Array.prototype.map.call(dlg.querySelectorAll("#asList input:checked"), function (x) { return x.value; });
          var mode = "set";
          if (multi) { var r = dlg.querySelector('input[name="asMode"]:checked'); mode = r ? r.value : "add"; }
          if (mode === "add" && !userIds.length) { $("#asMsg", dlg).innerHTML = '<span class="err">Chọn ít nhất một nhân viên</span>'; return; }
          $("#asOk", dlg).disabled = true;
          api("/v1/inbox/" + S.ch + "/assign", { method: "POST", body: { threadIds: ids, userIds: userIds, mode: mode } }).then(function () {
            dlg.close(); dlg.remove(); toast(userIds.length ? "Đã phân công" : "Đã bỏ phân công");
            if (multi) { S.sel = {}; renderBulk(); }
            loadThreads(syncCur);
          }).catch(function (e) { $("#asOk", dlg).disabled = false; $("#asMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
        };
        dlg.showModal();
      }).catch(function (e) { toast(e.message, true); });
    }
    // Sau khi danh sách tải lại: cập nhật hội thoại đang mở; người bị giới hạn mất quyền thì đóng lại
    function syncCur() {
      if (!S.cur) return;
      var t = S.threads.filter(function (x) { return x.threadId === S.cur.threadId; })[0];
      if (t) { S.cur = t; renderHead(); return; }
      if (chScope() === "assigned") { S.cur = null; S.msgs = []; closeThread(); renderHead(); $("#ibxMsgs").innerHTML = ""; $("#ibxCompose").style.display = "none"; }
    }
    function renderThreads() {
      var box = $("#ibxThreads"); box.innerHTML = "";
      if (!S.threads.length) { box.innerHTML = '<div class="muted" style="padding:12px">' + (S.filter ? "Không tìm thấy." : chScope() === "assigned" ? "Chưa có hội thoại nào được giao cho bạn. Quản trị giao hội thoại thì sẽ hiện ở đây." : S.kind === "unassigned" ? "Không còn hội thoại nào chưa phân công." : "Chưa có hội thoại nào. Tin nhắn mới tới tài khoản sẽ tự hiện ở đây.") + "</div>"; return; }
      S.threads.forEach(function (t) { box.appendChild(threadItem(t)); });
    }
    function loadThreads(done) {
      if (!S.ch) return;
      var k = S.kind, qs = "?limit=200" + (S.filter ? "&q=" + encodeURIComponent(S.filter) : "") + (k === "direct" || k === "group" ? "&kind=" + k : "") + (k === "unread" ? "&unread=1" : "") + (k === "unassigned" ? "&assign=none" : "") + (k === "mine" ? "&assign=mine" : "");
      api("/v1/inbox/" + S.ch + "/threads" + qs).then(function (j) { S.threads = j.threads || []; renderThreads(); if (typeof done === "function") done(); })
        .catch(function (e) { $("#ibxThreads").innerHTML = '<div class="err" style="padding:12px">' + esc(e.message) + "</div>"; });
    }
    function msgBody(x) {
      var md = x.media || {}, h = "";
      var src = md.file ? "/v1/inbox/" + S.ch + "/file?p=" + encodeURIComponent(md.file) : (md.url || "");
      if (x.contentType === "photo") h += src ? '<a href="' + esc(src) + '" target="_blank" rel="noopener noreferrer"><img class="ibx-photo" src="' + esc(src) + '" referrerpolicy="no-referrer" alt="ảnh" loading="lazy"></a>' : "[Hình ảnh]";
      else if (x.contentType === "sticker") h += md.url ? '<img class="ibx-sticker" src="' + esc(md.url) + '" referrerpolicy="no-referrer" alt="sticker">' : "[Sticker]";
      else if (x.contentType === "file") h += src ? '<a href="' + esc(src) + '" target="_blank" rel="noopener noreferrer">📎 ' + esc(md.name || "Tệp") + "</a>" : "📎 " + esc(md.name || "Tệp");
      else if (x.contentType === "voice") h += md.url ? '<audio controls preload="none" src="' + esc(md.url) + '"></audio>' : md.file ? '<a href="' + esc(src) + '" target="_blank" rel="noopener noreferrer">🎤 Tin nhắn thoại (tải về)</a>' : "[Tin nhắn thoại]";
      else if (x.contentType === "video") h += (md.url || md.file) ? '<a href="' + esc(md.url || src) + '" target="_blank" rel="noopener noreferrer">🎬 Xem video</a>' : "[Video]";
      else if (x.contentType === "link" && md.url) h += '<a href="' + esc(md.url) + '" target="_blank" rel="noopener noreferrer">🔗 ' + esc(md.url) + "</a>";
      else if (x.contentType === "other" && !x.text) h += '<span class="muted">[Nội dung chưa hỗ trợ hiển thị]</span>';
      var text = x.contentType === "link" ? String(x.text || "").split(String.fromCharCode(10)).filter(function (l) { return l !== md.url; }).join(String.fromCharCode(10)) : x.text;
      if (text) h += (h ? '<div style="margin-top:4px">' : "<div>") + ibxNl(text) + "</div>";
      return h;
    }
    function msgEl(x) {
      var out = x.direction === "out";
      var who = out ? (x.source === "web" ? "👤 " + (x.webUserName || "Nhân viên") : (IBX_SRC[x.source] || "")) : (S.cur && S.cur.kind === "group" ? x.senderName : "");
      // Trả lời ngoài PenAI (Meta Business Suite, ứng dụng khác) — ghi rõ nguồn
      if (out && x.source === "app" && x.meta && x.meta.via) who = "🧑‍💼 Người trả lời qua " + x.meta.via;
      if (out && x.source === "mcp" && x.webUserName) who = "🔌 Ứng dụng AI (" + x.webUserName + ")";
      var q = x.meta && x.meta.quote && x.meta.quote.text ? '<div class="ibx-quote">↪ ' + esc(x.meta.quote.text) + "</div>" : "";
      var d = el("div", { "class": "ibx-msg " + (out ? "out" : "in"), "data-id": x.id });
      d.innerHTML = (who ? '<div class="ibx-who">' + esc(who) + "</div>" : "") + '<div class="ibx-bubble">' + q + msgBody(x) + "</div>" + rxHtml(x) + '<div class="ibx-time">' + esc(ibxTime(x.sentAt)) + "</div>";
      // Bình luận của khách: trả lời công khai / nhắn riêng
      if (!out && x.meta && x.meta.commentId && isPostThread()) {
        var cb = el("div", { "class": "row", style: "gap:4px;margin-top:2px" });
        var b1 = el("button", { type: "button", "class": "ghost sm" }, "↩ Trả lời");
        b1.onclick = function (e) { e.stopPropagation(); setReply(x, false); };
        var b2 = el("button", { type: "button", "class": "ghost sm" }, "✉ Nhắn riêng");
        b2.onclick = function (e) { e.stopPropagation(); setReply(x, true); };
        cb.appendChild(b1); cb.appendChild(b2); d.appendChild(cb);
      }
      if (x.canReact && !out) {
        var mine = myReaction(x);
        var bar = el("div", { "class": "ibx-react" });
        IBX_RX.forEach(function (r) {
          var b = el("button", { type: "button", title: r[0], "class": mine === r[1] ? "mine" : "" }, r[2]);
          b.onclick = function (e) { e.stopPropagation(); react(x, mine === r[1] ? "none" : r[0]); };
          bar.appendChild(b);
        });
        d.appendChild(bar);
      }
      return d;
    }
    function myId() { var c = chInfo(); return c && c.account ? String(c.account.id) : ""; }
    function myReaction(x) { var me = myId(), r = (x.reactions || []).filter(function (y) { return y.reactorId === me; })[0]; return r ? r.icon : ""; }
    function rxHtml(x) {
      var list = x.reactions || [];
      if (!list.length) return "";
      return '<div class="ibx-rx">' + list.map(function (r) {
        var who = r.reactorName || r.reactorId, src = IBX_RX_SRC[r.source] || "";
        if (r.webUserName && (r.source === "web" || r.source === "mcp")) src += " " + r.webUserName;
        return '<span title="' + esc(who + (src ? " (" + src.trim() + ")" : "")) + '">' + ibxRxEmoji(r.icon) + "</span>";
      }).join("") + "</div>";
    }
    function react(x, key) {
      api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(S.cur.threadId) + "/messages/" + x.id + "/react", { method: "POST", body: { reaction: key } })
        .catch(function (e) { toast(e.message, true); });
    }
    function replaceMsg(x) {
      var node = document.querySelector('.ibx-msg[data-id="' + x.id + '"]');
      if (node) node.parentNode.replaceChild(msgEl(x), node);
    }
    function renderHead() {
      var t = S.cur, h = $("#ibxHead");
      if (!t) { h.innerHTML = "Chọn một hội thoại bên trái."; return; }
      var paused = t.pausedUntil && new Date(t.pausedUntil).getTime() > Date.now();
      h.className = "ibx-head";
      h.innerHTML = '<button class="ibx-back" id="ibxBack" type="button" aria-label="Quay lại danh sách">‹</button><div style="flex:1;min-width:0;overflow:hidden"><b>' + (t.kind === "group" ? "👥 " : "👤 ") + esc(t.contactAlias || t.name || t.threadId) + '</b>' + (t.contactAlias && t.name && t.contactAlias !== t.name ? '<div class="muted">Zalo: ' + esc(t.name) + '</div>' : '') + ' <span class="muted">' + (String(t.threadId).indexOf("post:") === 0 ? "bình luận bài viết · bấm ↩ Trả lời / ✉ Nhắn riêng ở từng bình luận; gõ thẳng = bình luận vào bài" : (t.kind === "group" ? "nhóm" : "cá nhân") + " · " + (isMetaCh() ? (chInfo().kind === "instagram" ? "IGSID" : "PSID") : "uid") + " <code>" + esc(t.threadId) + "</code>") + (t.phone ? " · " + esc(t.phone) : "") + "</span></div>" +
        '<div class="row" style="gap:6px"><span class="muted">AI trả lời:</span><select id="ibxAi" style="padding:3px 6px"><option value="auto">Theo cấu hình kênh</option><option value="off">Tắt cho hội thoại này</option></select>' +
        (paused ? '<span class="pill">⏸️ tạm dừng tới ' + esc(ibxTime(t.pausedUntil)) + '</span><button class="ghost sm" id="ibxResume">Cho AI trả lời lại</button>' : "") +
        (S.canManage ? '<button class="ghost sm" id="ibxAsg" title="Giao hội thoại này cho nhân viên">👥 ' + ((t.assignees || []).length ? esc(asgNames(t)) : "Phân công") + "</button>" : "") + "</div>";
      var ab = $("#ibxAsg"); if (ab) ab.onclick = function () { openAssign([t.threadId], S.cur ? S.cur.assignees || [] : []); };
      $("#ibxBack").onclick = function () { if (history.state && history.state.ibx) history.back(); else closeThread(); };
      $("#ibxAi").value = t.aiMode || "auto";
      $("#ibxAi").onchange = function () { setAi({ mode: this.value }); };
      var r = $("#ibxResume"); if (r) r.onclick = function () { setAi({ resume: true }); };
    }
    function setAi(body) {
      api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(S.cur.threadId) + "/ai", { method: "PUT", body: body })
        .then(function (j) { if (j.thread) { S.cur = j.thread; mergeThread(j.thread); renderHead(); } toast("Đã cập nhật"); })
        .catch(function (e) { toast(e.message, true); });
    }
    function renderMsgs(keepScroll) {
      var box = $("#ibxMsgs"), old = box.scrollHeight - box.scrollTop;
      box.innerHTML = "";
      if (S.msgs.length >= 50) { var more = el("button", { "class": "ghost sm", style: "display:block;margin:6px auto" }, "Tải tin cũ hơn"); more.onclick = loadOlder; box.appendChild(more); }
      if (!S.msgs.length) box.appendChild(el("div", { "class": "muted", style: "padding:16px;text-align:center" }, "Chưa có tin nhắn được lưu (hệ thống chỉ lưu từ lúc kết nối). Gửi tin đầu tiên ở ô bên dưới."));
      S.msgs.forEach(function (x) { box.appendChild(msgEl(x)); });
      box.scrollTop = keepScroll ? box.scrollHeight - old : box.scrollHeight;
    }
    function loadOlder() {
      if (!S.msgs.length) return;
      api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(S.cur.threadId) + "/messages?limit=50&before=" + S.msgs[0].id).then(function (j) {
        S.msgs = (j.messages || []).concat(S.msgs); renderMsgs(true);
      }).catch(function (e) { toast(e.message, true); });
    }
    function closeThread() { wrap.classList.remove("open"); }
    var onPop = function () { if (wrap.classList.contains("open")) closeThread(); };
    window.addEventListener("popstate", onPop);
    function openThread(t) {
      if (mobile() && !wrap.classList.contains("open")) { try { history.pushState({ ibx: 1 }, "", location.hash); } catch (e) {} }
      wrap.classList.add("open");
      S.cur = t; S.img = null; S.file = null; S.reply = null; renderImg();
      Array.prototype.forEach.call(document.querySelectorAll(".ibx-item"), function (n) { n.classList.remove("active"); });
      renderThreads(); renderHead();
      $("#ibxCompose").style.display = "";
      $("#ibxMsgs").innerHTML = '<div class="muted" style="padding:16px">Đang tải…</div>';
      api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(t.threadId) + "/messages?limit=50").then(function (j) {
        if (!S.cur || S.cur.threadId !== t.threadId) return;
        if (j.thread) { S.cur = j.thread; renderHead(); }
        S.msgs = j.messages || []; renderMsgs(false);
      }).catch(function (e) { $("#ibxMsgs").innerHTML = '<div class="err" style="padding:16px">' + esc(e.message) + "</div>"; });
      if (t.unreadCount) {
        api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(t.threadId) + "/read", { method: "POST", body: {} }).catch(function () {});
        t.unreadCount = 0; renderThreads();
      }
      try { $("#ibxText").focus({ preventScroll: true }); } catch (e) { $("#ibxText").focus(); }
    }
    function mergeThread(t) {
      var i; for (i = 0; i < S.threads.length; i++) if (S.threads[i].threadId === t.threadId) break;
      if (i < S.threads.length) S.threads.splice(i, 1);
      if (S.kind === "unread" && !t.unreadCount) { renderThreads(); return; }
      if ((S.kind === "direct" || S.kind === "group") && t.kind !== S.kind) { renderThreads(); return; }
      if (S.kind === "unassigned" && (t.assignees || []).length) { renderThreads(); return; }
      S.threads.unshift(t); renderThreads();
    }
    function setReply(x, priv) {
      S.reply = { id: x.id, name: x.senderName || "", text: x.text || "", priv: priv };
      renderImg(); try { $("#ibxText").focus(); } catch (e) {}
    }
    function renderImg() {
      var b = $("#ibxImg");
      if (S.reply) {
        b.innerHTML = '<div class="row" style="margin-bottom:6px;gap:6px"><span class="pill">' + (S.reply.priv ? "✉ Nhắn riêng " : "↩ Trả lời công khai ") + esc(S.reply.name) + '</span><span class="muted" style="font-size:.8rem;flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">' + esc(S.reply.text) + '</span><button class="ghost sm" id="ibxReplyX">×</button></div>';
        $("#ibxReplyX").onclick = function () { S.reply = null; renderImg(); };
        return;
      }
      if (S.file) {
        b.innerHTML = '<div class="row" style="margin-bottom:6px"><span class="pill">📎 ' + esc(S.file.name) + '</span><button class="ghost sm" id="ibxFileX">Bỏ tệp</button></div>';
        $("#ibxFileX").onclick = function () { S.file = null; renderImg(); };
        return;
      }
      if (!S.img) { b.innerHTML = ""; return; }
      b.innerHTML = '<div class="row" style="margin-bottom:6px"><img src="' + S.img + '" style="max-height:90px;border-radius:8px"><button class="ghost sm" id="ibxImgX">Bỏ ảnh</button></div>';
      $("#ibxImgX").onclick = function () { S.img = null; renderImg(); };
    }
    function takeFile(f) {
      if (!f) return;
      if (!/^image[/](png|jpeg|gif|webp)$/.test(f.type) && caps().files && !isPostThread()) {
        if (f.size > 25 * 1024 * 1024) { toast("Tệp vượt 25 MB", true); return; }
        var fr = new FileReader(), forThread = S.cur;
        fr.onload = function () { if (S.cur !== forThread && (!S.cur || !forThread || S.cur.threadId !== forThread.threadId)) return; S.img = null; S.file = { name: f.name, data: String(fr.result) }; renderImg(); };
        fr.readAsDataURL(f); return;
      }
      if (!/^image[/](png|jpeg|gif|webp)$/.test(f.type)) { toast("Chỉ gửi ảnh PNG/JPEG/GIF/WEBP", true); return; }
      if (f.size > 10 * 1024 * 1024) { toast("Ảnh vượt 10 MB", true); return; }
      var r = new FileReader(); r.onload = function () { S.file = null; S.img = r.result; renderImg(); }; r.readAsDataURL(f);
    }
    $("#ibxAttach").onclick = function () { var i = $("#ibxFile"); if (caps().files && !isPostThread()) i.removeAttribute("accept"); else i.setAttribute("accept", "image/png,image/jpeg,image/gif,image/webp"); i.click(); };
    $("#ibxFile").onchange = function () { takeFile(this.files[0]); this.value = ""; };
    $("#ibxText").addEventListener("paste", function (e) {
      var items = (e.clipboardData && e.clipboardData.items) || [];
      for (var i = 0; i < items.length; i++) if (items[i].kind === "file" && items[i].type.indexOf("image/") === 0) { takeFile(items[i].getAsFile()); e.preventDefault(); return; }
    });
    function grow() { var ta = $("#ibxText"); ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 160) + "px"; }
    $("#ibxText").addEventListener("input", grow);
    $("#ibxText").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !touch && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(); } });
    // Điện thoại không có hover: chạm vào tin của khách để hiện thanh thả cảm xúc
    $("#ibxMsgs").addEventListener("click", function (e) {
      if (!touch) return;
      var mm = e.target.closest ? e.target.closest(".ibx-msg.in") : null;
      if (!mm || e.target.closest("a,button,audio")) return;
      var was = mm.classList.contains("rx-open");
      Array.prototype.forEach.call(document.querySelectorAll(".ibx-msg.rx-open"), function (x) { x.classList.remove("rx-open"); });
      if (!was) mm.classList.add("rx-open");
    });
    $("#ibxSend").onclick = send;
    function send() {
      if (!S.cur) return;
      var text = $("#ibxText").value, body = {};
      if (text.trim()) body.text = text;
      if (S.img) body.image = S.img;
      if (S.file && !body.image) body.file = S.file;
      if (!body.text && !body.image && !body.file) return;
      if (isPostThread()) {
        if (body.image || body.file) { toast("Bình luận chỉ gửi được chữ", true); return; }
        if (S.reply) { body.replyTo = S.reply.id; if (S.reply.priv) body.private = true; }
      }
      var btn = $("#ibxSend"); btn.disabled = true;
      var tid = S.cur.threadId;
      api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(tid) + "/send", { method: "POST", body: body }).then(function () {
        $("#ibxText").value = ""; grow(); S.img = null; S.file = null; S.reply = null; renderImg();
        // Tin mới tự về qua realtime; phòng khi mất kết nối realtime thì tải lại sau 2 giây
        setTimeout(function () { if (S.cur && S.cur.threadId === tid) api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(tid) + "/messages?limit=50").then(function (j) { if (S.cur && S.cur.threadId === tid && (j.messages || []).length !== S.msgs.length) { S.msgs = j.messages; renderMsgs(false); } }).catch(function () {}); }, 2000);
      }).catch(function (e) { toast(e.message, true); }).then(function () { btn.disabled = false; try { $("#ibxText").focus({ preventScroll: true }); } catch (e2) {} });
    }
    function connectEs() {
      stopEs();
      if (!window.EventSource) return;
      var es = new EventSource("/v1/inbox/events"); S.es = es;
      es.addEventListener("message", function (ev) {
        var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
        if (d.channelId !== S.ch) return;
        var isCur = S.cur && S.cur.threadId === d.thread.threadId;
        if (isCur) {
          if (!S.msgs.some(function (x) { return x.id === d.message.id; })) {
            S.msgs.push(d.message);
            var box = $("#ibxMsgs"), atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
            box.appendChild(msgEl(d.message)); if (atBottom || d.message.direction === "out") box.scrollTop = box.scrollHeight;
          }
          if (d.message.direction === "in" && document.visibilityState === "visible") { api("/v1/inbox/" + S.ch + "/threads/" + encodeURIComponent(d.thread.threadId) + "/read", { method: "POST", body: {} }).catch(function () {}); d.thread.unreadCount = 0; }
          S.cur = d.thread; renderHead();
        }
        if (!S.filter) mergeThread(d.thread);
      });
      es.addEventListener("thread", function (ev) {
        var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
        if (d.channelId !== S.ch) return;
        for (var i = 0; i < S.threads.length; i++) if (S.threads[i].threadId === d.thread.threadId) { S.threads[i] = d.thread; }
        renderThreads();
        if (S.cur && S.cur.threadId === d.thread.threadId) { S.cur = d.thread; renderHead(); }
      });
      // Phân công vừa đổi (giao tay hoặc tự chia) → tải lại danh sách
      es.addEventListener("assign", function (ev) {
        var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
        if (d.channelId === S.ch) loadThreads(syncCur);
      });
      es.addEventListener("message_update", function (ev) {
        var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
        if (d.channelId !== S.ch || !S.cur || S.cur.threadId !== d.threadId) return;
        S.msgs.forEach(function (x) { if (x.id === d.message.id) { x.canReact = d.message.canReact; x.meta = d.message.meta; } });
      });
      es.addEventListener("reaction", function (ev) {
        var d; try { d = JSON.parse(ev.data); } catch (e) { return; }
        if (d.channelId !== S.ch || !S.cur || S.cur.threadId !== d.threadId) return;
        S.msgs.forEach(function (x) { if (x.msgId === d.msgId) { x.reactions = d.reactions; replaceMsg(x); } });
      });
      es.addEventListener("contacts", function (ev) { var d; try { d = JSON.parse(ev.data); } catch (e) { return; } if (d.channelId === S.ch) toast("Đã đồng bộ " + d.count + " liên hệ/nhóm"); });
    }
    var qTimer = null;
    $("#ibxQ").oninput = function () { var v = this.value.trim(); clearTimeout(qTimer); qTimer = setTimeout(function () { S.filter = v; loadThreads(); }, 300); };
    $("#ibxKind").onchange = function () { S.kind = this.value; loadThreads(); };
    $("#ibxBulk").onclick = function () { S.bulk = !S.bulk; S.sel = {}; renderBulk(); renderThreads(); };
    $("#ibxCh").onchange = function () { S.ch = this.value; S.cur = null; S.msgs = []; S.bulk = false; S.sel = {}; renderBulk(); if (S.kind === "unassigned" || S.kind === "mine") { S.kind = ""; $("#ibxKind").value = ""; } closeThread(); renderStatus(); renderHead(); $("#ibxMsgs").innerHTML = ""; $("#ibxCompose").style.display = "none"; loadThreads(); };
    $("#ibxSync").onclick = function () {
      var b = this; b.disabled = true;
      api("/v1/inbox/" + S.ch + "/sync-contacts", { method: "POST", body: {} })
        .then(function (j) { toast("Đã đồng bộ " + j.friends + " bạn bè, " + j.groups + " nhóm"); setTimeout(loadThreads, 1500); })
        .catch(function (e) { toast(e.message, true); }).then(function () { b.disabled = false; });
    };
    $("#ibxSet").onclick = function () {
      var c = chInfo(); if (!c) return;
      var dlg = el("dialog", { style: "width:460px;padding:20px" });
      dlg.innerHTML = "<h3 style='margin:0 0 8px'>Cài đặt Inbox — " + esc(c.name) + "</h3>" +
        '<label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem"><input type="checkbox" id="isOn" style="width:auto"> Lưu nội dung tin nhắn (bật Inbox)</label>' +
        '<div class="muted" style="margin:4px 0 10px">Tắt thì tin mới không được lưu/hiện trong Inbox (tin cũ giữ nguyên). Lưu ý: bật là lưu cả tin riêng tư của tài khoản Zalo này.</div>' +
        '<label>AI tạm im bao nhiêu phút sau khi nhân viên trả lời (0 = không tạm dừng)</label><input id="isPause" type="number" min="0" max="1440" style="width:120px">' +
        '<label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem;margin-top:14px"><input type="checkbox" id="isAuto" style="width:auto"> Tự chia khách mới cho nhân viên (xoay vòng)</label>' +
        '<div class="muted" style="margin:4px 0 0">Mặc định TẮT — quản trị / vận hành tự giao bằng nút 👥 Phân công. Bật thì khách nhắn riêng mà chưa ai phụ trách được chia lần lượt cho các nhân viên đang ở chế độ “Chỉ hội thoại được giao” của kênh này (đặt ở Người dùng → Sửa). Nhóm và bình luận bài viết vẫn giao tay.</div>' +
        (c.kind === "zalo_personal" || caps().photoAi ? '<label style="margin-top:14px">Khi khách chỉ gửi ảnh</label><select id="isPhotoAck">' + (caps().photoAi ? '<option value="ai">AI xem ảnh và trả lời luôn</option>' : "") + '<option value="short">Xác nhận ngắn ở ảnh đầu</option><option value="off">Im lặng, chỉ lưu ảnh</option></select><div class="muted">Ảnh gửi tiếp trong vòng 30 giây không được xác nhận lặp. Có yêu cầu kèm ảnh thì AI xử lý bình thường.</div>' : '') +
        (caps().reactions !== false ? '<label style="margin-top:14px">Tự thả cảm xúc khi khách nhắn (cá nhân + nhóm)</label><select id="isAutoRx" style="width:200px"><option value="off">Tắt</option><option value="heart">❤️ Thả tim</option><option value="like">👍 Thích</option></select>' +
        '<div class="muted" style="margin:4px 0 0">Thả vào tin cuối mỗi đợt khách nhắn, sau 1–4 giây. Nhóm đông người nhắn nhiều thì tài khoản thả rất nhiều — nền tảng có thể giới hạn tài khoản.</div>' : "") +
        (caps().mcp !== false ? '<label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem;margin-top:14px"><input type="checkbox" id="isMcpRead" style="width:auto"> Cho ứng dụng AI bên ngoài (MCP) đọc hội thoại và nội dung tin nhắn</label>' +
        '<div class="muted" style="margin:4px 0 0">Mặc định TẮT. Bật thì Claude/ChatGPT… đã kết nối (và được cấp quyền đọc tin nhắn) xem được danh sách hội thoại, toàn bộ lịch sử tin nhắn cá nhân + nhóm của kênh này, tìm kiếm trong tin nhắn để làm báo cáo và trả lời vào hội thoại.</div>' : "") +
        (isMetaKind(c.kind) ? '<label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem;margin-top:14px"><input type="checkbox" id="isCmt" style="width:auto"> Nhận bình luận bài viết vào Inbox</label>' +
          '<label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem"><input type="checkbox" id="isCmtPub" style="width:auto"> AI trả lời công khai dưới bình luận</label>' +
          '<label style="display:flex;gap:8px;align-items:center;opacity:1;font-size:.9rem"><input type="checkbox" id="isCmtPriv" style="width:auto"> AI nhắn riêng (Messenger / Direct) cho người bình luận</label>' +
          '<div class="muted" style="margin:4px 0 0">Bình luận do Trang viết trên Meta Business Suite cũng hiện trong Inbox và làm AI tạm im ở bài đó.</div>' : "") +
        (isMetaKind(c.kind) ? '<div class="muted" style="margin-top:12px">Người trả lời trên Meta Business Suite / ứng dụng Trang cũng tính là nhân viên trả lời → AI tạm im theo số phút ở trên. Meta chỉ cho Trang nhắn trong 24 giờ kể từ tin cuối của khách.</div>' : "") +
        (c.kind === "zalo" ? '<div class="muted" style="margin-top:12px">Người trả lời ở trang Chat của Zalo OA cũng tính là nhân viên trả lời → AI tạm im theo số phút ở trên. Zalo chỉ cho OA nhắn trong 7 ngày kể từ tương tác cuối của khách.</div>' : "") +
        '<div class="dialog-actions"><button class="ghost" id="isX">Hủy</button><button id="isOk">Lưu</button></div>';
      document.body.appendChild(dlg);
      $("#isOn", dlg).checked = !!c.inbox; $("#isPause", dlg).value = c.pauseMinutes; $("#isAuto", dlg).checked = !!c.autoAssign;
      if ($("#isMcpRead", dlg)) $("#isMcpRead", dlg).checked = !!c.mcpReadMessages;
      if ($("#isAutoRx", dlg)) $("#isAutoRx", dlg).value = c.autoReaction || "off";
      if ($("#isPhotoAck", dlg)) $("#isPhotoAck", dlg).value = c.photoAck || (caps().photoAi ? "ai" : "short");
      if ($("#isCmt", dlg)) { $("#isCmt", dlg).checked = c.comments !== false; $("#isCmtPub", dlg).checked = c.commentAiPublic !== false; $("#isCmtPriv", dlg).checked = c.commentAiPrivate !== false; }
      $("#isX", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      $("#isOk", dlg).onclick = function () {
        var settings = { enabled: $("#isOn", dlg).checked, pauseMinutes: Number($("#isPause", dlg).value) || 0, autoAssign: $("#isAuto", dlg).checked };
        if ($("#isMcpRead", dlg)) settings.mcpReadMessages = $("#isMcpRead", dlg).checked;
        if ($("#isAutoRx", dlg)) settings.autoReaction = $("#isAutoRx", dlg).value;
        if ($("#isCmt", dlg)) { settings.comments = $("#isCmt", dlg).checked; settings.commentAiPublic = $("#isCmtPub", dlg).checked; settings.commentAiPrivate = $("#isCmtPriv", dlg).checked; }
        if ($("#isPhotoAck", dlg)) settings.photoAck = $("#isPhotoAck", dlg).value;
        api("/v1/inbox/" + c.id + "/settings", { method: "PUT", body: settings })
          .then(function (j) { c.inbox = j.enabled; c.pauseMinutes = j.pauseMinutes; c.mcpReadMessages = j.mcpReadMessages; c.autoReaction = j.autoReaction; c.photoAck = j.photoAck; c.comments = j.comments; c.commentAiPublic = j.commentAiPublic; c.commentAiPrivate = j.commentAiPrivate; c.autoAssign = j.autoAssign; renderStatus(); dlg.close(); dlg.remove(); toast("Đã lưu"); })
          .catch(function (e) { toast(e.message, true); });
      };
      dlg.showModal();
    };
    $("#ibxNew").onclick = function () {
      var dlg = el("dialog", { style: "width:480px;padding:20px" });
      dlg.innerHTML = "<h3 style='margin:0 0 8px'>Nhắn tin mới</h3>" +
        '<label>Gửi tới</label><select id="nwBy" style="width:100%"><option value="phone">Số điện thoại</option><option value="uid">uid cá nhân (mã hội thoại)</option><option value="group">ID nhóm</option></select>' +
        '<label id="nwLbl">Số điện thoại</label><input id="nwTo" style="width:100%" placeholder="0912345678">' +
        '<label>Nội dung</label><textarea id="nwText" rows="4" style="width:100%"></textarea>' +
        '<label>Ảnh (không bắt buộc)</label><input id="nwFile" type="file" accept="image/png,image/jpeg,image/gif,image/webp">' +
        '<div id="nwMsg" style="margin-top:8px"></div><div class="dialog-actions"><button class="ghost" id="nwX">Hủy</button><button id="nwOk">Gửi</button></div>';
      document.body.appendChild(dlg);
      var img = null;
      $("#nwBy", dlg).onchange = function () { $("#nwLbl", dlg).textContent = this.value === "phone" ? "Số điện thoại" : this.value === "uid" ? "uid cá nhân" : "ID nhóm"; };
      $("#nwFile", dlg).onchange = function () { var f = this.files[0]; if (!f) { img = null; return; } var r = new FileReader(); r.onload = function () { img = r.result; }; r.readAsDataURL(f); };
      $("#nwX", dlg).onclick = function () { dlg.close(); dlg.remove(); };
      $("#nwOk", dlg).onclick = function () {
        var by = $("#nwBy", dlg).value, to = $("#nwTo", dlg).value.trim(), body = {};
        if (by === "phone" || to.indexOf("@") < 0) to = to.replace(/[ .-]/g, "");
        if (by === "phone") body.phone = to; else { body.to = to; body.peerKind = by === "group" ? "group" : "direct"; }
        if ($("#nwText", dlg).value.trim()) body.text = $("#nwText", dlg).value;
        if (img) body.image = img;
        $("#nwOk", dlg).disabled = true;
        api("/v1/inbox/" + S.ch + "/new", { method: "POST", body: body }).then(function (j) {
          dlg.close(); dlg.remove(); toast("Đã gửi");
          setTimeout(function () { api("/v1/inbox/" + S.ch + "/threads?limit=200").then(function (r) { S.threads = r.threads || []; renderThreads(); var t = S.threads.filter(function (x) { return x.threadId === j.threadId; })[0]; if (t) openThread(t); }); }, 1200);
        }).catch(function (e) { $("#nwOk", dlg).disabled = false; $("#nwMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
      };
      dlg.showModal();
    };

    api("/v1/inbox/channels").then(function (j) {
      S.channels = j.channels || []; S.canManage = !!j.canManage; state.inboxChannels = S.channels;
      var sel = $("#ibxCh");
      if (!S.channels.length) {
        wrap.innerHTML = '<div class="card">' + (isMember() ? "Bạn chưa được gán trực kênh nào — nhờ quản trị vào Người dùng → Sửa → tick kênh." : 'Chưa có kênh có Inbox. Vào <a href="#/channels">Channels</a> → ＋ Thêm kênh → chọn <b>Facebook Fanpage</b> / <b>Instagram</b> (Kết nối nhanh với HoiAI) <b>Zalo OA</b> (Kết nối OA), hoặc <b>zalo_personal</b> / <b>whatsapp_personal</b> (Kết nối QR).') + "</div>";
        top.style.display = "none"; return;
      }
      sel.innerHTML = S.channels.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + " · " + esc(c.platform || "Zalo") + "</option>"; }).join("");
      var saved = null; try { saved = localStorage.getItem("penai_ibx_ch"); } catch (e) {}
      S.ch = S.channels.some(function (c) { return c.id === saved; }) ? saved : S.channels[0].id;
      sel.value = S.ch;
      sel.addEventListener("change", function () { try { localStorage.setItem("penai_ibx_ch", S.ch); } catch (e) {} });
      renderStatus(); loadThreads(); connectEs();
    }).catch(function (e) { wrap.innerHTML = '<div class="card err">' + esc(e.message) + "</div>"; });
  };

  // ===== Kết nối AI bên ngoài: PenAI MCP server (Claude, ChatGPT… gọi vào) =====
  PAGES.mcpserver = function () {
    var m = page("Kết nối AI bên ngoài (MCP)", "Cho Claude, ChatGPT, Cursor… (hoặc chính " + BRAND.name + ") gửi tin nhắn/ảnh Zalo cá nhân, WhatsApp cá nhân và tra danh bạ qua giao thức MCP");
    var c1 = card(m, "Địa chỉ MCP"), c2 = card(m, "Các kết nối đã cấp quyền"), c3 = card(m, "Lượt gửi gần đây qua MCP");
    function load() {
      api("/v1/mcp-server").then(function (j) {
        if (!j.enabled) { c1.innerHTML = '<h3>Địa chỉ MCP</h3><span class="err">Chưa bật: máy chủ thiếu PENAI_PUBLIC_URL trong penai.env.</span>'; }
        else {
          c1.innerHTML = '<h3>Địa chỉ MCP</h3><div class="row"><code id="msUrl" style="font-size:.95rem;padding:6px 10px">' + esc(j.url) + '</code><button class="ghost sm" id="msCopy">Sao chép</button></div>' +
            '<ol class="muted" style="margin:10px 0 0;padding-left:18px;line-height:1.7">' +
            "<li><b>Claude</b> (claude.ai / Claude Desktop): Settings → Connectors → Add custom connector → dán địa chỉ trên → Connect.</li>" +
            "<li><b>ChatGPT</b>: Settings → Apps &amp; Connectors → Advanced → bật Developer mode → Create → dán địa chỉ, chọn OAuth.</li>" +
            "<li><b>" + esc(BRAND.name) + "</b> (cho agent dùng): trang <a href='#/mcp'>MCP</a> → Thêm → chọn <b>PenAI Kênh (nội bộ)</b> — không cần địa chỉ hay đăng nhập.</li>" +
            "<li>Trình duyệt mở trang cấp quyền của " + esc(BRAND.name) + ": đăng nhập bằng tài khoản Dashboard, chọn quyền (xem danh bạ / gửi tin) → Cấp quyền.</li></ol>" +
            '<div class="muted" style="margin-top:8px">Công cụ: zalo_list_channels, zalo_list_contacts, zalo_list_groups, zalo_find_user_by_phone, zalo_send_message (theo uid, kèm ảnh — cũng để trả lời vào hội thoại), zalo_send_message_by_phone, zalo_react_latest / zalo_react_message (thả cảm xúc). Kênh WhatsApp cá nhân có bộ công cụ tương ứng tên whatsapp_… (kết nối tạo trước bản 1.9.0 cần kết nối lại để được cấp quyền WhatsApp). Quyền theo tài khoản: Vận hành trở lên dùng mọi kênh; Thành viên chỉ kênh được gán.</div>' +
            '<div style="margin-top:10px"><b>Đọc hội thoại + nội dung tin nhắn</b> (zalo_list_conversations, zalo_get_messages, zalo_search_messages): mặc định TẮT, quản trị bật riêng từng kênh ở Inbox → ⚙️ Cài đặt; kết nối phải được cấp quyền <code>zalo:messages</code> (kết nối cũ cần kết nối lại).<div style="margin-top:4px">' +
            (j.channels || []).map(function (c) { return '<span class="pill' + (c.mcpReadMessages ? " ok" : "") + '" style="margin-right:4px">' + esc(c.name) + ": " + (c.mcpReadMessages ? "đang BẬT" : "tắt") + "</span>"; }).join("") + "</div></div>";
          $("#msCopy").onclick = function () { try { navigator.clipboard.writeText(j.url); toast("Đã sao chép"); } catch (e) {} };
        }
        c2.innerHTML = "<h3>Các kết nối đã cấp quyền</h3>";
        c2.appendChild(table(["Ứng dụng", "Người cấp", "Quyền", "Cấp lúc", "Dùng gần nhất", ""], j.connections, function (g) {
          var tr = el("tr");
          tr.innerHTML = "<td>" + esc(g.clientName) + '<div class="muted" style="font-size:.75rem">' + esc(g.redirectOrigins.join(", ")) + "</div></td><td>" + esc(g.userName || g.userEmail) + "</td><td>" + g.scopes.map(function (s) { return '<span class="pill">' + esc(s) + "</span>"; }).join(" ") +
            "</td><td class='muted'>" + esc(ibxTime(g.createdAt)) + "</td><td class='muted'>" + esc(g.lastUsedAt ? ibxTime(g.lastUsedAt) : "chưa") + "</td>";
          var td = el("td");
          if (g.revokedAt) td.innerHTML = '<span class="muted">đã thu hồi</span>';
          else { var b = el("button", { "class": "ghost sm" }, "Thu hồi"); b.onclick = function () { if (confirm("Thu hồi kết nối " + g.clientName + "?")) api("/v1/mcp-server/connections/" + g.id, { method: "DELETE" }).then(function () { toast("Đã thu hồi"); load(); }).catch(function (e) { toast(e.message, true); }); }; td.appendChild(b); }
          tr.appendChild(td); return tr;
        }));
        c3.innerHTML = "<h3>Lượt gửi gần đây qua MCP</h3>";
        c3.appendChild(table(["Lúc", "Ứng dụng", "Công cụ", "Người nhận", "Kết quả"], j.activity, function (a) {
          var tr = el("tr");
          tr.innerHTML = "<td class='muted'>" + esc(ibxTime(a.createdAt)) + "</td><td>" + esc(a.clientName) + "</td><td><code>" + esc(a.tool) + "</code></td><td><code>" + esc(a.recipient) + "</code></td><td>" + (a.status === "sent" ? '<span class="ok">đã gửi</span>' : a.status === "failed" ? '<span class="err">lỗi</span>' : '<span class="pill">' + esc(a.status) + "</span>") + "</td>";
          return tr;
        }));
      }).catch(function (e) { c1.innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    }
    load();
  };

${WORKFLOWS_UI}
${DATABASE_UI}
${CHAT_UI}
  // ===== Router =====
  function refreshAgents() { return api("/v1/agents").then(function (j) { state.agents = j.agents; }).catch(function () {}); }
  function route() {
    if (!state.me) { showLogin(); return; }
    if (state.pageCleanup) { try { state.pageCleanup(); } catch (e) {} state.pageCleanup = null; }
    renderNav(); setNav(false);
    var mainEl = $("#main"); mainEl.className = ""; mainEl.scrollTop = 0;
    var id = location.hash.replace("#/", "") || (isMember() ? "chat" : "overview");
    var qi = id.indexOf("?"); state.routeQuery = qi >= 0 ? id.slice(qi + 1) : ""; if (qi >= 0) id = id.slice(0, qi);
    var si = id.indexOf("/"); if (si >= 0) id = id.slice(0, si);
    if (isMember() && !(id === "inbox" && (state.inboxChannels || []).length)) id = "chat";
    var n = null; for (var i = 0; i < NAV.length; i++) if (NAV[i].id === id) n = NAV[i];
    if (n && ((n.admin && !isAdmin()) || (n.full && isScoped()))) id = "overview";
    var fn = PAGES[id] || PAGES.overview;
    try { fn(); } catch (e) { $("#main").innerHTML = '<div class="card err">Lỗi render: ' + esc(e.message) + "</div>"; }
  }
  window.addEventListener("hashchange", route);
  // API cho extension của bản fork (apps/server/src/extensions/*.ts → uiScript)
  window.PenaiUI = {
    PAGES: PAGES, NAV: NAV, state: state, api: api, el: el, esc: esc, page: page, card: card, table: table, toast: toast, modal: modal,
    addPage: function (id, icon, label, render, opts) {
      opts = opts || {};
      PAGES[id] = render;
      if (!NAV.some(function (n) { return n.id === id; })) {
        var item = { id: id, icon: icon, label: label, admin: !!opts.admin };
        var gi = -1;
        if (opts.group) for (var i = 0; i < NAV.length; i++) if (NAV[i].grp === opts.group) gi = i;
        if (gi < 0) { NAV.push({ grp: opts.group || "Mở rộng" }); NAV.push(item); }
        else { var j = gi + 1; while (j < NAV.length && !NAV[j].grp) j++; NAV.splice(j, 0, item); }
      }
      if (state.me) { renderNav(); if ((location.hash.replace("#/", "").split("/")[0].split("?")[0]) === id) route(); }
    }
  };
  $("#navToggle").onclick = function () { setNav(!document.body.classList.contains("nav-open")); };
  $("#navBack").onclick = function () { setNav(false); };
  // Chiều cao thật của khung nhìn (trừ bàn phím ảo trên điện thoại) → --app-h
  (function () {
    var vv = window.visualViewport;
    function fit() { var h = vv ? vv.height : window.innerHeight; document.documentElement.style.setProperty("--app-h", Math.round(h) + "px"); if (window.scrollY) window.scrollTo(0, 0); }
    fit();
    if (vv) { vv.addEventListener("resize", fit); vv.addEventListener("scroll", function () { if (window.scrollY) window.scrollTo(0, 0); }); }
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", function () { setTimeout(fit, 250); });
  })();

  // ===== Đăng nhập / phiên (0024) =====
  function showLogin(msg) {
    state.me = null; state.agents = []; state.sessionId = null;
    document.body.classList.remove("authed");
    var v = $("#loginView"); v.hidden = false;
    var err = $("#loginErr"); if (msg) { err.textContent = msg; err.hidden = false; } else { err.hidden = true; }
    setTimeout(function () { ($("#loginEmail").value ? $("#loginPass") : $("#loginEmail")).focus(); }, 50);
  }
  function renderUser() {
    var me = state.me; if (!me) return;
    var nm = (me.user && me.user.name) || (me.user && me.user.email) || "?";
    var ini = nm.trim().split(/\\s+/).slice(-1)[0].charAt(0).toUpperCase() || "?";
    $("#userBadge").innerHTML = '<span class="avatar">' + esc(ini) + '</span><span><div class="nm">' + esc(nm) + '</div><div><span class="role-pill">' + esc(me.roleLabel || me.role) + "</span></div></span>";
    $("#wsinfo").textContent = me.workspace && me.workspace.name ? "Workspace: " + me.workspace.name : "";
    $("#btnPass").style.display = me.authKind === "web" ? "" : "none";
  }
  function enterApp(me) {
    state.me = me;
    document.body.classList.add("authed");
    $("#loginView").hidden = true;
    renderUser();
    if (me.mustChangePassword) { openChangePassword(true); }
    var inboxLoad = api("/v1/inbox/channels").then(function (j) { state.inboxChannels = j.channels || []; }).catch(function () { state.inboxChannels = []; });
    return Promise.all([refreshAgents(), inboxLoad]).then(function () { route(); });
  }
  function openChangePassword(forced) {
    var dlg = el("dialog", { style: "width:420px;padding:20px" });
    dlg.innerHTML = "<h3 style='margin:0 0 6px'>Đổi mật khẩu</h3>" +
      (forced ? '<div class="muted" style="margin-bottom:6px">Bạn cần đặt mật khẩu mới trước khi sử dụng.</div>' : "") +
      '<label>Mật khẩu hiện tại</label><input id="cpCur" type="password" style="width:100%" autocomplete="current-password">' +
      '<label>Mật khẩu mới (≥ 8 ký tự)</label><input id="cpNew" type="password" style="width:100%" autocomplete="new-password">' +
      '<label>Nhập lại mật khẩu mới</label><input id="cpNew2" type="password" style="width:100%" autocomplete="new-password">' +
      '<div class="dialog-actions">' + (forced ? '<button class="ghost" id="cpLogout">Đăng xuất</button>' : '<button class="ghost" id="cpCancel">Hủy</button>') + '<button id="cpSave">Đổi mật khẩu</button></div><div id="cpMsg" style="margin-top:8px"></div>';
    document.body.appendChild(dlg);
    if (forced) { dlg.dataset.noX = "1"; dlg.addEventListener("cancel", function (e) { e.preventDefault(); }); $("#cpLogout", dlg).onclick = function () { dlg.close(); dlg.remove(); doLogout(); }; }
    else $("#cpCancel", dlg).onclick = function () { dlg.close(); dlg.remove(); };
    $("#cpSave", dlg).onclick = function () {
      var cur = $("#cpCur", dlg).value, nw = $("#cpNew", dlg).value, nw2 = $("#cpNew2", dlg).value;
      if (nw.length < 8) { $("#cpMsg", dlg).innerHTML = '<span class="err">Mật khẩu mới tối thiểu 8 ký tự</span>'; return; }
      if (nw !== nw2) { $("#cpMsg", dlg).innerHTML = '<span class="err">Hai mật khẩu mới không khớp</span>'; return; }
      $("#cpSave", dlg).disabled = true;
      api("/auth/change-password", { method: "POST", body: { currentPassword: cur, newPassword: nw } })
        .then(function () { dlg.close(); dlg.remove(); toast("Đã đổi mật khẩu"); if (state.me) { state.me.mustChangePassword = false; route(); } })
        .catch(function (e) { $("#cpSave", dlg).disabled = false; $("#cpMsg", dlg).innerHTML = '<span class="err">' + esc(e.message) + "</span>"; });
    };
    dlg.showModal();
  }
  function doLogout() {
    api("/auth/logout", { method: "POST" }).catch(function () {}).then(function () { location.hash = ""; showLogin(); });
  }

  $("#loginForm").onsubmit = function (e) {
    e.preventDefault();
    var btn = $("#loginBtn"); btn.disabled = true; btn.textContent = "Đang đăng nhập…"; $("#loginErr").hidden = true;
    api("/auth/login", { method: "POST", body: { email: $("#loginEmail").value.trim(), password: $("#loginPass").value } })
      .then(function (me) { $("#loginPass").value = ""; me.authKind = "web"; return enterApp(me); })
      .catch(function (err) { var box = $("#loginErr"); box.textContent = err.message; box.hidden = false; })
      .then(function () { btn.disabled = false; btn.textContent = "Đăng nhập"; });
  };
  $("#loginEye").onclick = function () { var i = $("#loginPass"); i.type = i.type === "password" ? "text" : "password"; };
  $("#btnLogout").onclick = doLogout;
  $("#btnPass").onclick = function () { openChangePassword(false); };

  // init: hỏi server "tôi là ai" bằng cookie; 401 → màn hình đăng nhập
  api("/auth/me").then(function (me) { return enterApp(me); }).catch(function () { showLogin(); });
})();
</script>
</body>
</html>
`;
