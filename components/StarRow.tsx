export function StarRow({
  best,
  big = false,
}: {
  best: number;
  big?: boolean;
}) {
  return (
    <span className={big ? "bigstars" : "stars3"} aria-label={`${best} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= best ? "star-s" : "star-off"}>
          &#9733;
        </span>
      ))}
    </span>
  );
}
