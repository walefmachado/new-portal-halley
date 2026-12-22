# Portal Halley — Laboratório de Status Compostos

Aplicação estática de ensino de matemática atuarial. Não requer servidor de cálculo, npm ou instalação de dependências.

## Arquivos
- `index.html`: laboratório, JavaScript e catálogo incorporado de 151 tábuas.
- `style.css`: identidade visual do Portal Halley e estilos específicos.
- `documentacao.html`: manual de uso, fórmulas, hipóteses, exemplos e limitações.
- `.nojekyll`: desativa o processamento Jekyll no GitHub Pages.

## Publicação
1. Extraia o ZIP.
2. Em um repositório novo, envie os arquivos para a raiz da branch `main`. Em um portal existente, envie-os juntos para a pasta desejada, por exemplo `interfaces/lab-atuarial-status-compostos/` (não substitua a raiz do portal).
3. Para um repositório novo, em Settings > Pages, selecione Deploy from a branch, `main`, `/ (root)` e Save. Para um portal já publicado, mantenha a configuração existente.
4. Abra a URL publicada e confira os links de documentação e retorno. Se o portal usar domínio próprio, mantenha sua configuração existente.

Para uso local, extraia todos os arquivos e abra `index.html`. O manual também pode ser impresso ou salvo como PDF pelo navegador. O pacote é responsivo, mas não é um APK ou PWA.

## Referência bibliográfica principal
PIRES, Danilo Machado; MARQUES, Reinaldo; FERREIRA, Leandro; COSTA, Leonardo Henrique. **Fundamentos da Matemática Atuarial: Vida e Pensões.** Edição em português.

Ano, editora e ISBN não foram conferidos. O livro é indicado como referência bibliográfica, não distribuído no pacote.
