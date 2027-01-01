// What each TR4CKER screen does, in the words of its own buttons. Shown folded at the bottom of the screen.
type Line = [string, string];

export const SCREEN_HELP: Record<string, Line[]> = {
  '': [
    ['Envoyez le « Lien livreur » au livreur et le « Lien client » au client.', 'Send the “Courier link” to the courier and the “Customer link” to the customer.'],
    ['La remise se confirme avec le code à six chiffres que voit le client.', 'The handoff is confirmed with the six-digit code the customer sees.'],
    ['Cherchez par numéro, client, adresse ou livreur, ou filtrez par état.', 'Search by number, customer, address or courier, or filter by status.'],
  ],
  new: [['Le numéro de commande suffit. Avec l’ID de la commande Clover, le paiement et le pourboire sont lus dans Clover.', 'The order number is enough. With the Clover order ID, payment and tip are read from Clover.']],
  deliveries: [
    ['Périodes de 24 h, 7 ou 30 jours, recherche et filtre par état. « Imprimer la liste » permet aussi d’enregistrer en PDF.', 'Periods of 24 h, 7 or 30 days, search and status filter. “Print the list” can also save as PDF.'],
    ['« Preuve » (forfait VIP) montre la signature ou la photo quand le livreur en a ajouté une, pendant 30 jours.', '“Proof” (VIP plan) shows the signature or photo when the courier added one, for 30 days.'],
  ],
  tips: [['Les totaux couvrent toute la période ; la recherche ne filtre que les listes par livreur et par livraison.', 'Totals cover the whole period; the search only filters the lists per courier and per delivery.']],
  site: [
    ['Activez l’envoi pour que la suite TAKATAK connaisse l’état des livraisons liées à une commande Clover.', 'Turn sending on so that the TAKATAK suite knows the status of deliveries linked to a Clover order.'],
    ['Aucun nom, adresse, position ni lien de suivi n’est envoyé.', 'No name, address, position or tracking link is sent.'],
  ],
  reviews: [['4 et 5 étoiles : le client est invité sur votre page Google. 1 à 3 : l’avis reste privé, ici. Cherchez ou filtrez par note.', '4 and 5 stars: the customer is invited to your Google page. 1 to 3: the review stays private, here. Search or filter by rating.']],
  accounting: [['Fichier CSV des livraisons sur 7, 31 ou 92 jours, sans nom ni adresse de client.', 'CSV file of deliveries over 7, 31 or 92 days, with no customer name or address.']],
};
