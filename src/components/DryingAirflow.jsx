import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const STREAM_COUNT = 22

/**
 * Visible heated-air flow inside the chamber: additive streaks from vent zone → canopy.
 */
export default function DryingAirflow({ active, target = [0.15, -0.68, 0.06] }) {
  const groupRef = useRef()
  const targetRef = useRef(target)

  useEffect(() => {
    targetRef.current = target
  }, [target])

  const cfg = useMemo(
    () =>
      Array.from({ length: STREAM_COUNT }, (_, i) => ({
        phase: (i / STREAM_COUNT) * Math.PI * 2,
        spread: 0.05 + (i % 4) * 0.028,
        speed: 1.8 + (i % 5) * 0.35,
        fromJitterX: Math.sin(i * 2.17) * 0.085,
        fromJitterZ: Math.cos(i * 1.73) * 0.072,
        fromLiftY: 0.26 + (i % 7) * 0.032,
        /** Alternate cool blower tint vs warm heater tint */
        warm: i % 3 !== 0,
        opacityBase: 0.28 + (i % 5) * 0.04,
      })),
    []
  )

  useFrame((state) => {
    if (!groupRef.current || !active) return
    const t = state.clock.elapsedTime
    const tgt = targetRef.current
    const ch = groupRef.current.children
    for (let i = 0; i < ch.length; i++) {
      const child = ch[i]
      const s = cfg[i]
      if (!child?.position || !s) continue
      const u = (t * s.speed * 0.38 + s.phase * 0.18) % 1
      const w = Math.sin(u * Math.PI)

      const fromX = tgt[0] + s.fromJitterX
      const fromY = tgt[1] + s.fromLiftY
      const fromZ = tgt[2] + s.fromJitterZ

      child.position.x =
        THREE.MathUtils.lerp(fromX, tgt[0], u) + Math.sin(t * 4.2 + s.phase) * s.spread * 0.055
      child.position.y =
        THREE.MathUtils.lerp(fromY, tgt[1] + 0.05, u) + Math.cos(t * 3.1 + i * 0.7) * 0.024
      child.position.z =
        THREE.MathUtils.lerp(fromZ, tgt[2], u) + Math.sin(t * 5.2 + i * 0.5) * 0.02

      const pulse = 0.72 + w * 0.55
      child.scale.setScalar((s.warm ? 0.52 : 0.46) + w * 0.95)

      const mat = child.material
      if (mat && mat.opacity !== undefined) {
        mat.opacity = Math.min(0.72, s.opacityBase * pulse * (s.warm ? 1.15 : 1.05))
      }
    }
  })

  if (!active) return null

  return (
    <group ref={groupRef}>
      {cfg.map((s, i) => (
        <mesh
          key={i}
          rotation={[0.52, 0.06, 0.1]}
          renderOrder={20}
          frustumCulled={false}
        >
          <capsuleGeometry args={[s.warm ? 0.009 : 0.008, 0.13, 5, 8]} />
          <meshBasicMaterial
            color={s.warm ? '#ffd4b8' : '#bfe8ff'}
            transparent
            opacity={s.opacityBase}
            depthWrite={false}
            depthTest
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}
