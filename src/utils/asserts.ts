export function runSelfChecks(): void {
  console.assert(2 + 2 === 4, "basic math self-check failed");
  console.assert(typeof window !== "undefined", "browser runtime check failed");
}
