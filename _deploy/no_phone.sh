#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
# شيل رقم التليفون/الواتساب من كل البرنامج وخلي الإيميل بس
# أمر واحد يُلصق في تيرمنال السيرفر:
#   curl -fsSL https://raw.githubusercontent.com/johnsamire-coder/MotionHR_Web/ccr-14e83248-najqzw/_deploy/no_phone.sh | sudo bash
# لو أي خطوة فشلت: بيرجع كل حاجة زي ما كانت لوحده.
# مفيش أي تغيير في قاعدة البيانات.
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

BRANCH="${BRANCH:-ccr-14e83248-najqzw}"
WEB="${WEB:-/var/www/motionhr_web}"
BE="${BE:-/var/www/motionhr}"
WEB_SERVICE="${WEB_SERVICE:-motionhr-web}"
BE_SERVICE="${BE_SERVICE:-motionhr}"
TS="$(date +%Y%m%d_%H%M%S)"
BK="/var/backups/motionhr_nophone_${TS}"
TMP="$(mktemp -d)"
RAW="https://raw.githubusercontent.com/johnsamire-coder/MotionHR_Web/${BRANCH}/_deploy"
PDFS="MotionHR_Sales_Kit.pdf MotionHR_Sales_Proposal.pdf MotionHR_User_Guide.pdf"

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
[ -f "$BE/manage.py" ] || { fail "مش لاقي الباك إند في $BE"; exit 1; }
command -v patch >/dev/null || apt-get install -y -qq patch >/dev/null

# الترجمة الإنجليزي لازم تكون متركبة الأول (التعديلات دي مبنية عليها)
if [ ! -f "$WEB/src/lib/i18n/translate.ts" ]; then
  say "الترجمة الإنجليزي لسه مش متركبة — هركبها الأول"
  curl -fsSL "$RAW/i18n_en.sh" | bash
fi

WEB_OWNER="$(stat -c %U "$WEB/package.json")"; WEB_GROUP="$(stat -c %G "$WEB/package.json")"
BE_OWNER="$(stat -c %U "$BE/manage.py")"; BE_GROUP="$(stat -c %G "$BE/manage.py")"
NPM="${NPM_BIN:-$(command -v npm || true)}"
if [ -z "$NPM" ]; then
  WEB_HOME="$(getent passwd "$WEB_OWNER" | cut -d: -f6)"
  NPM="$(ls -1 "$WEB_HOME"/.nvm/versions/node/*/bin/npm 2>/dev/null | tail -1 || true)"
fi
[ -n "$NPM" ] || { fail "مش لاقي npm على السيرفر"; exit 1; }
NODE_DIR="$(dirname "$(readlink -f "$NPM")")"

# ── 1) تنزيل التعديلات والتأكد منها ──
say "1/4 بنزّل التعديلات من GitHub"
curl -fsSL "$RAW/nophone/web.patch" -o "$TMP/web.patch"
curl -fsSL "$RAW/nophone/backend.patch" -o "$TMP/backend.patch"
for f in $PDFS; do curl -fsSL "$RAW/nophone/$f" -o "$TMP/$f"; done
if grep -q "CONTACT_EMAIL" "$WEB/src/app/page.tsx" 2>/dev/null; then ok "التعديل متركب قبل كده — مفيش حاجة تتعمل"; exit 0; fi
( cd "$WEB" && patch -p1 --forward --dry-run -s < "$TMP/web.patch" ) || { fail "تعديلات الويب مش راكبة على السيرفر — السيرفر ماتغيرش خالص"; exit 1; }
( cd "$BE" && patch -p1 --forward --dry-run -s < "$TMP/backend.patch" ) || { fail "تعديلات الباك إند مش راكبة على السيرفر — السيرفر ماتغيرش خالص"; exit 1; }
grep '^+++ b/' "$TMP/web.patch" | sed 's#^+++ b/##' | sort -u > "$TMP/web_files.txt"
{ grep '^+++ b/' "$TMP/backend.patch" | sed 's#^+++ b/##'; for f in $PDFS; do echo "static/$f"; [ -d "$BE/staticfiles" ] && echo "staticfiles/$f"; done; } | sort -u > "$TMP/be_files.txt"
ok "التعديلات نزلت"

# ── 2) نسخة احتياطية ──
say "2/4 نسخة احتياطية في $BK"
mkdir -p "$BK"
( cd "$WEB" && while read -r f; do [ -e "$f" ] && echo "$f"; done < "$TMP/web_files.txt" > "$BK/web_existing.txt"; true )
( cd "$BE"  && while read -r f; do [ -e "$f" ] && echo "$f"; done < "$TMP/be_files.txt"  > "$BK/be_existing.txt"; true )
( cd "$WEB" && tar -czf "$BK/web_files.tar.gz" -T "$BK/web_existing.txt" )
( cd "$BE"  && tar -czf "$BK/be_files.tar.gz"  -T "$BK/be_existing.txt" )
( cd "$WEB" && tar -czf "$BK/web_next_build.tar.gz" .next )
cat > "$BK/rollback.sh" <<ROLLBACK
#!/usr/bin/env bash
set -u
echo "▶ برجّع الملفات القديمة..."
cd "$BE" && tar -xzf "$BK/be_files.tar.gz"
cd "$WEB" && tar -xzf "$BK/web_files.tar.gz"
rm -rf "$WEB/.next" && tar -xzf "$BK/web_next_build.tar.gz" && chown -R $WEB_OWNER: "$WEB/.next"
systemctl restart $BE_SERVICE $WEB_SERVICE
echo "✔ رجعنا للنسخة القديمة"
ROLLBACK
chmod +x "$BK/rollback.sh"
ln -sfn "$BK" /var/backups/motionhr_nophone_latest
ok "النسخة الاحتياطية جاهزة"
trap 'rollback' ERR

# ── 3) الباك إند ──
say "3/4 بحدّث الباك إند"
( cd "$BE" && patch -p1 --forward -s --no-backup-if-mismatch < "$TMP/backend.patch" )
for f in $PDFS; do
  install -o "$BE_OWNER" -g "$BE_GROUP" -m 644 "$TMP/$f" "$BE/static/$f"
  [ -d "$BE/staticfiles" ] && install -o "$BE_OWNER" -g "$BE_GROUP" -m 644 "$TMP/$f" "$BE/staticfiles/$f"
done
( cd "$BE" && while read -r f; do [ -e "$f" ] && chown "$BE_OWNER:$BE_GROUP" "$f"; done < "$TMP/be_files.txt"; true )
systemctl restart "$BE_SERVICE"
sleep 4
systemctl is-active --quiet "$BE_SERVICE" || { journalctl -u "$BE_SERVICE" -n 30 --no-pager; false; }
ok "الباك إند شغال"

# ── 4) الويب ──
say "4/4 ببني الويب (ممكن ياخد كام دقيقة)"
( cd "$WEB" && patch -p1 --forward -s --no-backup-if-mismatch < "$TMP/web.patch" )
( cd "$WEB" && while read -r f; do chown "$WEB_OWNER:$WEB_GROUP" "$f"; done < "$TMP/web_files.txt" )
( cd "$WEB" && sudo -H -u "$WEB_OWNER" env PATH="$(dirname "$NPM"):$NODE_DIR:/usr/local/bin:/usr/bin:/bin" "$NPM" run build >"$BK/web_build.log" 2>&1 ) || { tail -30 "$BK/web_build.log"; false; }
systemctl restart "$WEB_SERVICE"
sleep 5
systemctl is-active --quiet "$WEB_SERVICE" || { journalctl -u "$WEB_SERVICE" -n 30 --no-pager; false; }
ok "الويب شغال"

trap - ERR
rm -rf "$TMP"
echo
echo "════════════════════════════════════════════"
ok "تم بنجاح ✅ — رقم التليفون اتشال من كل حتة والإيميل بس هو اللي ظاهر"
echo "النسخة الاحتياطية: $BK"
echo "للرجوع للنسخة القديمة:  sudo bash /var/backups/motionhr_nophone_latest/rollback.sh"
echo "════════════════════════════════════════════"
