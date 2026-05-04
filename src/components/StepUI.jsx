import { EQUIPMENT } from '../sim/moistureSimulation'

const STEPS = [
  {
    id: 0,
    icon: '\u{1F3E0}',
    title: 'Overview',
    desc: 'Smart umbrella dryer prototype with modeled wetness and moisture-based drying time.',
  },
  {
    id: 1,
    icon: '\u{1F6AA}',
    title: 'Door opens',
    desc: 'Access opens. Wet umbrella ready to load.',
  },
  {
    id: 2,
    icon: '\u{2602}\u{FE0F}',
    title: 'Insert umbrella',
    desc: 'Umbrella is placed on the hook. Water drains to the tray.',
  },
  {
    id: 3,
    icon: '\u{1F390}',
    title: 'Airflow ready',
    desc: 'Load is staged; blower path and vents are aligned for the dry cycle.',
  },
  {
    id: 4,
    icon: '\u{1F4A8}',
    title: 'Drying',
    desc: 'Heater and blower run until moisture approaches the target threshold.',
  },
  {
    id: 5,
    icon: '\u{2705}',
    title: 'Complete',
    desc: 'Target moisture reached. Door can open for pickup.',
  },
]

function formatMmSs(totalSec) {
  const s = Math.max(0, Math.floor(totalSec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r.toString().padStart(2, '0')}`
}

const selectBase = {
  padding: '6px 8px',
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.25)',
  background: 'rgba(0,0,0,0.35)',
  color: '#fff',
  fontSize: 12,
  minWidth: 120,
}

export default function StepUI({
  currentStep,
  onNext,
  onPrev,
  nextDisabledDuringDrying = false,
  wetnessPreset,
  onWetnessPresetChange,
  heaterLevel,
  fanLevel,
  onHeaterChange,
  onFanChange,
  disableEquipmentDuringDrying = false,
  onStartTimedSimulation,
  onStopTimedSimulation,
  scenarioRunning,
  introDwellSec = 3,
  targetMoisturePercent = 3,
  initialMoisturePercent = 0,
  simulatedWaterMl = null,
  moisturePercent = 0,
  estimatedDryDurationSec = 0,
  dryingElapsedSec = 0,
  dryingTotalSec,
  lastDryingRecordedSec = null,
  cycleLog = [],
}) {
  const wetnessLocked = disableEquipmentDuringDrying && currentStep === 4
  const blockControls = wetnessLocked

  return (
    <div
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        padding: '20px 20px 22px 22px',
        gap: '12px',
        zIndex: 100,
        background:
          'linear-gradient(90deg, rgba(0,0,0,0.55) 0%, transparent 55%, transparent 100%)',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: '16px',
          padding: '14px 20px',
          backdropFilter: 'blur(12px)',
          textAlign: 'left',
          maxWidth: 'min(420px, calc(100vw - 40px))',
          width: 'min(420px, calc(100vw - 40px))',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            fontSize: '28px',
            lineHeight: 1,
            marginTop: '-6px',
            marginBottom: '10px',
          }}
        >
          {STEPS[currentStep].icon}
        </div>
        <div
          style={{
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '18px',
            fontFamily: 'sans-serif',
          }}
        >
          Step {currentStep + 1} of {STEPS.length}: {STEPS[currentStep].title}
        </div>
        <div
          style={{
            color: '#a8dadc',
            fontSize: '13px',
            marginTop: '6px',
            fontFamily: 'sans-serif',
          }}
        >
          {STEPS[currentStep].desc}
        </div>

        <div
          style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid rgba(255,255,255,0.12)',
            fontFamily: 'system-ui, sans-serif',
            fontSize: 12,
            color: '#e8f1ff',
          }}
        >
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#7ec8ff',
              marginBottom: '8px',
              letterSpacing: '0.04em',
            }}
          >
            Wetness scenario (randomized volume per band)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            {[
              { id: 'random', label: 'Random band' },
              { id: 'light', label: 'Light (20–50 mL)' },
              { id: 'medium', label: 'Medium (60–100 mL)' },
              { id: 'heavy', label: 'Heavy (101+ mL)' },
            ].map((o) => (
              <button
                key={o.id}
                type="button"
                disabled={blockControls}
                onClick={() => onWetnessPresetChange(o.id)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  border:
                    wetnessPreset === o.id
                      ? '1px solid #00bfff'
                      : '1px solid rgba(255,255,255,0.2)',
                  background:
                    wetnessPreset === o.id
                      ? 'rgba(0, 191, 255, 0.18)'
                      : 'rgba(255,255,255,0.06)',
                  color: '#e8f1ff',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: blockControls ? 'not-allowed' : 'pointer',
                  opacity: blockControls ? 0.6 : 1,
                }}
              >
                {o.label}
              </button>
            ))}
          </div>

          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: '#7ec8ff',
              marginBottom: '6px',
              letterSpacing: '0.04em',
            }}
          >
            Equipment (affects drying duration)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ color: '#a8dadc', fontSize: 10 }}>Heater</span>
              <select
                value={heaterLevel}
                disabled={blockControls}
                onChange={(e) => onHeaterChange(e.target.value)}
                style={{ ...selectBase, opacity: blockControls ? 0.6 : 1 }}
              >
                {Object.entries(EQUIPMENT.heater).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ color: '#a8dadc', fontSize: 10 }}>Blower</span>
              <select
                value={fanLevel}
                disabled={blockControls}
                onChange={(e) => onFanChange(e.target.value)}
                style={{ ...selectBase, opacity: blockControls ? 0.6 : 1 }}
              >
                {Object.entries(EQUIPMENT.fan).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {simulatedWaterMl != null && (
            <div
              style={{
                marginBottom: 8,
                padding: '8px 10px',
                borderRadius: 8,
                background: 'rgba(0,191,255,0.08)',
                border: '1px solid rgba(0,191,255,0.2)',
                lineHeight: 1.5,
              }}
            >
              <div>
                <strong>Simulated spray:</strong> {simulatedWaterMl} mL
              </div>
              <div>
                <strong>Initial moisture:</strong> {initialMoisturePercent.toFixed(1)}%
              </div>
              <div>
                <strong>Current moisture:</strong> {moisturePercent.toFixed(1)}%
              </div>
              <div style={{ fontSize: 11, color: 'rgba(232,241,255,0.75)', marginTop: 4 }}>
                Target end state: ~{targetMoisturePercent}% moisture. Nominal model: 2 s × starting
                moisture % × equipment factors (see code constants).
              </div>
            </div>
          )}

          {currentStep === 4 && dryingTotalSec != null && (
            <div style={{ marginBottom: 8 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  color: '#a8dadc',
                  marginBottom: 4,
                }}
              >
                <span>
                  {formatMmSs(dryingElapsedSec)} / {formatMmSs(dryingTotalSec)}
                </span>
                <span>Moisture {moisturePercent.toFixed(1)}%</span>
              </div>
              <div
                style={{
                  height: 6,
                  borderRadius: 4,
                  background: 'rgba(255,255,255,0.12)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.round(
                      Math.min(1, dryingElapsedSec / Math.max(0.001, dryingTotalSec)) * 100
                    )}%`,
                    borderRadius: 4,
                    background: 'linear-gradient(90deg, #ffb347, #00bfff)',
                    transition: 'width 0.12s ease-out',
                  }}
                />
              </div>
            </div>
          )}

          {lastDryingRecordedSec != null && currentStep === 5 && (
            <div style={{ marginBottom: 8, fontSize: 12, color: '#6ee7b7' }}>
              Last cycle drying time: <strong>{lastDryingRecordedSec.toFixed(1)} s</strong> to reach ~
              {targetMoisturePercent}% moisture.
            </div>
          )}

          <div style={{ fontSize: 11, color: 'rgba(232,241,255,0.55)', marginBottom: 8 }}>
            Estimated dry duration from current sample and equipment:{' '}
            <strong>{Math.round(estimatedDryDurationSec)} s</strong> (preview only before run).
          </div>

          {cycleLog.length > 0 && (
            <div
              style={{
                marginTop: 6,
                padding: '8px 10px',
                borderRadius: 8,
                background: 'rgba(0,0,0,0.25)',
                maxHeight: 120,
                overflow: 'auto',
                fontSize: 10,
                color: 'rgba(232,241,255,0.85)',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: 6, color: '#7ec8ff' }}>
                Recent runs (newest first)
              </div>
              {cycleLog.slice(0, 5).map((row, i) => (
                <div key={row.at + i} style={{ marginBottom: 4, lineHeight: 1.35 }}>
                  {row.initialMoisturePercent?.toFixed(1)}% start, {row.simulatedWaterMl} mL,{' '}
                  {row.dryingSeconds}s dry, {row.heaterLevel}/{row.fanLevel} equipment
                </div>
              ))}
            </div>
          )}

          <div
            style={{
              marginTop: 10,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <button
              type="button"
              disabled={scenarioRunning}
              onClick={onStartTimedSimulation}
              style={{
                padding: '8px 16px',
                borderRadius: 50,
                border: 'none',
                background: scenarioRunning
                  ? 'rgba(42,157,143,0.35)'
                  : 'linear-gradient(135deg, #2a9d8f, #00bfff)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 600,
                cursor: scenarioRunning ? 'not-allowed' : 'pointer',
              }}
            >
              Timed simulation
            </button>
            <button
              type="button"
              disabled={!scenarioRunning}
              onClick={onStopTimedSimulation}
              style={{
                padding: '8px 16px',
                borderRadius: 50,
                border: '1px solid rgba(255,107,53,0.6)',
                background: 'rgba(255,107,53,0.12)',
                color: '#ffb4a2',
                fontSize: 13,
                fontWeight: 600,
                cursor: !scenarioRunning ? 'not-allowed' : 'pointer',
              }}
            >
              Stop auto-advance
            </button>
            <span style={{ fontSize: 10, color: 'rgba(232,241,255,0.5)' }}>
              First four steps hold {introDwellSec}s each; drying length follows moisture and
              equipment.
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          gap: '10px',
          alignItems: 'center',
          justifyContent: 'flex-start',
          width: 'min(420px, calc(100vw - 40px))',
          pointerEvents: 'auto',
        }}
      >
        {STEPS.map((s, i) => (
          <div
            key={s.id}
            style={{
              width: i === currentStep ? '28px' : '10px',
              height: '10px',
              borderRadius: '5px',
              background:
                i < currentStep
                  ? '#2a9d8f'
                  : i === currentStep
                    ? '#00bfff'
                    : 'rgba(255,255,255,0.25)',
              transition: 'all 0.3s ease',
            }}
          />
        ))}
      </div>

      <div style={{ display: 'flex', gap: '16px', pointerEvents: 'auto' }}>
        <button
          type="button"
          onClick={onPrev}
          disabled={currentStep === 0}
          style={{
            padding: '10px 28px',
            borderRadius: '50px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(255,255,255,0.1)',
            color: currentStep === 0 ? 'rgba(255,255,255,0.3)' : '#fff',
            fontSize: '15px',
            cursor: currentStep === 0 ? 'not-allowed' : 'pointer',
            backdropFilter: 'blur(8px)',
            fontFamily: 'sans-serif',
            transition: 'all 0.2s ease',
          }}
        >
          &larr; Prev
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={
            currentStep === STEPS.length - 1 || nextDisabledDuringDrying
          }
          style={{
            padding: '10px 28px',
            borderRadius: '50px',
            border: 'none',
            background:
              currentStep === STEPS.length - 1 || nextDisabledDuringDrying
                ? 'rgba(42,157,143,0.35)'
                : 'linear-gradient(135deg, #00bfff, #2a9d8f)',
            color: '#fff',
            fontSize: '15px',
            cursor:
              currentStep === STEPS.length - 1 || nextDisabledDuringDrying
                ? 'not-allowed'
                : 'pointer',
            fontFamily: 'sans-serif',
            fontWeight: 600,
            boxShadow:
              nextDisabledDuringDrying || currentStep === STEPS.length - 1
                ? 'none'
                : '0 4px 20px rgba(0,191,255,0.3)',
            transition: 'all 0.2s ease',
          }}
        >
          {currentStep === STEPS.length - 1
            ? 'Done'
            : nextDisabledDuringDrying
              ? 'Drying…'
              : 'Next \u2192'}
        </button>
      </div>
    </div>
  )
}
