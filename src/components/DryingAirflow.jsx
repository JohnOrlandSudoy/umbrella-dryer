import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/** Malabnaw na “hangin” mula bandang itaas papunta sa payong (step 6). */
export default function DryingAirflow({ active, target = [0.15, -0.52, 0.06] }) {
  const groupRef = useRef()
  const cfg = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => ({
        phase: (i / 8) * Math.PI * 2,
        spread: 0.05 + (i % 3) * 0.03,
        speed: 2 + (i % 4) * 0.4,
      })),
    []
  )

  useFrame((state) => {
    if (!groupRef.current || !active) return
    const t = state.clock.elapsedTime
    const ch = groupRef.current.children
    for (let i = 0; i < ch.length; i++) {
      const child = ch[i]
      const s = cfg[i]
      if (!child?.position || !s) continue
      const u = (t * s.speed * 0.35 + s.phase * 0.2) % 1
      const w = Math.sin(u * Math.PI)
      child.position.x = THREE.MathUtils.lerp(0.38, target[0], u) + Math.sin(t * 4 + s.phase) * s.spread * 0.12
      child.position.y = THREE.MathUtils.lerp(0.48, target[1], u) + Math.cos(t * 3 + i) * 0.035
      child.position.z = THREE.MathUtils.lerp(-0.02, target[2], u) + Math.sin(t * 5 + i) * 0.025
      child.scale.setScalar(0.4 + w * 0.9)
    }
  })

  if (!active) return null

  return (
    <group ref={groupRef}>
      {cfg.map((_, i) => (
        <mesh key={i} rotation={[0.3, 0.1, -0.2]}>
          <capsuleGeometry args={[0.006, 0.12, 4, 6]} />
          <meshBasicMaterial
            color="#b8e4ff"
            transparent
            opacity={0.16}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  )
}
