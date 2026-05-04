import { useState, useEffect, useRef } from 'react'

/** Katumbas ng spec: Pre-Heat → Drying → Cool-Down → Complete */
export const SYSTEM_STATUS = {
  PRE_HEAT: 'Pre-Heat',
  DRYING: 'Drying',
  COOL_DOWN: 'Cool-Down',
  COMPLETE: 'Complete',
}

function moistureLevelFromPercent(p) {
  if (p >= 52) return 'Heavy'
  if (p >= 20) return 'Medium'
  return 'Light'
}

function dryWeightGrams(variant) {
  return variant === 'folding' ? 318 : 468
}

function lerp01(a, b, t) {
  const x = Math.min(1, Math.max(0, t))
  return a + (b - a) * x
}

/**
 * Demo / placeholder para sa hardware sensors.
 * Kapag may tunay na API, palitan ang loob ng hook na ito ng fetch/WebSocket.
 */
export function useSensorSimulation({
  currentStep,
  umbrellaVisible,
  umbrellaVariant,
}) {
  const [moisturePercent, setMoisturePercent] = useState(0)
  const [moistureLevel, setMoistureLevel] = useState('Light')
  const [weightGrams, setWeightGrams] = useState(0)
  const [dryingSeconds, setDryingSeconds] = useState(0)
  const [systemStatus, setSystemStatus] = useState(SYSTEM_STATUS.PRE_HEAT)

  const stepEnteredAt = useRef(Date.now())
  const dryingTotalRef = useRef(0)

  useEffect(() => {
    stepEnteredAt.current = Date.now()
  }, [currentStep])

  useEffect(() => {
    const id = setInterval(() => {
      const tInStep = (Date.now() - stepEnteredAt.current) / 1000
      const hasLoad = umbrellaVisible && currentStep >= 2

      if (!hasLoad) {
        dryingTotalRef.current = 0
        setMoisturePercent(0)
        setMoistureLevel('Light')
        setWeightGrams(0)
        setDryingSeconds(0)
        setSystemStatus(SYSTEM_STATUS.PRE_HEAT)
        return
      }

      let m = 0
      let status = SYSTEM_STATUS.PRE_HEAT

      if (currentStep <= 3) {
        m = 84 + Math.sin(Date.now() / 900) * 1.5
        status = SYSTEM_STATUS.PRE_HEAT
      } else if (currentStep === 4) {
        status = SYSTEM_STATUS.DRYING
        const drySpan = 28
        const u = Math.min(1, tInStep / drySpan)
        m = lerp01(78, 14, u)
        dryingTotalRef.current += 0.25
        setDryingSeconds(Math.floor(dryingTotalRef.current))
      } else if (currentStep === 5) {
        if (tInStep < 5) {
          status = SYSTEM_STATUS.COOL_DOWN
          m = lerp01(14, 5, tInStep / 5)
        } else {
          status = SYSTEM_STATUS.COMPLETE
          m = 3.2 + Math.sin(Date.now() / 1200) * 0.35
        }
      }

      if (currentStep < 4) {
        dryingTotalRef.current = 0
        setDryingSeconds(0)
      }

      setMoisturePercent(m)
      setMoistureLevel(moistureLevelFromPercent(m))
      const dry = dryWeightGrams(umbrellaVariant)
      setWeightGrams(Math.round(dry + m * 1.85))
      setSystemStatus(status)
    }, 250)

    return () => clearInterval(id)
  }, [currentStep, umbrellaVisible, umbrellaVariant])

  return {
    moisturePercent,
    moistureLevel,
    weightGrams,
    dryingSeconds,
    systemStatus,
  }
}

export default function SensorDisplayPanel({
  currentStep,
  umbrellaVisible,
  umbrellaVariant,
}) {
  const { moisturePercent, moistureLevel, weightGrams, dryingSeconds, systemStatus } =
    useSensorSimulation({ currentStep, umbrellaVisible, umbrellaVariant })

  const row = (label, value) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 12,
        padding: '6px 0',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        fontSize: 13,
      }}
    >
      <span style={{ color: '#8eb8d4' }}>{label}</span>
      <span style={{ color: '#f0f7ff', fontWeight: 600, textAlign: 'right' }}>{value}</span>
    </div>
  )

  const statusColor =
    systemStatus === SYSTEM_STATUS.DRYING
      ? '#ffb347'
      : systemStatus === SYSTEM_STATUS.COMPLETE
        ? '#6ee7b7'
        : systemStatus === SYSTEM_STATUS.COOL_DOWN
          ? '#7ec8ff'
          : '#a8dadc'

  return (
    <div
      style={{
        position: 'fixed',
        right: 16,
        top: 72,
        zIndex: 200,
        width: 280,
        padding: '14px 16px',
        borderRadius: 12,
        border: '1px solid rgba(126, 200, 255, 0.35)',
        background: 'rgba(12, 18, 36, 0.94)',
        backdropFilter: 'blur(10px)',
        fontFamily: 'system-ui, sans-serif',
        boxShadow: '0 10px 32px rgba(0,0,0,0.35)',
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: '#7ec8ff',
          letterSpacing: '0.06em',
          marginBottom: 10,
        }}
      >
        DISPLAY (REAL-TIME)
      </div>
      {row('Moisture content', `${moisturePercent.toFixed(1)} %`)}
      {row('Moisture level', moistureLevel)}
      {row('Weight', `${weightGrams} g`)}
      {row('Drying time', `${dryingSeconds} s`)}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: 12,
          paddingTop: 10,
          marginTop: 4,
          fontSize: 13,
        }}
      >
        <span style={{ color: '#8eb8d4' }}>System status</span>
        <span style={{ color: statusColor, fontWeight: 700 }}>{systemStatus}</span>
      </div>
      <div
        style={{
          marginTop: 10,
          fontSize: 10,
          color: 'rgba(168,218,220,0.55)',
          lineHeight: 1.35,
        }}
      >
        Simulated values for demo — wire to sensors / PLC when available.
      </div>
    </div>
  )
}
