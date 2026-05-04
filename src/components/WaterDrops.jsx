import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function WaterDrops({ active = false, origin = [0, 0.3, 0] }) {
  const pointsRef = useRef()
  const count = 40

  const { positions, velocities } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const velocities = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2
      const r = 0.3 + Math.random() * 0.1
      positions[i * 3] = origin[0] + Math.sin(a) * r
      positions[i * 3 + 1] = origin[1] + Math.random() * 0.1
      positions[i * 3 + 2] = origin[2] + Math.cos(a) * r
      velocities[i] = 0.01 + Math.random() * 0.02
    }
    return { positions, velocities }
  }, [])

  useFrame((state, delta) => {
    if (!pointsRef.current || !active) return
    const pos = pointsRef.current.geometry.attributes.position.array
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= velocities[i] * delta * 60 * 0.016
      if (pos[i * 3 + 1] < -0.9) {
        const a = (i / count) * Math.PI * 2
        const r = 0.3 + Math.random() * 0.1
        pos[i * 3] = origin[0] + Math.sin(a) * r
        pos[i * 3 + 1] = origin[1]
        pos[i * 3 + 2] = origin[2] + Math.cos(a) * r
      }
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true
  })

  if (!active) return null

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#00bfff"
        size={0.025}
        transparent
        opacity={0.7}
        sizeAttenuation
      />
    </points>
  )
}
