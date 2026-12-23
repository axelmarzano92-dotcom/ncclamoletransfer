<?php
$lang = strtolower($_GET['lang'] ?? 'it');
if (!in_array($lang, ['it', 'en', 'fr', 'de', 'es'])) $lang = 'it';
$slug = trim($_GET['slug'] ?? '');

$dataFile = __DIR__ . '/blog-data/posts.json';
$post = null;
if (file_exists($dataFile)) {
    $data = json_decode(file_get_contents($dataFile), true);
    foreach (($data['posts'] ?? []) as $p) {
        if (($p['slug'] ?? '') === $slug) {
            $post = $p;
            break;
        }
    }
}

if (!$post) {
    header("HTTP/1.0 404 Not Found");
    echo "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>404</title></head><body style='background:#090909;color:#fff;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;flex-direction:column;'><h1>404 – Articolo non trovato</h1><a href='/{$lang}/blog' style='color:#c8a45d;'>Torna al Blog</a></body></html>";
    exit;
}

$loc = $post['langs'][$lang] ?? [];
if (empty($loc['title'])) $loc = $post['langs']['it'] ?? [];

// Lingue in cui l'articolo esiste davvero: se manca la traduzione, per Google vale la versione italiana
$tradotte = array_values(array_filter(['it', 'en', 'fr', 'de', 'es'], function ($l) use ($post) { return !empty($post['langs'][$l]['title']); }));
$langTesto = in_array($lang, $tradotte) ? $lang : 'it';
$urlArticolo = function ($l) use ($slug) { return 'https://ncctransferturin.com/' . $l . '/blog/' . $slug . '/'; };

$title = $loc['title'] ?? 'NCC Transfer Turin Blog';
$excerpt = $loc['excerpt'] ?: mb_substr(strip_tags($loc['content'] ?? ''), 0, 160);
$content = $loc['content'] ?? '';
$tags = $loc['tags'] ?? ($post['tags'] ?? []);
$image = $post['image'] ?: '/og-default.jpg';
$date = $post['date'] ?? date('Y-m-d');
$readTime = $post['read_time'] ?? '3 min';

function renderMarkdownPhp($txt) {
    $inline = function($s) {
        $s = htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
        $s = preg_replace('/\*\*(.+?)\*\*/', '<strong>$1</strong>', $s);
        $s = preg_replace('/\*(.+?)\*/', '<em>$1</em>', $s);
        $s = preg_replace('/`([^`]+)`/', '<code>$1</code>', $s);
        $s = preg_replace('/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/', '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>', $s);
        return $s;
    };
    $lines = preg_split('/\r\n|\r|\n/', $txt);
    $html = ''; $inUl = false; $inOl = false;
    $close = function() use (&$html, &$inUl, &$inOl) {
        if ($inUl) { $html .= '</ul>'; $inUl = false; }
        if ($inOl) { $html .= '</ol>'; $inOl = false; }
    };
    foreach ($lines as $l) {
        $t = trim($l);
        if ($t === '') { $close(); continue; }
        if (preg_match('/^###\s+(.*)$/', $t, $m)) { $close(); $html .= '<h3>' . $inline($m[1]) . '</h3>'; }
        elseif (preg_match('/^##\s+(.*)$/', $t, $m)) { $close(); $html .= '<h2>' . $inline($m[1]) . '</h2>'; }
        elseif (preg_match('/^>\s+(.*)$/', $t, $m)) { $close(); $html .= '<blockquote>' . $inline($m[1]) . '</blockquote>'; }
        elseif (preg_match('/^[-*]\s+(.*)$/', $t, $m)) {
            if ($inOl) { $html .= '</ol>'; $inOl = false; }
            if (!$inUl) { $html .= '<ul>'; $inUl = true; }
            $html .= '<li>' . $inline($m[1]) . '</li>';
        } elseif (preg_match('/^\d+\.\s+(.*)$/', $t, $m)) {
            if ($inUl) { $html .= '</ul>'; $inUl = false; }
            if (!$inOl) { $html .= '<ol>'; $inOl = true; }
            $html .= '<li>' . $inline($m[1]) . '</li>';
        } else {
            $close();
            $html .= '<p>' . $inline($t) . '</p>';
        }
    }
    $close();
    return $html;
}

$ui = [
    'it' => ['back' => '← Torna al Blog', 'cta_title' => 'Prenota il tuo transfer privato a Torino', 'cta_btn' => 'SCRIVICI SU WHATSAPP', 'quote' => 'RICHIEDI PREVENTIVO', 'quoteUrl' => '/it/preventivo', 'home' => '/it'],
    'en' => ['back' => '← Back to Blog', 'cta_title' => 'Book your private chauffeur in Turin', 'cta_btn' => 'MESSAGE ON WHATSAPP', 'quote' => 'REQUEST A QUOTE', 'quoteUrl' => '/en/quote', 'home' => '/en'],
    'fr' => ['back' => '← Retour au Blog', 'cta_title' => 'Réservez votre chauffeur privé à Turin', 'cta_btn' => 'ÉCRIRE SUR WHATSAPP', 'quote' => 'DEMANDER UN DEVIS', 'quoteUrl' => '/fr/devis', 'home' => '/fr'],
    'de' => ['back' => '← Zurück zum Blog', 'cta_title' => 'Buchen Sie Ihren privaten Chauffeur in Turin', 'cta_btn' => 'AUF WHATSAPP SCHREIBEN', 'quote' => 'ANGEBOT ANFORDERN', 'quoteUrl' => '/de/angebot', 'home' => '/de'],
    'es' => ['back' => '← Volver al Blog', 'cta_title' => 'Reserve su chófer privado en Turín', 'cta_btn' => 'ESCRIBIR POR WHATSAPP', 'quote' => 'PEDIR PRESUPUESTO', 'quoteUrl' => '/es/presupuesto', 'home' => '/es']
][$lang];
?>
<!DOCTYPE html>
<html lang="<?= htmlspecialchars($lang) ?>">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= htmlspecialchars($title) ?></title>
  <meta name="description" content="<?= htmlspecialchars($excerpt) ?>">
  <link rel="canonical" href="<?= htmlspecialchars($urlArticolo($langTesto)) ?>">
<?php if (count($tradotte) > 1 && $langTesto === $lang): foreach ($tradotte as $l): ?>
  <link rel="alternate" hreflang="<?= $l ?>" href="<?= htmlspecialchars($urlArticolo($l)) ?>">
<?php endforeach; ?>
  <link rel="alternate" hreflang="x-default" href="<?= htmlspecialchars($urlArticolo('it')) ?>">
<?php endif; ?>
  <meta property="og:title" content="<?= htmlspecialchars($title) ?>">
  <meta property="og:description" content="<?= htmlspecialchars($excerpt) ?>">
  <meta property="og:image" content="https://ncctransferturin.com<?= htmlspecialchars($image) ?>">
  <link rel="icon" href="/favicon.ico">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Playfair+Display:wght@400;500&display=swap" rel="stylesheet">
  <script type="application/ld+json">
  <?= json_encode([
      '@context' => 'https://schema.org',
      '@type' => 'BlogPosting',
      'headline' => $title,
      'description' => $excerpt,
      'image' => 'https://ncctransferturin.com' . $image,
      'datePublished' => $date,
      'author' => ['@type' => 'Organization', 'name' => 'NCC Transfer Turin']
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?>
  </script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; background: #090909; color: #f3f3f3; }
    header { background: rgba(9,9,9,0.95); backdrop-filter: blur(10px); border-bottom: 1px solid rgba(255,255,255,0.08); padding: 14px 24px; position: sticky; top: 0; z-index: 50; }
    .hdr-in { max-width: 1120px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .logo { display: flex; align-items: center; gap: 10px; color: #fff; text-decoration: none; font-family: 'Playfair Display', Georgia, serif; font-size: 18px; }
    .logo img { height: 36px; border-radius: 50%; }
    .logo span { color: #c8a45d; display: block; font-size: 9px; letter-spacing: 0.22em; font-family: 'Inter', sans-serif; }
    .back-link { color: #c8a45d; text-decoration: none; font-size: 13.5px; font-weight: 500; }
    article { max-width: 800px; margin: 48px auto 80px; padding: 0 22px; }
    .meta { font-size: 12px; color: #c8a45d; letter-spacing: 0.16em; text-transform: uppercase; margin-bottom: 14px; }
    h1 { font-family: 'Playfair Display', Georgia, serif; font-weight: 400; font-size: clamp(28px, 4.2vw, 44px); line-height: 1.18; margin: 0 0 18px; color: #fff; }
    .lead { font-size: 17px; line-height: 1.65; color: rgba(255,255,255,0.68); margin: 0 0 24px; }
    .tags { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 26px; }
    .tag { font-size: 11.5px; color: rgba(255,255,255,0.65); background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 999px; padding: 4px 12px; }
    .cover { width: 100%; max-height: 450px; object-fit: cover; border-radius: 16px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 34px; }
    .body-text h2 { font-family: 'Playfair Display', Georgia, serif; font-weight: 400; font-size: 27px; color: #fff; margin: 34px 0 14px; }
    .body-text h3 { font-family: 'Playfair Display', Georgia, serif; font-weight: 400; font-size: 21px; color: #f5f5f5; margin: 26px 0 10px; }
    .body-text p { font-size: 17px; line-height: 1.82; color: rgba(255,255,255,0.84); margin: 0 0 20px; }
    .body-text ul, .body-text ol { margin: 0 0 22px; padding-left: 22px; color: rgba(255,255,255,0.82); font-size: 16.5px; line-height: 1.8; }
    .body-text blockquote { margin: 24px 0; padding: 14px 20px; border-left: 2px solid #c8a45d; background: rgba(200,164,93,0.06); color: rgba(255,255,255,0.8); font-size: 16.5px; line-height: 1.7; }
    .body-text a { color: #c8a45d; }
    .cta-box { margin-top: 54px; padding: 34px 24px; border-radius: 16px; background: rgba(255,255,255,0.025); border: 1px solid rgba(255,255,255,0.1); text-align: center; }
    .cta-box h3 { font-family: 'Playfair Display', Georgia, serif; font-weight: 400; font-size: 26px; margin: 0 0 20px; color: #fff; }
    .cta-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
    .btn-w { background: #f3f3f3; color: #0a0a0a; padding: 13px 26px; border-radius: 999px; font-weight: 600; text-decoration: none; font-size: 12px; letter-spacing: 0.12em; }
    .btn-o { border: 1px solid rgba(255,255,255,0.2); color: #fff; padding: 13px 26px; border-radius: 999px; font-weight: 600; text-decoration: none; font-size: 12px; letter-spacing: 0.12em; }
  </style>
</head>
<body>
  <header>
    <div class="hdr-in">
      <a href="<?= $ui['home'] ?>" class="logo"><img src="/logo.png" alt="NCC Transfer Turin"><div>NCC Transfer<span>TURIN PREMIUM</span></div></a>
      <a href="/<?= $lang ?>/blog" class="back-link"><?= $ui['back'] ?></a>
    </div>
  </header>
  <article lang="<?= $langTesto ?>">
    <div class="meta"><?= htmlspecialchars($date) ?> · <?= htmlspecialchars($readTime) ?></div>
    <h1><?= htmlspecialchars($title) ?></h1>
    <?php if ($excerpt): ?><p class="lead"><?= htmlspecialchars($excerpt) ?></p><?php endif; ?>
    <?php if (!empty($tags)): ?>
      <div class="tags">
        <?php foreach ($tags as $tg): ?><span class="tag"><?= htmlspecialchars($tg) ?></span><?php endforeach; ?>
      </div>
    <?php endif; ?>
    <img src="<?= htmlspecialchars($image) ?>" alt="<?= htmlspecialchars($title) ?>" class="cover">
    <div class="body-text"><?= renderMarkdownPhp($content) ?></div>
    <div class="cta-box">
      <h3><?= $ui['cta_title'] ?></h3>
      <div class="cta-row">
        <a href="<?= $ui['quoteUrl'] ?>" class="btn-w"><?= $ui['quote'] ?> →</a>
        <a href="https://wa.me/393793433033" target="_blank" class="btn-o"><?= $ui['cta_btn'] ?></a>
      </div>
    </div>
  </article>
  <script src="/menu-fix.js?v=31"></script>
</body>
</html>