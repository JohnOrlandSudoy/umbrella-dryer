import { create } from 'zustand'

const SLOT_COLORS = ['#1e6091', '#e63946', '#2a9d8f', '#f4a261']

function createInitialSlots() {
  return Array(8)
    .fill(null)
    .map((_, i) => ({
      id: i,
      occupied: i === 0 ? false : i <= 3,
      color: SLOT_COLORS[i % 4],
      wetness: 1.0,
      dryingProgress: i === 0 ? 0 : [65, 40, 90][i - 1] ?? 50,
    }))
}

function createInitialState() {
  return {
    currentStep: 0,
    carouselAngle: 0,
    doorOpen: false,
    isDrying: false,
    isDryingComplete: false,
    umbrellaVisible: false,
    umbrellaArrived: false,
    dryingProgress: 0,
    waterCollected: 0,
    temperature: 25,
    humidity: 78,
    slots: createInitialSlots(),
  }
}

function applyDryingDerivedState(progress, slots) {
  const p = Math.min(100, Math.max(0, progress))
  const waterCollected = (p / 100) * 142
  const temperature = 25 + (p / 100) * 20
  const humidity = 78 - (p / 100) * 60
  const nextSlots = slots.map((slot) =>
    slot.occupied
      ? { ...slot, wetness: 1 - p / 100 }
      : slot
  )
  return { waterCollected, temperature, humidity, slots: nextSlots }
}

export const useUmbrellaStore = create((set, get) => ({
  ...createInitialState(),

  nextStep: () => {
    const s = get()
    const step = s.currentStep
    if (step >= 5) return

    if (step === 0) {
      set({ doorOpen: true, currentStep: 1 })
      console.log('[UmbrellaStore] Step:', 1)
      return
    }
    if (step === 1) {
      set({ umbrellaVisible: true, umbrellaArrived: true, currentStep: 2 })
      console.log('[UmbrellaStore] Step:', 2)
      return
    }
    if (step === 2) {
      const nextAngle = s.carouselAngle + Math.PI / 4
      set({ carouselAngle: nextAngle, currentStep: 3 })
      console.log('[UmbrellaStore] Step:', 3)
      return
    }
    if (step === 3) {
      set({
        doorOpen: false,
        isDrying: true,
        isDryingComplete: false,
        currentStep: 4,
      })
      console.log('[UmbrellaStore] Step:', 4)
      return
    }
    if (step === 4) {
      get().completeDrying()
      set({ currentStep: 5 })
      console.log('[UmbrellaStore] Step:', 5)
    }
  },

  prevStep: () => {
    const s = get()
    const step = s.currentStep
    if (step <= 0) return

    if (step === 5) {
      const p = 90
      const derived = applyDryingDerivedState(p, s.slots)
      set({
        currentStep: 4,
        isDryingComplete: false,
        isDrying: true,
        dryingProgress: p,
        ...derived,
      })
      console.log('[UmbrellaStore] Step:', 4)
      return
    }
    if (step === 4) {
      const slotsReset = s.slots.map((slot) =>
        slot.occupied ? { ...slot, wetness: 1.0 } : slot
      )
      set({
        doorOpen: true,
        isDrying: false,
        isDryingComplete: false,
        dryingProgress: 0,
        waterCollected: 0,
        temperature: 25,
        humidity: 78,
        slots: slotsReset,
        currentStep: 3,
      })
      console.log('[UmbrellaStore] Step:', 3)
      return
    }
    if (step === 3) {
      set({
        carouselAngle: s.carouselAngle - Math.PI / 4,
        currentStep: 2,
      })
      console.log('[UmbrellaStore] Step:', 2)
      return
    }
    if (step === 2) {
      set({
        umbrellaVisible: false,
        umbrellaArrived: false,
        currentStep: 1,
      })
      console.log('[UmbrellaStore] Step:', 1)
      return
    }
    if (step === 1) {
      set({ doorOpen: false, currentStep: 0 })
      console.log('[UmbrellaStore] Step:', 0)
    }
  },

  insertUmbrella: (color) => {
    const slots = get().slots.map((slot, i) =>
      i === 0
        ? {
            ...slot,
            occupied: true,
            color: color ?? SLOT_COLORS[0],
            wetness: 1.0,
            dryingProgress: 0,
          }
        : slot
    )
    set({ slots })
  },

  rotateCarousel: () => {
    set((state) => ({
      carouselAngle: state.carouselAngle + Math.PI / 4,
    }))
  },

  startDrying: () => {
    set({ isDrying: true })
  },

  tickDrying: (delta) => {
    const s = get()
    if (!s.isDrying || s.dryingProgress >= 100) return

    let nextProgress = s.dryingProgress + delta * 8
    if (nextProgress >= 100) {
      get().completeDrying()
      return
    }

    const derived = applyDryingDerivedState(nextProgress, s.slots)
    set({
      dryingProgress: nextProgress,
      waterCollected: derived.waterCollected,
      temperature: derived.temperature,
      humidity: derived.humidity,
      slots: derived.slots,
    })
  },

  completeDrying: () => {
    set((state) => ({
      isDrying: false,
      isDryingComplete: true,
      dryingProgress: 100,
      waterCollected: 142,
      temperature: 45,
      humidity: 18,
      slots: state.slots.map((slot) =>
        slot.occupied ? { ...slot, wetness: 0 } : slot
      ),
    }))
  },

  resetAll: () => {
    set(createInitialState())
    console.log('[UmbrellaStore] Step:', 0)
  },
}))
