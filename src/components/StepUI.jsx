const STEPS = [
  { id: 0, icon: '\u{1F3E0}', title: 'Overview', desc: 'Smart Umbrella Dryer \u2014 8-slot carousel system with sensors.' },
  { id: 1, icon: '\u{1F6AA}', title: 'Door Opens', desc: 'Door opens automatically. Insert your wet umbrella.' },
  { id: 2, icon: '\u{2602}\u{FE0F}', title: 'Insert Umbrella', desc: 'Umbrella descends onto hook. Water drips into drain tray.' },
  { id: 3, icon: '\u{1F504}', title: 'Carousel Rotates', desc: 'Carousel indexes 45\u00B0 to position umbrella into drying zone.' },
  { id: 4, icon: '\u{1F4A8}', title: 'Drying Starts', desc: 'Door closes. Blower + heater activate. Hot air circulates.' },
  { id: 5, icon: '\u{2705}', title: 'Drying Complete', desc: 'Umbrella is dry! Door opens. Retrieve your umbrella.' },
]

export default function StepUI({ currentStep, onNext, onPrev }) {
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
