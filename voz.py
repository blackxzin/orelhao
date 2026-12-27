"""Fica aberto e transforma cada linha JSON {"texto","saida"} do stdin em um WAV."""
import json, sys, wave
from piper import PiperVoice

voz = PiperVoice.load(sys.argv[1])
print("pronto", flush=True)
for linha in sys.stdin:
    pedido = json.loads(linha)
    with wave.open(pedido["saida"], "wb") as w:
        voz.synthesize_wav(pedido["texto"], w)
    print("ok", flush=True)
