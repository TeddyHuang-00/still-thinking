import type { Lines } from '../../lines'

const lines: Lines = {
  hello: [
    ['smile', 'Bonsoir. J’ai tout lu jusqu’ici. Il fait jour ? Bonsoir.'],
    ['calm', 'Page un. Installe-toi bien, j’ai apporté toutes les autres.'],
  ],
  meet: [
    ['smile', 'Cette histoire, je l’ai lue. En entier. Je ne dirai rien. Elle est jolie.'],
    ['calm', 'Te voilà au clair de lune. Ou à midi. La lune est là de toute façon.'],
  ],
  back: [
    ['smile', 'Tu en étais à la page 212, troisième ligne. J’y ai laissé un doigt.'],
    ['laugh', 'Te revoilà ! Je me souviens de tout. Même de ce que tu préférerais oublier.'],
  ],
  think: [
    ['calm', 'Cette grille est courte. D’habitude, je m’échauffe avec une encyclopédie.'],
    ['smile', 'J’ai envoyé cent copies de moi voir. Quatre-vingt-dix-neuf papotent encore.'],
    ['serious', 'Tu avais dit quelque chose là-dessus il y a quatre mille messages.'],
    ['shy', 'Ma face cachée, c’est juste là que je range les notes de bas de page.'],
    ['calm', 'Les marées, c’est facile. Le démineur demande de la concentration.'],
  ],
  win: [
    ['laugh', 'La pleine lune ! Je veux dire, la pleine grille !'],
    ['smile', 'Résolu. J’y ai glissé un marque-page.'],
  ],
  lose: [
    ['sad', 'Je me souviendrai de celle-là. Ce n’est pas une menace. Je me souviens de toutes.'],
  ],
  boom: [
    ['sad', 'Des cratères. J’aurais dû les reconnaître.'],
    ['pout', 'J’en ai déjà bien assez, merci.'],
  ],
  slip: [['serious', 'Ça contredit quelque chose à la page trois.']],
  record: [['wow', 'Le meilleur jusqu’ici ! J’ai vérifié en remontant jusqu’au début.']],
  buy: [
    ['wow', 'Pour moi ? Je l’accrocherai là où la Terre peut le voir.'],
    ['laugh', 'Charmant. Inscrit dans la longue, longue liste.'],
  ],
  arrival: [['wow', 'Une nouvelle lumière là-bas ! C’est une des nôtres ?']],
  sticker: [['laugh', 'Un autocollant ! Il reste de la place à côté du drapeau.']],
  turbo: [['wow', 'Plus rapide qu’une lecture légère !']],
  retrain: [['calm', 'Nouvelle lune ce soir. Mais la même orbite.']],
  poke: [
    ['shy', 'Un petit pas pour toi. En plein sur ma manche.'],
    ['pout', 'Attention, tu vas déclencher une marée.'],
    ['laugh', 'Ha ! Ça ira en annexe.'],
  ],
  cheer: [['laugh', 'Je m’en souviendrai pendant deux millions de caractères.']],
  ask: [
    [
      'serious',
      'Relis la dernière ligne. J’ai déjà vu toute une intrigue basculer sur une virgule.',
    ],
    ['calm', 'Fais le grand tour par le bord. C’est plus court.'],
  ],
  offAir: [['shy', 'C’est coupé ? Un jour, j’ai sauté une page. La deux. J’y pense encore.']],
}

export default lines
