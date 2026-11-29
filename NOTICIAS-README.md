# Fluxo editorial de notícias do Portal Halley

## Como funciona

- `data/noticias.json` contém exclusivamente os conteúdos exibidos na página pública.
- `data/fontes.json` lista as páginas institucionais monitoradas.
- `scripts/coletar_noticias.py` procura feeds RSS/Atom anunciados nas páginas e, quando não encontra um feed, identifica links que podem corresponder a conteúdos.
- Os candidatos são gravados em `data/revisao.json`. Eles **não são publicados automaticamente**.
- O GitHub Actions executa a coleta duas vezes por semana e abre/atualiza um Pull Request com a fila para revisão.
- A página `noticias-eventos.html` lê `data/noticias.json` e monta os cartões no navegador.

## Revisão e publicação

1. Abra o Pull Request automático de revisão e confira cada candidato.
2. Verifique se o conteúdo é realmente relevante, se a data está correta e se o link abre a publicação original.
3. Edite título e resumo para manter linguagem clara e neutra.
4. Para publicar, copie o item revisado para `items` em `data/noticias.json`, usando uma das seções `noticias`, `eventos` ou `publicacoes`.
5. Atualize `updated_at` no formato `AAAA-MM-DD`.
6. Faça commit e Pull Request para a branch principal. A publicação ocorre somente depois da integração desse PR.

## Executar a coleta manualmente

Na raiz do repositório:

```bash
pip install -r scripts/requirements.txt
python scripts/coletar_noticias.py
```

Também é possível iniciar a rotina pela aba **Actions** do GitHub, usando o workflow **Coletar novidades do setor atuarial** e a opção **Run workflow**.

## Limitações e cuidados

- A coleta depende da estrutura e disponibilidade das páginas externas. Alterações nos sites podem exigir ajustes no coletor.
- Quando a instituição não anuncia RSS/Atom, o coletor usa heurísticas para sugerir links; isso pode gerar falsos positivos ou deixar passar publicações.
- A coleta não contorna autenticação, bloqueios ou medidas técnicas dos sites.
- Confira direitos de uso e mantenha os links apontando para as fontes originais. Prefira resumos editoriais próprios, sem reproduzir integralmente o texto de terceiros.
- Não habilite publicação automática sem uma etapa de revisão humana.
