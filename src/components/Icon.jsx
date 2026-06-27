import * as Lucide from 'lucide-react'

// Recebe o nome de um ícone (string salva no ciclo) e devolve o componente.
export default function Icon({ name, ...props }) {
  const Cmp = Lucide[name] || Lucide.BookOpen
  return <Cmp {...props} />
}
