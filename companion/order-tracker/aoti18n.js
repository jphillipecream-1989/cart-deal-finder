// aoti18n.js — English / French text for the Order Tracker add-on.
(function (root) {
  'use strict';
  const STR = {
    en: {
      'app': 'Order Tracker',
      'tab.orders': 'Orders', 'tab.settings': 'Settings', 'tab.help': 'Help',
      'openOrders': 'Open my AliExpress orders',
      'refresh': 'Refresh now', 'refreshing': 'Refreshing…',
      'lastRun': 'Last update: {d}', 'never': 'Not updated yet',
      'needTab': 'Open any AliExpress page in a tab (signed in), then press Refresh now.',
      'verification': 'AliExpress asked for a quick human check. Open AliExpress, complete it, then refresh.',
      'error': 'The last update failed: {msg}',
      'howItWorks': 'Orders being processed or shipped are checked about every {h} h while an AliExpress tab is open. Reminders come {n} day(s) before a deadline.',
      'empty': 'No orders on their way. Orders being processed or shipped appear here.',
      'attention': 'Needs attention ({n})',
      'others': 'On their way ({n})',
      'ordered': 'Ordered {d} · {n} day(s) ago',
      'moreItems': '+{n} more item(s)',
      'eta': 'Delivery estimate: {range}',
      'late': '{n} day(s) past the estimate',
      'stale': 'No tracking update for {n} days',
      'delivered': 'Delivered',
      'trackingNo': 'Tracking number',
      'copy': 'Copy', 'copied': 'Copied',
      'latest': 'Latest: {text}',
      'noEvents': 'No tracking updates yet.',
      'packages': '{n} packages; showing the first',
      'dl.noDelivery': 'Refund if not delivered by {d}',
      'dl.lateCoupon': '{amount} coupon if not delivered by {d}',
      'dl.lateCouponPlain': 'Late-delivery coupon if not delivered by {d}',
      'dl.autoConfirm': 'Receipt is confirmed automatically on {d}. Open a dispute before then if something is wrong.',
      'dl.returnBy': 'Free return until {d}',
      'inDays': 'in {n} day(s)', 'today': 'today', 'passed': 'passed',
      'orderDetails': 'Order details ↗', 'track': 'Tracking page ↗',
      'n.noDelivery': 'Refund guarantee ends {d} ({w})',
      'n.lateCoupon': 'Late-delivery coupon: claim if not delivered by {d} ({w})',
      'n.autoConfirm': 'Buyer protection: receipt auto-confirms {d} ({w})',
      'n.returnBy': 'Free return window ends {d} ({w})',
      'n.late': 'Parcel {n} day(s) past its delivery estimate',
      'n.stale': 'No tracking update for {n} days',
      'set.reminderDays': 'Remind me this many days before a deadline',
      'set.interval': 'Check orders every (hours)',
      'set.interval.hint': 'Runs while an AliExpress tab is open.',
      'set.notifications': 'Desktop notifications',
      'set.language': 'Language', 'set.theme': 'Theme',
      'opt.auto': 'Auto', 'opt.light': 'Light', 'opt.dark': 'Dark',
      'saved': 'Saved',
      'help.title': 'How Order Tracker works',
      'help.1': 'It reads your orders that are being processed or shipped, their parcel tracking and the deadlines AliExpress gives for each order: refund if not delivered, late-delivery coupon, automatic receipt confirmation and free returns.',
      'help.2': 'Checks run inside an open AliExpress tab, with your own signed-in session, about every few hours. If no AliExpress tab is open, the check runs the next time you visit AliExpress. "Refresh now" checks right away.',
      'help.3': 'You get a desktop notification, and a number on the toolbar icon, when a deadline is close, when a parcel is past its delivery estimate, or when tracking has not moved for 10 days.',
      'help.4': 'To act on an order (confirm receipt, open a dispute, request a return), use "Order details" — this add-on never changes anything on AliExpress.',
      'help.privacy': 'Privacy: your orders are read from AliExpress in your own tab and stored only on this computer. Delivery addresses, names and phone numbers are never stored. Nothing is sent anywhere else.',
      'help.companion': 'This is a companion to Cart Deal Finder for AliExpress, and works with or without it.',
      'disclaimer': 'Not affiliated with or endorsed by AliExpress or Alibaba Group.'
    },
    fr: {
      'app': 'Suivi des commandes',
      'tab.orders': 'Commandes', 'tab.settings': 'Réglages', 'tab.help': 'Aide',
      'openOrders': 'Ouvrir mes commandes AliExpress',
      'refresh': 'Actualiser', 'refreshing': 'Actualisation…',
      'lastRun': 'Dernière mise à jour : {d}', 'never': 'Pas encore mis à jour',
      'needTab': 'Ouvrez une page AliExpress dans un onglet (en étant connecté), puis cliquez sur Actualiser.',
      'verification': 'AliExpress demande une vérification « êtes-vous humain ». Ouvrez AliExpress, faites-la, puis actualisez.',
      'error': 'La dernière mise à jour a échoué : {msg}',
      'howItWorks': 'Les commandes en traitement ou expédiées sont vérifiées environ toutes les {h} h quand un onglet AliExpress est ouvert. Les rappels arrivent {n} jour(s) avant une échéance.',
      'empty': 'Aucune commande en route. Les commandes en traitement ou expédiées apparaissent ici.',
      'attention': 'À surveiller ({n})',
      'others': 'En route ({n})',
      'ordered': 'Commandée le {d} · il y a {n} jour(s)',
      'moreItems': '+{n} autre(s) article(s)',
      'eta': 'Livraison prévue : {range}',
      'late': '{n} jour(s) après la date prévue',
      'stale': 'Aucune mise à jour du suivi depuis {n} jours',
      'delivered': 'Livrée',
      'trackingNo': 'Numéro de suivi',
      'copy': 'Copier', 'copied': 'Copié',
      'latest': 'Dernier événement : {text}',
      'noEvents': 'Aucune mise à jour du suivi pour l\'instant.',
      'packages': '{n} colis; le premier est affiché',
      'dl.noDelivery': 'Remboursement si non livrée d\'ici le {d}',
      'dl.lateCoupon': 'Coupon de {amount} si non livrée d\'ici le {d}',
      'dl.lateCouponPlain': 'Coupon de retard si non livrée d\'ici le {d}',
      'dl.autoConfirm': 'La réception est confirmée automatiquement le {d}. Ouvrez un litige avant cette date en cas de problème.',
      'dl.returnBy': 'Retour gratuit jusqu\'au {d}',
      'inDays': 'dans {n} jour(s)', 'today': 'aujourd\'hui', 'passed': 'passée',
      'orderDetails': 'Détails de la commande ↗', 'track': 'Page de suivi ↗',
      'n.noDelivery': 'La garantie de remboursement se termine le {d} ({w})',
      'n.lateCoupon': 'Coupon de retard : à réclamer si non livrée d\'ici le {d} ({w})',
      'n.autoConfirm': 'Protection acheteur : réception confirmée automatiquement le {d} ({w})',
      'n.returnBy': 'La période de retour gratuit se termine le {d} ({w})',
      'n.late': 'Colis en retard de {n} jour(s) sur la date prévue',
      'n.stale': 'Aucune mise à jour du suivi depuis {n} jours',
      'set.reminderDays': 'Me rappeler ce nombre de jours avant une échéance',
      'set.interval': 'Vérifier les commandes toutes les (heures)',
      'set.interval.hint': 'Fonctionne quand un onglet AliExpress est ouvert.',
      'set.notifications': 'Notifications de bureau',
      'set.language': 'Langue', 'set.theme': 'Thème',
      'opt.auto': 'Auto', 'opt.light': 'Clair', 'opt.dark': 'Sombre',
      'saved': 'Enregistré',
      'help.title': 'Fonctionnement du suivi des commandes',
      'help.1': 'Il lit vos commandes en traitement ou expédiées, le suivi de leurs colis et les échéances qu\'AliExpress donne pour chaque commande : remboursement si non livrée, coupon de retard, confirmation automatique de réception et retours gratuits.',
      'help.2': 'Les vérifications se font dans un onglet AliExpress ouvert, avec votre propre session, environ toutes les quelques heures. Si aucun onglet AliExpress n\'est ouvert, la vérification se fait à votre prochaine visite. « Actualiser » vérifie tout de suite.',
      'help.3': 'Vous recevez une notification de bureau, et un chiffre sur l\'icône de la barre d\'outils, quand une échéance approche, quand un colis dépasse la date prévue ou quand le suivi n\'a pas bougé depuis 10 jours.',
      'help.4': 'Pour agir sur une commande (confirmer la réception, ouvrir un litige, demander un retour), utilisez « Détails de la commande » : ce module ne modifie jamais rien sur AliExpress.',
      'help.privacy': 'Confidentialité : vos commandes sont lues sur AliExpress dans votre propre onglet et conservées seulement sur cet ordinateur. Les adresses de livraison, noms et numéros de téléphone ne sont jamais conservés. Rien n\'est envoyé ailleurs.',
      'help.companion': 'C\'est un complément à Cart Deal Finder pour AliExpress; il fonctionne avec ou sans lui.',
      'disclaimer': 'Non affilié à AliExpress ni à Alibaba Group, et non approuvé par eux.'
    }
  };
  let lang = 'en';
  function setLang(pref) {
    const nav = (root.navigator && root.navigator.language) || 'en';
    lang = pref === 'en' || pref === 'fr' ? pref : (/^fr/i.test(nav) ? 'fr' : 'en');
  }
  function t(key, vars) {
    let s = (STR[lang] && STR[lang][key]) || STR.en[key] || key;
    for (const [k, v] of Object.entries(vars || {})) s = s.split('{' + k + '}').join(v == null ? '' : String(v));
    return s;
  }
  const fmtDate = ms => (ms ? new Date(ms).toLocaleDateString(lang === 'fr' ? 'fr-CA' : 'en-CA', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
  const when = days => (days <= 0 ? t('today') : t('inDays', { n: days }));
  root.AOT_I18N = { STR, setLang, t, fmtDate, when, get lang() { return lang; } };
  setLang('auto');
})(typeof globalThis !== 'undefined' ? globalThis : this);
