# Cart Deal Finder pour AliExpress : guide d'utilisation

*Version 1.2 · [English version](USER_GUIDE.md)*

Cart Deal Finder vous aide à payer moins cher sur AliExpress. Il compare toujours ce que vous **payez vraiment** : le prix de l'article × la quantité, **plus la livraison jusqu'à chez vous**. Une annonce au prix plus bas mais à la livraison plus chère n'est jamais présentée comme une aubaine.

**Ce que fait l'extension**

- **Dans votre panier :** elle trouve les mêmes articles vendus moins cher, livraison comprise.
- **Sur les pages d'articles :** elle affiche votre coût livré, les coupons et prix de gros offerts par AliExpress, l'historique des prix, l'analyse des avis et une vérification de la boutique, et vous permet de suivre un article pour être averti des baisses de prix.
- **Dans les résultats de recherche :** elle affiche le vrai prix de chaque annonce (beaucoup d'annonces affichent le prix d'un accessoire bon marché).
- **Sur tous vos ordinateurs :** votre liste de suivi suit votre profil Chrome.

Un module facultatif, **Suivi des commandes**, suit vos commandes et vous rappelle les échéances de remboursement et de protection acheteur. Voir la [section 13](#13-module-facultatif--suivi-des-commandes).

**Ce qu'il vous faut**

- Un ordinateur avec **Google Chrome**, **Microsoft Edge**, **Brave** ou un autre navigateur basé sur Chromium. Les téléphones, Firefox et Safari ne sont pas pris en charge.
- Un **compte AliExpress**, connecté. L'extension fonctionne sur `aliexpress.com` et ses versions régionales (par exemple `fr.aliexpress.com`). Elle ne fonctionne pas sur `aliexpress.us` ni `aliexpress.ru`.

> **Non affilié à AliExpress.** L'extension n'achète rien, ne modifie jamais votre panier et n'applique pas de coupons. Elle ne fait que lire les prix et la livraison, depuis votre propre navigateur.

*Les captures d'écran sont en anglais. L'extension s'affiche en français si votre navigateur est en français, ou si vous choisissez Français dans les réglages.*

---

## Sommaire

1. [Installer l'extension](#1-installer-lextension)
2. [Première configuration](#2-première-configuration)
3. [Votre panier : Trouver de meilleurs prix](#3-votre-panier--trouver-de-meilleurs-prix)
4. [Pages d'articles : Vérif. prix](#4-pages-darticles--vérif-prix)
5. [Résultats de recherche : Vrais prix](#5-résultats-de-recherche--vrais-prix)
6. [Liste de suivi et alertes de baisse de prix](#6-liste-de-suivi-et-alertes-de-baisse-de-prix)
7. [Le tableau de bord](#7-le-tableau-de-bord)
8. [Réglages](#8-réglages)
9. [Mettre à jour vers une nouvelle version](#9-mettre-à-jour-vers-une-nouvelle-version)
10. [Désinstaller](#10-désinstaller)
11. [Dépannage et FAQ](#11-dépannage-et-faq)
12. [Confidentialité](#12-confidentialité)
13. [Module facultatif : suivi des commandes](#13-module-facultatif--suivi-des-commandes)

---

## 1. Installer l'extension

L'installation prend environ 5 minutes.

1. **Décompressez** le fichier reçu. Vous obtenez un dossier nommé `Cart-Deal-Finder-for-AliExpress`.
2. **Placez ce dossier à un endroit permanent**, par exemple `Documents\Cart Deal Finder`. Chrome exécute l'extension depuis ce dossier : ne le laissez pas dans Téléchargements ni dans un dossier temporaire, et ne le supprimez pas par la suite.
3. Dans Chrome, tapez **`chrome://extensions`** dans la barre d'adresse et appuyez sur Entrée. (Edge : `edge://extensions`. Brave : `brave://extensions`.)
4. Activez le **Mode développeur** ①. Il se trouve en haut à droite dans Chrome et Brave, et dans le menu de gauche dans Edge.
5. Cliquez sur **Charger l'extension non empaquetée** ② et sélectionnez le dossier `Cart-Deal-Finder-for-AliExpress`. Choisissez celui qui contient directement `manifest.json`, pas un dossier au-dessus.
6. **Cart Deal Finder pour AliExpress** apparaît dans la liste ③. Vérifiez que son interrupteur est activé. Une page **Aide** s'ouvre avec une courte liste de vérification.
7. **Épinglez-la** pour l'avoir sous la main : cliquez sur l'icône en forme de pièce de casse-tête dans la barre d'outils de Chrome, puis sur l'épingle à côté de *Cart Deal Finder*.

![Page des extensions de Chrome : ① Mode développeur, ② Charger l'extension non empaquetée, ③ l'extension, ④ bouton d'actualisation](images/install-extensions-page.png)

> **Pourquoi le « Mode développeur »?** C'est ainsi qu'on installe les extensions qui ne viennent pas d'une boutique en ligne. **Laissez le mode développeur activé** : les versions récentes de Chrome désactivent ces extensions quand on le désactive. Il est aussi normal que Chrome vous rappelle de temps en temps que des extensions en mode développeur sont activées.

Le bouton d'actualisation ④ sert lors des [mises à jour](#9-mettre-à-jour-vers-une-nouvelle-version).

---

## 2. Première configuration

1. **Connectez-vous à AliExpress** dans le même navigateur.
2. **Vérifiez le pays de livraison et la devise** en haut de n'importe quelle page AliExpress. Tous les prix et frais de livraison sont calculés pour ce pays et cette devise. Pour en utiliser d'autres, réglez-les dans *Réglages → Lieu et devise*.
3. **Autorisez les notifications** si vous voulez les alertes de baisse de prix :
   - **Windows :** *Paramètres → Système → Notifications* → vérifiez que **Google Chrome** (ou votre navigateur) est activé.
   - **macOS :** *Réglages Système → Notifications → Google Chrome* → **Autoriser les notifications**.
4. **Facultatif :** choisissez la langue (English/Français) et le thème (clair/sombre) dans *Réglages → Général*.

---

## 3. Votre panier : Trouver de meilleurs prix

Ouvrez votre **panier AliExpress**. Un bouton **Trouver de meilleurs prix** apparaît en bas à droite de la page.

![Le bouton sur la page du panier](images/cart-button.png)

Cliquez dessus pour lancer l'analyse. Pour chaque article du panier (toutes les pages), l'extension :

1. lit ce que vous payez maintenant : prix × quantité + livraison, et le délai ;
2. cherche le même produit avec la recherche par photo d'AliExpress (« Articles similaires ») et une recherche par mots-clés ;
3. compare les photos des produits pour distinguer les articles **identiques** de ceux qui sont seulement **similaires** ;
4. calcule le prix de **votre variante exacte** (couleur, taille, modèle…) sur les meilleures correspondances, avec la livraison chez vous, pour chaque entrepôt d'où l'annonce est expédiée ;
5. n'affiche que les annonces **livrables chez vous** et **moins chères au total**.

Comptez environ **10 à 20 secondes par article**. Vous pouvez continuer à naviguer dans d'autres onglets, cliquer sur **Arrêter**, puis plus tard sur **Continuer**.

![Résultats dans le panneau du panier (en français, thème sombre)](images/cart-fr-dark.png)

**Lire les résultats**

- L'encadré vert en haut indique les **économies possibles** sur l'ensemble du panier.
- Chaque article du panier affiche **ce que vous payez maintenant** (prix × quantité + livraison · lieu d'expédition · délai).
- Chaque aubaine affiche son **total**, l'**économie**, le détail prix + livraison, la **variante** trouvée, la note de la boutique, le nombre de commandes et des **étiquettes** :

| Étiquette | Signification |
|---|---|
| **Même photo** | L'annonce utilise les mêmes photos de produit : très probablement le même article d'usine. |
| **Très similaire** | Photos ou titre très proches. Vérifiez l'annonce. |
| **Produit similaire — à vérifier** | Un produit similaire, pas forcément le même. Affiché seulement s'il offre votre variante exacte (ou si vous avez choisi la correspondance *Souple*). |
| **Livrable : CA ✓** | Livraison confirmée vers votre pays, avec des frais connus. |
| **Entrepôt local** | Expédié depuis votre pays (habituellement plus rapide). |
| **Choice** | Un article AliExpress Choice. |
| **Variante proche — à vérifier** / **Variante incertaine — à vérifier** | Votre couleur, taille ou modèle exact n'a pas pu être confirmé avec certitude. Vérifiez avant d'acheter. |
| **Livraison estimée pour 1 unité** | Vous en avez commandé plus d'un. Les frais affichés sont ceux qu'AliExpress indique pour une unité. |
| **Prix nouveaux clients** | Un prix de bienvenue qui ne s'applique généralement qu'à une première commande. |

- **Ouvrir l'annonce ↗** ouvre l'annonce moins chère avec votre variante déjà sélectionnée. Si vous l'achetez, pensez à retirer l'article d'origine de votre panier.
- Sous chaque article, une ligne grise résume ce qui a été vérifié : annonces trouvées, correspondances, nombre d'annonces vérifiées en détail, et pourquoi certaines ont été écartées.

**Offres dans votre panier.** Le panneau affiche aussi ce qu'AliExpress offre sur vos articles :

- **Offres AliExpress dans votre panier** reprend les messages d'AliExpress pour des groupes d'articles, par exemple un rabais de lot ou le montant qui manque pour la livraison gratuite.
- Sur chaque article : **Coupon : 2,00 C$ de réduction dès 15,00 C$** (un coupon sur votre annonce) et **3 et plus : 6,10 C$ chacun** (un prix de gros au-delà de votre quantité).
- **Dans « nom du groupe » : le remplacer peut changer cette offre** apparaît sur un article qui a une copie moins chère mais fait partie d'un groupe avec un rabais ou un total pour la livraison gratuite. Passer à la copie moins chère peut changer cette offre : comparez au paiement.
- Une étiquette **Coupon** sur une copie moins chère signifie que cette annonce a aussi un coupon.

**Autres boutons :** **Copier le rapport** copie un résumé texte avec les liens. **Télécharger le CSV** produit un fichier tableur. **Réglages rapides** permet de modifier les options les plus utilisées sans quitter le panier.

---

## 4. Pages d'articles : Vérif. prix

Sur n'importe quelle page d'article AliExpress, cliquez sur **Vérif. prix** (en bas à droite).

![Vérif. prix : coût livré, coupons et prix de gros, historique](images/deal-check.png)

- **Votre coût, livré :** prix + livraison chez vous = total, avec le lieu d'expédition et le délai. Si l'annonce a des variantes, choisissez la vôtre dans la liste. Si l'article n'est pas livrable chez vous, le panneau l'indique.
- **Coupons et prix de gros :** les offres qu'AliExpress affiche pour cette annonce, calculées selon votre total :
  - chaque coupon, avec ce qui manque pour atteindre son minimum (*Ajoutez 5,51 C$ de plus à la même commande pour l'utiliser*) ou votre total approximatif après le coupon ;
  - les prix de gros (*≥ 2 pièces : 23,49 C$ chacun*) et l'économie par unité ;
  - la fin du prix soldé et la garantie de livraison (par exemple un coupon si le colis est en retard).

  AliExpress applique les coupons et prix de gros au paiement. L'extension ne saisit jamais de code et ne modifie jamais votre panier.
- **Historique des prix :** un graphique des prix que l'extension a vus pour cet article, avec le prix le plus bas et le plus haut et leurs dates. Il signale aussi :
  - **Moins cher le…** : l'article a déjà été moins cher à une date donnée ;
  - **« Solde » douteux** : le prix « d'origine » barré n'a jamais été le prix réel observé.

  L'historique commence vide et se remplit à mesure que vous visitez des articles, analysez votre panier et vérifiez des recherches. Voir la [liste de suivi](#6-liste-de-suivi-et-alertes-de-baisse-de-prix).
- **Suivre cet article** / **Alerte sous** : ajoutez l'article à votre liste de suivi, avec un prix d'alerte si vous voulez.
- **Avis :** un résumé de ce que disent les acheteurs, à partir des mêmes avis que la page de l'article :
  - note moyenne, nombre d'avis et répartition des étoiles ;
  - ce que les acheteurs mentionnent le plus ;
  - les avis d'acheteurs de **votre pays**, et les photos d'acheteurs (cliquez pour les agrandir) ;
  - les notes basses récentes, pour repérer les problèmes ;
  - des **signaux d'alerte** parmi les derniers avis : beaucoup de textes presque identiques, beaucoup d'avis publiés le même jour, avis surtout vides, ou trop peu d'avis pour juger. Ce sont de simples vérifications, pas une preuve de faux avis.

  AliExpress traduit les avis dans votre langue.

![Avis dans Vérif. prix](images/deal-check-reviews.png)

- **Vérification de la boutique :** une liste simple et transparente (vert = bon, ambre = correct, rouge = faible) :
  - années d'ouverture (3 ans et plus : bon ; 1 ou 2 ans : correct) ;
  - avis positifs (95 % et plus : bon ; 90 à 95 % : correct) ;
  - note de la boutique (4,7 et plus : bon ; 4,4 à 4,7 : correct) ;
  - note de l'article et nombre d'avis.

  Le résultat global est *Fiable*, *Mitigé* ou *Prudence*. Il repose seulement sur ce qu'affiche AliExpress et n'est pas une garantie.
- **Copies moins chères :** la même recherche que dans le panier, pour cet article.
- **Chercher cette photo ailleurs :** ouvre Google Lens, Bing, Yandex ou TinEye avec la photo du produit, pour comparer hors d'AliExpress.

![Copies moins chères et recherche par photo](images/deal-check-copies.png)

---

## 5. Résultats de recherche : Vrais prix

Les résultats de recherche affichent la **variante la moins chère** de chaque annonce, souvent une pièce de rechange ou un accessoire (le « prix d'appât »). Sur une page de recherche, cliquez sur **Vrais prix** (en bas à droite).

![Vrais prix sur une page de recherche](images/true-prices.png)

- L'extension vérifie les premiers résultats (20 par défaut) et ajoute un **badge** sur chaque carte. **Vrai ≈ …** indique le prix typique d'une variante plus la livraison. Un badge rouge **Prix d'appât** signifie que le prix annoncé ne vaut que pour une variante beaucoup moins chère.
- Le panneau **reclasse** les résultats selon le vrai total. Il affiche aussi la fourchette de prix des variantes, la livraison, et le nom de la variante la moins chère quand c'est un appât (par exemple *« Panne de rechange seulement »*).
- **Triez** par total typique ou par variante la moins chère + livraison, et cochez **Masquer les prix d'appât** pour les retirer de la liste.
- *« Typique »* utilise le prix médian des variantes. La livraison est celle de la variante par défaut. Ouvrez une annonce pour obtenir le prix exact de votre choix.

Chaque annonce vérifiée correspond à une requête à AliExpress. Pour en vérifier plus ou moins, modifiez *Réglages → Pages d'articles et de recherche → Résultats de recherche à vérifier*.

---

## 6. Liste de suivi et alertes de baisse de prix

1. Sur une page d'article, ouvrez **Vérif. prix** et cliquez sur **Suivre cet article**.
2. Si vous voulez, entrez un **prix d'alerte** (total, livraison comprise) et cliquez sur **Enregistrer**.

**Fonctionnement des vérifications :** les articles suivis sont revérifiés environ **toutes les 6 heures** quand un **onglet AliExpress est ouvert**. La vérification se fait dans cet onglet, pour utiliser *vos* prix de compte connecté. Si aucun onglet AliExpress n'est ouvert, elle a lieu à votre prochaine visite sur AliExpress.

Vous recevez une **notification sur le bureau** et un **chiffre vert sur l'icône** de l'extension quand :

- le total baisse d'**au moins 5 %** depuis la dernière vérification (réglable), ou
- le total passe **sous votre prix d'alerte**.

Cliquez sur la notification pour ouvrir l'article. Le délai et le seuil se règlent dans *Réglages → Historique et alertes*.

**Sur plusieurs ordinateurs.** Votre liste de suivi se synchronise avec votre profil Chrome : les articles suivis sur un ordinateur apparaissent sur vos autres ordinateurs connectés au même profil Chrome (synchronisation activée), avec les mêmes prix d'alerte. Chaque ordinateur vérifie les prix de son côté, et l'historique reste sur chaque ordinateur. Vous pouvez désactiver cette option dans *Réglages → Historique et alertes*.

![L'onglet Liste de suivi](images/dashboard-watchlist.png)

---

## 7. Le tableau de bord

Cliquez sur l'icône de l'extension dans la barre d'outils pour ouvrir le tableau de bord.

- **Liste de suivi :** pour chaque article suivi, le total actuel, la variation depuis l'ajout (▼ vert / ▲ rouge), le total le plus bas, la dernière vérification et votre prix d'alerte (modifiable). **Vérifier maintenant** lance une vérification immédiate, à condition qu'un onglet AliExpress soit ouvert. **Retirer** arrête le suivi.
- **Historique des prix :** tous les articles vus par l'extension, avec un mini graphique, le prix actuel et la fourchette. **Filtrer par titre** permet de chercher un article. **Supprimer** retire un article, **Effacer tout l'historique** retire tout.
- **Réglages :** toutes les options (voir ci-dessous).
- **Aide :** la liste de vérification et le dépannage.
- **À propos :** la confidentialité, et **Exporter les données / Importer des données** pour sauvegarder ou transférer votre liste de suivi et votre historique.

![L'onglet Historique des prix](images/dashboard-history.png)

---

## 8. Réglages

Ouvrez le tableau de bord → **Réglages**. Les changements sont enregistrés immédiatement et s'appliquent tout de suite aux onglets AliExpress ouverts. Cochez **Afficher les réglages avancés** pour voir les options avancées. Le panneau du panier propose aussi des **Réglages rapides** pour les options les plus utilisées.

![Réglages](images/dashboard-settings.png)

| Réglage | Effet | Par défaut |
|---|---|---|
| **Général** | | |
| Langue | Auto (selon le navigateur), English ou Français | Auto |
| Thème | Auto (selon l'ordinateur), Clair ou Sombre | Auto |
| Position du bouton | En bas à droite ou en bas à gauche de la page | En bas à droite |
| Analyser automatiquement à l'ouverture du panier | Lance l'analyse sans cliquer | Désactivé |
| Analyser seulement les articles cochés | Ignore les articles non cochés du panier | Désactivé |
| **Lieu et devise** | | |
| Pays de livraison | Remplacement, code à 2 lettres (CA, US, FR…). Vide = votre réglage AliExpress | Vide |
| Devise | Remplacement (CAD, USD, EUR…). Vide = votre réglage AliExpress | Vide |
| Recherches supplémentaires limitées à ces pays d'expédition | Recherches de plus pour des annonces dans des entrepôts précis, ex. « CA, US ». Les aubaines doivent quand même être livrables chez vous et moins chères au total | Vide |
| **Recherche d'annonces** | | |
| Utiliser la recherche par photo d'AliExpress | Le meilleur moyen de trouver des articles identiques | Activé |
| Résultats de recherche par photo par article | Nombre d'annonces similaires examinées | 40 |
| Faire aussi une recherche par mots-clés | Trouve plus d'annonces (une requête de plus par article) | Activé |
| Mots du titre utilisés pour la recherche | | 8 |
| Annonces vérifiées en détail par article | Plus = plus lent mais plus complet | 4 |
| Entrepôts vérifiés par annonce | Certaines annonces expédient le même article depuis plusieurs pays | 3 |
| **Correspondance** | | |
| Niveau de correspondance | **Strict** : même photo seulement. **Équilibré** : annonces identiques, plus les similaires qui offrent votre variante exacte. **Souple** : tout ce qui est similaire | Équilibré |
| Exiger une variante identique | Masque les aubaines dont la variante n'a pas pu être confirmée | Désactivé |
| *Seuils « même photo » / « très similaire », similarité des titres* | *Avancé :* degré de ressemblance exigé pour les photos et les titres | 10 / 18 / 0,5 |
| **Filtres** | | |
| Économie minimale après livraison | Dans votre devise | 0,50 |
| Économie minimale (%) | | 0 |
| Note minimale de la boutique / avis positifs / commandes | 0 = tous | 0 |
| Délai de livraison maximal (jours) | 0 = tous | 0 |
| Ignorer les prix « nouveaux clients » | Masque les prix de bienvenue, qui ne valent généralement que pour une première commande | Désactivé |
| Aubaines affichées par article | | 3 |
| Trier les aubaines par | Plus grande économie, total le plus bas ou livraison la plus rapide | Plus grande économie |
| **Pages d'articles et de recherche** | | |
| Afficher « Vérif. prix » sur les pages d'articles | | Activé |
| Afficher « Vrais prix » sur les pages de recherche | | Activé |
| Afficher l'analyse des avis dans Vérif. prix | 1 à 3 requêtes de plus à l'ouverture de Vérif. prix | Activé |
| Afficher les coupons et les prix de gros | Dans Vérif. prix et le panneau du panier | Activé |
| Résultats de recherche à vérifier | Une requête chacun | 20 |
| Vérifier automatiquement les résultats de recherche | | Désactivé |
| *Seuil de prix d'appât* | *Avancé :* signale quand la variante la moins chère coûte moins que cette fraction de la variante typique | 0,5 |
| **Historique et alertes** | | |
| Enregistrer l'historique des prix | Conserve les prix rencontrés, sur cet ordinateur seulement | Activé |
| Vérifier les articles suivis toutes les (heures) | Fonctionne quand un onglet AliExpress est ouvert | 6 |
| Avertir quand le total baisse d'au moins (%) | 0 = toute baisse | 5 |
| Notifications de bureau pour les baisses de prix | | Activé |
| Synchroniser la liste de suivi avec votre profil Chrome | Les articles suivis et prix d'alerte vous suivent sur vos autres ordinateurs | Activé |
| *Nombre maximal de prix par article* | *Avancé* | 150 |
| **Vitesse** | | |
| Pause entre les requêtes (ms) | Augmentez si AliExpress vous demande souvent de prouver que vous êtes humain | 900 |

---

## 9. Mettre à jour vers une nouvelle version

Chrome reconnaît une extension installée avec *Charger l'extension non empaquetée* **par le dossier d'où elle a été chargée**. Pour conserver vos réglages, votre liste de suivi et votre historique, **faites la mise à jour dans le même dossier** :

1. *(Recommandé)* Tableau de bord → **À propos** → **Exporter les données**, pour avoir une sauvegarde.
2. Décompressez la nouvelle version dans un endroit temporaire.
3. Ouvrez votre dossier `Cart-Deal-Finder-for-AliExpress` actuel, **supprimez son contenu**, puis copiez-y le **contenu** de la nouvelle version.
4. Allez dans `chrome://extensions` et cliquez sur le **bouton d'actualisation** ④ de la carte Cart Deal Finder.

> Si vous chargez la nouvelle version depuis un **autre dossier**, Chrome la considère comme une extension différente : les réglages et l'historique repartent à zéro, et la liste de suivi ne revient que si sa synchronisation est activée. Retirez l'ancienne, puis utilisez **À propos → Importer des données** avec votre sauvegarde.

---

## 10. Désinstaller

1. *(Facultatif)* Tableau de bord → **À propos** → **Exporter les données** pour garder votre liste de suivi et votre historique.
2. `chrome://extensions` → **Supprimer** sur la carte Cart Deal Finder.
3. Supprimez le dossier de l'extension.

Retirer l'extension supprime tout ce qu'elle a enregistré dans le navigateur.

---

## 11. Dépannage et FAQ

**Le bouton n'apparaît pas sur la page.**
Rechargez la page. Vérifiez que l'extension est activée dans `chrome://extensions` et que vous êtes sur une page `*.aliexpress.com` : panier, page d'article ou résultats de recherche. Vérifiez aussi que *Afficher « Vérif. prix »* / *Afficher « Vrais prix »* sont activés dans les réglages.

**L'extension s'est désactivée, ou a disparu après le redémarrage du navigateur.**
Le mode développeur a probablement été désactivé. Réactivez le **Mode développeur** dans `chrome://extensions`, puis l'interrupteur de l'extension. Si une erreur parle d'un dossier introuvable, c'est que le dossier a été déplacé ou supprimé. Réinstallez l'extension depuis un dossier permanent (voir [Installer](#1-installer-lextension)).

**« Erreur : … Vérifiez que vous êtes connecté à AliExpress. »**
Connectez-vous à AliExpress, rechargez la page et réessayez.

**AliExpress demande « êtes-vous humain » ou affiche un curseur à glisser.**
Le panneau se met en pause et affiche **Ouvrir la page de vérification**. Faites la vérification vous-même, puis cliquez sur **Continuer**. Si cela se répète, augmentez *Réglages → Vitesse → Pause entre les requêtes* (essayez de 1500 à 2000 ms).

**L'analyse est lente.**
Chaque article demande plusieurs requêtes à AliExpress, espacées pour ne pas être bloqué. Pour accélérer, réduisez *Annonces vérifiées en détail par article* ou désactivez *Faire aussi une recherche par mots-clés*.

**Le prix au paiement diffère du total de l'extension.**
Les coupons, les pièces, les promotions des boutiques et le seuil de livraison gratuite Choice s'appliquent au paiement : le montant final peut donc être plus bas (ou plus haut). Vérifiez aussi :

- si l'aubaine portait l'étiquette **Prix nouveaux clients** (vous pouvez les masquer dans les réglages) ;
- que votre **pays de livraison et votre devise** sont les bons.

**Une aubaine « Même photo » n'est pas vraiment le même produit.**
Certains vendeurs réutilisent les photos. Vérifiez toujours l'annonce avant d'acheter. Ajustez le *Niveau de correspondance* et *Exiger une variante identique* selon le degré de prudence que vous voulez.

**Je ne reçois pas d'alertes de baisse de prix.**

- Un **onglet AliExpress doit être ouvert** pour que les vérifications se fassent.
- Vérifiez que *Notifications de bureau* est activé dans les réglages, et que votre ordinateur autorise les notifications de votre navigateur (voir [Première configuration](#2-première-configuration)).
- Pour tester : ouvrez une page AliExpress, puis cliquez sur **Vérifier maintenant** dans l'onglet Liste de suivi.

**L'historique des prix est vide.**
L'historique ne contient que les prix vus par l'extension sur cet ordinateur. Il se remplit à mesure que vous visitez des articles, analysez votre panier, vérifiez des recherches et suivez des articles.

**Une fonction a soudainement cessé de marcher.**
L'extension lit les pages d'AliExpress. Si AliExpress les modifie, une fonction peut cesser de marcher jusqu'à la mise à jour de l'extension. Elle affiche alors une erreur plutôt que de faux prix.

**Est-ce que ça marche sur mon téléphone, dans Firefox ou Safari, ou sur aliexpress.us?**
Non. L'extension fonctionne dans les navigateurs basés sur Chromium sur ordinateur (Chrome, Edge, Brave…), sur `aliexpress.com` et ses versions régionales.

**Peut-elle acheter, appliquer des coupons ou modifier mon panier?**
Non. Elle lit les prix, la livraison, les coupons et les avis, et vous montre ce qu'AliExpress offre. AliExpress applique les coupons au paiement. Ajouter une annonce moins chère à votre panier ou retirer l'ancienne reste toujours votre décision.

**Pourquoi ne trouve-t-elle pas de codes promo comme d'autres extensions?**
Les listes de codes promo viennent de bases de données tierces. Les extensions qui en offrent se financent généralement par des liens d'affiliation ou en recueillant des données de navigation. Cart Deal Finder affiche seulement les coupons qu'AliExpress vous offre lui-même : aucun serveur, aucune collecte.

**Comment passer à l'anglais?**
Tableau de bord → **Réglages** → **Langue** → *English*. En mode *Auto*, la langue suit celle de votre navigateur.

---

## 12. Confidentialité

- Aucun serveur, aucune statistique d'utilisation, aucune collecte de données.
- L'extension ne communique qu'avec AliExpress, depuis vos propres onglets AliExpress, avec votre session.
- Votre historique des prix est conservé **seulement sur votre ordinateur**. Vos réglages et votre liste de suivi (article, titre, image, prix d'alerte) se synchronisent avec votre profil Chrome si la synchronisation est activée; vous pouvez désactiver la synchronisation de la liste dans les réglages.

Tous les détails : [PRIVACY.md](../PRIVACY.md) (en anglais).

---

## 13. Module facultatif : suivi des commandes

**Suivi des commandes** est une extension distincte et facultative, qui fonctionne avec Cart Deal Finder ou seule. Elle suit vos commandes une fois payées :

- chaque commande en traitement ou expédiée, avec la date de livraison prévue, le numéro de suivi et le dernier événement ;
- les échéances qu'AliExpress donne pour la commande : remboursement si non livrée, coupon de retard, date de confirmation automatique de la réception (ouvrez un litige avant cette date en cas de problème) et retour gratuit ;
- une notification et un chiffre sur son icône quand une échéance approche, qu'un colis est en retard ou que le suivi n'a pas bougé depuis 10 jours.

![La page Suivi des commandes (en anglais)](images/order-tracker.png)

Elle s'installe comme Cart Deal Finder : chargez son dossier `Order-Tracker-for-AliExpress` avec **Charger l'extension non empaquetée**. Son fichier README explique le reste. Elle ne modifie jamais rien sur AliExpress; pour confirmer la réception ou ouvrir un litige, utilisez **Détails de la commande**.
