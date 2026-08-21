/** Sahte ağ gecikmesi ve mock hata tipi. Sayfa yenilenince store sıfırlanır. */

export function delay(ms = 350): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

export class MockApiError extends Error {
  readonly status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = 'MockApiError'
    this.status = status
  }
}
