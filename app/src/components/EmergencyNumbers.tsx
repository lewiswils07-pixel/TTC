import { numbersFor, tel, useHomeCountry } from '../lib/safetyGuide'

/** Who to call in an emergency, for the country the member lives in. 112 works across Europe and in many other countries. */
export function EmergencyNumbers() {
  const country = useHomeCountry()
  const { local, europe } = numbersFor(country)
  return (
    <p>
      In an emergency, call{' '}
      {local ? (
        <>
          <a href={tel(local.emergency)}>{local.emergency}</a>
          {local.emergency !== '112' && (
            <>
              {' '}
              where you live, or <a href={tel('112')}>112</a> anywhere in Europe
            </>
          )}
          .
        </>
      ) : europe ? (
        <>
          <a href={tel('112')}>112</a>, anywhere in Europe.
        </>
      ) : (
        <>
          <a href={tel('112')}>112</a> anywhere in Europe, <a href={tel('999')}>999</a> in the UK or <a href={tel('911')}>911</a> in North America.
        </>
      )}
      {local?.talk && (
        <>
          {' '}
          {local.talk.text} <a href={tel(local.talk.number)}>{local.talk.number}</a>.
        </>
      )}
    </p>
  )
}
