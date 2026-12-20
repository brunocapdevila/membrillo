/** Waits for React to have drawn, then for what slides to have come to rest. */
export async function settled(ms = 60) {
  await new Promise((done) => setTimeout(done, ms));
  const running = () => document.getAnimations().filter(({ playState }) => playState === "running");
  for (let left = running(); left.length > 0; left = running())
    await Promise.allSettled(left.map(({ finished }) => finished));
}
