"use client";

import { useMemo, useState } from "react";
import {
  formatPace,
  formatPaceInput,
  inputNumber,
  KM_PER_MILE,
  parsePaceInput,
  type PaceUnit,
} from "./pace-units";

type InputPair = "distance-time" | "pace-time" | "pace-distance";
type DistanceUnit = "km" | "mi";
type WeightUnit = "lb" | "kg";
type Activity = "walk" | "run";

type Calculation = {
  distanceKm: number;
  durationMin: number;
  paceMinKm: number;
  speedKmh: number;
  speedMph: number;
  grossCalories: number;
  activeCalories: number;
  restingCalories: number;
  vo2: number;
  mets: number;
  warning: string | null;
};

const KG_PER_LB = 0.45359237;

const pairOptions: Array<{
  value: InputPair;
  eyebrow: string;
  label: string;
}> = [
  { value: "distance-time", eyebrow: "01", label: "Distance + time" },
  { value: "pace-time", eyebrow: "02", label: "Pace or speed + time" },
  { value: "pace-distance", eyebrow: "03", label: "Pace or speed + distance" },
];

function parseClock(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return Number.NaN;

  if (!trimmed.includes(":")) {
    const minutes = Number(trimmed);
    return Number.isFinite(minutes) && minutes > 0 ? minutes : Number.NaN;
  }

  const parts = trimmed.split(":").map(Number);
  if (
    parts.some((part) => !Number.isFinite(part) || part < 0) ||
    (parts.length !== 2 && parts.length !== 3)
  ) {
    return Number.NaN;
  }

  if (parts.length === 2) {
    const [minutes, seconds] = parts;
    if (seconds >= 60) return Number.NaN;
    return minutes + seconds / 60;
  }

  const [hours, minutes, seconds] = parts;
  if (minutes >= 60 || seconds >= 60) return Number.NaN;
  return hours * 60 + minutes + seconds / 60;
}

function formatClock(minutes: number) {
  const totalSeconds = Math.max(0, Math.round(minutes * 60));
  const hours = Math.floor(totalSeconds / 3600);
  const remaining = totalSeconds % 3600;
  const mins = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${mins}:${String(seconds).padStart(2, "0")}`;
}

function calculateWorkout({
  pair,
  distance,
  duration,
  pace,
  paceUnit,
  distanceUnit,
  weight,
  weightUnit,
  incline,
  activity,
}: {
  pair: InputPair;
  distance: string;
  duration: string;
  pace: string;
  paceUnit: PaceUnit;
  distanceUnit: DistanceUnit;
  weight: string;
  weightUnit: WeightUnit;
  incline: string;
  activity: Activity;
}): { result: Calculation | null; error: string | null } {
  const distanceValue = Number(distance);
  const durationValue = parseClock(duration);
  const paceMinKmInput = parsePaceInput(pace, paceUnit);
  const weightValue = Number(weight);
  const inclineValue = Number(incline);

  if (!Number.isFinite(weightValue) || weightValue <= 0) {
    return { result: null, error: "Enter a valid body weight." };
  }

  if (!Number.isFinite(inclineValue) || inclineValue < 0 || inclineValue > 20) {
    return { result: null, error: "Incline must be between 0% and 20%." };
  }

  const distanceKmInput =
    distanceUnit === "km" ? distanceValue : distanceValue * KM_PER_MILE;

  let distanceKm: number;
  let durationMin: number;
  let paceMinKm: number;

  if (pair === "distance-time") {
    if (
      !Number.isFinite(distanceKmInput) ||
      !(distanceKmInput > 0) ||
      !Number.isFinite(durationValue) ||
      !(durationValue > 0)
    ) {
      return { result: null, error: "Enter a valid distance and time." };
    }
    distanceKm = distanceKmInput;
    durationMin = durationValue;
    paceMinKm = durationMin / distanceKm;
  } else if (pair === "pace-time") {
    if (
      !Number.isFinite(paceMinKmInput) ||
      !(paceMinKmInput > 0) ||
      !Number.isFinite(durationValue) ||
      !(durationValue > 0)
    ) {
      return { result: null, error: "Enter a valid pace or speed and time." };
    }
    paceMinKm = paceMinKmInput;
    durationMin = durationValue;
    distanceKm = durationMin / paceMinKm;
  } else {
    if (
      !Number.isFinite(paceMinKmInput) ||
      !(paceMinKmInput > 0) ||
      !Number.isFinite(distanceKmInput) ||
      !(distanceKmInput > 0)
    ) {
      return { result: null, error: "Enter a valid pace or speed and distance." };
    }
    paceMinKm = paceMinKmInput;
    distanceKm = distanceKmInput;
    durationMin = paceMinKm * distanceKm;
  }

  const speedKmh = 60 / paceMinKm;
  const speedMph = speedKmh / KM_PER_MILE;
  const speedMetersMin = (speedKmh * 1000) / 60;
  const grade = inclineValue / 100;
  const weightKg = weightUnit === "kg" ? weightValue : weightValue * KG_PER_LB;
  const vo2 =
    activity === "walk"
      ? 0.1 * speedMetersMin + 1.8 * speedMetersMin * grade + 3.5
      : 0.2 * speedMetersMin + 0.9 * speedMetersMin * grade + 3.5;
  const grossCalories = (vo2 * weightKg * 5 * durationMin) / 1000;
  const restingCalories = (3.5 * weightKg * 5 * durationMin) / 1000;
  const activeCalories = Math.max(0, grossCalories - restingCalories);

  let warning: string | null = null;
  if (activity === "walk" && (speedMph < 1.9 || speedMph > 3.7)) {
    warning =
      "This speed sits outside the ACSM walking equation’s usual 1.9–3.7 mph range, so treat the result as a broader estimate.";
  } else if (activity === "run" && speedMph < 5) {
    warning =
      "At this speed, use Run only if you were actually jogging. Otherwise, switch to Walk for the more appropriate equation.";
  }

  return {
    result: {
      distanceKm,
      durationMin,
      paceMinKm,
      speedKmh,
      speedMph,
      grossCalories,
      activeCalories,
      restingCalories,
      vo2,
      mets: vo2 / 3.5,
      warning,
    },
    error: null,
  };
}

export default function Home() {
  const [pair, setPair] = useState<InputPair>("distance-time");
  const [distanceUnit, setDistanceUnit] = useState<DistanceUnit>("km");
  const [paceUnit, setPaceUnit] = useState<PaceUnit>("min-km");
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("lb");
  const [activity, setActivity] = useState<Activity>("run");
  const [distance, setDistance] = useState("4.95");
  const [duration, setDuration] = useState("25:18");
  const [pace, setPace] = useState("5:07");
  const [weight, setWeight] = useState("146");
  const [incline, setIncline] = useState("0");

  const calculation = useMemo(
    () =>
      calculateWorkout({
        pair,
        distance,
        duration,
        pace,
        paceUnit,
        distanceUnit,
        weight,
        weightUnit,
        incline,
        activity,
      }),
    [
      pair,
      distance,
      duration,
      pace,
      paceUnit,
      distanceUnit,
      weight,
      weightUnit,
      incline,
      activity,
    ],
  );

  const result = calculation.result;

  function changePair(nextPair: InputPair) {
    if (result) {
      const displayDistance =
        distanceUnit === "km"
          ? result.distanceKm
          : result.distanceKm / KM_PER_MILE;
      setDistance(inputNumber(displayDistance));
      setDuration(formatClock(result.durationMin));
      setPace(formatPaceInput(result.paceMinKm, paceUnit));
    }
    setPair(nextPair);
  }

  function changeDistanceUnit(nextUnit: DistanceUnit) {
    if (nextUnit === distanceUnit) return;
    if (result) {
      const displayDistance =
        nextUnit === "km" ? result.distanceKm : result.distanceKm / KM_PER_MILE;
      setDistance(inputNumber(displayDistance));
    }
    setDistanceUnit(nextUnit);
  }

  function changePaceUnit(nextUnit: PaceUnit) {
    if (nextUnit === paceUnit) return;

    const paceMinKm = result?.paceMinKm ?? parsePaceInput(pace, paceUnit);
    if (Number.isFinite(paceMinKm) && paceMinKm > 0) {
      setPace(formatPaceInput(paceMinKm, nextUnit));
    } else if (pace.trim()) {
      setPace("");
    }
    setPaceUnit(nextUnit);
  }

  function changeWeightUnit(nextUnit: WeightUnit) {
    if (nextUnit === weightUnit) return;
    const value = Number(weight);
    if (Number.isFinite(value) && value > 0) {
      setWeight(
        inputNumber(nextUnit === "kg" ? value * KG_PER_LB : value / KG_PER_LB, 1),
      );
    }
    setWeightUnit(nextUnit);
  }

  function loadExample() {
    setPair("distance-time");
    setDistanceUnit("km");
    setPaceUnit("min-km");
    setWeightUnit("lb");
    setActivity("run");
    setDistance("4.95");
    setDuration("25:18");
    setPace("5:07");
    setWeight("146");
    setIncline("0");
  }

  const activeShare = result
    ? Math.min(100, (result.activeCalories / result.grossCalories) * 100)
    : 0;
  const paceInputLabel = paceUnit === "min-km" ? "Pace" : "Speed";
  const paceUnitLabel =
    paceUnit === "min-km" ? "min/km" : paceUnit === "kmh" ? "km/h" : "mph";
  const pacePlaceholder =
    paceUnit === "min-km" ? "5:07" : paceUnit === "kmh" ? "11.73" : "7.29";
  const paceHelp =
    paceUnit === "min-km"
      ? "Enter minutes:seconds per kilometre"
      : paceUnit === "kmh"
        ? "Enter treadmill speed in kilometres per hour"
        : "Enter treadmill speed in miles per hour";

  return (
    <main>
      <header className="site-header">
        <a className="brand brand-logo-slot" href="#top" aria-label="RUNGRY home">
          <img src="/rungry-placeholder.png" alt="RUNGRY" />
        </a>
        <div className="header-method">
          <span className="status-dot" aria-hidden="true" />
          Run / walk calorie estimate
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow">RUN / WALK CALORIE CALCULATOR / 01</p>
          <h1>
            Run and walk <span>calorie burn calculator.</span>
          </h1>
          <p className="hero-description">
            Enter any two workout values—distance, time, and pace or speed—then
            add your weight and treadmill incline. RUNGRY calculates the missing
            value and estimates calories burned.
          </p>
        </div>
        <div className="hero-proof" aria-label="Calculator attributes">
          <div>
            <strong>0%</strong>
            <span>default incline</span>
          </div>
          <div>
            <strong>3</strong>
            <span>input formats</span>
          </div>
          <div>
            <strong>2</strong>
            <span>values needed</span>
          </div>
        </div>
      </section>

      <section className="workspace" aria-label="Treadmill calorie calculator">
        <div className="calculator-card">
          <div className="card-heading">
            <div>
              <p className="section-label">YOUR WORKOUT</p>
              <h2>What do you know?</h2>
            </div>
            <button className="text-button" type="button" onClick={loadExample}>
              Load example <span aria-hidden="true">↗</span>
            </button>
          </div>

          <div className="pair-selector" aria-label="Known workout values">
            {pairOptions.map((option) => (
              <button
                type="button"
                key={option.value}
                className={pair === option.value ? "pair-option active" : "pair-option"}
                aria-pressed={pair === option.value}
                onClick={() => changePair(option.value)}
              >
                <span>{option.eyebrow}</span>
                {option.label}
              </button>
            ))}
          </div>

          <div className="form-section">
            <div className="form-section-heading">
              <span>Movement</span>
              <div className="unit-switch" aria-label="Distance unit">
                <button
                  type="button"
                  aria-pressed={distanceUnit === "km"}
                  className={distanceUnit === "km" ? "selected" : ""}
                  onClick={() => changeDistanceUnit("km")}
                >
                  KM
                </button>
                <button
                  type="button"
                  aria-pressed={distanceUnit === "mi"}
                  className={distanceUnit === "mi" ? "selected" : ""}
                  onClick={() => changeDistanceUnit("mi")}
                >
                  MI
                </button>
              </div>
            </div>

            <div className="field-grid">
              {pair !== "pace-time" && (
                <label className="metric-field">
                  <span>Distance</span>
                  <span className="input-shell">
                    <input
                      value={distance}
                      onChange={(event) => setDistance(event.target.value)}
                      inputMode="decimal"
                      aria-describedby="distance-help"
                    />
                    <b>{distanceUnit}</b>
                  </span>
                  <small id="distance-help">Decimal values are welcome</small>
                </label>
              )}

              {pair !== "distance-time" && (
                <div className="metric-field">
                  <label htmlFor="pace-input">{paceInputLabel}</label>
                  <span className="input-shell">
                    <input
                      id="pace-input"
                      value={pace}
                      onChange={(event) => setPace(event.target.value)}
                      inputMode={paceUnit === "min-km" ? "numeric" : "decimal"}
                      placeholder={pacePlaceholder}
                      aria-label={`${paceInputLabel} in ${paceUnitLabel}`}
                      aria-describedby="pace-help"
                    />
                    <select
                      value={paceUnit}
                      onChange={(event) =>
                        changePaceUnit(event.target.value as PaceUnit)
                      }
                      aria-label="Pace or speed unit"
                    >
                      <option value="min-km">min/km</option>
                      <option value="kmh">km/h</option>
                      <option value="mph">mph</option>
                    </select>
                  </span>
                  <small id="pace-help">{paceHelp}</small>
                </div>
              )}

              {pair !== "pace-distance" && (
                <label className="metric-field">
                  <span>Time</span>
                  <span className="input-shell">
                    <input
                      value={duration}
                      onChange={(event) => setDuration(event.target.value)}
                      inputMode="numeric"
                      placeholder="25:18"
                      aria-describedby="time-help"
                    />
                    <b>h:m:s</b>
                  </span>
                  <small id="time-help">25:18 or 1:05:00</small>
                </label>
              )}
            </div>
          </div>

          <div className="form-section last">
            <div className="form-section-heading">
              <span>Treadmill setup</span>
              <span className="instant-label">Results update instantly</span>
            </div>

            <div className="setup-grid">
              <label className="compact-field">
                <span>Body weight</span>
                <span className="compact-input-row">
                  <input
                    value={weight}
                    onChange={(event) => setWeight(event.target.value)}
                    inputMode="decimal"
                    aria-label={`Body weight in ${weightUnit}`}
                  />
                  <span className="mini-switch" aria-label="Weight unit">
                    <button
                      type="button"
                      aria-pressed={weightUnit === "lb"}
                      className={weightUnit === "lb" ? "selected" : ""}
                      onClick={() => changeWeightUnit("lb")}
                    >
                      lb
                    </button>
                    <button
                      type="button"
                      aria-pressed={weightUnit === "kg"}
                      className={weightUnit === "kg" ? "selected" : ""}
                      onClick={() => changeWeightUnit("kg")}
                    >
                      kg
                    </button>
                  </span>
                </span>
              </label>

              <label className="compact-field">
                <span>Incline</span>
                <span className="compact-input-row single">
                  <input
                    value={incline}
                    onChange={(event) => setIncline(event.target.value)}
                    inputMode="decimal"
                    aria-label="Treadmill incline percentage"
                  />
                  <b>%</b>
                </span>
              </label>

              <fieldset className="compact-field activity-field">
                <legend>Walk or run?</legend>
                <div className="activity-switch">
                  <button
                    type="button"
                    aria-pressed={activity === "walk"}
                    className={activity === "walk" ? "selected" : ""}
                    onClick={() => setActivity("walk")}
                  >
                    Walk
                  </button>
                  <button
                    type="button"
                    aria-pressed={activity === "run"}
                    className={activity === "run" ? "selected" : ""}
                    onClick={() => setActivity("run")}
                  >
                    Run
                  </button>
                </div>
                <small className="activity-help">
                  Choose what you actually did—walking and running use different
                  calorie equations.
                </small>
              </fieldset>
            </div>
          </div>
        </div>

        <aside className="result-card" aria-live="polite">
          {result ? (
            <>
              <div className="result-topline">
                <span className="live-pill">
                  <span aria-hidden="true" /> LIVE ESTIMATE
                </span>
                <span>{activity === "run" ? "RUN" : "WALK"} / TOTAL</span>
              </div>

              <div className="calorie-hero">
                <span className="result-kicker">Estimated burn</span>
                <div>
                  <strong>{Math.round(result.grossCalories)}</strong>
                  <span>kcal</span>
                </div>
                <p>Total estimated energy for this workout</p>
              </div>

              <div className="result-metrics">
                <div>
                  <span>Distance</span>
                  <strong>{result.distanceKm.toFixed(2)} km</strong>
                </div>
                <div>
                  <span>Time</span>
                  <strong>{formatClock(result.durationMin)}</strong>
                </div>
                <div>
                  <span>Pace</span>
                  <strong>{formatPace(result.paceMinKm)} /km</strong>
                </div>
                <div>
                  <span>Speed</span>
                  <strong>{result.speedKmh.toFixed(2)} km/h</strong>
                  <small>{result.speedMph.toFixed(2)} mph</small>
                </div>
              </div>

              <div className="energy-breakdown">
                <div className="breakdown-heading">
                  <span>Active above rest</span>
                  <strong>{Math.round(result.activeCalories)} kcal</strong>
                </div>
                <div className="energy-bar" aria-hidden="true">
                  <span style={{ width: `${activeShare}%` }} />
                </div>
                <div className="energy-legend">
                  <span>Resting {Math.round(result.restingCalories)}</span>
                  <span>Active {Math.round(result.activeCalories)}</span>
                </div>
              </div>

              {result.warning && (
                <p className="range-warning">
                  <span aria-hidden="true">!</span>
                  {result.warning}
                </p>
              )}

              <div className="result-footer">
                <span>{result.mets.toFixed(1)} METs</span>
                <span>{result.vo2.toFixed(1)} mL/kg/min</span>
              </div>
            </>
          ) : (
            <div className="empty-result">
              <span className="empty-mark" aria-hidden="true">/</span>
              <p className="section-label">READY WHEN YOU ARE</p>
              <h2>Add your workout values</h2>
              <p>{calculation.error ?? "Your estimate will appear here."}</p>
            </div>
          )}
        </aside>
      </section>

      <section className="method-section" id="method">
        <div className="method-intro">
          <p className="eyebrow">THE METHOD / 02</p>
          <h2>How the estimate works.</h2>
          <p>
            RUNGRY uses your speed, incline, weight, workout time, and whether
            you walked or ran to estimate calories burned.
          </p>
        </div>
        <div className="method-points">
          <div>
            <span>01</span>
            <strong>Speed first</strong>
            <p>Distance, pace, and time are resolved into one exact speed.</p>
          </div>
          <div>
            <span>02</span>
            <strong>Right equation</strong>
            <p>Walking and running use different ACSM calorie equations.</p>
          </div>
          <div>
            <span>03</span>
            <strong>Clear totals</strong>
            <p>See total estimated calories and the portion above resting energy.</p>
          </div>
        </div>
        <details className="formula-details">
          <summary>See the calculation details</summary>
          <div>
            <p>
              <strong>Walking VO₂:</strong> 0.1S + 1.8SG + 3.5
            </p>
            <p>
              <strong>Running VO₂:</strong> 0.2S + 0.9SG + 3.5
            </p>
            <p>
              S is speed in metres per minute and G is incline as a decimal.
              Calories = VO₂ × body weight in kg × 5 ÷ 1000 × minutes.
            </p>
          </div>
        </details>
      </section>

      <footer>
        <div className="brand footer-brand">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
          </span>
          <span>RUNGRY</span>
        </div>
        <p>
          Exercise estimates vary with individual physiology and treadmill
          calibration. This tool is informational and is not medical advice.
        </p>
        <span>ACSM-BASED / 2026</span>
      </footer>
    </main>
  );
}
