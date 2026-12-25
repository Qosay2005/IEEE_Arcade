import { motion, useReducedMotion } from 'motion/react'
import { Cpu, Sparkles } from 'lucide-react'

export function EventIdentity({ name }: { name: string }) {
  const reduced = useReducedMotion()
  return <motion.div className="event-identity" initial={reduced ? false : { opacity: 0, scale: .97 }}
    animate={{ opacity: 1, scale: 1 }} transition={{ duration: .5 }}>
    <div className="event-orbit event-orbit-one" aria-hidden="true" />
    <div className="event-orbit event-orbit-two" aria-hidden="true" />
    <div className="event-mark" aria-hidden="true"><Cpu size={27} strokeWidth={1.5} /><Sparkles size={15} /></div>
    <div className="event-name" dir="auto">{name}</div>
    <div className="event-rule" aria-hidden="true"><i /><i /><i /></div>
  </motion.div>
}
