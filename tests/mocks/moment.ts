import { createRequire } from 'node:module'
import type { moment as ObsidianMoment } from 'obsidian'

// Seam relies on the moment copy Obsidian ships. The obsidian package declares that same copy as its
// dependency, so load it from there instead of adding moment to Seam's own dependencies.
const requireFromObsidian = createRequire(require.resolve('obsidian/package.json'))

const moment = requireFromObsidian('moment') as typeof ObsidianMoment.utc & typeof ObsidianMoment

export default moment
