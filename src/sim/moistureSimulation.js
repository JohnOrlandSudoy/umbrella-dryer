/**
 * Demo calibration: sprayed water volume (simulated polyester / nylon uptake) maps to modeled moisture %.
 * Tuning hooks for thesis / kiosk — not physical measurement.
 */

export const TARGET_MOISTURE_PERCENT = 3

/** First four steps dwell at this interval when “Timed simulation” is running */
export const INTRO_DWELL_SEC = 3

/** User rule: ~2 s drying per 1% starting moisture → 15% ≈ 30 s at nominal equipment */
export const BASE_SECONDS_PER_MOISTURE_POINT = 2

/** Do not finish faster than this (readable UI + avoids zero-length cycles) */
export const MIN_DRYING_DURATION_SEC = 8

/**
 * Equipment presets: drying-time multiplier + nominal electrical draw for UI / BOM alignment.
 * Watt values are design targets for simulation labels—not live power-meter readings.
 * Heater: kept below ~1 kW per cabinet-class dryers; blower: spans ~200–500 W class.
 */
export const EQUIPMENT = {
  heater: {
    low: {
      label: 'Low (~35 °C target, ~420 W)',
      multiplier: 1.38,
      electricalW: 420,
    },
    medium: {
      label: 'Medium (~50 °C target, ~680 W)',
      multiplier: 1,
      electricalW: 680,
    },
    high: {
      label: 'High (~65 °C target, ~920 W)',
      multiplier: 0.72,
      electricalW: 920,
    },
  },
  fan: {
    low: {
      label: 'Low (~220 W blower)',
      multiplier: 1.26,
      electricalW: 220,
    },
    medium: {
      label: 'Medium (~350 W blower)',
      multiplier: 1,
      electricalW: 350,
    },
    high: {
      label: 'High (~480 W blower)',
      multiplier: 0.74,
      electricalW: 480,
    },
  },
}

function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n))
}

/** @param {'random'|'light'|'medium'|'heavy'} preset */
export function rollSimulatedMoisture(preset, rng = Math.random) {
  let bandPick = preset
  if (preset === 'random') {
    const u = rng()
    bandPick = u < 0.34 ? 'light' : u < 0.67 ? 'medium' : 'heavy'
  }

  let mlMin
  let mlMax
  let pctLow
  let pctHigh

  if (bandPick === 'light') {
    mlMin = 20
    mlMax = 50
    pctLow = 18
    pctHigh = 42
  } else if (bandPick === 'medium') {
    mlMin = 60
    mlMax = 100
    pctLow = 45
    pctHigh = 70
  } else {
    mlMin = 101
    mlMax = 145
    pctLow = 72
    pctHigh = 94
  }

  const ml = mlMin + rng() * (mlMax - mlMin)
  const t = mlMax === mlMin ? 0.5 : (ml - mlMin) / (mlMax - mlMin)
  let pct = pctLow + t * (pctHigh - pctLow)
  pct += (rng() - 0.5) * 6
  pct = clamp(Number(pct.toFixed(2)), TARGET_MOISTURE_PERCENT + 4, 98)

  return {
    simulatedWaterMl: Number(ml.toFixed(1)),
    initialMoisturePercent: pct,
    bandUsed: bandPick,
  }
}

export function moistureLevelLabel(pct) {
  if (pct >= 52) return 'Heavy'
  if (pct >= 20) return 'Medium'
  return 'Light'
}

export function computeDryDurationSeconds(initialMoisturePercent, heaterKey, fanKey) {
  const h = EQUIPMENT.heater[heaterKey]?.multiplier ?? 1
  const f = EQUIPMENT.fan[fanKey]?.multiplier ?? 1
  const raw =
    initialMoisturePercent * BASE_SECONDS_PER_MOISTURE_POINT * h * f
  return Math.max(MIN_DRYING_DURATION_SEC, raw)
}

export function moistureAlongDryingTimeline(initialPct, elapsedSec, totalSec, targetPct = TARGET_MOISTURE_PERCENT) {
  if (totalSec <= 0) return targetPct
  const u = clamp(elapsedSec / totalSec, 0, 1)
  const v = initialPct + (targetPct - initialPct) * u
  return Number(v.toFixed(2))
}
