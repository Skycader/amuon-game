#!/usr/bin/env bash
# Использование: ./commit.sh "сообщение коммита"
# Добавляет все изменения, делает коммит и пушит текущую ветку
# во ВСЕ подключённые удалённые репозитории.

set -euo pipefail

cd "$(dirname "$0")"

if [ $# -lt 1 ] || [ -z "${1// }" ]; then
  echo "Использование: $0 \"сообщение коммита\"" >&2
  exit 1
fi

MESSAGE="$*"

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Ошибка: это не git-репозиторий" >&2
  exit 1
fi

REMOTES="$(git remote)"
if [ -z "$REMOTES" ]; then
  echo "Ошибка: не подключено ни одного удалённого репозитория" >&2
  exit 1
fi

git add -A

if git diff --cached --quiet; then
  echo "Нет изменений для коммита (пробую отправить уже сделанные коммиты)"
else
  git commit -m "$MESSAGE"
fi

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
HAS_UPSTREAM=0
if git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
  HAS_UPSTREAM=1
fi

FAILED=""
for REMOTE in $REMOTES; do
  echo "-> push в $REMOTE ($BRANCH)"
  if [ "$HAS_UPSTREAM" -eq 0 ]; then
    # у ветки нет upstream — задаём его по первому удалённому
    if git push -u "$REMOTE" "$BRANCH"; then
      HAS_UPSTREAM=1
    else
      FAILED="$FAILED $REMOTE"
    fi
  else
    git push "$REMOTE" "$BRANCH" || FAILED="$FAILED $REMOTE"
  fi
done

if [ -n "$FAILED" ]; then
  echo "Ошибка: не удалось отправить в:$FAILED" >&2
  exit 1
fi

echo "Готово: отправлено во все удалённые репозитории ($BRANCH)"
