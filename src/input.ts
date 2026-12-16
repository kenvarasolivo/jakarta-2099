export const keys = new Set<string>(),
  taps = new Set<string>()
export const down = (key: string) => keys.has(key)
export function tap(key: string) {
  return taps.delete(key)
}
export const clear = () => {
  keys.clear()
  taps.clear()
}
export const axis = (a: string, b: string) => Number(down(a)) - Number(down(b))
export function press(code: string) {
  if (!keys.has(code)) taps.add(code)
  keys.add(code)
}
