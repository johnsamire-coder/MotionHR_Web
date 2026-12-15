#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
# ترجمة البرنامج كله للإنجليزي لما المستخدم يختار English
# أمر واحد يُلصق في تيرمنال السيرفر:
#   curl -fsSL https://raw.githubusercontent.com/johnsamire-coder/MotionHR_Web/ccr-14e83248-najqzw/_deploy/i18n_en.sh | sudo bash
#
# بيعمل:
#   1) ينزل ملف التعديلات من GitHub ويتأكد إنه بيركب على السيرفر من غير مشاكل
#   2) نسخة احتياطية من الملفات اللي هتتغير ومن بنّاء الويب
#   3) يطبق التعديلات ويبني الويب ويعيد تشغيله
#   4) لو أي خطوة فشلت: بيرجع كل حاجة زي ما كانت لوحده
# ملاحظة: الويب بس. مفيش أي تغيير في الباك إند ولا في قاعدة البيانات.
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

BRANCH="${BRANCH:-ccr-14e83248-najqzw}"
WEB="${WEB:-/var/www/motionhr_web}"
WEB_SERVICE="${WEB_SERVICE:-motionhr-web}"
TS="$(date +%Y%m%d_%H%M%S)"
BK="/var/backups/motionhr_i18n_${TS}"
TMP="$(mktemp -d)"
PATCH_URL="https://raw.githubusercontent.com/johnsamire-coder/MotionHR_Web/${BRANCH}/_deploy/i18n_en.patch"

say()  { echo -e "\n\033[1;34m▶ $*\033[0m"; }
ok()   { echo -e "\033[1;32m✔ $*\033[0m"; }
fail() { echo -e "\n\033[1;31m✘ $*\033[0m"; }

ROLLED_BACK=0
rollback() {
  [ "$ROLLED_BACK" = 1 ] && return
  ROLLED_BACK=1
  fail "حصلت مشكلة — برجّع كل حاجة زي ما كانت..."
  bash "$BK/rollback.sh" || true
  fail "تم الرجوع للنسخة القديمة. البرنامج شغال زي ما كان. ابعت الرسالة اللي فوق للمطور."
}
trap 'fail "حصلت مشكلة قبل أي تغيير — السيرفر ماتغيرش خالص"' ERR

[ "$(id -u)" = 0 ] || { fail "لازم يتشغل بـ sudo"; exit 1; }
[ -d "$WEB/src" ] || { fail "مش لاقي الويب في $WEB"; exit 1; }
command -v patch >/dev/null || { apt-get install -y -qq patch >/dev/null; }
WEB_OWNER="$(stat -c %U "$WEB/package.json")"
WEB_GROUP="$(stat -c %G "$WEB/package.json")"
NPM="${NPM_BIN:-$(command -v npm || true)}"
if [ -z "$NPM" ]; then
  WEB_HOME="$(getent passwd "$WEB_OWNER" | cut -d: -f6)"
  NPM="$(ls -1 "$WEB_HOME"/.nvm/versions/node/*/bin/npm 2>/dev/null | tail -1 || true)"
fi
[ -n "$NPM" ] || { fail "مش لاقي npm على السيرفر"; exit 1; }
NODE_DIR="$(dirname "$(readlink -f "$NPM")")"

# ── 1) تنزيل التعديلات والتأكد منها ──
say "1/3 بنزّل التعديلات من GitHub"
curl -fsSL "$PATCH_URL" -o "$TMP/i18n.patch"
if [ -f "$WEB/src/lib/i18n/translate.ts" ]; then ok "الترجمة متركبة قبل كده — مفيش حاجة تتعمل"; exit 0; fi
( cd "$WEB" && patch -p1 --forward --dry-run -s < "$TMP/i18n.patch" >"$TMP/dry.log" 2>&1 ) || { cat "$TMP/dry.log" | head -20; fail "التعديلات مش راكبة على ملفات السيرفر — السيرفر ماتغيرش خالص"; exit 1; }
grep '^+++ b/' "$TMP/i18n.patch" | sed 's#^+++ b/##' | sort -u > "$TMP/files.txt"
ok "التعديلات نزلت ($(wc -l < "$TMP/files.txt") ملف)"

# ── 2) نسخة احتياطية ──
say "2/3 نسخة احتياطية في $BK"
mkdir -p "$BK"
( cd "$WEB" && while read -r f; do [ -e "$f" ] && echo "$f"; done < "$TMP/files.txt" > "$BK/web_existing.txt"; true )
( cd "$WEB" && while read -r f; do [ -e "$f" ] || echo "$f"; done < "$TMP/files.txt" > "$BK/web_new.txt"; true )
( cd "$WEB" && tar -czf "$BK/web_files.tar.gz" -T "$BK/web_existing.txt" )
( cd "$WEB" && tar -czf "$BK/web_next_build.tar.gz" .next )
cat > "$BK/rollback.sh" <<ROLLBACK
#!/usr/bin/env bash
set -u
echo "▶ برجّع ملفات الويب وبنّاؤه القديم..."
cd "$WEB" && tar -xzf "$BK/web_files.tar.gz"
while read -r f; do rm -f "$WEB/\$f"; done < "$BK/web_new.txt"
rm -rf "$WEB/.next" && tar -xzf "$BK/web_next_build.tar.gz" && chown -R $WEB_OWNER: "$WEB/.next"
systemctl restart $WEB_SERVICE
echo "✔ رجعنا للنسخة القديمة"
ROLLBACK
chmod +x "$BK/rollback.sh"
ln -sfn "$BK" /var/backups/motionhr_i18n_latest
ok "النسخة الاحتياطية جاهزة"
trap 'rollback' ERR

# ── 3) الويب ──
say "3/3 بطبّق التعديلات وببني الويب (ممكن ياخد كام دقيقة)"
( cd "$WEB" && patch -p1 --forward -s --no-backup-if-mismatch < "$TMP/i18n.patch" )
( cd "$WEB" && while read -r f; do chown "$WEB_OWNER:$WEB_GROUP" "$f"; done < "$TMP/files.txt"; chown -R "$WEB_OWNER:$WEB_GROUP" src/lib/i18n )
( cd "$WEB" && sudo -H -u "$WEB_OWNER" env PATH="$(dirname "$NPM"):$NODE_DIR:/usr/local/bin:/usr/bin:/bin" "$NPM" run build >"$BK/web_build.log" 2>&1 ) || { tail -30 "$BK/web_build.log"; false; }
ok "الويب اتبنى"

say "بعيد تشغيل الويب"
systemctl restart "$WEB_SERVICE"
sleep 5
systemctl is-active --quiet "$WEB_SERVICE" || { journalctl -u "$WEB_SERVICE" -n 30 --no-pager; false; }
ok "الويب شغال"

trap - ERR
rm -rf "$TMP"
echo
echo "════════════════════════════════════════════"
ok "تم الرفع بنجاح ✅ — لما تختار English البرنامج كله هيبقى إنجليزي"
echo "النسخة الاحتياطية: $BK"
echo "لو عايز ترجع للنسخة القديمة في أي وقت، الصق الأمر ده:"
echo "   sudo bash /var/backups/motionhr_i18n_latest/rollback.sh"
echo "════════════════════════════════════════════"
