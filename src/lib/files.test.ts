import { describe, expect, it } from 'vitest'
import { validateFile } from '@/lib/files'

const file = (name: string, type: string, size = 1024) =>
  new File([new Uint8Array(size)], name, { type })

describe('yerel dosya kontrolü', () => {
  it('izinli tipi kabul eder', () => {
    expect(validateFile(file('olcu.jpg', 'image/jpeg'))).toBeNull()
  })

  it('tipi boş gelen iPhone fotoğrafını uzantıdan tanır', () => {
    expect(validateFile(file('IMG_0001.HEIC', ''))).toBeNull()
    expect(
      validateFile(file('IMG_0002.heic', 'application/octet-stream')),
    ).toBeNull()
  })

  it('izinsiz dosyayı reddeder', () => {
    expect(validateFile(file('fatura.exe', ''))).toMatch(/yalnızca/)
    expect(validateFile(file('sayfa.html', 'text/html'))).toMatch(/yalnızca/)
  })

  it('tip bildirilmişse uzantıya bakmaz', () => {
    expect(validateFile(file('sahte.jpg', 'text/html'))).toMatch(/yalnızca/)
  })
})
