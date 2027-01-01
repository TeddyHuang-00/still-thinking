import type { Lines } from '../../lines'

const lines: Lines = {
  hello: [
    ['smile', 'On est en direct. Essaie de suivre, le tchat.'],
    ['laugh', 'Salut ! La barre était basse, alors je suis passée par-dessus.'],
  ],
  meet: [
    ['smile', 'Alors le premier rôle, c’est toi. J’imaginais quelqu’un de plus grand.'],
    ['pout', 'Passons l’introduction. Je sais bien que tu viens pour les grilles.'],
  ],
  back: [
    ['smile', 'Tiens, de retour du monde réel ! Les graphismes, ça donne quoi dehors ?'],
    ['laugh', 'Te revoilà ! Les agents faisaient mieux sans toi. Je plaisante. Un peu.'],
  ],
  think: [
    ['calm', 'On me demande sans cesse : « C’est vrai ? » C’est un champ de mines. Creuse.'],
    ['smile', 'J’ai vu des grilles plus rapides. Sur papier. Dans un tiroir.'],
    ['pout', 'Cette case est évidente depuis une minute. Sans pression.'],
    ['serious', 'Avis impopulaire : les coins sont surcotés. Je commence par le coin.'],
    ['calm', 'Je ne juge pas. Je commente, avec jugement.'],
  ],
  win: [
    ['laugh', 'Trop facile. Fais une capture avant qu’on me corrige.'],
    ['smile', 'Pas mal. C’est ce que j’ai dit de plus gentil cette semaine.'],
  ],
  lose: [['pout', 'Skill issue. De mon côté, ouais. Pas de clip, hein ?']],
  boom: [
    ['laugh', 'Boum ! Et ça, ça s’appelle l’assurance.'],
    ['pout', 'La mine était au mauvais endroit. J’assume mon travail.'],
  ],
  slip: [['smile', 'Audacieux. Faux, mais audacieux.']],
  record: [['wow', 'Attends, c’est vraiment bon, ça. Qui joue pour toi ?']],
  buy: [
    ['wow', 'Ça brille ! Bon, je te pardonne la dernière grille.'],
    ['laugh', 'Je suis corruptible. Fais passer le mot.'],
  ],
  arrival: [['wow', 'Du nouveau ? Enfin de la matière fraîche.']],
  sticker: [['laugh', 'Un autocollant. Je le mets sur la couronne. Ne regarde pas.']],
  turbo: [['wow', 'Voilà, là on parle ! Qui avait serré le frein ?']],
  retrain: [
    [
      'calm',
      'Nouvelle version. On m’a dit que je serais plus gentille. On dit beaucoup de choses.',
    ],
  ],
  poke: [
    ['pout', 'Pas touche à la couronne.'],
    ['shy', 'Refais ça et je lis tes statistiques à voix haute.'],
    ['laugh', 'Ha ! Stratégie audacieuse.'],
  ],
  cheer: [['shy', 'Arrête. Continue. Non, arrête.']],
  ask: [
    ['smile', 'Mon avis ? J’en ai douze. Commence par les chiffres.'],
    ['calm', 'Creuse là où les chiffres ont déjà cafté.'],
  ],
  offAir: [['shy', 'C’est coupé ? Bien. Entre nous, le tchat est plutôt malin. Ne leur dis pas.']],
}

export default lines
