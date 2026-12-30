import { ReactiveMascot } from "./StarBurst";

export function WinkingHead({ paused }: { paused: boolean }) {
  return (
    <ReactiveMascot paused={paused}>
      <image href="/mascottes/03-proposer.webp" x="-122" y="-122" width="244" height="244" />
    </ReactiveMascot>
  );
}
