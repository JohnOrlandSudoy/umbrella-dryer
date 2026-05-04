import { useState, useEffect, useRef, Suspense, useCallback } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment, ContactShadows, Html } from '@react-three/drei'
import * as THREE from 'three'
import UmbrellaStation from './components/UmbrellaStation'
import UmbrellaObject from './components/UmbrellaObject'
import WaterDrops from './components/WaterDrops'
import DryingAirflow from './components/DryingAirflow'
import StepUI from './components/StepUI'
import SensorDisplayPanel from './components/SensorDisplayPanel'

/** Steps na “bukas” ang pintuan sa flow — auto-hide ang door assembly. */
const DOOR_AUTO_HIDDEN_STEPS = [1, 2, 5]

/**
 * Align sa carousel hook: mas malapit sa poste (-X), mas pababa (Y), konting Z.
 * Fine-tune dito kung iba ang sukat ng FBX sa device mo.
 */
/** World position ng payong sa loob — mas negative na Y = mas pababa. */
const UMBRELLA_INSIDE_POS = [0.15, -0.64, 0.06]
const UMBRELLA_HANG_EULER = [0.12, -0.72, 0.045]

const UMBRELLA_COLORS = {
  long: '#9b2d3d',
  folding: '#18181c',
}

const STEP_COUNT = 6
const MIN_DURATION_SEC = 15
const MAX_DURATION_SEC = 900

function syncUmbrellaToStep(step, setVisible, setArrived) {
  if (step >= 2) setVisible(true)
  else {
    setVisible(false)
    setArrived(false)
  }
  if (step >= 3) setArrived(true)
}

export default function App() {
  const [currentStep, setCurrentStep] = useState(0)
  const [umbrellaVisible, setUmbrellaVisible] = useState(false)
  const [umbrellaArrived, setUmbrellaArrived] = useState(false)
  /** `long` = mahaba pink sketch; `folding` = maliit na compact na folding. */
  const [umbrellaVariant, setUmbrellaVariant] = useState('long')
  /** Kapag false at hindi auto-hidden step, itinatago ang door (manual). Default true. */
  const [showDoorManual, setShowDoorManual] = useState(true)

  /** Auto demo: kabuuang oras (segundo) hanggang matapos ang lahat ng step → tuyo / complete. */
  const [durationSeconds, setDurationSeconds] = useState(60)
  const [autoRun, setAutoRun] = useState(false)
  const [autoElapsedSec, setAutoElapsedSec] = useState(0)
  const autoStartMs = useRef(0)
  const autoLastStepRef = useRef(-1)

  const doorAutoHidden = DOOR_AUTO_HIDDEN_STEPS.includes(currentStep)
  const doorVisible = doorAutoHidden ? false : showDoorManual

  /** Tooltip para sa FBX hover — nasa labas ng Canvas (hindi puwede ang <div> sa loob ng R3F). */
  const [modelHover, setModelHover] = useState(null)
  const handleModelHover = useCallback((info) => {
    setModelHover(info)
  }, [])

  const handleNext = () => {
    setAutoRun(false)
    const next = Math.min(currentStep + 1, 5)
    setCurrentStep(next)
    if (next === 2) setUmbrellaVisible(true)
    if (next >= 3) setUmbrellaArrived(true)
  }

  const handlePrev = () => {
    setAutoRun(false)
    const prev = Math.max(currentStep - 1, 0)
    setCurrentStep(prev)
    if (prev < 2) {
      setUmbrellaVisible(false)
      setUmbrellaArrived(false)
    }
  }

  const effectiveDuration = Math.min(
    MAX_DURATION_SEC,
    Math.max(MIN_DURATION_SEC, Number(durationSeconds) || MIN_DURATION_SEC)
  )

  useEffect(() => {
    if (!autoRun) return undefined

    autoStartMs.current = Date.now()
    autoLastStepRef.current = 0
    setAutoElapsedSec(0)
    setCurrentStep(0)
    syncUmbrellaToStep(0, setUmbrellaVisible, setUmbrellaArrived)

    const tickMs = 200
    const id = setInterval(() => {
      const elapsedMs = Date.now() - autoStartMs.current
      const elapsedSec = elapsedMs / 1000
      setAutoElapsedSec(elapsedSec)

      const totalMs = effectiveDuration * 1000
      if (elapsedMs >= totalMs) {
        clearInterval(id)
        setAutoElapsedSec(effectiveDuration)
        autoLastStepRef.current = 5
        setCurrentStep(5)
        syncUmbrellaToStep(5, setUmbrellaVisible, setUmbrellaArrived)
        setAutoRun(false)
        return
      }

      const segmentMs = totalMs / STEP_COUNT
      const step = Math.min(5, Math.floor(elapsedMs / segmentMs))
      if (autoLastStepRef.current !== step) {
        autoLastStepRef.current = step
        syncUmbrellaToStep(step, setUmbrellaVisible, setUmbrellaArrived)
        setCurrentStep(step)
      }
    }, tickMs)

    return () => clearInterval(id)
  }, [autoRun, effectiveDuration])

  const startAuto = useCallback(() => {
    setDurationSeconds(effectiveDuration)
    setAutoRun(true)
  }, [effectiveDuration])

  const stopAuto = useCallback(() => {
    setAutoRun(false)
    setAutoElapsedSec(0)
  }, [])

  const autoProgress = autoRun
    ? Math.min(1, autoElapsedSec / effectiveDuration)
    : 0

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)',
      }}
    >
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: [3, 2, 4], fov: 45 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={0.35} />
        <directionalLight
          position={[3, 5, 3]}
          intensity={1.3}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        {(currentStep === 4 || currentStep === 5) && (
          <>
            <pointLight position={[0, 0.8, 0]} color="#00bfff" intensity={1.2} />
            <pointLight position={[0, -0.5, 0]} color="#ff6b35" intensity={0.8} />
          </>
        )}
        <Environment preset="studio" />

        <Suspense
          fallback={
            <Html center>
              <div
                style={{
                  color: '#a8dadc',
                  fontFamily: 'sans-serif',
                  fontSize: '16px',
                  textAlign: 'center',
                }}
              >
                Loading Umbrella Dryer...
              </div>
            </Html>
          }
        >
          <UmbrellaStation doorVisible={doorVisible} onModelHover={handleModelHover} />

          <UmbrellaObject
            key={umbrellaVariant}
            visible={umbrellaVisible}
            position={UMBRELLA_INSIDE_POS}
            targetPosition={UMBRELLA_INSIDE_POS}
            hangEuler={UMBRELLA_HANG_EULER}
            variant={umbrellaVariant}
            color={UMBRELLA_COLORS[umbrellaVariant]}
            wetness={currentStep <= 3 ? 1.0 : currentStep === 4 ? 0.5 : 0.05}
            currentStep={currentStep}
            fanDrying={currentStep === 5}
            onArrived={() => setUmbrellaArrived(true)}
          />

          <DryingAirflow
            active={currentStep === 5 && umbrellaVisible}
            target={[
              UMBRELLA_INSIDE_POS[0],
              UMBRELLA_INSIDE_POS[1] + 0.1,
              UMBRELLA_INSIDE_POS[2],
            ]}
          />

          <WaterDrops
            active={umbrellaArrived && currentStep >= 2 && currentStep <= 3}
            origin={[
              UMBRELLA_INSIDE_POS[0],
              UMBRELLA_INSIDE_POS[1] + 0.12,
              UMBRELLA_INSIDE_POS[2],
            ]}
          />
        </Suspense>

        <ContactShadows
          position={[0, -1.02, 0]}
          opacity={0.45}
          scale={5}
          blur={2.5}
        />
        <OrbitControls
          enablePan={false}
          minDistance={2}
          maxDistance={8}
          autoRotate={currentStep === 0}
          autoRotateSpeed={0.8}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>

      {modelHover && (
        <div
          style={{
            position: 'fixed',
            left: modelHover.x,
            top: modelHover.y,
            zIndex: 10000,
            pointerEvents: 'none',
            maxWidth: 280,
            padding: '10px 12px',
            borderRadius: 10,
            border: '1px solid rgba(0, 191, 255, 0.35)',
            background: 'rgba(10, 18, 36, 0.92)',
            color: '#e8f1ff',
            fontSize: 12,
            fontFamily: 'system-ui, sans-serif',
            lineHeight: 1.45,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
          }}
        >
          <div style={{ color: '#00bfff', fontWeight: 700, marginBottom: 4 }}>Mesh</div>
          <div style={{ marginBottom: 8 }}>{modelHover.mesh}</div>
          <div style={{ color: '#00bfff', fontWeight: 700, marginBottom: 4 }}>Material</div>
          <div>{modelHover.materials.join(', ')}</div>
        </div>
      )}

      <div
        style={{
          position: 'fixed',
          top: 16,
          left: 16,
          zIndex: 200,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          alignItems: 'flex-start',
        }}
      >
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            border: '1px solid rgba(168, 218, 220, 0.35)',
            background: 'rgba(15, 20, 40, 0.92)',
            backdropFilter: 'blur(8px)',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#7ec8ff',
              marginBottom: 8,
              letterSpacing: '0.04em',
            }}
          >
            Payong (design)
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setUmbrellaVariant('long')}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border:
                  umbrellaVariant === 'long'
                    ? '1px solid #00bfff'
                    : '1px solid rgba(255,255,255,0.2)',
                background:
                  umbrellaVariant === 'long'
                    ? 'rgba(0, 191, 255, 0.2)'
                    : 'rgba(255,255,255,0.06)',
                color: '#e8f1ff',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Mahaba (pink)
            </button>
            <button
              type="button"
              onClick={() => setUmbrellaVariant('folding')}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border:
                  umbrellaVariant === 'folding'
                    ? '1px solid #00bfff'
                    : '1px solid rgba(255,255,255,0.2)',
                background:
                  umbrellaVariant === 'folding'
                    ? 'rgba(0, 191, 255, 0.2)'
                    : 'rgba(255,255,255,0.06)',
                color: '#e8f1ff',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Folding (compact)
            </button>
          </div>
        </div>
      </div>

      <SensorDisplayPanel
        currentStep={currentStep}
        umbrellaVisible={umbrellaVisible}
        umbrellaVariant={umbrellaVariant}
      />

      <button
        type="button"
        onClick={() => setShowDoorManual((v) => !v)}
        disabled={doorAutoHidden}
        title={
          doorAutoHidden
            ? 'Naka-auto hide habang bukas ang pintuan sa step na ito'
            : 'Itago / ipakita ang pintuan (saradong steps lang)'
        }
        style={{
          position: 'fixed',
          top: 16,
          right: 16,
          zIndex: 200,
          padding: '10px 14px',
          borderRadius: 10,
          border: '1px solid rgba(168, 218, 220, 0.35)',
          background: doorAutoHidden
            ? 'rgba(40, 40, 55, 0.75)'
            : 'rgba(15, 20, 40, 0.9)',
          color: doorAutoHidden ? '#888' : '#a8dadc',
          fontSize: 13,
          fontWeight: 600,
          cursor: doorAutoHidden ? 'not-allowed' : 'pointer',
          backdropFilter: 'blur(8px)',
        }}
      >
        {doorAutoHidden
          ? '🚪 Auto-hidden (open)'
          : showDoorManual
            ? '🚪 Hide door'
            : '🚪 Show door'}
      </button>

      <StepUI
        currentStep={currentStep}
        onNext={handleNext}
        onPrev={handlePrev}
        durationSeconds={durationSeconds}
        onDurationSecondsChange={setDurationSeconds}
        durationMin={MIN_DURATION_SEC}
        durationMax={MAX_DURATION_SEC}
        autoRun={autoRun}
        autoProgress={autoProgress}
        autoElapsedSec={autoElapsedSec}
        effectiveDurationSec={effectiveDuration}
        onStartAuto={startAuto}
        onStopAuto={stopAuto}
      />
    </div>
  )
}
