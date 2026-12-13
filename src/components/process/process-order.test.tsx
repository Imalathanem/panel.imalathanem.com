import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ProcessRail } from '@/components/process/ProcessRail'
import { ProcessStepPicker } from '@/components/process/ProcessStepPicker'

/**
 * Sıra artık kullanıcının belirlediği sıradır. Eskiden hem seçici hem ray
 * gelen diziyi PROCESS_STEPS sırasına yeniden dizerdi — bu testler o
 * davranışın geri gelmediğini doğrular.
 */
describe('süreç adımı sırası', () => {
  it('yeni seçilen adımı listenin sonuna ekler', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(<ProcessStepPicker value={['imalat']} onChange={onChange} />)

    // Ölçü, PROCESS_STEPS içinde imalat'tan önce gelir; yine de sona eklenmeli.
    await user.click(screen.getByText('Ölçü'))

    expect(onChange).toHaveBeenCalledWith(['imalat', 'olcu'])
  })

  it('seçimi kaldırırken kalanların sırasını korur', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()

    render(
      <ProcessStepPicker
        value={['montaj', 'olcu', 'imalat']}
        onChange={onChange}
      />,
    )

    await user.click(screen.getByText('Ölçü'))

    expect(onChange).toHaveBeenCalledWith(['montaj', 'imalat'])
  })

  it('rayı verilen sırayla çizer, yeniden dizmez', () => {
    render(<ProcessRail steps={['montaj', 'olcu']} />)

    const labels = screen
      .getAllByRole('listitem')
      .map((item) => item.textContent)

    expect(labels[0]).toContain('Montaj')
    expect(labels[1]).toContain('Ölçü')
  })
})
