#!/bin/bash
# Bloquea comandos de git destructivos antes de que Claude los ejecute.
# Basado en la skill git-guardrails-claude-code. Se permite `git push` normal
# (el flujo de trabajo es por ramas y PRs), pero no el push forzado.

INPUT=$(cat)
COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty' 2>/dev/null)

DANGEROUS_PATTERNS=(
  "push --force"
  "push -f( |$)"
  "git reset --hard"
  "reset --hard"
  "git clean -fd"
  "git clean -f"
  "git branch -D"
  "git checkout \."
  "git restore \."
)

for pattern in "${DANGEROUS_PATTERNS[@]}"; do
  if echo "$COMMAND" | grep -qE "$pattern"; then
    echo "BLOQUEADO: '$COMMAND' coincide con el patrón peligroso '$pattern'. El usuario no permite este comando." >&2
    exit 2
  fi
done

exit 0
