import type { Service } from "../solutions";

const paths: Record<Service["id"], string> = {
  audit: "M44 26a18 18 0 1 1-36 0 18 18 0 1 1 36 0ZM39 39l16 16M17 27l6 6 12-14",
  materiel: "M7 39V13h50v26zM32 39v12M20 51h24M16 21h13M16 28h6M45 32h3",
  developpement: "M6 52V10h52v42ZM6 21h52M14 16h1m6 0h1M23 30l-7 6 7 6m17-12 7 6-7 6M34 28l-5 16",
  automatisation:
    "M8 31a23 23 0 0 1 38-16l5 5m0-12v12H39M56 33a23 23 0 0 1-38 16l-5-5m0 12V44h12M32 20Q33 31 44 32Q33 33 32 44Q31 33 20 32Q31 31 32 20Z",
  infrastructure: "M18 45a12 12 0 0 1-1-24 16 16 0 0 1 31 4 10 10 0 0 1-1 20M32 56V29m-8 8 8-8 8 8",
  securite: "M32 5Q44 13 54 13V29Q54 46 32 58Q10 46 10 29V13Q20 13 32 5ZM21 30l8 8 14-16",
};
export function Tool({ id }: { id: Service["id"] }) {
  return (
    <svg className="tool" viewBox="0 0 64 64" aria-hidden="true">
      <path
        d={paths[id]}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="4"
      />
    </svg>
  );
}

export function Friend({ wink = false }: { wink?: boolean }) {
  return (
    <svg className="friend" viewBox="90 20 850 1030" fill="#100e0b" aria-hidden="true">
      <use href="#mascot-head" />
      <use href="#cheeks" />
      <use href="#smile" />
      <use className="eyelid" href="#left-lid" />
      <use href="#left-pupil" x="18" y="-3" />
      {wink ? (
        <path
          fill="none"
          stroke="#100e0b"
          strokeWidth="26"
          strokeLinecap="round"
          d="M674 549 Q708 451 777 505"
        />
      ) : (
        <>
          <use className="eyelid" href="#right-lid" />
          <use href="#right-pupil" x="18" y="-3" />
        </>
      )}
    </svg>
  );
}
