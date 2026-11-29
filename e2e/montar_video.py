"""Monta o vídeo de demonstração: cartelas de título + gravações do Playwright."""
import glob, os, subprocess, sys
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

FF = imageio_ffmpeg.get_ffmpeg_exe()
S = sys.argv[1]
V = os.path.join(S, 'videos')
T = os.path.join(S, 'montagem'); os.makedirs(T, exist_ok=True)
FUNDO, TEXTO, ACENTO, SUAVE = (15, 23, 32), (240, 244, 248), (93, 173, 226), (160, 174, 190)
FONTE = 'C:/Windows/Fonts/segoeuib.ttf'; FONTE_R = 'C:/Windows/Fonts/segoeui.ttf'


def fonte(arquivo, tamanho):
    try:
        return ImageFont.truetype(arquivo, tamanho)
    except OSError:  # fora do Windows: fonte padrão do Pillow
        return ImageFont.load_default(tamanho)

def cartela(nome, titulo, linhas, rotulo):
    img = Image.new('RGB', (1280, 800), FUNDO); d = ImageDraw.Draw(img)
    d.text((120, 250), rotulo, font=fonte(FONTE, 26), fill=ACENTO)
    d.text((120, 300), titulo, font=fonte(FONTE, 58), fill=TEXTO)
    y = 400
    for l in linhas:
        d.text((120, y), l, font=fonte(FONTE_R, 30), fill=SUAVE); y += 46
    caminho = os.path.join(T, f'{nome}.png'); img.save(caminho); return caminho

def maior(pasta):
    return max(glob.glob(os.path.join(V, pasta, '*.webm')), key=os.path.getsize)

def ff(*args):
    subprocess.run([FF, '-y', '-loglevel', 'error', *args], check=True)

ENC = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', '30', '-crf', '26', '-preset', 'medium', '-an']
partes = []
def clipe_cartela(nome, *a, segundos=3.5):
    png = cartela(nome, *a); out = os.path.join(T, f'{nome}.mp4')
    ff('-loop', '1', '-t', str(segundos), '-i', png, '-vf', 'fps=30,format=yuv420p', *ENC, out); partes.append(out)

def clipe_video(nome, origem, celular=False):
    out = os.path.join(T, f'{nome}.mp4')
    vf = ('scale=-2:760,pad=1280:800:(ow-iw)/2:(oh-ih)/2:color=0x0f1720' if celular
          else 'scale=1280:800')
    ff('-i', origem, '-vf', vf + ',fps=30', *ENC, out); partes.append(out)

clipe_cartela('00-abertura', 'SERCO', ['Sistema Especialista para Rastreabilidade', 'de Compostagem Orgânica', '', 'Tour completo · ambiente de homologação'], 'DEMONSTRAÇÃO', segundos=4)
clipe_cartela('01', 'Gestora no desktop', ['Primeiro acesso, gestão de resíduos e usuários,', 'traço da leira, coletas, alertas e laudo'], 'PARTE 1')
clipe_video('02', maior('a-gestora'))
clipe_cartela('03', 'Operador no celular', ['Coletas no pátio com e sem rede:', 'fila no aparelho e sincronização automática'], 'PARTE 2')
clipe_video('04', maior('b-operador'), celular=True)
clipe_cartela('05', 'Leiras com histórico', ['Dados de demonstração: lote conforme,', 'lote não conforme e alerta crítico do motor'], 'PARTE 3')
clipe_video('06', maior('c-demo-gestora'))
clipe_video('07', maior('d-demo-operador'), celular=True)

lista = os.path.join(T, 'lista.txt')
with open(lista, 'w') as f:
    for p in partes: f.write(f"file '{p.replace(os.sep, '/')}'\n")
final = os.path.join(S, 'serco-demonstracao.mp4')
ff('-f', 'concat', '-safe', '0', '-i', lista, '-c', 'copy', '-movflags', '+faststart', final)
# Prévia curta em GIF para o README (trecho da parte 1, menor e mais lento de pesar).
gif = os.path.join(S, 'serco-demonstracao.gif')
ff('-ss', '8', '-t', '22', '-i', os.path.join(T, '02.mp4'), '-vf',
   'fps=8,scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', gif)
for arq in (final, gif):
    print(os.path.basename(arq), round(os.path.getsize(arq) / 1e6, 2), 'MB')
