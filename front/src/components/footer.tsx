import { useLocation } from 'react-router-dom'

const PRIVATE_PREFIXES = ['/admin', '/partner', '/employee']

/**
 * Mention obligatoire sur toutes les pages publiques, y compris les pages
 * d'erreur — pas dans les espaces authentifiés (admin/partenaire/salarié).
 */
export function Footer() {
  const { pathname } = useLocation()

  if (PRIVATE_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null
  }

  return (
    <footer className="fixed bottom-0 left-0 z-40 w-full border-t border-line bg-white px-8 py-4 text-center">
      <span className="font-sans text-sm text-slate">
        Démonstrateur technique, ne constitue pas un service public en exploitation.
      </span>
    </footer>
  )
}
