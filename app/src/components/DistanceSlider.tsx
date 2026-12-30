import { useId } from 'react'
import { DISTANCE_MILES, distanceLabel, distanceStop, milesToKm } from '../lib/options'

/** How far away people can be: 1 to 150 miles, then "Any distance" at the far end of the slider
 *  (Lewis, 30 Dec: one control, not a slider and a second box that says the same). */
export function DistanceSlider({ km, onChange }: { km: number | null; onChange: (km: number | null) => void }) {
  const id = useId()
  const last = DISTANCE_MILES.length - 1
  const any = last + 1
  const stop = km === null ? any : distanceStop(km)
  const label = distanceLabel(km)
  return (
    <div className="field" data-field="distance">
      <label htmlFor={id}>Maximum distance</label>
      <p className="range-readout" aria-hidden="true">
        <strong>{label}</strong>
      </p>
      <div className="range" style={{ ['--from' as string]: '0%', ['--to' as string]: `${(stop / any) * 100}%` }}>
        <input
          id={id}
          type="range"
          min={0}
          max={any}
          step={1}
          value={stop}
          aria-valuetext={label}
          onChange={(e) => {
            const i = Number(e.target.value)
            onChange(i === any ? null : milesToKm(DISTANCE_MILES[i]))
          }}
        />
      </div>
      <div className="range-scale" aria-hidden="true">
        <span>1 mile</span>
        <span>Any distance</span>
      </div>
    </div>
  )
}
