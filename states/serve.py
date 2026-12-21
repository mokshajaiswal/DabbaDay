#!/usr/bin/env python3
"""Serves the canvas on this computer and saves the screen notes edited on it into states/notes.js.

Run from the project folder: python3 states/serve.py [port]. Listens on 127.0.0.1 only.
On a published copy of the canvas there is no /save-note, so the notes are read-only there.
"""
import json, os, re, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOTES = os.path.join(ROOT, 'states', 'notes.js')
HEADER = """// The design notes beside each screen on Canvas 2.0's Screens page: the thinking behind it, in my own voice.
// Keyed by the screen's id in states.js. Edit them on the canvas (served by states/serve.py) or here; keep it valid JSON.
const NOTES = """
lock = threading.Lock()


def read_notes():
    with open(NOTES, encoding='utf-8') as f:
        text = f.read()
    return json.loads(text[text.index('const NOTES = ') + len('const NOTES = '):])


def write_notes(notes):
    with open(NOTES + '.tmp', 'w', encoding='utf-8') as f:
        f.write(HEADER + json.dumps(notes, ensure_ascii=False, indent=2) + '\n')
    os.replace(NOTES + '.tmp', NOTES)


class Handler(SimpleHTTPRequestHandler):
    def local(self):
        # Only pages from this server itself may save: no other site, and no other host name pointed at this computer.
        host = self.headers.get('Host', '')
        origin = self.headers.get('Origin')
        return host.split(':')[0] in ('localhost', '127.0.0.1') and origin in (None, 'http://' + host)

    def reply(self, code, body=b''):
        self.send_response(code)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        if self.path.split('?')[0] == '/states/notes.js':
            self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def do_GET(self):
        if self.path == '/save-note':  # how the canvas asks whether it can save
            return self.reply(200 if self.local() else 403)
        super().do_GET()

    def do_POST(self):
        if self.path != '/save-note' or not self.local() or self.headers.get('Content-Type') != 'application/json':
            return self.reply(403)
        try:
            size = int(self.headers.get('Content-Length', 0))
            assert 0 < size < 20000
            data = json.loads(self.rfile.read(size))
            key, lines = data['id'], data['lines']
            assert re.fullmatch(r'[a-z0-9-]{1,60}', key)
            assert isinstance(lines, list) and all(isinstance(line, str) for line in lines)
        except (AssertionError, ValueError, KeyError, TypeError):
            return self.reply(400)
        with lock:
            notes = read_notes()
            notes[key] = [line.strip() for line in lines if line.strip()]
            if not notes[key]:
                del notes[key]
            write_notes(notes)
        self.reply(204)


if __name__ == '__main__':
    port = int(os.environ.get('PORT') or (sys.argv[1] if len(sys.argv) > 1 else 8080))
    print(f'Canvas on http://localhost:{port}/')
    ThreadingHTTPServer(('127.0.0.1', port), partial(Handler, directory=ROOT)).serve_forever()
