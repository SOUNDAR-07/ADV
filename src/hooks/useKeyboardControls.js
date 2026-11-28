import { useEffect, useState, useRef } from 'react'

export function useKeyboardControls() {
  const [movement, setMovement] = useState({
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
    sprint: false,
    diveDeeper: false,
    swimUp: false,
    crouch: false,
    keyQ: false,
    keyE: false,
    keyC: false
  })

  // Use a ref so handlers always have access to the latest state without closure stale issues
  const movementRef = useRef(movement)
  movementRef.current = movement

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore when typing in inputs or textareas
      if (['input', 'textarea'].includes(e.target.tagName?.toLowerCase() || '')) return

      const key = (e.key || '').toLowerCase()
      const code = e.code || ''

      // Prevent browser "Save Page" shortcut on Ctrl+S / Cmd+S
      if ((e.ctrlKey || e.metaKey) && (code === 'KeyS' || key === 's')) {
        e.preventDefault()
      }

      // Prevent window scrolling on arrow keys and spacebar
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) || ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault()
      }

      if (code === 'KeyW' || code === 'ArrowUp' || key === 'w' || key === 'arrowup') {
        setMovement((m) => (m.forward ? m : { ...m, forward: true }))
      } else if (code === 'KeyS' || code === 'ArrowDown' || key === 's' || key === 'arrowdown') {
        setMovement((m) => (m.backward ? m : { ...m, backward: true }))
      } else if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a' || key === 'arrowleft') {
        setMovement((m) => (m.left ? m : { ...m, left: true }))
      } else if (code === 'KeyD' || code === 'ArrowRight' || key === 'd' || key === 'arrowright') {
        setMovement((m) => (m.right ? m : { ...m, right: true }))
      } else if (code === 'Space' || key === ' ') {
        setMovement((m) => (m.jump && m.swimUp ? m : { ...m, jump: true, swimUp: true }))
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
        setMovement((m) => (m.sprint ? m : { ...m, sprint: true }))
      } else if (code === 'KeyQ' || key === 'q') {
        setMovement((m) => (m.diveDeeper && m.keyQ ? m : { ...m, diveDeeper: true, crouch: true, keyQ: true }))
      } else if (code === 'KeyE' || key === 'e') {
        setMovement((m) => (m.swimUp && m.keyE ? m : { ...m, swimUp: true, keyE: true }))
      } else if (code === 'KeyC' || key === 'c') {
        setMovement((m) => (m.diveDeeper && m.keyC ? m : { ...m, diveDeeper: true, crouch: true, keyC: true }))
      } else if (code === 'ControlLeft' || code === 'ControlRight' || key === 'control') {
        setMovement((m) => (m.diveDeeper && m.crouch ? m : { ...m, diveDeeper: true, crouch: true }))
      }
    }

    const handleKeyUp = (e) => {
      const key = (e.key || '').toLowerCase()
      const code = e.code || ''

      if (code === 'KeyW' || code === 'ArrowUp' || key === 'w' || key === 'arrowup') {
        setMovement((m) => ({ ...m, forward: false }))
      } else if (code === 'KeyS' || code === 'ArrowDown' || key === 's' || key === 'arrowdown') {
        setMovement((m) => ({ ...m, backward: false }))
      } else if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a' || key === 'arrowleft') {
        setMovement((m) => ({ ...m, left: false }))
      } else if (code === 'KeyD' || code === 'ArrowRight' || key === 'd' || key === 'arrowright') {
        setMovement((m) => ({ ...m, right: false }))
      } else if (code === 'Space' || key === ' ') {
        setMovement((m) => ({ ...m, jump: false, swimUp: m.keyE }))
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || key === 'shift') {
        setMovement((m) => ({ ...m, sprint: false }))
      } else if (code === 'KeyQ' || key === 'q') {
        setMovement((m) => ({ ...m, keyQ: false, diveDeeper: m.keyC, crouch: m.keyC }))
      } else if (code === 'KeyE' || key === 'e') {
        setMovement((m) => ({ ...m, keyE: false, swimUp: m.jump }))
      } else if (code === 'KeyC' || key === 'c') {
        setMovement((m) => ({ ...m, keyC: false, diveDeeper: m.keyQ, crouch: m.keyQ }))
      } else if (code === 'ControlLeft' || code === 'ControlRight' || key === 'control') {
        setMovement((m) => ({ ...m, diveDeeper: m.keyQ || m.keyC, crouch: m.keyQ || m.keyC }))
      }
    }

    // Reset all movements when window loses focus (e.g. Alt+Tab) to prevent stuck keys
    const handleBlur = () => {
      setMovement({
        forward: false,
        backward: false,
        left: false,
        right: false,
        jump: false,
        sprint: false,
        diveDeeper: false,
        swimUp: false,
        crouch: false,
        keyQ: false,
        keyE: false,
        keyC: false
      })
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [])

  return movement
}
