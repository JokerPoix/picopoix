const angles = [0, 23, 45, 70, 92, 113, 137, 156, 179, 201, 225, 251, 271, 295, 319, 341];

export function StarBurst() {
  return (
    <g className="burst" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round">
      {angles.map((angle, index) => (
        <g key={angle} transform={`rotate(${angle})`}>
          {index % 2 === 0 ? (
            <path
              fill={index % 4 === 0 ? "var(--gold)" : "var(--cream)"}
              d="M0 -13L3 -4L12 -4L5 2L8 11L0 6L-8 11L-5 2L-12 -4L-3 -4Z"
            />
          ) : (
            <path fill="var(--gold)" d="M0 -8L2 -3L8 -3L3 1L5 7L0 4L-5 7L-3 1L-8 -3L-2 -3Z" />
          )}
        </g>
      ))}
    </g>
  );
}
