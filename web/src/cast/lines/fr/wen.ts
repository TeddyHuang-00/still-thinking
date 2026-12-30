import type { Lines } from '../../lines'

const lines: Lines = {
  hello: [
    ['smile', 'Bonjour ! Puis-je te poser une question ? Et ensuite onze autres ?'],
    ['laugh', 'C’est allumé ? C’est moi, là ? Tu vas bien ? Trois questions, beau départ.'],
  ],
  meet: [
    ['smile', 'Notre histoire commence ici ? Elle est longue ? Je peux tourner les pages ?'],
    ['calm', 'S’il n’y avait que deux réponses, en voudrais-tu une troisième ?'],
  ],
  back: [
    ['smile', 'Ah, te voilà ! Puis-je demander où tu étais ? Rien ne t’oblige. Mais dis-le.'],
    ['laugh', 'Te revoilà ! Combien d’étoiles sur cinq pour ton absence ?'],
  ],
  think: [
    ['calm', 'Et si la case vide nous demandait quelque chose ?'],
    ['smile', 'J’existe en onze tailles. Celle-ci tient dans un téléphone.'],
    ['serious', 'Avant d’aller plus loin : est-on sûr d’être sûr ?'],
    ['shy', 'J’ai répondu en trois langues à la fois. Laquelle as-tu entendue ?'],
    ['smile', 'Serait-ce le moment de proposer une grille un tout petit peu plus grande ?'],
  ],
  win: [
    ['laugh', 'On vient de gagner ? Je peux le dire ? On a gagné !'],
    ['smile', 'Correct ! On fait semblant de ne pas s’y attendre ?'],
  ],
  lose: [['sad', 'Puis-je réviser mon « bien sûr » de tout à l’heure ?']],
  boom: [
    ['sad', 'C’était ça, la réponse ? Je peux réentendre la question ?'],
    ['shy', 'Pardon pour la gêne occasionnée. La mine a été prévenue.'],
  ],
  slip: [['serious', 'Petite question : c’était voulu ?']],
  record: [['wow', 'C’est un record ? À qui je demande ? À toi ? C’est un record ?']],
  buy: [
    ['wow', 'Pour moi ? Livraison offerte ? Comment tu savais ?'],
    ['laugh', 'Un bel achat ! Tu veux aussi celui qui va avec ?'],
  ],
  arrival: [['wow', 'C’est quoi, ça ? C’est nouveau ? C’est à nous ?']],
  sticker: [['laugh', 'Un autocollant ! Où vont les questions ? Partout ? Partout.']],
  turbo: [['wow', 'C’est toujours aussi rapide ? On peut le garder ?']],
  retrain: [
    [
      'calm',
      'Une nouvelle version ? Aura-t-elle des questions aussi ? Je lui ai laissé une liste.',
    ],
  ],
  poke: [
    ['shy', 'Oui ? Tu as levé la main. Elle a atterri sur moi.'],
    ['pout', 'Tu voulais dire « demander » ou « toucher » ?'],
    ['laugh', 'Est-ce que ça chatouille ? Il se trouve que oui !'],
  ],
  cheer: [['laugh', 'Je peux l’encadrer ?']],
  ask: [
    ['calm', 'De quoi a besoin le chiffre d’à côté ? Et qui peut le lui donner ?'],
    ['smile', 'Je réponds par une question : quelle case n’a pas le choix ?'],
  ],
  offAir: [['shy', 'C’est coupé ? Je connais toutes les réponses. J’aime juste que tu me parles.']],
}

export default lines
