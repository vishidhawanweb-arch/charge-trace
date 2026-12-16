# Charge Trace

Turns raw charger readings (voltage and current over time) into a score you can explain.

**[Open the live demo](https://vishidhawanweb-arch.github.io/charge-trace/)**

![Charge Trace screenshot](screenshot.png)

## What it does

- Reads a CSV of time, volts and amps, and reports bad rows instead of guessing them
- Calculates peak power, energy (Wh) and charge (mAh) with trapezoidal integration
- Finds charging dropouts, low power and unstable voltage
- Shows the measurement and a next step behind every point deducted

## Design choices

- **Scoring is rule-based, not AI.** The same readings always give the same score, and each deduction can be checked.
- **Idle time is not a fault.** Only a gap between two charging periods counts as a dropout.
- **It does not claim to measure battery health.** Voltage and current from one session cannot show that.

## Run it

Needs Node 20 or later. There is nothing to install.

```bash
npm test     # run the tests
npm start    # serve the page locally
```

`engine.js` holds the logic and has no interface code, `engine.test.js` tests it, and `app.js` draws the page.

## Limits

The thresholds are sensible defaults, not a certified standard. Samples are synthetic.

## About this project

A personal demo project with fictional data, built with AI-assisted development (Claude). It contains no employer or client code or data.
