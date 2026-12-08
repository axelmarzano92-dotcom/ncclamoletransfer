/* Invio dei moduli (preventivo e contatti) per email, con EmailJS.
   L'email viene composta qui, con la grafica di La Mole Transfer, e passata al modello EmailJS
   come {{{html}}}. Tutti i dati scritti dal visitatore vengono "ripuliti" prima di entrare nell'HTML. */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c];
    });
  }

  function dataOra(d, t) {
    if (!d) return '';
    var p = d.split('-'), txt = d;
    if (p.length === 3) {
      var dt = new Date(+p[0], +p[1] - 1, +p[2]);
      txt = dt.toLocaleDateString('it-IT', {weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'});
    }
    return t ? txt + ' · ' + t : txt;
  }

  function waNumero(tel) {
    var s = String(tel || '').trim(), n = s.replace(/\D/g, '');
    if (!n) return '';
    if (s.charAt(0) === '+') return n;
    if (n.indexOf('00') === 0) return n.slice(2);
    if (n.charAt(0) === '3' && n.length >= 9 && n.length <= 10) return '39' + n;
    return '';
  }

  var C = {
    font: "font-family:Helvetica,Arial,sans-serif;",
    k: 'padding:14px 14px 14px 0;border-bottom:1px solid #ececec;color:#7a7a7a;font-size:15px;width:38%;vertical-align:top;',
    v: 'padding:14px 0;border-bottom:1px solid #ececec;color:#111111;font-size:16px;vertical-align:top;',
    h: 'padding:30px 0 6px;color:#8a8a8a;font-size:12px;font-weight:bold;letter-spacing:4px;text-transform:uppercase;'
  };

  function sezione(titolo, righe) {
    var r = righe.filter(function (x) { return x; });
    if (!r.length) return '';
    return '<tr><td colspan="2" style="' + C.h + '">' + esc(titolo) + '</td></tr>' + r.join('');
  }

  function riga(k, v, html) {
    var val = html ? v : esc(v || '—');
    return '<tr><td style="' + C.k + '">' + esc(k) + '</td><td style="' + C.v + '">' + val + '</td></tr>';
  }

  function siNo(v) { return v ? 'Sì' : 'No'; }

  function pulsante(href, testo, pieno) {
    return '<a href="' + esc(href) + '" style="display:inline-block;margin:0 8px 10px 0;padding:13px 22px;border-radius:30px;' +
      'text-decoration:none;font-size:14px;font-weight:bold;' +
      (pieno ? 'background:#111111;color:#ffffff;border:1px solid #111111;' : 'background:#ffffff;color:#111111;border:1px solid #111111;') +
      '">' + esc(testo) + '</a>';
  }

  function componi(tipo, d, lingua) {
    var mail = d['Email'] || '', tel = d['Telefono'] || '', wa = waNumero(tel);
    var titolo = tipo === 'preventivo' ? 'Nuova richiesta di preventivo' : 'Nuovo messaggio dal sito';
    var ricevuta = new Date().toLocaleString('it-IT', {weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'});
    var corpo;
    if (tipo === 'preventivo') {
      var ar = d['Tipo di viaggio'] === 'Andata e ritorno';
      corpo =
        sezione('Itinerario', [
          riga('Tipo viaggio', d['Tipo di viaggio']),
          riga('Partenza', d['Partenza']),
          riga('Destinazione', d['Destinazione']),
          riga('Data e ora andata', dataOra(d['Data andata'], d['Ora partenza'])),
          ar ? riga('Data e ora ritorno', dataOra(d['Data ritorno'], d['Ora ritorno'])) : '',
          d['Volo o treno'] ? riga('Volo o treno', d['Volo o treno']) : ''
        ]) +
        sezione('Passeggeri e configurazione', [
          riga('Passeggeri', d['Passeggeri']),
          riga('Bagagli', d['Bagagli']),
          riga('Seggiolini bambini', +d['Seggiolini bambini'] > 0 ? d['Seggiolini bambini'] : '—'),
          riga('Animali al seguito', siNo(d['Animali al seguito'])),
          riga('Sedia a rotelle', siNo(d['Sedia a rotelle']))
        ]);
    } else {
      corpo = sezione('Richiesta', [riga('Servizio', d['Servizio'])]);
    }
    corpo += sezione('Contatti cliente', [
      riga('Nome', d['Nome e cognome'] || d['Nome']),
      mail ? riga('Email', '<a href="mailto:' + esc(mail) + '" style="color:#111111;">' + esc(mail) + '</a>', true) : riga('Email', ''),
      riga('Telefono', tel ? '<a href="tel:' + esc(tel.replace(/[^\d+]/g, '')) + '" style="color:#111111;">' + esc(tel) + '</a>' : '—', true),
      riga('Lingua del sito', lingua)
    ]);
    var testo = d['Note'] || d['Messaggio'];
    if (testo) {
      corpo += '<tr><td colspan="2" style="' + C.h + '">' + (tipo === 'preventivo' ? 'Note' : 'Messaggio') + '</td></tr>' +
        '<tr><td colspan="2" style="padding:14px 16px;background:#f6f6f6;border-radius:10px;color:#111111;font-size:16px;line-height:1.55;white-space:pre-wrap;">' + esc(testo) + '</td></tr>';
    }
    var azioni = (mail ? pulsante('mailto:' + mail, 'Rispondi via email', true) : '') +
      (wa ? pulsante('https://wa.me/' + wa, 'Scrivi su WhatsApp', !mail) : '') +
      (tel ? pulsante('tel:' + tel.replace(/[^\d+]/g, ''), 'Chiama il cliente', false) : '');
    return '<div style="margin:0;padding:24px 12px;background:#f2f2f2;' + C.font + '">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:620px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;">' +
      '<tr><td style="background:#0b0b0b;padding:30px 34px;">' +
      '<div style="color:#bdbdbd;font-size:12px;letter-spacing:5px;font-weight:bold;">LA MOLE TRANSFER · NCC TORINO</div>' +
      '<div style="color:#ffffff;font-size:26px;font-family:Georgia,serif;margin-top:10px;">' + esc(titolo) + '</div>' +
      '<div style="color:#9a9a9a;font-size:13px;margin-top:8px;">Ricevuta ' + esc(ricevuta) + '</div></td></tr>' +
      '<tr><td style="padding:6px 34px 10px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + corpo + '</table></td></tr>' +
      (azioni ? '<tr><td style="padding:18px 34px 26px;">' + azioni + '</td></tr>' : '') +
      '<tr><td style="padding:18px 34px;background:#fafafa;color:#9a9a9a;font-size:12px;line-height:1.5;">Messaggio inviato dal modulo del sito www.ncclamoletransfer.com</td></tr>' +
      '</table></div>';
  }

  window.inviaModulo = function (f, tipo, C2) {
    var box = document.createElement('p');
    box.className = 'form-msg'; box.setAttribute('role', 'status'); box.hidden = true;
    f.appendChild(box);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = f.querySelector('button[type=submit]'), label = btn.textContent, d = {};
      new FormData(f).forEach(function (v, k) { v = typeof v === 'string' ? v.trim() : v; if (k !== 'Consenso' && v !== '') d[k] = v; });
      var nome = d['Nome e cognome'] || d['Nome'] || '';
      var oggetto = (tipo === 'preventivo' ? 'Richiesta preventivo' : 'Messaggio dal sito') + ' – ' + nome +
        (d['Partenza'] ? ' (' + d['Partenza'] + ' → ' + d['Destinazione'] + ')' : '');
      var corpo = {
        service_id: C2.service, template_id: C2.template, user_id: C2.key,
        template_params: {subject: oggetto, html: componi(tipo, d, C2.lang), reply_to: d['Email'] || '', from_name: nome}
      };
      btn.disabled = true; btn.textContent = C2.sending; box.hidden = true;
      var invio = C2.service ? fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(corpo)
      }).then(function (r) { if (!r.ok) throw new Error('invio'); }) : Promise.reject(new Error('non configurato'));
      invio.then(function () {
        f.reset();
        f.querySelectorAll('input[type=radio]:checked').forEach(function (r) { r.dispatchEvent(new Event('change')); });
        box.className = 'form-msg ok'; box.textContent = C2.ok;
      }).catch(function () {
        box.className = 'form-msg err'; box.textContent = C2.err + ' ';
        var a = document.createElement('a'); a.href = C2.wa; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'WhatsApp';
        box.appendChild(a);
      }).then(function () {
        btn.disabled = false; btn.textContent = label; box.hidden = false;
        box.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      });
    });
  };

  window.componiEmailAnteprima = componi;
})();
