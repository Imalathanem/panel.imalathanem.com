import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  error: Error | null
}

/**
 * Render sırasında patlayan bir bileşen tüm paneli beyaz ekrana düşürmesin.
 * react-router data router kullanılmadığı için errorElement yok; sınır burada.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Panel hatası:', error, info.componentStack)
  }

  private reset = (): void => {
    this.setState({ error: null })
  }

  render(): ReactNode {
    const { error } = this.state

    if (!error) {
      return this.props.children
    }

    return (
      <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed border-border px-6 py-16 text-center">
        <div>
          <h2 className="font-semibold tracking-tight">
            Bir şeyler ters gitti
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Bu ekran yüklenemedi. Tekrar deneyebilir veya panele dönebilirsiniz.
          </p>
          <p className="mono mt-3 text-xs text-muted-foreground">
            {error.message}
          </p>
        </div>

        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={this.reset}>
            Tekrar dene
          </Button>
          <Button type="button" onClick={() => window.location.assign('/')}>
            Panele dön
          </Button>
        </div>
      </div>
    )
  }
}
