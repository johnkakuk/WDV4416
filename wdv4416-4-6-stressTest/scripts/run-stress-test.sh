#!/usr/bin/env bash
set -euo pipefail

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_dir"

if ! command -v jmeter >/dev/null 2>&1; then
  echo "JMeter is not installed. Install it with: brew install jmeter" >&2
  exit 1
fi

if ! curl --silent --fail --max-time 3 http://localhost:3000/ >/dev/null 2>&1; then
  # GET / normally returns 404; any HTTP response proves Express is reachable.
  http_status="$(curl --silent --output /dev/null --write-out '%{http_code}' --max-time 3 http://localhost:3000/ || true)"
  if [[ "$http_status" == "000" ]]; then
    echo "The API is not reachable on http://localhost:3000." >&2
    echo "Start it in another terminal with: npm start" >&2
    exit 1
  fi
fi

mkdir -p results reports
rm -f results/view-results-tree.csv results/summary-report.csv
rm -f results.jtl
rm -f results/jmeter-engine-*.log results/jmeter-engine-*.out
rm -f results/report-view.log results/report-summary.log results/report-class.log
rm -rf results/parts
rm -rf reports/view-results-tree reports/summary-report
rm -rf report

# macOS caps a single process below the transcript's 10,000 native threads.
# Three simultaneous CLI engines generate the required aggregate concurrency
# without changing the submitted plan's 10,000-thread, 10-loop defaults.
engine_count="${JMETER_ENGINES:-3}"
total_threads=10000
loop_count=10
mkdir -p results/parts
runtime_dir="$(mktemp -d "${TMPDIR:-/tmp}/wdv4416-jmeter.XXXXXX")"
trap 'rm -rf "$runtime_dir"' EXIT

pids=()
echo "Starting $engine_count simultaneous JMeter CLI engines..."
for ((engine = 1; engine <= engine_count; engine++)); do
  threads=$((total_threads / engine_count))
  if ((engine <= total_threads % engine_count)); then
    threads=$((threads + 1))
  fi

  runtime_plan="$runtime_dir/stress-test-engine-$engine.jmx"
  cp stress-test.jmx "$runtime_plan"
  sed -i '' \
    -e "s#<stringProp name=\"ThreadGroup.num_threads\">10000</stringProp>#<stringProp name=\"ThreadGroup.num_threads\">$threads</stringProp>#" \
    -e "s#testname=\"Stress Thread Group Assignment\"#testname=\"Stress Thread Group Assignment - Engine $engine\"#" \
    -e "s#results/view-results-tree.csv#results/parts/view-results-tree-$engine.csv#" \
    -e "s#results/summary-report.csv#results/parts/summary-report-$engine.csv#" \
    "$runtime_plan"

  echo "  Engine $engine: $threads threads x $loop_count loops"
  (
    export HEAP="${HEAP:--Xms512m -Xmx1g -XX:MaxMetaspaceSize=256m}"
    export JVM_ARGS="${JVM_ARGS:--Xss256k}"
    jmeter -n \
      -t "$runtime_plan" \
      -j "results/jmeter-engine-$engine.log" \
      > "results/jmeter-engine-$engine.out" 2>&1
  ) &
  pids+=("$!")
done

failed=0
for index in "${!pids[@]}"; do
  engine=$((index + 1))
  if wait "${pids[$index]}"; then
    tail -n 4 "results/jmeter-engine-$engine.out"
  else
    echo "JMeter engine $engine failed; see results/jmeter-engine-$engine.log." >&2
    failed=1
  fi
done

if ((failed != 0)); then
  exit 1
fi

for listener in view-results-tree summary-report; do
  first_part="results/parts/$listener-1.csv"
  head -n 1 "$first_part" > "results/$listener.csv"
  merged_data="$runtime_dir/$listener.data"
  : > "$merged_data"
  for ((engine = 1; engine <= engine_count; engine++)); do
    tail -n +2 "results/parts/$listener-$engine.csv" >> "$merged_data"
  done
  LC_ALL=C sort -t, -k1,1n "$merged_data" >> "results/$listener.csv"
done

sample_count="$(($(wc -l < results/view-results-tree.csv) - 1))"
expected_samples=$((total_threads * loop_count))
if ((sample_count != expected_samples)); then
  echo "Expected $expected_samples samples but received $sample_count; reports were not generated." >&2
  exit 1
fi

rm -rf results/parts
cp results/view-results-tree.csv results.jtl
echo "All $expected_samples samples completed."

echo "Generating the View Results Tree HTML report..."
jmeter -g results/view-results-tree.csv \
  -o reports/view-results-tree \
  -j results/report-view.log

echo "Generating the Summary Report HTML report..."
jmeter -g results/summary-report.csv \
  -o reports/summary-report \
  -j results/report-summary.log

echo "Generating the transcript-style CLI HTML report..."
jmeter -g results.jtl \
  -o report \
  -j results/report-class.log

echo
echo "Done."
echo "CSV files:"
echo "  results/view-results-tree.csv"
echo "  results/summary-report.csv"
echo "JMeter test log:"
echo "  results.jtl"
echo "HTML reports:"
echo "  reports/view-results-tree/index.html"
echo "  reports/summary-report/index.html"
echo "  report/index.html"
