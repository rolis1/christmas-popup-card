import { a, useTransition } from '@react-spring/web'
import { useEffect, useState } from 'react'

import { useIsTouch, useVisualViewport } from '@hooks'
import { DirectionPhase, EditorPhase, useDirection, useEditor } from '@stores'
import { cardShareURL, shareCard } from '@utils'

import { AUTO_ADVANCE_DELAY_MS } from '../greeting/greeting-timing'
import { Button } from './Button'
import { CardARLink } from './CardARLink'
import { fadeTransition } from './fade-transition'

const editorButtonClassName = 'max-md:w-24 max-md:min-w-0!'
const visibleFadeTransition = { ...fadeTransition, initial: fadeTransition.enter }

function EditorInstructions({ preview }: { preview: boolean }) {
  const transition = useTransition(preview, visibleFadeTransition)

  return (
    <div className="grid text-center leading-tight [grid-area:instructions]">
      {transition((spring, reviewing) => (
        <a.div
          className="col-start-1 row-start-1"
          style={spring}
          aria-hidden={reviewing !== preview}
        >
          {reviewing ? (
            <p>Review the content and share once ready</p>
          ) : (
            <>
              <p className="tracking-tighter">Special characters may be replaced</p>
              <p className="tracking-tighter">Do not share personal information</p>
            </>
          )}
        </a.div>
      ))}
    </div>
  )
}

function EditButton({ preview, onClick }: { preview: boolean; onClick: () => void }) {
  const transition = useTransition(preview, visibleFadeTransition)

  return transition(
    (spring, show) =>
      show && (
        <Button className={editorButtonClassName} onClick={onClick} inert={!preview} style={spring}>
          Edit
        </Button>
      ),
  )
}

export function UI() {
  const [arSlot, setARSlot] = useState<HTMLDivElement | null>(null)
  const [shareStatus, setShareStatus] = useState<Awaited<ReturnType<typeof shareCard>> | 'working'>(
    'idle',
  )
  const isTouch = useIsTouch()
  const { height: viewportHeight, offsetTop: viewportOffsetTop } = useVisualViewport()

  const phase = useDirection(s => s.phase)
  const setPhase = useDirection(s => s.setPhase)
  const open = useDirection(s => s.open)
  const setOpen = useDirection(s => s.setOpen)

  const editMode = useEditor(s => s.enabled)
  const setEditMode = useEditor(s => s.setEnabled)
  const editorPhase = useEditor(s => s.phase)
  const setEditorPhase = useEditor(s => s.setPhase)

  const dedication = useEditor(s => s.dedication)
  const message = useEditor(s => s.message)
  const isPreview = editorPhase >= EditorPhase.PREVIEW
  const isWriting = editMode && !isPreview
  const foldInstruction = `Double ${isTouch ? 'tap' : 'click'} to ${open ? 'fold' : 'unfold'}`

  const showMainMenu = phase === DirectionPhase.END

  useEffect(() => {
    if (phase !== DirectionPhase.DEDICATION) return

    const timer = window.setTimeout(() => setPhase(DirectionPhase.OPENING), AUTO_ADVANCE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [phase, setPhase])

  const mainMenuTransition = useTransition(showMainMenu, fadeTransition)
  const controlsTransition = useTransition(!isWriting, fadeTransition)

  const shareURL = cardShareURL(dedication, message)
  const shareLabels = {
    idle: 'Share',
    working: 'Sharing…',
    shared: 'Shared',
    copied: 'Link copied',
    manual: 'Share',
  }

  async function share() {
    const { session } = useEditor.getState()
    setEditorPhase(EditorPhase.SHARE)
    setShareStatus('working')
    const result = await shareCard(shareURL)
    const editor = useEditor.getState()
    if (editor.enabled && editor.session === session && editor.phase === EditorPhase.SHARE) {
      setShareStatus(result)
    }
  }

  const editorAction = {
    [EditorPhase.DEDICATION]: {
      label: 'Next',
      action: () => setEditorPhase(EditorPhase.MESSAGE),
      disabled: !editMode || !dedication,
    },
    [EditorPhase.MESSAGE]: {
      label: 'Next',
      action: () => setEditorPhase(EditorPhase.PREVIEW),
      disabled: !editMode || !message,
    },
    [EditorPhase.PREVIEW]: {
      label: 'Share',
      action: share,
      disabled: !editMode,
    },
    [EditorPhase.SHARE]: {
      label: shareLabels[shareStatus],
      action: share,
      disabled: !editMode || shareStatus === 'working',
    },
  }[editorPhase]

  const footerTransition = useTransition(
    { editing: editMode, preview: isPreview, action: editorAction },
    { ...fadeTransition, keys: item => String(item.editing) },
  )

  return (
    <div
      className="pointer-events-none fixed left-0 z-20 w-full font-satisfy text-lg text-white select-none"
      style={{
        height: viewportHeight,
        top: viewportOffsetTop,
      }}
    >
      {phase >= DirectionPhase.DEDICATION && <CardARLink target={arSlot} />}

      {phase === DirectionPhase.DEDICATION && (
        <Button
          type="button"
          className="absolute! bottom-6 left-1/2 -translate-x-1/2 bg-black/55 px-5"
          onClick={() => setPhase(DirectionPhase.OPENING)}
        >
          Open the 3D card
        </Button>
      )}

      {mainMenuTransition(
        (spring, show) =>
          show && (
            <a.div className="absolute inset-4" style={spring} inert={!showMainMenu}>
              {footerTransition((spring, { editing, preview, action }) =>
                editing ? (
                  <a.div
                    className="absolute inset-x-0 bottom-0 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 [grid-template-areas:'instructions_instructions'_'cancel_actions'] [@media(min-aspect-ratio:1/1)]:grid-cols-3 [@media(min-aspect-ratio:1/1)]:[grid-template-areas:'cancel_instructions_actions']"
                    style={spring}
                    inert={!editMode}
                  >
                    <Button
                      className="justify-self-start [grid-area:cancel]"
                      onClick={() => setEditMode(false)}
                    >
                      Cancel
                    </Button>

                    <EditorInstructions preview={preview} />

                    {editorPhase === EditorPhase.SHARE && shareStatus === 'manual' && (
                      <label className="pointer-events-auto col-span-full row-start-3 grid gap-1 font-sans text-sm">
                        Copy this link
                        <input
                          className="min-w-0 rounded border border-white/60 bg-black/80 px-2 py-2"
                          readOnly
                          value={shareURL}
                          onFocus={event => event.currentTarget.select()}
                        />
                      </label>
                    )}

                    <div className="flex max-w-full gap-2 justify-self-end [grid-area:actions]">
                      <EditButton
                        preview={preview}
                        onClick={() => setEditorPhase(EditorPhase.DEDICATION)}
                      />

                      <Button
                        className={editorButtonClassName}
                        onClick={action.action}
                        disabled={action.disabled}
                      >
                        {action.label}
                      </Button>
                    </div>
                  </a.div>
                ) : (
                  <a.div
                    className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2"
                    inert={editMode}
                    style={spring}
                  >
                    <div className="flex flex-col gap-2">
                      <p>
                        Made with ♥︎ by{' '}
                        <a
                          className="pointer-events-auto cursor-pointer underline hover:bg-white/20"
                          target="_blank"
                          href="https://linktr.ee/dammafra"
                        >
                          dammafra
                        </a>
                      </p>
                      {/* <Button href="https://www.buymeacoffee.com/dammafra" target="_blank">
                        <img src="./bmc.png" alt="" className="h-6" />
                        Buy me a coffee
                      </Button> */}
                    </div>
                    <div className="flex flex-col gap-2">
                      <div ref={setARSlot} className="contents" />
                      <Button onClick={() => setEditMode(true)}>Share</Button>
                    </div>
                  </a.div>
                ),
              )}

              {controlsTransition(
                (spring, show) =>
                  show && (
                    <a.div style={spring} inert={isWriting || !showMainMenu}>
                      <p>{foldInstruction}</p>
                      <p>{isTouch ? 'Rotate with one finger' : 'Left click and drag to rotate'}</p>
                      <p>{isTouch ? 'Move with two fingers' : 'Right click and drag to move'}</p>
                      <p>{isTouch ? 'Pinch to zoom' : 'Scroll to zoom'}</p>
                      <Button
                        type="button"
                        className="mt-2 bg-black/55 px-3"
                        onClick={() => setOpen(!open)}
                      >
                        {open ? 'Fold card' : 'Unfold card'}
                      </Button>
                    </a.div>
                  ),
              )}
            </a.div>
          ),
      )}
    </div>
  )
}
