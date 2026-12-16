type Props = {
  shared: boolean
  onPublish: () => Promise<void>
  onUnpublish: () => Promise<void>
  disabled: boolean
}

function ShareList({
  shared,
  onPublish,
  onUnpublish,
  disabled
}: Props) {
  const shareUrl =
    window.location.origin +
    window.location.pathname +
    '?share=true'

  return (
    <section className="share-list">
      {!shared ? (
        <button
          type="button"
          className="secondary-button"
          disabled={disabled}
          onClick={onPublish}
        >
          Jaa toivelista
        </button>
      ) : (
        <>
          <label htmlFor="share-link">Jakolinkki</label>

          <div className="share-link-row">
            <input
              id="share-link"
              value={shareUrl}
              readOnly
            />

            <button
              type="button"
              className="close-button"
              aria-label="Lopeta jakaminen"
              title="Lopeta jakaminen"
              disabled={disabled}
              onClick={onUnpublish}
            >
              ×
            </button>
          </div>
        </>
      )}
    </section>
  )
}

export default ShareList