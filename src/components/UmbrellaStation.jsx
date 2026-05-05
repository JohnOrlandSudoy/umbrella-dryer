import { useFBX } from '@react-three/drei'
import { useRef, useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

/** FBX often imports “lying down”; tweak if your export axis differs */
const STAND_ROTATION = [-Math.PI / 2, 0, 0]

function isDescendantOf(obj, ancestor) {
  let p = obj
  while (p) {
    if (p === ancestor) return true
    p = p.parent
  }
  return false
}

/** Mesh names na bahagi ng door (Fusion) — para sa “stray” na hiwalay sa Door:1 hierarchy */
function isLikelyDoorPartName(name) {
  const n = (name || '').toLowerCase()
  if (!n) return false
  if (n.includes('glass_panel')) return true
  if (n.includes('door_frame')) return true
  if (n.includes('door_handle')) return true
  if (n.includes('door_bottom')) return true
  if (n.includes('viewer_strip')) return true
  if (n === 'hinge' || n.startsWith('hinge')) return true
  return false
}

function ensureMaterialNames(mesh) {
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
  mats.forEach((m, i) => {
    if (m && (!m.name || !String(m.name).trim())) {
      m.name = `${mesh.name || 'Mesh'}_Mat${i || ''}`
    }
  })
}

/** Upper duplicate control — hidden for a simpler, single-button panel */
function isTopControlToHide(name) {
  const n = (name || '').toLowerCase().trim()
  if (!n) return false
  if (n === 'activation_button' || n.startsWith('activation_button')) return true
  if (n === 'button_housing') return true
  if (n.startsWith('button_housing') && !n.includes('activate')) return true
  return false
}

/** Lower panel: green face + housing (kept visible) */
function isBottomActivateButtonPartName(name) {
  const n = (name || '').toLowerCase().trim()
  return n.startsWith('activate_button_face') || n.startsWith('activate_button_housing')
}

function logPathFromFbx(fbx, o) {
  const parts = []
  let p = o
  while (p && p !== fbx) {
    parts.unshift(p.name || '(unnamed)')
    p = p.parent
  }
  return parts.join(' → ')
}

/**
 * Fusion: i-off ang mata sa `Door:1` → nawawala ang buong subtree.
 * Sa Three.js: `doorRoot.visible = false` lang (huwag i-force na `true` ang root habang nakatago ang mga anak).
 * Dagdag: stray door meshes na hindi nasa ilalim ng natagpuang root.
 */
function applyDoorVisibility(fbx, doorRoot, visible) {
  if (doorRoot) {
    doorRoot.visible = visible
  }

  if (!fbx || !doorRoot) return
  fbx.traverse((o) => {
    if (!o.isMesh) return
    if (isDescendantOf(o, doorRoot)) return
    if (!isLikelyDoorPartName(o.name)) return
    o.visible = visible
  })
}

/**
 * Hanapin ang `Door:1` kahit iba ang encoding ng FBX loader (colon, underscore, space).
 * Fallback: mula sa `Glass_Panel` pataas hanggang sa unang ancestor na may "door" sa pangalan.
 */
function findDoorRootRobust(fbx) {
  const tryNames = [
    'Door:1',
    'Door_1',
    'Door 1',
    'Door1',
    'door:1',
    'DOOR:1',
  ]
  for (const key of tryNames) {
    const o = fbx.getObjectByName(key)
    if (o) return o
  }

  const doorish = []
  fbx.traverse((o) => {
    const raw = o.name || ''
    if (!raw) return
    const n = raw.trim()
    if (/^door[:_\s-]?\s*1$/i.test(n) || /^door[:_\s-]?\s*1\s*$/i.test(n)) {
      doorish.push(o)
    }
  })
  if (doorish.length === 1) return doorish[0]
  if (doorish.length > 1) {
    const exact = doorish.find((o) => o.name === 'Door:1' || o.name === 'Door_1')
    if (exact) return exact
    return doorish[0]
  }

  let glass = null
  fbx.traverse((o) => {
    if (!o.isMesh) return
    const n = (o.name || '').toLowerCase()
    if (n.includes('glass_panel')) glass = o
  })
  if (glass) {
    let p = glass.parent
    while (p && p !== fbx) {
      const nm = (p.name || '').toLowerCase()
      if (nm.includes('door')) return p
      p = p.parent
    }
    return glass.parent
  }

  let bodies = null
  fbx.traverse((o) => {
    if ((o.name || '').toLowerCase() !== 'bodies') return
    const parentName = (o.parent?.name || '').toLowerCase()
    if (parentName.includes('door') || parentName.includes('door:')) {
      bodies = o.parent
    }
  })
  return bodies
}

export default function UmbrellaStation({ doorVisible = true, onModelHover }) {
  const fbx = useFBX('/UmbrellaDryer.fbx')
  const { camera, gl } = useThree()
  const doorAssemblyRef = useRef()
  const activateButtonMeshesRef = useRef([])

  useEffect(() => {
    fbx.scale.setScalar(0.01)
    fbx.position.set(0, 0, 0)
    fbx.rotation.set(...STAND_ROTATION)
    fbx.updateMatrixWorld(true)

    fbx.traverse((c) => {
      if (c.name) console.log('[FBX Node]', c.type, c.name)
      if (c.isMesh) console.log('[FBX Mesh]', c.name)
    })

    const doorAssembly = findDoorRootRobust(fbx)
    doorAssemblyRef.current = doorAssembly

    if (doorAssembly) {
      console.log(
        '[UmbrellaStation] Door root:',
        JSON.stringify(doorAssembly.name),
        '| path:',
        logPathFromFbx(fbx, doorAssembly)
      )
    }

    if (!doorAssemblyRef.current) {
      console.warn(
        '[UmbrellaStation] No door assembly found. Check [FBX Node] names (Door:1, Bodies).'
      )
    }

    const doorGlassMat = (meshName) =>
      new THREE.MeshPhysicalMaterial({
        name: `GlassStyle__${meshName}`,
        color: '#a8dadc',
        transmission: 0.85,
        roughness: 0.05,
        metalness: 0.1,
        transparent: true,
        opacity: 0.3,
      })

    if (doorAssembly) {
      doorAssembly.traverse((child) => {
        if (!child.isMesh) return
        child.castShadow = true
        child.receiveShadow = true
        ensureMaterialNames(child)
        const nm = (child.name || '').toLowerCase()
        if (
          nm.includes('glass_panel') ||
          nm.includes('door_frame') ||
          nm.includes('door_handle') ||
          nm.includes('hinge') ||
          nm.includes('viewer_strip') ||
          nm.includes('door_bottom')
        ) {
          child.material = doorGlassMat(child.name)
        }
      })
    }

    fbx.traverse((child) => {
      if (!child.isMesh) return
      if (doorAssembly && isDescendantOf(child, doorAssembly)) return
      child.castShadow = true
      child.receiveShadow = true
      ensureMaterialNames(child)
      const nm = (child.name || '').toLowerCase()
      if (
        nm.includes('enclosure') ||
        (nm.includes('glass') && !isLikelyDoorPartName(child.name)) ||
        nm.includes('window')
      ) {
        child.material = doorGlassMat(child.name)
      }
    })

    fbx.traverse((child) => {
      if (!child.isMesh) return
      if (isTopControlToHide(child.name)) {
        child.visible = false
      }
    })

    const activateButtonMeshes = []
    fbx.traverse((child) => {
      if (!child.isMesh) return
      if (!isBottomActivateButtonPartName(child.name)) return
      activateButtonMeshes.push(child)
    })
    activateButtonMeshesRef.current = activateButtonMeshes

    const box = new THREE.Box3().setFromObject(fbx)
    const center = box.getCenter(new THREE.Vector3())
    fbx.position.sub(center)
    const boxAfter = new THREE.Box3().setFromObject(fbx)
    const minY = boxAfter.min.y
    fbx.position.y -= minY
  }, [fbx])

  useEffect(() => {
    applyDoorVisibility(fbx, doorAssemblyRef.current, doorVisible)
  }, [doorVisible, fbx])

  useEffect(() => {
    const el = gl.domElement
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()

    const onMove = (e) => {
      const rect = el.getBoundingClientRect()
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(ndc, camera)
      const hits = raycaster.intersectObject(fbx, true)
      const hit = hits.find((h) => h.object?.isMesh)
      if (hit?.object) {
        const mesh = hit.object
        const isActivateButton = isBottomActivateButtonPartName(mesh.name)
        const hoveredMeshes = isActivateButton ? activateButtonMeshesRef.current : [mesh]
        const mats = hoveredMeshes.flatMap((msh) =>
          Array.isArray(msh.material) ? msh.material : [msh.material]
        )
        const matNames = mats.map((m, i) => {
          const raw = typeof m?.name === 'string' ? m.name.trim() : ''
          return raw || `${m?.type || 'Material'}[${i}]`
        })
        const uniqueMatNames = [...new Set(matNames)]
        onModelHover?.({
          x: e.clientX + 14,
          y: e.clientY + 14,
          mesh: isActivateButton ? 'Activate Button' : mesh.name || '(unnamed mesh)',
          materials: uniqueMatNames,
        })
      } else {
        onModelHover?.(null)
      }
    }

    const onLeave = () => onModelHover?.(null)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [fbx, camera, gl, onModelHover])

  return (
    <group position={[0, -1, 0]}>
      <primitive object={fbx} />
    </group>
  )
}
