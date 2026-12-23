#!/usr/bin/env python3
"""Turn a recording into the files a clip on the site needs. Needs ffmpeg.

  python3 tools/clip.py recording.mp4 unchained
  python3 tools/clip.py recording.mp4 unchained --start 12.5 --length 12

Writes three files to assets/media/ (replacing any with the same name):
  NAME.mp4      up to 1920 wide, for computers and the first screen
  NAME-sm.mp4   854 wide, for small tiles and slow connections
  NAME.webp     the first frame, shown until the clip plays
Then run tools/stamp.py.
"""
import argparse
import subprocess
from pathlib import Path

MEDIA = Path(__file__).resolve().parent.parent / 'assets' / 'media'

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('source', type=Path)
ap.add_argument('name', help='file name without extension, such as unchained')
ap.add_argument('--start', default='0', help='seconds into the recording')
ap.add_argument('--length', help='seconds to keep; 10 to 15 works well')
args = ap.parse_args()
if not args.source.is_file():
    raise SystemExit(f'No such file: {args.source}')


def ffmpeg(*parts):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, parts)], check=True)


def encode(width, crf, maxrate, out):
    cut = ['-t', args.length] if args.length else []
    ffmpeg('-ss', args.start, *cut, '-i', args.source, '-an',
           '-vf', f"scale='min({width},iw)':-2:flags=lanczos,fps=30",
           '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
           '-crf', crf, '-maxrate', f'{maxrate}k', '-bufsize', f'{maxrate * 2}k',
           '-movflags', '+faststart', out)
    print(f'{out.name}: {out.stat().st_size / 1e6:.1f} MB')


big, small, still = (MEDIA / (args.name + end) for end in ('.mp4', '-sm.mp4', '.webp'))
if args.source.resolve() in (big, small):
    raise SystemExit('Use the original recording, not a clip already on the site.')
encode(1920, 21, 6000, big)
encode(854, 24, 1800, small)
ffmpeg('-i', big, '-frames:v', 1, '-vf', "scale='min(1600,iw)':-2", '-quality', 80, still)
print(f'{still.name}: {still.stat().st_size / 1e3:.0f} KB')
print('Now run: python3 tools/stamp.py')
