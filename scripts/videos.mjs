// Moves the index of the mp4 files (the "moov" part) to the start of the file, so that
// browsers can play them before the end is downloaded. The image and sound are not re-encoded.
//
//   npm run videos      also done by "npm run sync" when it copies a video
//
// Needs ffmpeg. Files that are already fine are skipped.
import { spawnSync } from 'node:child_process'
import { closeSync, openSync, readdirSync, readSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = 'public/synced/videos'

// An mp4 is a list of boxes: [size: 4 bytes][name: 4 bytes][content]
function isFastStart(file) {
    const fd = openSync(file, 'r')
    try {
        const header = Buffer.alloc(16)
        let position = 0
        while (readSync(fd, header, 0, 16, position) >= 8) {
            const name = header.toString('latin1', 4, 8)
            if (name === 'moov') return true
            if (name === 'mdat') return false
            const size = header.readUInt32BE(0)
            // 1: the real size is in the next 8 bytes, 0: the box goes to the end of the file
            if (size === 0) break
            position += size === 1 ? Number(header.readBigUInt64BE(8)) : size
        }
        return true
    } finally {
        closeSync(fd)
    }
}

const todo = readdirSync(ROOT, { recursive: true })
    .filter((name) => name.endsWith('.mp4') && !name.endsWith('.tmp.mp4'))
    .map((name) => join(ROOT, name))
    .filter((file) => !isFastStart(file))

if (todo.length === 0) {
    console.log('All the videos are already fine.')
    process.exit(0)
}

if (spawnSync('ffmpeg', ['-version']).error) {
    console.error(`${todo.length} videos to fix, but ffmpeg is not installed:
  Windows        winget install ffmpeg   (then open a new terminal)
  Debian/Ubuntu  sudo apt install ffmpeg
  Arch           sudo pacman -S ffmpeg
  Fedora         sudo dnf install ffmpeg-free`)
    process.exit(1)
}

for (const file of todo) {
    const temp = file.replace(/\.mp4$/, '.tmp.mp4')
    const { status } = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-map', '0', '-c', 'copy', '-movflags', '+faststart', temp], { stdio: 'inherit' })
    if (status !== 0) {
        rmSync(temp, { force: true })
        console.error(`failed  ${file} (left as it was)`)
        process.exitCode = 1
        continue
    }
    renameSync(temp, file)
    console.log(`fixed   ${file}`)
}
