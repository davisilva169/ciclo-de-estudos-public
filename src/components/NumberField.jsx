import { useEffect, useState } from 'react'

// Campo numérico que deixa o usuário APAGAR o valor e digitar livremente.
// O número só é "consertado" (limitado ao mínimo/máximo) ao sair do campo.
// Resolve o problema de campos que voltavam para "1" assim que ficavam vazios.
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n))
}

export default function NumberField({
  value, onChange, min = 0, max = Infinity, className = 'field', ...rest
}) {
  const [text, setText] = useState(String(value ?? ''))

  // Sincroniza quando o valor vem de fora (ex.: reset, troca de matéria).
  useEffect(() => { setText(String(value ?? '')) }, [value])

  function handleChange(e) {
    const v = e.target.value
    if (v === '') { setText(''); return }       // permite ficar vazio enquanto digita
    if (!/^\d+$/.test(v)) return                // só dígitos
    setText(v)
    const n = parseInt(v, 10)
    if (!Number.isNaN(n)) onChange(clamp(n, min, max))
  }

  function handleBlur() {
    if (text === '') {
      const c = clamp(min, min, max)
      setText(String(c)); onChange(c); return
    }
    const n = clamp(parseInt(text, 10) || min, min, max)
    setText(String(n)); onChange(n)
  }

  return (
    <input
      className={className}
      type="text"
      inputMode="numeric"
      value={text}
      onChange={handleChange}
      onBlur={handleBlur}
      {...rest}
    />
  )
}
