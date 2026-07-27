# WDV4416 Stress Test

This project includes the required JMeter plan for the credit-card `POST /`
endpoint:

- `Content-Type: application/json` HTTP Header Manager
- Thread Group: **10,000 threads**, **1-second ramp-up**, **10 loops**
- HTTP Request: **POST** `http://localhost:3000/`
- View Results Tree listener writing `results/view-results-tree.csv`
- Summary Report listener writing `results/summary-report.csv`
- **100,000 total requests**, matching the assignment video transcript
- HTML reports generated from the listener CSVs and JMeter test log

## One-time setup

Install Node dependencies and JMeter:

```bash
npm install
brew install jmeter
```

Docker Desktop must be running.

## Run the assignment

Use three terminals from this project folder.

Terminal 1 — start MongoDB:

```bash
./scripts/start-services.sh
```

Terminal 2 — start the API:

```bash
npm start
```

Terminal 3 — use the exact single-engine CLI workflow demonstrated in class:

```bash
./stress-test.sh
```

That script runs:

```bash
jmeter -n -t "stress-test.jmx" -l "results.jtl" -e -o "report"
```

Both `results.jtl` and the `report` directory must not exist before starting.

## macOS native-thread workaround

The class recording was made on Windows. On this Mac, a single JVM cannot
create 10,000 native JMeter threads and stops with `pthread_create ... EAGAIN`.
Use the macOS runner to complete the transcript's full workload:

```bash
./scripts/run-stress-test.sh
```

The script launches three simultaneous local JMeter CLI engines (3,334 + 3,333
+ 3,333 threads), each running 10 loops. This preserves 10,000 aggregate users
and 100,000 requests. It merges and time-sorts each listener's output and
refuses to generate reports unless all 100,000 samples are present. Each engine
has a distinct thread-group name in the generated data so concurrency is not
mistaken for a single 3,333-thread group. The submitted `stress-test.jmx`
retains the transcript's 10,000-thread, one-second ramp-up, ten-loop settings.

The last command creates:

```text
results/view-results-tree.csv
results/summary-report.csv
results.jtl
reports/view-results-tree/index.html
reports/summary-report/index.html
report/index.html
```

Open the reports on macOS with:

```bash
open reports/view-results-tree/index.html
open reports/summary-report/index.html
open report/index.html
```

The JMeter GUI can be used to inspect `stress-test.jmx`, but the stress test
itself should be run from the CLI as shown above. Keep the terminal showing the
CLI command and its final summary visible when recording the submission video.

## Verified run on this Mac

The transcript-aligned macOS run produced:

- 100,000 samples from 10,000 distinct JMeter threads
- 10 samples per thread
- estimated peak concurrency of 10,000 threads
- 45.842-second wall-clock test duration
- 4.328-second average and 12.155-second maximum response time
- 100,000 HTTP 201 responses and zero request errors

The instructor's recording also ran 100,000 requests, but its 12-minute duration
and 89.44% error rate describe that older Windows laptop and are not required
outcomes. A valid stress test may complete without errors; the elevated response
times still demonstrate substantial load.
