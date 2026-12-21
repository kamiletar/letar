'use client'

import { type ReactNode, useEffect, useRef } from 'react'
import { LuX } from 'react-icons/lu'
import { useCopy } from './ui'

export function ContactDialog({ title, children, close, busy }: {
  title: string
  children: ReactNode
  close: () => void
  busy: boolean
}) {
  const { tr } = useCopy()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const trigger = document.activeElement === document.body
      ? document.querySelector('.together .contact-icon[aria-haspopup="dialog"]')
      : document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) { trigger.focus({ preventScroll: true }) }
    }
  }, [])
  useEffect(() => {
    ref.current?.querySelector('h2')?.focus()
  }, [title])
  return (
    <dialog
      className="contact-dialog"
      aria-labelledby="contact-title"
      ref={ref}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) { close() }
      }}
    >
      <div className="pair-stack">
        <div className="contact-between">
          <h2 className="hz-title" tabIndex={-1} id="contact-title">{title}</h2>
          <button
            className="contact-icon"
            type="button"
            disabled={busy}
            aria-label={tr('Закрыть', 'Close')}
            onClick={close}
          >
            <LuX aria-hidden />
          </button>
        </div>
        {children}
        {busy && <p className="hz-note" aria-busy="true" role="status">{tr('Подождите…', 'Please wait…')}</p>}
      </div>
    </dialog>
  )
}

export function Initial({ name }: { name: string }) {
  return <span className="contact-initial" aria-hidden>{Array.from(name.trim())[0]?.toLocaleUpperCase()}</span>
}
