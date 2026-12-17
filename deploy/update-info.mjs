#!/usr/bin/env node
// Thông tin cập nhật cho trang Dashboard → Nâng cấp.
// Lệnh `penai dashboard-request` (chạy bằng root) đã `git fetch` xong rồi gọi file
// này; kết quả JSON in ra stdout, script ghi vào /var/log/<bản-cài>/update-check.json
// để ứng dụng (user thường) đọc. Chỉ đọc kho git cục bộ, không gọi mạng.
//
//   node update-info.mjs --repo <repo.git> --release <release.json> [--channel stable|main]
//                        [--tag-re <mẫu tag>] [--auto-update 0|1] [--fetch-error <thông báo>]
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, "")] = process.argv[i + 1] ?? "";

const CHANGELOG_MAX = 30_000;
const COMMITS_MAX = 50;

function git(...a) {
  try {
    return execFileSync("git", [`--git-dir=${args.repo}`, ...a], { encoding: "utf8", maxBuffer: 16 << 20, stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

function gitOk(...a) {
  try {
    execFileSync("git", [`--git-dir=${args.repo}`, ...a], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

/** [lớn, vừa, nhỏ] từ "v1.27.0", "1.26.0-img.3"… — null nếu không có số phiên bản. */
export function verParts(s) {
  const m = /(\d+)\.(\d+)\.(\d+)/.exec(String(s ?? ""));
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function cmpVer(a, b) {
  const x = verParts(a), y = verParts(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** Các mục "## X.Y.Z …" của CHANGELOG mới hơn phiên bản đang chạy (mới nhất ở trên). */
export function changelogSince(text, curVersion) {
  const out = [];
  let cur = null;
  for (const line of String(text ?? "").split(/\r?\n/)) {
    if (/^## /.test(line)) {
      if (cur) out.push(cur);
      cur = { head: line, ver: line.slice(3), lines: [line] };
    } else if (cur) cur.lines.push(line);
  }
  if (cur) out.push(cur);
  const withVer = out.filter((s) => verParts(s.ver));
  // Không biết bản đang chạy → chỉ mục mới nhất
  const pick = curVersion ? withVer.filter((s) => cmpVer(s.ver, curVersion) > 0) : withVer.slice(0, 1);
  let md = pick.map((s) => s.lines.join("\n").trim()).join("\n\n");
  if (md.length > CHANGELOG_MAX) md = md.slice(0, CHANGELOG_MAX) + "\n\n… (còn nữa — xem CHANGELOG.md trên GitHub)";
  return md;
}

function main() {
  const rel = readJson(args.release) ?? {};
  const current = { version: rel.version ?? null, ref: rel.ref ?? null, commit: rel.commit ?? null, installedAt: rel.installedAt ?? null };
  const channel = args.channel === "main" ? "main" : "stable";
  let re;
  try {
    re = new RegExp(args["tag-re"] || "^v[0-9]+\\.[0-9]+\\.[0-9]+$");
  } catch {
    re = /^v[0-9]+\.[0-9]+\.[0-9]+$/;
  }
  const tags = git("tag", "-l", "v*", "--sort=-v:refname").split("\n").filter((t) => t && re.test(t));

  const targetName = channel === "main" ? "main" : tags[0] || "main";
  const targetSha = git("rev-parse", "--verify", "--quiet", `${targetName}^{commit}`) || null;
  let targetVersion = null;
  if (targetSha) {
    try {
      targetVersion = JSON.parse(git("show", `${targetSha}:package.json`)).version ?? null;
    } catch {
      /* bản không có package.json — bỏ qua */
    }
  }

  // Các bản phát hành mới hơn bản đang chạy (có thể cách nhiều phiên bản)
  let newer = [];
  if (channel === "stable") {
    const at = current.ref ? tags.indexOf(current.ref) : -1;
    newer = at >= 0 ? tags.slice(0, at) : tags.filter((t) => current.version && cmpVer(t, current.version) > 0);
  }

  // Kênh main: liệt kê commit mới (mã chưa phát hành, dùng cho máy demo)
  let commits = [];
  let commitCount = 0;
  if (channel === "main" && targetSha && current.commit && targetSha !== current.commit) {
    if (gitOk("merge-base", "--is-ancestor", current.commit, targetSha)) {
      commitCount = Number(git("rev-list", "--count", "--no-merges", `${current.commit}..${targetSha}`)) || 0;
      commits = git("log", "--no-merges", `--max-count=${COMMITS_MAX}`, "--format=%h%x09%s", `${current.commit}..${targetSha}`)
        .split("\n")
        .filter(Boolean)
        .map((l) => {
          const [hash, ...rest] = l.split("\t");
          return { hash, subject: rest.join("\t") };
        });
    }
  }

  const changelog = targetSha ? changelogSince(git("show", `${targetSha}:CHANGELOG.md`), current.version) : "";

  const out = {
    ok: !args["fetch-error"],
    ...(args["fetch-error"] ? { error: args["fetch-error"] } : {}),
    checkedAt: new Date().toISOString(),
    channel,
    autoUpdate: args["auto-update"] === "1",
    current,
    latest: { name: targetName, version: targetVersion, commit: targetSha },
    updateAvailable: !!targetSha && targetSha !== current.commit,
    newer: newer.map((t) => ({ tag: t, version: (verParts(t) ?? []).join(".") || t })),
    commits,
    commitCount,
    changelog,
  };
  process.stdout.write(JSON.stringify(out, null, 2) + "\n");
}

// Chạy trực tiếp (không chạy khi test import các hàm ở trên)
// So đường dẫn thật: /opt/<bản-cài>/app là liên kết tới thư mục phiên bản
function isMain() {
  try {
    return realpathSync(process.argv[1] ?? "") === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}
if (isMain()) main();
