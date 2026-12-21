#!/usr/bin/env bash
# PreToolUse hook: stop Claude from pushing to main or rewriting shared history.
INPUT=$(cat)
CMD=$(printf '%s' "$INPUT" | jq -r '.tool_input.command // empty')
[ -z "$CMD" ] && exit 0

if printf '%s' "$CMD" | grep -Eq 'git[[:space:]]+push.*(--force|[[:space:]]-f([[:space:]]|$)|--force-with-lease)'; then
  echo "Blocked: force-push is not allowed. Push a new commit instead." >&2
  exit 2
fi
if printf '%s' "$CMD" | grep -Eq 'git[[:space:]]+push([[:space:]].*)?[[:space:]](origin[[:space:]]+)?(HEAD:)?(refs/heads/)?main([[:space:]]|$)'; then
  echo "Blocked: never push to main. Push a feature branch and open a pull request." >&2
  exit 2
fi
if printf '%s' "$CMD" | grep -Eq 'rm[[:space:]]+-[a-zA-Z]*r[a-zA-Z]*f|rm[[:space:]]+-[a-zA-Z]*f[a-zA-Z]*r'; then
  echo "Blocked: recursive force delete. Delete specific files instead." >&2
  exit 2
fi
exit 0
