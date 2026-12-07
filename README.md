# La Mole Transfer – sito web

Sito di **La Mole Transfer** (NCC Torino), pubblicato con GitHub Pages su
https://www.ncclamoletransfer.com

## Come è organizzato

| Cartella | Cosa contiene |
|---|---|
| `site/` | Il sito: pagine, grafica, foto (`site/uploads`) e il pannello `/admin` |
| `content/blog/` | Gli articoli del blog, uno per file, scritti dal pannello `/admin` |
| `tools/build_blog.py` | Crea le pagine del blog nelle 5 lingue a partire dagli articoli |
| `.github/workflows/` | Pubblica il sito in automatico a ogni modifica |

## Scrivere un articolo

1. Vai su **https://www.ncclamoletransfer.com/admin** ed entra.
2. Clicca **Articoli del blog → Nuovo**.
3. Scrivi titolo e testo in italiano, aggiungi la foto di copertina e, se vuoi, le altre lingue.
4. Salva: dopo 1–2 minuti l'articolo è online.

## Backup e versioni precedenti

Ogni salvataggio viene registrato nella cronologia del repository
(scheda **Commits**). Da lì si può vedere o recuperare qualsiasi versione
precedente di un articolo, anche dopo mesi.
