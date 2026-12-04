#!/usr/bin/env bash
# Использование: ./commit.sh "сообщение коммита"
# Добавляет все изменения, делает коммит и пушит в текущую ветку.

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

git add -A

if git diff --cached --quiet; then
  echo "Нет изменений для коммита"
  exit 0
fi

git commit -m "$MESSAGE"

BRANCH="$(git rev-parse --abbrev-ref HEAD)"

if git rev-parse --abbrev-ref --symbolic-full-name '@{u}' >/dev/null 2>&1; then
  git push
else
  # у ветки нет upstream — создаём
  git push -u origin "$BRANCH"
fi

echo "Готово: закоммичено и отправлено в $BRANCH"
