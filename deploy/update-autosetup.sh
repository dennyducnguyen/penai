#!/usr/bin/env bash
# Chạy bằng root mỗi lần dịch vụ PenAI khởi động (ExecStartPre trong
# deploy/templates/penai.service). Chỉ KIỂM TRA rồi thoát ngay: máy chưa có phần
# nhận yêu cầu cập nhật từ Dashboard (menu Nâng cấp) thì bật việc dựng chạy nền
# (systemd-run gọi `penai dashboard-setup`).
#
# Cần vì bản cài cũ cập nhật bằng lệnh penai đời trước — lệnh đó chưa biết dựng
# phần này; dịch vụ khởi động bằng bản mới sẽ tự bổ sung. Cài mới thì lệnh
# `penai update` dựng luôn, ở đây không phải làm gì.
# Luôn thoát 0 — lỗi ở đây không được làm hỏng việc khởi động dịch vụ.
set -u

inst="${1:-}"
[[ $inst =~ ^[a-z][a-z0-9-]{0,30}$ ]] || exit 0
app="/opt/$inst/app"
[[ -f $app/deploy/templates/dashboard-update.path ]] || exit 0
command -v systemd-run >/dev/null 2>&1 || exit 0

logdir="/var/log/$inst"
if [[ -f /etc/systemd/system/$inst-dashboard-update.path && -f $logdir/update-ready.json ]] \
  && [[ $(stat -c %G "$logdir" 2>/dev/null) != root ]] \
  && systemctl is-enabled --quiet "$inst-dashboard-update.path" 2>/dev/null; then
  exit 0
fi

unit="$inst-dashboard-setup"
systemctl is-active --quiet "$unit" 2>/dev/null && exit 0
systemctl reset-failed "$unit" >/dev/null 2>&1 || true
systemd-run --unit "$unit" --description "Dựng phần cập nhật từ Dashboard cho PenAI ($inst)" --collect --no-block \
  /bin/bash "$app/deploy/penai" --instance "$inst" dashboard-setup --quiet >/dev/null 2>&1 || true
exit 0
