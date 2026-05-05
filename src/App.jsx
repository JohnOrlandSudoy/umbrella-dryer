import { useState, useEffect, useRef, useCallback, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment, ContactShadows, Html } from '@react-three/drei'
import * as THREE from 'three'
import UmbrellaStation from './components/UmbrellaStation'
import UmbrellaObject from './components/UmbrellaObject'
import WaterDrops from './components/WaterDrops'
import DryingAirflow from './components/DryingAirflow'
import StepUI from './components/StepUI'
import SensorDisplayPanel from './components/SensorDisplayPanel'
import {
  TARGET_MOISTURE_PERCENT,
  INTRO_DWELL_SEC,
  rollSimulatedMoisture,
  computeDryDurationSeconds,
  moistureAlongDryingTimeline,
} from './sim/moistureSimulation'

const DOOR_AUTO_HIDDEN_STEPS = [1, 2, 5]

/** Hook / canopy anchor inside chamber (world space; lower Y = hangs further down on rod) */
const UMBRELLA_INSIDE_POS = [0.15, -0.68, 0.06]
/** Slight tilt so canopy reads naturally under the carousel arm */
const UMBRELLA_HANG_EULER = [0.1, -0.7, 0.04]

const UMBRELLA_COLORS = {
  long: '#9b2d3d',
  folding: '#18181c',
}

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
  const [umbrellaVariant, setUmbrellaVariant] = useState('long')
  /** Canopy fabric for procedural umbrella visuals */
  const [umbrellaFabricMaterial, setUmbrellaFabricMaterial] = useState('polyester')
  const [showDoorManual, setShowDoorManual] = useState(true)

  /** Preset before roll (also used when manual Next reaches insert step) */
  const [wetnessPreset, setWetnessPreset] = useState('random')

  /** 'low' | 'medium' | 'high' — matches moistureSimulation EQUIPMENT keys */
  const [heaterLevel, setHeaterLevel] = useState('medium')
  const [fanLevel, setFanLevel] = useState('medium')

  const [scenarioRunning, setScenarioRunning] = useState(false)

  /** After loading sample; cleared when revisiting steps below insert */
  const moistureRolledRef = useRef(false)

  const [simulatedWaterMl, setSimulatedWaterMl] = useState(null)
  const [initialMoisturePercent, setInitialMoisturePercent] = useState(0)
  const [moisturePercent, setMoisturePercent] = useState(0)

  const [lastDryingRecordedSec, setLastDryingRecordedSec] = useState(null)
  const [cycleLog, setCycleLog] = useState([])
  const [dryingElapsedSec, setDryingElapsedSec] = useState(0)
  const [plannedDryingSec, setPlannedDryingSec] = useState(null)

  const dryingStartMs = useRef(null)
  const dryingTotalSecRef = useRef(8)
  const dryingInitialSnapshotRef = useRef(0)
  const dryingLogMetaRef = useRef({
    simulatedWaterMl: null,
    heaterLevel: 'medium',
    fanLevel: 'medium',
  })
  dryingLogMetaRef.current = { simulatedWaterMl, heaterLevel, fanLevel }

  const doorAutoHidden = DOOR_AUTO_HIDDEN_STEPS.includes(currentStep)
  const doorVisible = doorAutoHidden ? false : showDoorManual

  const [modelHover, setModelHover] = useState(null)
  const handleModelHover = useCallback((info) => {
    setModelHover(info)
  }, [])

  const umbrellaLoadedForDisplay = umbrellaVisible && currentStep >= 2

  const applyMoistureSample = useCallback(
    (r) => {
      setSimulatedWaterMl(r.simulatedWaterMl)
      setInitialMoisturePercent(r.initialMoisturePercent)
      setMoisturePercent(r.initialMoisturePercent)
      moistureRolledRef.current = true
    },
    [setSimulatedWaterMl, setInitialMoisturePercent, setMoisturePercent]
  )

  const clearMoistureSample = useCallback(() => {
    moistureRolledRef.current = false
    setSimulatedWaterMl(null)
    setInitialMoisturePercent(0)
    setMoisturePercent(0)
    setLastDryingRecordedSec(null)
    setDryingElapsedSec(0)
  }, [])

  const goToStep = useCallback(
    (step) => {
      const next = Math.max(0, Math.min(5, step))
      setCurrentStep(next)
      syncUmbrellaToStep(next, setUmbrellaVisible, setUmbrellaArrived)
    },
    []
  )

  /** Timed intro: auto-advance Overview → Door → Insert → Airflow */
  useEffect(() => {
    if (!scenarioRunning || currentStep >= 4) return undefined
    const id = window.setTimeout(() => {
      goToStep(currentStep + 1)
    }, INTRO_DWELL_SEC * 1000)
    return () => clearTimeout(id)
  }, [scenarioRunning, currentStep, goToStep])

  /** Drying physics on step 4 */
  useEffect(() => {
    if (currentStep !== 4) {
      dryingStartMs.current = null
      setDryingElapsedSec(0)
      setPlannedDryingSec(null)
      return undefined
    }

    const total = computeDryDurationSeconds(initialMoisturePercent, heaterLevel, fanLevel)
    dryingTotalSecRef.current = total
    setPlannedDryingSec(total)
    dryingInitialSnapshotRef.current = initialMoisturePercent
    dryingStartMs.current = Date.now()

    const id = window.setInterval(() => {
      const elapsed = dryingStartMs.current
        ? (Date.now() - dryingStartMs.current) / 1000
        : 0
      const T = dryingTotalSecRef.current
      setDryingElapsedSec(elapsed)
      const m = moistureAlongDryingTimeline(dryingInitialSnapshotRef.current, elapsed, T)
      setMoisturePercent(Number(m.toFixed(2)))

      if (elapsed >= T) {
        window.clearInterval(id)
        setMoisturePercent(TARGET_MOISTURE_PERCENT)
        setLastDryingRecordedSec(Number(T.toFixed(2)))

        const meta = dryingLogMetaRef.current
        const record = {
          at: Date.now(),
          simulatedWaterMl: meta.simulatedWaterMl,
          initialMoisturePercent: dryingInitialSnapshotRef.current,
          dryingSeconds: Number(T.toFixed(2)),
          heaterLevel: meta.heaterLevel,
          fanLevel: meta.fanLevel,
        }
        setCycleLog((rows) => [record, ...rows].slice(0, 20))

        setScenarioRunning(false)
        goToStep(5)
      }
    }, 100)

    return () => window.clearInterval(id)
  }, [currentStep, initialMoisturePercent, heaterLevel, fanLevel, goToStep])

  const estimatedDryDuration = computeDryDurationSeconds(
    initialMoisturePercent || 35,
    heaterLevel,
    fanLevel
  )

  const startTimedSimulation = useCallback(() => {
    clearMoistureSample()
    const r = rollSimulatedMoisture(wetnessPreset)
    applyMoistureSample(r)
    setScenarioRunning(true)
    goToStep(0)
  }, [wetnessPreset, applyMoistureSample, clearMoistureSample, goToStep])

  const stopScenario = useCallback(() => {
    setScenarioRunning(false)
    dryingStartMs.current = null
  }, [])

  const handleNext = () => {
    stopScenario()
    const next = Math.min(currentStep + 1, 5)
    if (next === 2 && !moistureRolledRef.current) {
      const r = rollSimulatedMoisture(wetnessPreset)
      applyMoistureSample(r)
    }
    setCurrentStep(next)
    syncUmbrellaToStep(next, setUmbrellaVisible, setUmbrellaArrived)
  }

  const handlePrev = () => {
    stopScenario()
    const prev = Math.max(currentStep - 1, 0)
    if (prev < 2) clearMoistureSample()
    setCurrentStep(prev)
    syncUmbrellaToStep(prev, setUmbrellaVisible, setUmbrellaArrived)
  }

  const visualWetness = umbrellaLoadedForDisplay
    ? Math.min(1, Math.max(0, moisturePercent / 100))
    : 0

  const showWaterDrips =
    umbrellaArrived && currentStep >= 2 && currentStep <= 3 && moisturePercent > 22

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
            key={`${umbrellaVariant}-${umbrellaFabricMaterial}`}
            visible={umbrellaVisible}
            position={UMBRELLA_INSIDE_POS}
            targetPosition={UMBRELLA_INSIDE_POS}
            hangEuler={UMBRELLA_HANG_EULER}
            variant={umbrellaVariant}
            fabricMaterial={umbrellaFabricMaterial}
            color={UMBRELLA_COLORS[umbrellaVariant]}
            wetness={visualWetness}
            currentStep={currentStep}
            fanDrying={currentStep === 4}
            onArrived={() => setUmbrellaArrived(true)}
          />

          <DryingAirflow
            active={currentStep === 4 && umbrellaVisible}
            target={[
              UMBRELLA_INSIDE_POS[0],
              UMBRELLA_INSIDE_POS[1] + 0.1,
              UMBRELLA_INSIDE_POS[2],
            ]}
          />

          <WaterDrops
            active={showWaterDrips}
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
              textTransform: 'uppercase',
            }}
          >
            Umbrella type
          </div>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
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
              Stick (pink)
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
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: '#7ec8ff',
              marginBottom: 8,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            Canopy fabric
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setUmbrellaFabricMaterial('polyester')}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border:
                  umbrellaFabricMaterial === 'polyester'
                    ? '1px solid #00bfff'
                    : '1px solid rgba(255,255,255,0.2)',
                background:
                  umbrellaFabricMaterial === 'polyester'
                    ? 'rgba(0, 191, 255, 0.2)'
                    : 'rgba(255,255,255,0.06)',
                color: '#e8f1ff',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Polyester
            </button>
            <button
              type="button"
              onClick={() => setUmbrellaFabricMaterial('nylon')}
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                border:
                  umbrellaFabricMaterial === 'nylon'
                    ? '1px solid #00bfff'
                    : '1px solid rgba(255,255,255,0.2)',
                background:
                  umbrellaFabricMaterial === 'nylon'
                    ? 'rgba(0, 191, 255, 0.2)'
                    : 'rgba(255,255,255,0.06)',
                color: '#e8f1ff',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Nylon
            </button>
          </div>
        </div>
      </div>

      <SensorDisplayPanel
        umbrellaLoaded={umbrellaLoadedForDisplay}
        moisturePercent={moisturePercent}
        simulatedWaterMl={simulatedWaterMl}
        umbrellaVariant={umbrellaVariant}
        umbrellaFabricMaterial={umbrellaFabricMaterial}
        currentStep={currentStep}
        dryingElapsedSec={dryingElapsedSec}
        dryingTotalSec={currentStep === 4 ? plannedDryingSec : null}
        lastCompletedDryingSec={lastDryingRecordedSec}
        heaterLevel={heaterLevel}
        fanLevel={fanLevel}
      />

      <button
        type="button"
        onClick={() => setShowDoorManual((v) => !v)}
        disabled={doorAutoHidden}
        title={
          doorAutoHidden
            ? 'Door is forced hidden while open in this step'
            : 'Show or hide the door (steps with cabinet closed only)'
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
          ? 'Door hidden (auto)'
          : showDoorManual
            ? 'Hide door'
            : 'Show door'}
      </button>

      <StepUI
        currentStep={currentStep}
        onNext={handleNext}
        onPrev={handlePrev}
        nextDisabledDuringDrying={currentStep === 4}
        wetnessPreset={wetnessPreset}
        onWetnessPresetChange={setWetnessPreset}
        heaterLevel={heaterLevel}
        fanLevel={fanLevel}
        onHeaterChange={setHeaterLevel}
        onFanChange={setFanLevel}
        disableEquipmentDuringDrying={currentStep === 4}
        onStartTimedSimulation={startTimedSimulation}
        onStopTimedSimulation={stopScenario}
        scenarioRunning={scenarioRunning}
        introDwellSec={INTRO_DWELL_SEC}
        targetMoisturePercent={TARGET_MOISTURE_PERCENT}
        initialMoisturePercent={initialMoisturePercent}
        simulatedWaterMl={simulatedWaterMl}
        moisturePercent={moisturePercent}
        estimatedDryDurationSec={estimatedDryDuration}
        dryingElapsedSec={dryingElapsedSec}
        dryingTotalSec={plannedDryingSec ?? undefined}
        lastDryingRecordedSec={lastDryingRecordedSec}
        cycleLog={cycleLog}
      />
    </div>
  )
}
