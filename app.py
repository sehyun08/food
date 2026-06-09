import http.server
import socketserver
import urllib.request
import urllib.parse
import json
import webbrowser
import threading
import os
import sys

PORT = 8000

class MealProxyHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        # Suppress request log messages to keep terminal output clean
        pass

    def do_GET(self):
        parsed_path = urllib.parse.urlparse(self.path)
        
        if parsed_path.path == '/api/school':
            self.handle_school_api()
        elif parsed_path.path == '/api/meal':
            self.handle_meal_api(parsed_path.query)
        else:
            # Serve static files (HTML, CSS, JS, etc.) from the working directory
            super().do_GET()

    def handle_school_api(self):
        url = "https://open.neis.go.kr/hub/schoolInfo"
        params = {
            "Type": "json",
            "SCHUL_NM": "자운고등학교"
        }
        query_string = urllib.parse.urlencode(params)
        req_url = f"{url}?{query_string}"
        self.proxy_request(req_url)

    def handle_meal_api(self, query):
        query_params = urllib.parse.parse_qs(query)
        date = query_params.get('date', [None])[0]
        if not date:
            self.send_error_response(400, "Missing date parameter")
            return
        
        # Jaun High School codes:
        # ATPT_OFCDC_SC_CODE: B10 (Seoul Office of Education)
        # SD_SCHUL_CODE: 7010703 (Jaun High School Code)
        url = "https://open.neis.go.kr/hub/mealServiceDietInfo"
        params = {
            "Type": "json",
            "ATPT_OFCDC_SC_CODE": "B10",
            "SD_SCHUL_CODE": "7010703",
            "MLSV_YMD": date
        }
        query_string = urllib.parse.urlencode(params)
        req_url = f"{url}?{query_string}"
        self.proxy_request(req_url)

    def proxy_request(self, target_url):
        try:
            req = urllib.request.Request(target_url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req) as response:
                content = response.read()
                self.send_response(200)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Length', str(len(content)))
                self.end_headers()
                self.wfile.write(content)
        except Exception as e:
            self.send_error_response(500, f"Proxy error: {str(e)}")

    def send_error_response(self, code, message):
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.end_headers()
        error_data = json.dumps({"error": message}).encode('utf-8')
        self.wfile.write(error_data)

def open_browser():
    webbrowser.open(f"http://localhost:{PORT}")

def run():
    # Set the working directory to the directory where this script is located
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)
    
    # Enable socket reuse to prevent port-in-use errors on fast restarts
    socketserver.TCPServer.allow_reuse_address = True
    
    try:
        with socketserver.TCPServer(("", PORT), MealProxyHandler) as httpd:
            print("==================================================")
            print(f"  자운고등학교 급식 정보 서버가 시작되었습니다.")
            print(f"  접속 주소: http://localhost:{PORT}")
            print("==================================================")
            print("  서버를 종료하려면 이 창에서 Ctrl+C를 누르세요.")
            
            # Open the browser in a separate thread after 0.5 seconds
            threading.Timer(0.5, open_browser).start()
            
            httpd.serve_forever()
    except Exception as e:
        print(f"서버 실행 중 오류가 발생했습니다: {e}")
        sys.exit(1)

if __name__ == "__main__":
    run()
