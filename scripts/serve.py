"""Local development server. Don't reuse old entry pages or compiled game modules."""
import http.server
import sys

class GameHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        path = self.path.partition('?')[0]
        if path.endswith(('/', '.html', '.js', '.css')):
            self.send_header('Cache-Control', 'no-store')
        super().end_headers()

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
    with http.server.ThreadingHTTPServer(('', port), GameHandler) as server:
        print(f'Polly 1.0 RC1 • http://localhost:{port}/', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
