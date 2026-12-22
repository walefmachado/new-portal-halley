# Portal Halley — cinco laboratórios PWA

## Publicar no GitHub Pages existente
1. Faça uma cópia de segurança do repositório.
2. Extraia este ZIP. Copie o conteúdo de **interfaces/** para a pasta **interfaces/** do repositório, mesclando as pastas existentes (não apague outros laboratórios).
3. Preserve todas as pastas e seus nomes originais; envie manifest.webmanifest, sw.js, pwa.js, pwa.css, ícones e documentação juntos. O índice central é **interfaces/laboratorios-pwa.html** (não substitui o index.html do portal).
4. Commit/push para a branch usada pelo GitHub Pages. Preserve as configurações de domínio e HTTPS existentes.
5. Após a publicação, abra https://www.portalhalley.org/interfaces/laboratorios-pwa.html no Chrome Android. Escolha e instale cada laboratório. Consulte interfaces/guia-pwa.html.
6. Faça um teste em modo avião após aparecer "Pronto para uso offline".

## Atualizar depois
- Edite os arquivos originais na pasta do laboratório desejado.
- Execute **python3 atualizar_cache.py** a partir da pasta extraída (Python 3, sem bibliotecas adicionais). O script recria o sw.js com uma versão derivada dos arquivos locais e a lista de recursos. Mantenha o script junto com a pasta interfaces ao executá-lo.
- Envie os arquivos alterados e o sw.js correspondente juntos. O botão de atualização aparecerá após baixar a nova versão.
- Não mude os nomes de pasta, id ou scope do manifest depois de instalar, a menos que queira criar uma instalação distinta. Caso mude o domínio, será preciso instalar pela nova URL.

## Escopo e notas
- Cada laboratório tem cache independente e registra o service worker apenas na sua pasta. Não há service worker na raiz do portal.
- A página central é uma lista web, não um sexto aplicativo. Cada laboratório já inclui seu próprio manual PWA offline.
- O pacote não inclui APK nem publica nada automaticamente.
- Fontes remotas e imagem decorativa externa foram removidas para evitar dependência de rede. Uma imagem da documentação de aderência biométrica não foi fornecida no RAR; a ausência está sinalizada sem inventar a imagem.
- O código de cálculos dos laboratórios foi preservado. Os testes verificam a camada PWA, não certificam as fórmulas atuariais.
