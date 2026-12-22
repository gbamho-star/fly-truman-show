"""Serves the city and runs Truman's brain live. Only reachable from this computer."""
import asyncio, ctypes, json, math, struct, sys, time, webbrowser
import numpy as np
from aiohttp import web, WSMsgType
from brain import Brain, D, ROOT, FROZEN
PORT, CHUNK = 8791, 50            # ms of brain time per tick
if not (D/'labels.npz').exists():
    import prepare; prepare.main()
if sys.platform == 'win32':     # his brain gets the processor before the graphics do
    k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x8000)
print('Waking Truman up...')
B = Brain()
def typ(*names, side=None):
    return np.unique(np.concatenate([np.union1d(B.find(cell_type=t, side=side), B.find(hemibrain_type=t, side=side)) for t in names]))
# Without this one smell relay group (ALLN, 429 neurons) silent, the model falls into an endless storm.
SILENCED = B.find(cell_class='ALLN')
for i in SILENCED: B.w[B.ptr[i]:B.ptr[i+1]] = 0
SENSE = {'walk': typ('DNp09'), 'sugar': B.find(cell_sub_class='sugar.*'), 'bitter': B.find(cell_sub_class='bitter')}
for s, k in (('left','L'), ('right','R')):
    SENSE['see'+k] = typ('LC10a', side=s); SENSE['loom'+k] = typ('LPLC2','LC4', side=s)
    SENSE['hear'+k] = B.find(cell_sub_class='auditory', side=s); SENSE['wind'+k] = B.find(cell_sub_class='wind_gravity', side=s)
    SENSE['touch'+k] = B.find(cell_sub_class='head bristle', side=s)
MOTOR = {'steerL': typ('DNa01','DNa02','DNa06', side='left'), 'steerR': typ('DNa01','DNa02','DNa06', side='right'),
         'walk': typ('DNg100','DNp09','DNg97'), 'escape': typ('DNp01'), 'eat': B.find(cell_type='CB0701')}
for k, v in {**SENSE, **MOTOR}.items():
    assert len(v), f'no neurons found for {k}'
    print(f'  {k:7s} {len(v)} neurons')
B.step(1, [])

def neurons_bin():
    p = np.nan_to_num(B.pos[:, :2], nan=0); ok = p[:, 0] > 0
    lo, hi = p[ok].min(0), p[ok].max(0); q = np.where(ok[:, None], 1+(p-lo)/(hi-lo)*65534, 0).astype('<u2')
    cls = {'optic':1,'visual_projection':1,'visual_centrifugal':1,'sensory':2,'sensory_ascending':2,'ascending':2,'descending':4,'motor':4}
    c = np.array([cls.get(s, 3) for s in B.lists['super_class']], np.uint8)[B.names['super_class']]
    aspect = float((hi[0]-lo[0])/(hi[1]-lo[1]))
    return struct.pack('<If', B.n, aspect) + q.tobytes() + c.tobytes()
NEURONS = neurons_bin()
current = {'ws': None}

async def ws_handler(req):
    if req.headers.get('Origin') not in (f'http://localhost:{PORT}', f'http://127.0.0.1:{PORT}'): raise web.HTTPForbidden()
    ws = web.WebSocketResponse(max_msg_size=8192); await ws.prepare(req)
    if current['ws'] is not None: await current['ws'].close(code=4000, message=b'opened elsewhere')
    current['ws'] = ws; state = {'senses': {}, 'at': 0.}
    async def think():
        loop = asyncio.get_running_loop(); ema = {k: 0. for k in MOTOR}; cost = CHUNK/1000*.5
        due = time.perf_counter()
        while not ws.closed and current['ws'] is ws:
            if time.perf_counter()-state['at'] > 1:           # page hidden: his brain pauses with it
                await asyncio.sleep(.1); due = time.perf_counter(); continue
            t = time.perf_counter()
            stim = [(SENSE[k], hz) for k, hz in state['senses'].items()]
            c = await loop.run_in_executor(None, B.step, CHUNK, stim)
            cost = .9*cost + .1*(time.perf_counter()-t)
            now = {k: float(c[i].mean())*1000/CHUNK for k, i in MOTOR.items()}
            for k in ema: ema[k] += (now[k]-ema[k])*.3
            f = np.flatnonzero(c)
            if len(f) > 5000: B.reset()                       # safety net, should not happen
            await ws.send_str(json.dumps({'m': {k: round(v, 2) for k, v in ema.items()}, 'n': int(len(f)), 'total': int(c.sum()),
                                          'load': round(cost/(CHUNK/1000), 2), 'f': f[:4000].tolist()}))
            due = max(due+CHUNK/1000, time.perf_counter()-.05)
            await asyncio.sleep(max(0, due-time.perf_counter()))
    task = asyncio.create_task(think())
    try:
        async for msg in ws:
            if msg.type != WSMsgType.TEXT: continue
            try: d = json.loads(msg.data)
            except ValueError: continue
            if not isinstance(d, dict): continue
            state['senses'] = {k: min(150., max(0., float(v))) for k, v in d.items() if k in SENSE and isinstance(v, (int, float)) and math.isfinite(v)}
            state['at'] = time.perf_counter()
    finally:
        if current['ws'] is ws: current['ws'] = None
        await asyncio.gather(task, return_exceptions=True)
    return ws

@web.middleware
async def no_cache(req, handler):
    r = await handler(req)
    if not isinstance(r, web.WebSocketResponse): r.headers['Cache-Control'] = 'no-cache'
    return r
async def index(req): return web.FileResponse(ROOT/'web'/'index.html')
async def neurons(req): return web.Response(body=NEURONS, content_type='application/octet-stream')
app = web.Application(middlewares=[no_cache])
app.router.add_get('/', index)
app.router.add_get('/brain', ws_handler)
app.router.add_get('/neurons.bin', neurons)
app.router.add_static('/', ROOT/'web')
print(f'\nTruman is awake. Open http://localhost:{PORT}\nClose this window to end the show.')
async def opened(app):
    if '--open' in sys.argv or (FROZEN and '--no-open' not in sys.argv): asyncio.get_running_loop().call_later(.5, webbrowser.open, f'http://localhost:{PORT}')
app.on_startup.append(opened)
try: web.run_app(app, host='127.0.0.1', port=PORT, print=None)
except OSError:
    print('The show is already running, or something else is using its port. Close that window and try again.')
    if FROZEN: input('Press Enter to close.')
