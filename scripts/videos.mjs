// Makes the videos of the projects lighter and faster to start:
//   - the ones wider than 1280 px are resized and compressed, they are shown at about 850 px
//   - the index (the "moov" part) goes to the start of the file, so that browsers can play
//     them before the end is downloaded
//
//   npm run videos      also done by "npm run sync" when it copies a video
//
// Needs ffmpeg. Files that are already fine are skipped. The originals stay in portfolio2d.
import { spawnSync } from 'node:child_process'
import { closeSync, openSync, readdirSync, readSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = 'public/synced/videos'
const MAX_WIDTH = 1280
const QUALITY = 26 // from 0 (perfect, heavy) to 51 (ugly, light)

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

if (spawnSync('ffmpeg', ['-version']).error) {
    console.error(`The videos were not compressed, ffmpeg is not installed:
  Windows        winget install ffmpeg   (then open a new terminal)
  Debian/Ubuntu  sudo apt install ffmpeg
  Arch           sudo pacman -S ffmpeg
  Fedora         sudo dnf install ffmpeg         (from RPM Fusion, with x264)
Then: npm run videos`)
    process.exit(1)
}

// ffprobe comes with ffmpeg
function widthOf(file) {
    const { stdout } = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0', file])
    return parseInt(stdout) || 0
}

const megabytes = (file) => `${(statSync(file).size / 1e6).toFixed(1)} MB`

const files = readdirSync(ROOT, { recursive: true })
    .filter((name) => name.endsWith('.mp4') && !name.endsWith('.tmp.mp4'))
    .map((name) => join(ROOT, name))

let changed = 0
for (const file of files) {
    const tooBig = widthOf(file) > MAX_WIDTH
    if (!tooBig && isFastStart(file)) continue
    changed++

    const encoding = tooBig
        ? ['-vf', `scale=${MAX_WIDTH}:-2`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', QUALITY, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k']
        : ['-map', '0', '-c', 'copy']
    const before = megabytes(file)
    const temp = file.replace(/\.mp4$/, '.tmp.mp4')
    const { status } = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', file, ...encoding, '-movflags', '+faststart', temp], { stdio: 'inherit' })
    if (status !== 0) {
        rmSync(temp, { force: true })
        console.error(`failed  ${file} (left as it was)`)
        process.exitCode = 1
        continue
    }
    renameSync(temp, file)
    console.log(`fixed   ${file}  ${before} -> ${megabytes(file)}`)
}
if (changed === 0) console.log('All the videos are already fine.')
