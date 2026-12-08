#!/usr/bin/env python3
"""
Costruisce il sito pubblicato in _site:
- copia le pagine fisse da site/ (tranne i modelli in site/_tmpl);
- crea le pagine del blog nelle 5 lingue dagli articoli in content/blog
  (scritti dal pannello /admin).
Lo esegue GitHub Actions a ogni modifica; si può provare anche a mano:
    pip install markdown && python tools/build_blog.py
"""
import glob
import html
import json
import os
import re
import shutil

import markdown

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "site")
OUT = os.path.join(ROOT, "_site")
CONTENT = os.path.join(ROOT, "content", "blog")
TMPL = os.path.join(SRC, "_tmpl")

MONTHS = {
    "it": ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"],
    "en": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    "fr": ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
    "de": ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
    "es": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
}


def fmt_date(ymd, lang):
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", ymd or "")
    if not m:
        return ""
    y, mo, d = m.group(1), MONTHS[lang][int(m.group(2)) - 1], int(m.group(3))
    return {"en": f"{d} {mo} {y}", "de": f"{d}. {mo} {y}", "es": f"{d} de {mo} de {y}"}.get(lang, f"{d} {mo} {y}")


def esc(s):
    return html.escape(s or "", quote=True)


def is_true(v):
    if isinstance(v, str):
        return v.strip().lower() not in ("false", "no", "0", "")
    return v is not False and v is not None


def text_excerpt(html_text, n=190):
    t = re.sub(r"<[^>]+>", " ", html_text)
    t = html.unescape(re.sub(r"\s+", " ", t)).strip()
    t = re.sub(r"\s+([.,;:!?»)])", r"\1", t)
    return t if len(t) <= n else t[:n].rstrip() + "…"


def render_md(text):
    return markdown.markdown(text or "", extensions=["extra", "sane_lists"], output_format="html")


def load_posts(langs):
    posts = []
    for f in sorted(glob.glob(os.path.join(CONTENT, "*.json"))):
        try:
            data = json.load(open(f, encoding="utf-8"))
        except (OSError, ValueError) as err:
            print(f"ATTENZIONE: articolo non leggibile {f}: {err}")
            continue
        base = data.get("it") if isinstance(data.get("it"), dict) else data
        if not is_true(base.get("published", True)):
            continue
        slug = re.sub(r"[^a-z0-9-]+", "-", os.path.splitext(os.path.basename(f))[0].lower()).strip("-")
        if not slug or not (base.get("title") or "").strip():
            continue
        p = {"slug": slug, "date": str(base.get("date") or "")[:10], "cover": (base.get("cover") or "").strip(), "tr": {}}
        for l in langs:
            loc = data.get(l) if isinstance(data.get(l), dict) else {}
            title = (loc.get("title") or "").strip()
            body = (loc.get("body") or "").strip()
            if l != "it" and (not title or not body):
                title, body, fb = base.get("title", ""), base.get("body", ""), True
            else:
                fb = False
            h = render_md(body)
            p["tr"][l] = {"title": title.strip(), "html": h, "excerpt": text_excerpt(h), "fallback": fb}
        posts.append(p)
    posts.sort(key=lambda p: (p["date"], p["slug"]), reverse=True)
    return posts


def main():
    strings = json.load(open(os.path.join(TMPL, "strings.json"), encoding="utf-8"))
    langs, dom = strings["_langs"], strings["_domain"]
    shutil.rmtree(OUT, ignore_errors=True)
    shutil.copytree(SRC, OUT, ignore=shutil.ignore_patterns("_tmpl"))
    open(os.path.join(OUT, ".nojekyll"), "w").close()
    posts = load_posts(langs)
    print(f"Articoli pubblicati: {len(posts)}")

    def pref(l):
        return "" if l == "it" else l + "/"

    sitemap_extra = []
    for l in langs:
        S = strings[l]
        t_index = open(os.path.join(TMPL, l, "blog-index.html"), encoding="utf-8").read()
        t_art = open(os.path.join(TMPL, l, "blog-article.html"), encoding="utf-8").read()
        if posts:
            cards = []
            for p in posts:
                tr = p["tr"][l]
                img = f'<img src="{esc(p["cover"])}" alt="" loading="lazy">' if p["cover"] else ""
                cards.append(
                    f'<a class="bcard" href="{p["slug"]}/"><div class="bcard-img">{img}</div><div class="bcard-txt">'
                    f'<span class="bdate">{esc(fmt_date(p["date"], l))}</span><h2>{esc(tr["title"])}</h2>'
                    f'<p>{esc(tr["excerpt"])}</p><em>{esc(S["blog_read"])} &rarr;</em></div></a>')
            listing = '<div class="blog-grid">\n' + "\n".join(cards) + "\n</div>"
        else:
            listing = f'<p class="blog-empty">{esc(S["blog_empty"])}</p>'
        d = os.path.join(OUT, pref(l), "blog")
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "index.html"), "w", encoding="utf-8").write(t_index.replace("@@LIST@@", listing))

        for p in posts:
            tr = p["tr"][l]
            url = f'{dom}/{pref(l)}blog/{p["slug"]}/'
            ld = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": tr["title"],
                  "datePublished": p["date"], "inLanguage": "it" if tr["fallback"] else l, "url": url,
                  "author": {"@type": "Organization", "name": "La Mole Transfer"},
                  "publisher": {"@id": dom + "/#azienda"}, "description": tr["excerpt"]}
            if p["cover"]:
                ld["image"] = dom + p["cover"] if p["cover"].startswith("/") else p["cover"]
            ld_html = '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + "</script>"
            cover = (f'<div class="art-cover"><img src="{esc(p["cover"])}" alt="{esc(tr["title"])}"></div>' if p["cover"] else "")
            note = f'    <p class="art-note">{esc(S["blog_only_it"])}</p>' if tr["fallback"] else ""
            page = (t_art.replace("__SLUG__", p["slug"])
                    .replace("@@METATITLE@@", esc(tr["title"] + " | La Mole Transfer"))
                    .replace("@@METADESC@@", esc(tr["excerpt"] or S["blog_meta_desc"]))
                    .replace("@@TITLE@@", esc(tr["title"]))
                    .replace("@@DATE@@", esc(fmt_date(p["date"], l)))
                    .replace("@@NOTE@@", note)
                    .replace("@@COVER@@", cover)
                    .replace("@@LANGATTR@@", ' lang="it"' if tr["fallback"] else "")
                    .replace("@@BODY@@", tr["html"])
                    .replace("@@LD@@", ld_html))
            if tr["fallback"]:
                # traduzione mancante: la pagina mostra il testo italiano, quindi per Google l'originale è quella italiana
                page = re.sub(r'<link rel="canonical" href="[^"]*">',
                              f'<link rel="canonical" href="{dom}/blog/{p["slug"]}/">', page, count=1)
            ad = os.path.join(d, p["slug"])
            os.makedirs(ad, exist_ok=True)
            open(os.path.join(ad, "index.html"), "w", encoding="utf-8").write(page)
            if not tr["fallback"]:
                sitemap_extra.append(f"  <url>\n    <loc>{url}</loc>\n  </url>")

    sm = os.path.join(OUT, "sitemap.xml")
    if sitemap_extra and os.path.exists(sm):
        x = open(sm, encoding="utf-8").read().replace("</urlset>", "\n".join(sitemap_extra) + "\n</urlset>")
        open(sm, "w", encoding="utf-8").write(x)
    print("Sito pronto in _site")


if __name__ == "__main__":
    main()
