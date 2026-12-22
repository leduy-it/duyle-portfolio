/** A still of one of Gracie's five forms, cut from a 39 KB strip instead of a full sheet. */
export function GracieForm({ index }: { index: number }) {
  return <i className="gracie-form" aria-hidden="true" style={{ backgroundPosition: `${index * 25}% 0` }} />
}
