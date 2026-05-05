import { SYSTEM_STATUS as SS } from '../sim/systemStatusLabels'
import { EQUIPMENT } from '../sim/moistureSimulation'

export { SYSTEM_STATUS } from '../sim/systemStatusLabels'

function moistureLevelLabel(pct) {
  if (pct >= 52) return 'Heavy'
  if (pct >= 20) return 'Medium'
  return 'Light'
}

function dryWeightGrams(variant) {
  return variant === 'folding' ? 318 : 468
}

export default function SensorDisplayPanel({
  umbrellaLoaded,
  moisturePercent,
  simulatedWaterMl,
  umbrellaVariant,
  umbrellaFabricMaterial = 'polyester',
  currentStep,
  dryingElapsedSec = 0,
  dryingTotalSec = null,
  lastCompletedDryingSec = null,
  heaterLevel = 'medium',
  fanLevel = 'medium',
}) {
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

  let systemStatus = SS.PRE_HEAT
  if (!umbrellaLoaded) {
    systemStatus = SS.PRE_HEAT
  } else if (currentStep <= 3) {
    systemStatus = SS.PRE_HEAT
  } else if (currentStep === 4) {
    systemStatus = SS.DRYING
  } else {
    systemStatus = SS.COMPLETE
  }

  const fabricLabel =
    umbrellaFabricMaterial === 'nylon'
      ? 'Nylon'
      : umbrellaFabricMaterial === 'polyester'
        ? 'Polyester'
        : String(umbrellaFabricMaterial)

  const moistureLevel = umbrellaLoaded ? moistureLevelLabel(moisturePercent) : '—'
  const pctDisplay =
    umbrellaLoaded ? `${moisturePercent.toFixed(1)} %` : '—'

  const dry = dryWeightGrams(umbrellaVariant)
  const weightGrams = umbrellaLoaded
    ? Math.round(dry + moisturePercent * 1.85)
    : '—'

  const dripTimer =
    currentStep === 4 && dryingTotalSec != null
      ? `${Math.floor(dryingElapsedSec)} s / ${Math.ceil(dryingTotalSec)} s`
      : lastCompletedDryingSec != null
        ? `${lastCompletedDryingSec.toFixed(1)} s (last)`
        : '—'

  const statusColor =
    systemStatus === SS.DRYING
      ? '#ffb347'
      : systemStatus === SS.COMPLETE
        ? '#6ee7b7'
        : '#a8dadc'

  const heaterW = EQUIPMENT.heater[heaterLevel]?.electricalW ?? '—'
  const fanW = EQUIPMENT.fan[fanLevel]?.electricalW ?? '—'
  const approxLoadW =
    typeof heaterW === 'number' && typeof fanW === 'number'
      ? heaterW + fanW
      : '—'

  return (
    <div
      style={{
        position: 'fixed',
        right: 16,
        top: 72,
        zIndex: 200,
        width: 290,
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
      {row(
        'Umbrella shape',
        umbrellaVariant === 'folding' ? 'Folding (compact)' : 'Stick (long)'
      )}
      {row('Canopy fabric', fabricLabel)}
      {row('Applied water', simulatedWaterMl != null ? `${simulatedWaterMl} mL` : '—')}
      {row('Moisture content', pctDisplay)}
      {row('Moisture level', moistureLevel)}
      {row('Estimated mass', typeof weightGrams === 'number' ? `${weightGrams} g` : weightGrams)}
      {row('Drying segment', dripTimer)}
      {row(
        'Preset (heater / blower)',
        `${String(heaterLevel)} / ${String(fanLevel)}`
      )}
      {row(
        'Heater (nominal)',
        typeof heaterW === 'number' ? `~${heaterW} W` : `${heaterW}`
      )}
      {row(
        'Blower (nominal)',
        typeof fanW === 'number' ? `~${fanW} W` : `${fanW}`
      )}
      {row(
        'Approx. electrical (sum)',
        typeof approxLoadW === 'number' ? `~${approxLoadW} W` : `${approxLoadW}`
      )}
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
        Modeled readings for prototyping. Nominal watts are preset labels (design
        targets), not a live power meter. Connect sensors or PLC for measured data.
      </div>
    </div>
  )
}
