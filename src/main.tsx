import {
  MutationCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster, toast } from 'sonner'
import App from '@/App'
import { AuthProvider } from '@/contexts/AuthContext'
import { getApiErrorMessage, migrateLegacyTokens } from '@/lib/api'
import './index.css'

migrateLegacyTokens()

const queryClient = new QueryClient({
  // Hicbir mutation'in hatasi sessizce kaybolmasin: son cikis noktasi burasi.
  // Diyalog icindeki formlar ayrica FormError ile satir ici hata gosterir —
  // native <dialog> top-layer'da oldugu icin toast'lar altinda kalir.
  mutationCache: new MutationCache({
    onError: (error) => {
      // Acik bir diyalog varsa hata zaten form icinde FormError ile gosteriliyor.
      // Native <dialog> tarayicinin ust katmaninda durdugu icin toast altinda
      // kalir; diyalog kapaninca bayat bir hata olarak belirmesin.
      if (document.querySelector('dialog[open]')) {
        return
      }

      toast.error(getApiErrorMessage(error))
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <App />
          <Toaster position="bottom-right" richColors closeButton />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
