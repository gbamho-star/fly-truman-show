# Starts dist/TrumanFlyShow.exe from another folder and checks the page, the brain, and the way senses reach movement.
import asyncio, json, subprocess, sys, tempfile, time
from pathlib import Path
import aiohttp
EXE = Path(__file__).resolve().parent.parent/'dist'/'TrumanFlyShow.exe'; U = 'http://localhost:8791'
async def main():
    t = time.time(); log = open(Path(tempfile.gettempdir())/'truman_exe.log', 'w+'); p = subprocess.Popen([str(EXE), '--no-open'], cwd=tempfile.gettempdir(), stdout=log, stderr=log, stdin=subprocess.DEVNULL)
    try:
        async with aiohttp.ClientSession() as s:
            while True:
                try:
                    async with s.get(U+'/') as r: print('page', r.status, f'ready after {time.time()-t:.0f}s'); break
                except aiohttp.ClientError:
                    if p.poll() is not None or time.time()-t > 90: log.seek(0); print('FAILED', p.poll(), log.read()[-1500:]); return 1
                    await asyncio.sleep(.5)
            for f in ('main.js','world.js','flies.js','style.css','lib/three.module.min.js','lib/three.core.min.js','neurons.bin'):
                async with s.get(f'{U}/{f}') as r: print(f, r.status, len(await r.read()))
            await asyncio.sleep(4)          # an open show page reconnects first; then this test takes over
            async with s.ws_connect(U+'/brain', origin=U) as ws:
                for name, sense in {'walk':{'walk':60},'left':{'walk':60,'seeL':45},'loom':{'loomL':90},'sugar':{'sugar':100}}.items():
                    m = {}; load = 0
                    for _ in range(45):
                        await ws.send_str(json.dumps(sense)); r = await ws.receive()
                        if r.type != aiohttp.WSMsgType.TEXT: print('LOST CONNECTION', r); return 1
                        d = json.loads(r.data); load = d['load']
                        for k, v in d['m'].items(): m[k] = max(m.get(k, 0), v)
                    print(f'{name:6s} load {load}', m, flush=True)
    finally: subprocess.run(['taskkill','/PID',str(p.pid),'/T','/F'], capture_output=True)
sys.exit(asyncio.run(main()))
