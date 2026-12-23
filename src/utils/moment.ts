import { moment as obsidianMoment } from 'obsidian'

// Obsidian ships moment and declares it as a namespace import. Derive the callable factory and the
// Moment type from that declaration instead of depending on the moment package directly.
export type Moment = ReturnType<typeof obsidianMoment.unix>
type MomentFactory = typeof obsidianMoment.utc & typeof obsidianMoment

export const moment = obsidianMoment as unknown as MomentFactory
