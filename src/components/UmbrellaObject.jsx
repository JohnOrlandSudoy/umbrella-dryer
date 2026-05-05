import { useRef, useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const WOOD = '#3d2d22'
const SHAFT_METAL = '#6a6f78'
const STRAP = '#0d0d0f'

/** Closed canopy top plane in inner group space (cone + stem meet). */
const CANOPY_TOP_Y = -0.2 + 0.31
const STEM_MOUNT_Y = CANOPY_TOP_Y - 0.034

function useJHookCurve(scale = 1) {
  const s = scale
  return useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, -0.014 * s, 0),
        new THREE.Vector3(0, 0.03 * s, 0),
        new THREE.Vector3(-0.018 * s, 0.052 * s, 0),
        new THREE.Vector3(-0.046 * s, 0.048 * s, 0),
        new THREE.Vector3(-0.068 * s, 0.028 * s, 0),
      ],
      false,
      'catmullrom',
      0.35
    )
  }, [s])
}

/** Fabric canopy: physical layer + sheen reads closer to real polyester / nylon. */
function FabricCanopyPhysical({
  color,
  roughness,
  metalness,
  envMapIntensity,
  sheen,
  sheenRoughness,
  wetness,
}) {
  const sheenColor = useMemo(() => color.clone().multiplyScalar(1.06), [color])
  const dampClearcoat = 0.02 + Math.min(0.12, wetness * 0.1)
  return (
    <meshPhysicalMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      envMapIntensity={envMapIntensity}
      sheen={sheen}
      sheenRoughness={sheenRoughness}
      sheenColor={sheenColor}
      clearcoat={dampClearcoat}
      clearcoatRoughness={0.55}
      side={THREE.DoubleSide}
    />
  )
}

function LongUmbrella({ fabric, wetness, currentStep, jCurve, fabricSurface }) {
  const rimR = 0.104
  return (
    <group scale={0.34}>
      {/* Smooth dome canopy (no low-poly facet look) */}
      <mesh castShadow receiveShadow rotation={[Math.PI, 0, 0]} position={[0, -0.2, 0]}>
        <coneGeometry args={[0.102, 0.58, 22, 6]} />
        <FabricCanopyPhysical
          color={fabric}
          roughness={fabricSurface.roughness}
          metalness={fabricSurface.metalness}
          envMapIntensity={fabricSurface.envMapIntensity}
          sheen={fabricSurface.sheen}
          sheenRoughness={fabricSurface.sheenRoughness}
          wetness={wetness}
        />
      </mesh>

      {/* Stretcher / hub ring where ribs meet */}
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, STEM_MOUNT_Y + 0.012, 0]}>
        <torusGeometry args={[rimR, 0.0045, 8, 36]} />
        <meshStandardMaterial
          color="#4a4f58"
          roughness={0.45}
          metalness={0.65}
          envMapIntensity={0.45}
        />
      </mesh>

      {/* Metal tip cap */}
      <mesh castShadow position={[0, -0.486, 0]}>
        <sphereGeometry args={[0.012, 14, 12]} />
        <meshStandardMaterial
          color={SHAFT_METAL}
          roughness={0.32}
          metalness={0.82}
          envMapIntensity={0.62}
        />
      </mesh>

      <group position={[0, STEM_MOUNT_Y, 0]}>
        <mesh castShadow position={[0, 0.008, 0]}>
          <cylinderGeometry args={[0.0125, 0.0115, 0.02, 16]} />
          <meshStandardMaterial
            color={SHAFT_METAL}
            roughness={0.35}
            metalness={0.75}
            envMapIntensity={0.55}
          />
        </mesh>

        <mesh castShadow position={[0, 0.055, 0]}>
          <cylinderGeometry args={[0.0055, 0.0055, 0.1, 12]} />
          <meshStandardMaterial
            color={SHAFT_METAL}
            roughness={0.4}
            metalness={0.82}
            envMapIntensity={0.6}
          />
        </mesh>

        <mesh castShadow position={[0, 0.118, 0]}>
          <cylinderGeometry args={[0.018, 0.016, 0.07, 16]} />
          <meshStandardMaterial color={WOOD} roughness={0.88} metalness={0.02} />
        </mesh>

        <mesh castShadow position={[0, 0.166, 0]}>
          <tubeGeometry args={[jCurve, 32, 0.0065, 10, false]} />
          <meshStandardMaterial
            color={SHAFT_METAL}
            roughness={0.38}
            metalness={0.85}
            envMapIntensity={0.65}
          />
        </mesh>
      </group>

      {wetness > 0.12 &&
        currentStep <= 3 &&
        [-0.035, 0, 0.035].map((x, i) => (
          <mesh key={i} position={[x, -0.42, 0.02]}>
            <sphereGeometry args={[0.003, 10, 8]} />
            <meshPhysicalMaterial
              color="#7ec8ff"
              transparent
              opacity={0.38 * wetness}
              roughness={0.22}
              metalness={0}
              transmission={0.35}
              thickness={0.08}
              ior={1.33}
            />
          </mesh>
        ))}
    </group>
  )
}

/** Compact folding canopy with smoother fabric shell. */
function FoldingUmbrella({ fabric, wetness, currentStep, jCurve, fabricSurface }) {
  const strapProps = useMemo(
    () => ({
      color: STRAP,
      roughness: 0.92,
      metalness: 0.04,
      envMapIntensity: 0.2,
    }),
    []
  )

  return (
    <group scale={0.42}>
      <mesh castShadow position={[0, -0.318, 0]}>
        <sphereGeometry args={[0.021, 14, 12]} />
        <FabricCanopyPhysical
          color={fabric}
          roughness={fabricSurface.roughness * 0.96}
          metalness={fabricSurface.metalness}
          envMapIntensity={fabricSurface.envMapIntensity * 0.92}
          sheen={fabricSurface.sheen * 0.95}
          sheenRoughness={fabricSurface.sheenRoughness * 1.02}
          wetness={wetness}
        />
      </mesh>

      <mesh castShadow receiveShadow position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.052, 0.05, 0.32, 28]} />
        <FabricCanopyPhysical
          color={fabric}
          roughness={fabricSurface.roughness}
          metalness={fabricSurface.metalness}
          envMapIntensity={fabricSurface.envMapIntensity}
          sheen={fabricSurface.sheen}
          sheenRoughness={fabricSurface.sheenRoughness}
          wetness={wetness}
        />
      </mesh>

      {/* Subtle fabric seam / panel break */}
      <mesh castShadow position={[0, -0.22, 0.051]} rotation={[0, 0, 0.08]}>
        <boxGeometry args={[0.004, 0.22, 0.012]} />
        <meshStandardMaterial
          color={fabric.clone().multiplyScalar(0.82)}
          roughness={0.95}
          metalness={0.02}
        />
      </mesh>

      <mesh castShadow position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.056, 0.0085, 10, 36]} />
        <meshStandardMaterial {...strapProps} />
      </mesh>

      <mesh castShadow position={[0, 0.014, 0]}>
        <cylinderGeometry args={[0.011, 0.01, 0.018, 14]} />
        <meshStandardMaterial
          color={SHAFT_METAL}
          roughness={0.35}
          metalness={0.78}
          envMapIntensity={0.55}
        />
      </mesh>
      <mesh castShadow position={[0, 0.055, 0]}>
        <cylinderGeometry args={[0.0048, 0.0048, 0.072, 12]} />
        <meshStandardMaterial
          color={SHAFT_METAL}
          roughness={0.4}
          metalness={0.82}
          envMapIntensity={0.6}
        />
      </mesh>

      <mesh castShadow position={[0, 0.118, 0]}>
        <cylinderGeometry args={[0.021, 0.018, 0.048, 16]} />
        <meshStandardMaterial color="#252528" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh castShadow position={[0, 0.162, 0]}>
        <cylinderGeometry args={[0.017, 0.017, 0.042, 16]} />
        <meshStandardMaterial color="#2a2a2e" roughness={0.5} metalness={0.06} />
      </mesh>
      <mesh castShadow position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.02, 0.0185, 0.036, 16]} />
        <meshStandardMaterial color="#252528" roughness={0.55} metalness={0.08} />
      </mesh>

      <mesh castShadow position={[0.022, 0.222, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.014, 0.0028, 8, 20, Math.PI * 1.65]} />
        <meshStandardMaterial color="#1a1a1d" roughness={0.85} metalness={0.02} />
      </mesh>

      <mesh castShadow position={[0, 0.248, 0]}>
        <tubeGeometry args={[jCurve, 28, 0.0055, 10, false]} />
        <meshStandardMaterial
          color={SHAFT_METAL}
          roughness={0.38}
          metalness={0.85}
          envMapIntensity={0.65}
        />
      </mesh>

      {wetness > 0.12 &&
        currentStep <= 3 &&
        [-0.028, 0, 0.028].map((x, i) => (
          <mesh key={i} position={[x, -0.2, 0.055]}>
            <sphereGeometry args={[0.0028, 10, 8]} />
            <meshPhysicalMaterial
              color="#7ec8ff"
              transparent
              opacity={0.34 * wetness}
              roughness={0.22}
              metalness={0}
              transmission={0.32}
              thickness={0.06}
              ior={1.33}
            />
          </mesh>
        ))}
    </group>
  )
}

/**
 * @param {'long' | 'folding'} variant
 * @param {'polyester' | 'nylon'} fabricMaterial — canopy PBR hints only (demo)
 */
export default function UmbrellaObject({
  position = [0, 0.36, 0.05],
  targetPosition = [0, 0.36, 0.05],
  hangEuler = [0.07, -0.4, 0.05],
  variant = 'long',
  fabricMaterial = 'polyester',
  color = '#9b2d3d',
  wetness = 1.0,
  visible = false,
  onArrived = () => {},
  currentStep = 0,
  fanDrying = false,
}) {
  const groupRef = useRef()
  const wobbleRef = useRef()
  const arrived = useRef(false)
  const onArrivedRef = useRef(onArrived)
  onArrivedRef.current = onArrived
  const jCurveLong = useJHookCurve(1)
  const jCurveFolding = useJHookCurve(0.58)

  const fabricSurface = useMemo(() => {
    if (fabricMaterial === 'nylon') {
      return {
        roughness: 0.78,
        metalness: 0.06,
        envMapIntensity: 0.48,
        sheen: 0.62,
        sheenRoughness: 0.4,
      }
    }
    return {
      roughness: 0.9,
      metalness: 0.03,
      envMapIntensity: 0.34,
      sheen: 0.45,
      sheenRoughness: 0.55,
    }
  }, [fabricMaterial])

  useEffect(() => {
    if (!visible || !groupRef.current) return
    groupRef.current.position.set(position[0], position[1], position[2])
    groupRef.current.rotation.set(0, 0, 0)
    if (wobbleRef.current) wobbleRef.current.rotation.set(0, 0, 0)
    arrived.current = false
  }, [visible, position[0], position[1], position[2]])

  useFrame((state, delta) => {
    if (!groupRef.current || !visible) return
    const pos = groupRef.current.position
    const tgt = new THREE.Vector3(targetPosition[0], targetPosition[1], targetPosition[2])
    const dist = pos.distanceTo(tgt)
    if (dist > 0.04) {
      pos.lerp(tgt, delta * 2.2)
      groupRef.current.rotation.y += delta * 0.2
    } else {
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        hangEuler[0],
        delta * 2.8
      )
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        hangEuler[1],
        delta * 2.8
      )
      groupRef.current.rotation.z = THREE.MathUtils.lerp(
        groupRef.current.rotation.z,
        hangEuler[2],
        delta * 2.8
      )
    }
    if (wobbleRef.current) {
      if (fanDrying && dist <= 0.05) {
        const t = state.clock.elapsedTime
        const a = 0.048
        wobbleRef.current.rotation.x =
          Math.sin(t * 6.8) * a + Math.sin(t * 4.15) * a * 0.38
        wobbleRef.current.rotation.z = Math.cos(t * 5.9) * a * 0.72
        wobbleRef.current.rotation.y = Math.sin(t * 4.4) * 0.022
      } else {
        wobbleRef.current.rotation.x = THREE.MathUtils.lerp(
          wobbleRef.current.rotation.x,
          0,
          delta * 5
        )
        wobbleRef.current.rotation.y = THREE.MathUtils.lerp(
          wobbleRef.current.rotation.y,
          0,
          delta * 5
        )
        wobbleRef.current.rotation.z = THREE.MathUtils.lerp(
          wobbleRef.current.rotation.z,
          0,
          delta * 5
        )
      }
    }
    if (!arrived.current && dist < 0.06) {
      arrived.current = true
      onArrivedRef.current?.()
    }
  })

  if (!visible) return null

  const fabric = new THREE.Color(color)
  fabric.lerp(new THREE.Color('#e8d4d8'), (1 - wetness) * 0.15)

  return (
    <group ref={groupRef} position={position}>
      <group ref={wobbleRef}>
        {variant === 'folding' ? (
          <FoldingUmbrella
            fabric={fabric}
            wetness={wetness}
            currentStep={currentStep}
            jCurve={jCurveFolding}
            fabricSurface={fabricSurface}
          />
        ) : (
          <LongUmbrella
            fabric={fabric}
            wetness={wetness}
            currentStep={currentStep}
            jCurve={jCurveLong}
            fabricSurface={fabricSurface}
          />
        )}
      </group>
    </group>
  )
}
