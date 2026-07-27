#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$project_dir"

if [[ -e results.jtl ]]; then
  echo "results.jtl already exists; move or remove it before running." >&2
  exit 1
fi

if [[ -e report ]]; then
  echo "report already exists; move or remove it before running." >&2
  exit 1
fi

# Exact CLI workflow demonstrated in the assignment transcript.
jmeter -n -t "stress-test.jmx" -l "results.jtl" -e -o "report"
