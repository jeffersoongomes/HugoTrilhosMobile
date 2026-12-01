# Hugo Trilhos Mobile (Retro 95)

Primeiro protótipo de jogo mobile retrô inspirado na fase dos trilhos do programa *Hugo* dos anos 90, com resolução interna baixa (`240x180`), *scanlines* de CRT, áudio sintetizado via Web Audio API e teclado numérico na tela.

## Como jogar

- **Mudar de trilho:** teclas **4** (esquerda) e **6** (direita), setas esquerda/direita ou deslizar o dedo (*swipe*) na tela.
- **Pular barreiras:** tecla **5**, seta para cima, espaço ou toque na tela.
- **Atraso de telefone (modo retrô):** tecla **9** (`ATRASO TV`) simula o *delay* clássico das ligações da época.
- **Som:** tecla **1** liga ou desliga os efeitos sonoros.

## Estrutura do projeto

- `index.html` — moldura vertical estilo TV/telefone retrô e controles na tela.
- `jogo.js` — renderização em HTML5 Canvas, física de trilhos/salto, ondas de trens, coleta de ouro, cena do vidro e síntese de som.

## Tecnologias

- HTML5 Canvas
- CSS3
- JavaScript (Vanilla + Web Audio API)
