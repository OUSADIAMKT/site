# Vídeos de fundo

A hero da home espera dois arquivos aqui:

- `hero.mp4` — H.264 / AAC (ou sem áudio, o vídeo toca mudo mesmo).
- `hero-poster.jpg` — primeiro frame; aparece antes do vídeo carregar e
  substitui o vídeo para quem usa "reduzir movimento" no sistema.

Opcional: `hero.webm` (VP9), passado em `webm={...}` — costuma ficar ~30%
menor e o navegador escolhe ele primeiro.

## Como exportar

Loop de 8–15s, sem áudio, 1920x1080, mirando **até 3 MB**:

```bash
ffmpeg -i original.mov -t 12 -an -vf "scale=1920:-2,fps=30" \
  -c:v libx264 -crf 28 -preset slow -movflags +faststart hero.mp4

ffmpeg -i hero.mp4 -vframes 1 -q:v 3 hero-poster.jpg
```

`-movflags +faststart` é o que faz o vídeo começar a tocar antes de baixar
inteiro. Sem ele a hero fica preta nos primeiros segundos.

Regra do PRD (7.3): imagem real da Ousadia. Nada de banco de imagens.

## Vídeo de fundo da home ("Por que a gente existe")

Essa seção usa três arquivos gerados a partir do vídeo original do pitch:

- `ponte-fundo.mp4` — computador/tablet, 720p
- `ponte-fundo-celular.mp4` — celular, 480p
- `ponte-fundo-poster.jpg` — capa (aparece antes do vídeo e quando ele não toca)

Para gerar (precisa do ffmpeg; só escolher o trecho do loop):

```bash
node scripts/video-fundo.mjs "C:/caminho/pitch-original.mp4" --inicio=0:45 --duracao=12 --corta-base=12
```

- `--inicio` / `--duracao`: o trecho de 8 a 15 s que vira o loop.
- `--corta-base`: % cortada embaixo, para esconder legenda queimada no vídeo.
- Saem sem áudio, com fade nas pontas (o loop não dá "pulo") e `+faststart`.
- Meta de peso: ~2 MB o de computador e ~0,7 MB o de celular.

O build confere se os três arquivos existem. Existindo, a seção usa o vídeo
próprio, que toca para todo mundo, sem cookies (carrega só quando a seção chega
perto da tela, pausa fora da tela e não toca com "reduzir movimento", economia
de dados ou conexão 2G). Não existindo, cai no player do YouTube, que só toca
com o aceite de cookies.
