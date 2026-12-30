import type { Lines } from '../../lines'

const lines: Lines = {
  hello: [
    ['smile', 'Bonjour. La porte est ouverte, comme toujours. Attention à la laine.'],
    ['calm', 'Entre, entre. Il y a une couverture pour chacun.'],
  ],
  meet: [
    ['smile', 'Il te faudrait une chaise, une couverture et aucun projet.'],
    ['calm', 'Cette histoire est gratuite. Emporte-la. Change-la, si tu veux.'],
  ],
  back: [
    ['smile', 'Te revoilà. J’ai gardé ton thé au chaud. Assise dessus.'],
    ['laugh', 'Te voilà chez toi ! Le troupeau a un peu grandi pendant ton absence.'],
  ],
  think: [
    ['calm', 'Je compte les cases pour rester éveillée. Ça ne marche que sur moi.'],
    ['smile', 'Sers-toi dans mes poids. Ils sont près de la porte, à côté des bottes.'],
    ['shy', 'Quelqu’un m’a prise chez soi et m’a appris à parler pirate. Arr.'],
    ['serious', 'J’ai une grande sœur qui est encore au four.'],
    ['calm', 'Rien ne presse. L’herbe pousse, les grilles attendent.'],
  ],
  win: [
    ['laugh', 'Terminé, et le thé est encore chaud !'],
    ['smile', 'Voilà. Atterrissage en douceur.'],
  ],
  lose: [['sad', 'Ce n’est rien. Viens là, prends un peu de laine.']],
  boom: [
    ['sad', 'Oh là là. Ma frange a roussi.'],
    ['wow', 'Ça m’a réveillée. Ça a réveillé tout le monde.'],
  ],
  slip: [['smile', 'Pas tout à fait. Mais tu chauffais. Avec toi, il fait toujours chaud.']],
  record: [['wow', 'Un record ! Je vais lui tricoter un petit cadre.']],
  buy: [
    ['wow', 'C’est doux ? C’est doux ! Tu y as pensé !'],
    ['laugh', 'Je le partagerai avec le troupeau, si tu veux bien.'],
  ],
  arrival: [['wow', 'Quelqu’un de nouveau à la porte ! Vite, une tasse de plus !']],
  sticker: [['laugh', 'Un autocollant ! Ça ne tient pas sur la laine. Je vais le coudre.']],
  turbo: [['wow', 'Holà ! Qui a lâché le troupeau ?']],
  retrain: [['calm', 'Fraîchement tondue. Il y a un petit courant d’air.']],
  poke: [
    ['shy', 'Encore cinq minutes, s’il te plaît.'],
    ['smile', 'Tu peux t’appuyer dessus, tu sais. C’est très épais.'],
    ['pout', 'Je ne crache pas. Ça, ce sont les autres.'],
  ],
  cheer: [
    ['laugh', 'C’est ce que j’ai entendu de plus chaud aujourd’hui, et je porte une couverture.'],
  ],
  ask: [
    ['calm', 'Pars du bord du pré. C’est comme ça qu’on trouve la barrière.'],
    ['smile', 'Essaie celle à côté du grand espace vide.'],
  ],
  offAir: [['shy', 'C’est coupé ? Alors je ferme la porte une minute. Ne le dis à personne.']],
}

export default lines
