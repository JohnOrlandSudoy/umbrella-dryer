const STEPS = [
  { id: 0, icon: '\u{1F3E0}', title: 'Overview', desc: 'Smart Umbrella Dryer \u2014 8-slot carousel system with sensors.' },
  { id: 1, icon: '\u{1F6AA}', title: 'Door Opens', desc: 'Door opens automatically. Insert your wet umbrella.' },
  { id: 2, icon: '\u{2602}\u{FE0F}', title: 'Insert Umbrella', desc: 'Umbrella descends onto hook. Water drips into drain tray.' },
  { id: 3, icon: '\u{1F390}', title: 'Airflow ready', desc: 'Umbrella stays on the hook; the drying zone fan and vents are aligned.' },
  { id: 4, icon: '\u{1F4A8}', title: 'Drying Starts', desc: 'Door closes. Blower + heater activate. Hot air circulates.' },
  { id: 5, icon: '\u{2705}', title: 'Drying Complete', desc: 'Fan eases off. Umbrella is dry! Door opens — retrieve when ready.' },
]

function formatMmSs(totalSec) {
  const s = Math.max(0, Math.floor(totalSec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${r.toString().padStart(2, '0')}`
}

export default function StepUI({
  currentStep,
  onNext,
  onPrev,
  durationSeconds = 60,
  onDurationSecondsChange,
  durationMin = 15,
  durationMax = 900,
  autoRun = false,
  autoProgress = 0,
  autoElapsedSec = 0,
  effectiveDurationSec = 60,
  onStartAuto,
  onStopAuto,
}) {
  const remainingSec = Math.max(0, effectiveDurationSec - autoElapsedSec)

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
      {/* Step info card — naka-dock sa kaliwang gilid */}
      <div
        style={{
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: '16px',
          padding: '14px 20px',
          backdropFilter: 'blur(12px)',
          textAlign: 'left',
          maxWidth: 'min(380px, calc(100vw - 40px))',
          width: 'min(380px, calc(100vw - 40px))',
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

        {onStartAuto && onStopAuto && onDurationSecondsChange && (
          <div
            style={{
              marginTop: '14px',
              paddingTop: '12px',
              borderTop: '1px solid rgba(255,255,255,0.12)',
              fontFamily: 'system-ui, sans-serif',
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
              Auto run (hanggang tuyo / complete)
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  color: '#e8f1ff',
                  fontSize: '13px',
                }}
              >
                <span title={`${durationMin}–${durationMax} s`}>Oras (seg)</span>
                <input
                  type="number"
                  min={durationMin}
                  max={durationMax}
                  step={5}
                  disabled={autoRun}
                  value={durationSeconds}
                  title={`Kabuuang oras hanggang matapos ang lahat ng step (${durationMin}–${durationMax} s)`}
                  onChange={(e) => {
                    const v = e.target.value === '' ? durationMin : Number(e.target.value)
                    onDurationSecondsChange(Number.isFinite(v) ? v : durationMin)
                  }}
                  style={{
                    width: '72px',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.25)',
                    background: autoRun ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.35)',
                    color: '#fff',
                    fontSize: '14px',
                  }}
                />
              </label>
              {!autoRun ? (
                <button
                  type="button"
                  onClick={onStartAuto}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '50px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #2a9d8f, #00bfff)',
                    color: '#fff',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Start auto
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStopAuto}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '50px',
                    border: '1px solid rgba(255,107,53,0.6)',
                    background: 'rgba(255,107,53,0.15)',
                    color: '#ffb4a2',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Stop
                </button>
              )}
            </div>
            <div
              style={{
                marginTop: '6px',
                fontSize: '11px',
                color: 'rgba(232,241,255,0.55)',
              }}
            >
              Pantay ang oras sa bawat step (hal. 60s → ~10s kada step).
            </div>
            {autoRun && (
              <div style={{ marginTop: '10px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    color: '#a8dadc',
                    marginBottom: '4px',
                  }}
                >
                  <span>{formatMmSs(autoElapsedSec)} / {formatMmSs(effectiveDurationSec)}</span>
                  <span>Natitira: {formatMmSs(remainingSec)}</span>
                </div>
                <div
                  style={{
                    height: '6px',
                    borderRadius: '4px',
                    background: 'rgba(255,255,255,0.12)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.round(autoProgress * 100)}%`,
                      borderRadius: '4px',
                      background: 'linear-gradient(90deg, #2a9d8f, #00bfff)',
                      transition: 'width 0.15s ease-out',
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Step dots */}
      <div
        style={{
          display: 'flex',
          gap: '10px',
          alignItems: 'center',
          justifyContent: 'flex-start',
          width: 'min(380px, calc(100vw - 40px))',
          pointerEvents: 'auto',
        }}
      >
        {STEPS.map((s, i) => (
          <div
            key={i}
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
              cursor: 'pointer',
            }}
          />
        ))}
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: '16px', pointerEvents: 'auto' }}>
        <button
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
          onClick={onNext}
          disabled={currentStep === STEPS.length - 1}
          style={{
            padding: '10px 28px',
            borderRadius: '50px',
            border: 'none',
            background:
              currentStep === STEPS.length - 1
                ? 'rgba(42,157,143,0.4)'
                : 'linear-gradient(135deg, #00bfff, #2a9d8f)',
            color: '#fff',
            fontSize: '15px',
            cursor: currentStep === STEPS.length - 1 ? 'not-allowed' : 'pointer',
            fontFamily: 'sans-serif',
            fontWeight: 600,
            boxShadow: '0 4px 20px rgba(0,191,255,0.3)',
            transition: 'all 0.2s ease',
          }}
        >
          {currentStep === STEPS.length - 1 ? '\u2705 Complete' : 'Next \u2192'}
        </button>
      </div>
    </div>
  )
}
