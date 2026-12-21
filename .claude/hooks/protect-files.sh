#!/usr/bin/env bash
# PreToolUse hook: block edits to vendored assets and deploy config.
# Exit code 2 blocks the tool call; stderr is shown to Claude as the reason.
INPUT=$(cat)
FILE=$(printf '%s' "$INPUT" | jq -r '.tool_input.file_path // empty')
[ -z "$FILE" ] && exit 0

REL="${FILE#"$CLAUDE_PROJECT_DIR"/}"
case "$REL" in
  www/*)
    echo "Blocked: www/ holds vendored third-party files. Put new code in a top-level file instead." >&2
    exit 2 ;;
  .github/workflows/jekyll-gh-pages.yml)
    echo "Blocked: the production deploy workflow changes only by a human-written PR." >&2
    exit 2 ;;
  .env|.env.*|*.pem|*.key)
    echo "Blocked: secret files must not be created or edited." >&2
    exit 2 ;;
esac
exit 0
