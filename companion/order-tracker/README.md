# Order Tracker for AliExpress (Cart Deal Finder add-on)

*[Version française plus bas](#en-français)*

This optional add-on keeps an eye on your AliExpress orders that are on their way. It shows the parcel tracking and the deadlines AliExpress gives for each order, and reminds you before they pass.

It's a separate, optional extension. It works with or without Cart Deal Finder.

## What it shows

For each order being processed or shipped:

- **Status, delivery estimate and tracking number**, plus the latest tracking event.
- **Deadlines**, as AliExpress states them for the order:
  - refund if not delivered by a date;
  - late-delivery coupon if not delivered by a date;
  - the date your receipt is confirmed automatically (open a dispute before then if something is wrong);
  - free returns until a date.
- **Warnings**: a parcel past its delivery estimate, or tracking that hasn't moved for 10 days.

You get a **desktop notification** and a number on the toolbar icon when something needs attention. Reminders come 7 days before a deadline by default; you can change that.

## Install

The steps are the same as for Cart Deal Finder (section 1 of its guide):

1. Unzip the file and put the `Order-Tracker-for-AliExpress` folder somewhere **permanent**.
2. Go to `chrome://extensions` and turn on **Developer mode**. Keep it on.
3. Click **Load unpacked** and select the folder (the one containing `manifest.json`).
4. Sign in to AliExpress. The Order Tracker page opens; click the add-on's toolbar icon to open it any time.

## How it works

- Your orders are read **inside an open AliExpress tab**, with your own signed-in session, about every 12 hours.
- If no AliExpress tab is open, the check runs the next time you visit AliExpress.
- **Refresh now** on the Orders page checks right away. It needs an AliExpress tab open.
- To confirm receipt, open a dispute or request a return, use **Order details**. The add-on never changes anything on AliExpress.

## Privacy

- Orders are read from AliExpress in your own tab and stored **only on this computer**. They include product titles, prices, dates, tracking numbers and events.
- Delivery addresses, names and phone numbers are **never stored**.
- No servers, no analytics. Nothing is sent anywhere else.

Full details: [PRIVACY.md](PRIVACY.md).

## Updating and removing

These work the same way as for Cart Deal Finder: replace the files in the same folder and click the reload button in `chrome://extensions`, or click **Remove** there.

Not affiliated with or endorsed by AliExpress or Alibaba Group. MIT license.

---

## En français

**Suivi des commandes AliExpress** est un module complémentaire facultatif de Cart Deal Finder. Il fonctionne aussi sans lui.

**Ce qu'il affiche.** Pour chaque commande en traitement ou expédiée :

- l'état, la date de livraison prévue, le numéro de suivi et le dernier événement de suivi ;
- les échéances qu'AliExpress donne pour la commande : remboursement si non livrée, coupon de retard, confirmation automatique de réception (ouvrez un litige avant cette date en cas de problème) et retour gratuit ;
- des alertes : colis en retard sur la date prévue, ou suivi immobile depuis 10 jours.

Vous recevez une notification et un chiffre sur l'icône quand une commande demande votre attention. Par défaut, les rappels arrivent 7 jours avant une échéance.

**Installation.** Les étapes sont les mêmes que pour Cart Deal Finder :

1. Décompressez le fichier et placez le dossier à un endroit permanent.
2. Ouvrez `chrome://extensions` et activez le **Mode développeur** (laissez-le activé).
3. Cliquez sur **Charger l'extension non empaquetée** et choisissez le dossier.
4. Connectez-vous à AliExpress.

**Fonctionnement.** Les vérifications se font dans un onglet AliExpress ouvert, avec votre session, environ toutes les 12 heures. **Actualiser** vérifie tout de suite. Pour agir sur une commande, utilisez **Détails de la commande** : le module ne modifie jamais rien sur AliExpress.

**Confidentialité.** Vos commandes sont conservées seulement sur cet ordinateur. Les adresses, noms et numéros de téléphone ne sont jamais conservés. Aucun serveur, aucune statistique.

Non affilié à AliExpress ni à Alibaba Group.
