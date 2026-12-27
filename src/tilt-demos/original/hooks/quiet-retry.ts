/**
 * Tries once more before anyone has to hear about a failure.
 * Only for requests that are safe to repeat, such as saving a value or reading a page.
 */
export async function quietRetry<T>(run: () => T | Promise<T>, signal?: AbortSignal, delay = 1000): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if (signal?.aborted) throw error
    await new Promise((resolve) => setTimeout(resolve, delay))
    if (signal?.aborted) throw error
    return run()
  }
}
